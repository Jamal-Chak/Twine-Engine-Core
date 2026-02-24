import { GraphEdge } from "../graph/dependencyGraph";

export interface ImpactAnalysis {
  file: string;
  directDependencies: string[];
  indirectDependencies: string[];
  reverseDependencies: string[];
  impactRadius: number;
}

export function analyzeImpact(
  targetFile: string,
  edges: GraphEdge[],
  files: string[]
): ImpactAnalysis {
  // Direct dependencies (files this file imports)
  const directDependencies = edges
    .filter(({ from }) => from === targetFile)
    .map(({ to }) => to);

  // Indirect dependencies (transitive)
  const indirectDependencies = new Set<string>();
  const visited = new Set<string>();

  function dfs(file: string) {
    if (visited.has(file)) return;
    visited.add(file);

    edges
      .filter(({ from }) => from === file)
      .forEach(({ to }) => {
        if (to !== targetFile) {
          indirectDependencies.add(to);
          dfs(to);
        }
      });
  }

  directDependencies.forEach((dep) => dfs(dep));

  // Reverse dependencies (files that import this file)
  const reverseDependencies = edges
    .filter(({ to }) => to === targetFile)
    .map(({ from }) => from);

  const impactRadius =
    directDependencies.length +
    indirectDependencies.size +
    reverseDependencies.length;

  return {
    file: targetFile,
    directDependencies,
    indirectDependencies: Array.from(indirectDependencies),
    reverseDependencies,
    impactRadius,
  };
}