import path from "path";

export interface GraphNode {
  id: string;
}

export interface GraphEdge {
  from: string;
  to: string;
}

export interface DependencyGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  cycles: string[][];
}

export function buildDependencyGraph(
  files: string[],
  structure: { file: string; imports: { module: string; type?: string }[] }[],
  rootPath: string
): DependencyGraph {
  const normalizedFiles = files.map((f) => path.resolve(rootPath, f));
  const fileSet = new Set(normalizedFiles);

  const fileVariants = new Map<string, string>();
  normalizedFiles.forEach((f) => {
    fileVariants.set(f, f);
    fileVariants.set(f + ".ts", f);
    fileVariants.set(f + ".js", f);
    fileVariants.set(path.join(f, "index.ts"), f);
    fileVariants.set(path.join(f, "index.js"), f);
  });

  const nodes: GraphNode[] = normalizedFiles.map((file) => ({
    id: file,
  }));

  const edges: GraphEdge[] = [];

  structure.forEach(({ file, imports }) => {
    const absoluteFile = path.resolve(rootPath, file);

    imports.forEach(({ module, type }) => {
      if (type === "relative" || module.startsWith(".")) {
        const resolvedPath = path.resolve(path.dirname(absoluteFile), module);

        const match =
          fileVariants.get(resolvedPath) ||
          fileVariants.get(resolvedPath + ".ts") ||
          fileVariants.get(resolvedPath + ".js") ||
          fileVariants.get(path.join(resolvedPath, "index.ts")) ||
          fileVariants.get(path.join(resolvedPath, "index.js"));

        if (match) {
          edges.push({
            from: absoluteFile,
            to: match,
          });
        }
      }
    });
  });

  const cycles = detectCycles(edges, normalizedFiles);

  return { nodes, edges, cycles };
}

export function detectCycles(
  edges: GraphEdge[],
  nodes: string[]
): string[][] {
  const adjacencyMap = new Map<string, string[]>();

  nodes.forEach((node) => {
    adjacencyMap.set(node, []);
  });

  edges.forEach(({ from, to }) => {
    if (!adjacencyMap.has(from)) {
      adjacencyMap.set(from, []);
    }
    adjacencyMap.get(from)!.push(to);
  });

  const visited = new Set<string>();
  const recursionStack = new Set<string>();
  const cycles: string[][] = [];

  const dfs = (node: string, currentPath: string[]) => {
    visited.add(node);
    recursionStack.add(node);
    currentPath.push(node);

    const neighbors = adjacencyMap.get(node) || [];
    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        dfs(neighbor, currentPath);
      } else if (recursionStack.has(neighbor)) {
        const cycleStart = currentPath.indexOf(neighbor);
        cycles.push(currentPath.slice(cycleStart));
      }
    }

    currentPath.pop();
    recursionStack.delete(node);
  };

  nodes.forEach((node) => {
    if (!visited.has(node)) {
      dfs(node, []);
    }
  });

  return cycles;
}