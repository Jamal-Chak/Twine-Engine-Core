import path from "path";
import { PathResolver } from "./PathResolver";

export interface GraphNode {
  id: string;
  meta?: any;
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

export interface FileStructure {
  file: string;
  imports: { module: string; type?: string }[];
}

export function buildDependencyGraph(
  files: string[],
  structure: FileStructure[],
  rootPath: string
): DependencyGraph {
  const resolver = new PathResolver(rootPath);
  const normalizedFiles = files.map((f) => path.resolve(rootPath, f));

  const nodes: GraphNode[] = normalizedFiles.map((file) => ({
    id: file,
  }));

  const edges: GraphEdge[] = [];

  structure.forEach(({ file, imports }) => {
    const absoluteFile = path.resolve(rootPath, file);

    imports.forEach(({ module }) => {
      const resolvedTarget = resolver.resolve(module, absoluteFile);

      if (resolvedTarget) {
        edges.push({
          from: absoluteFile,
          to: resolvedTarget,
        });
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
    const current = adjacencyMap.get(from)!;
    if (!current.includes(to)) {
      current.push(to);
    }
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