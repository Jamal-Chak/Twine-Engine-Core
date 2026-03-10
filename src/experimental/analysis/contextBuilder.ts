import { DependencyGraph, GraphEdge } from "../graph/dependencyGraph";

export interface AIContext {
  file: string;
  relatedFiles: string[];
  dependencyCluster: {
    core: string[];
    surrounding: string[];
  };
  architecturalSummary: string;
  riskFactors: string[];
  recommendations: string[];
}

export function buildContextForAI(
  targetFile: string,
  graph: DependencyGraph
): AIContext {
  // Get related files (direct + indirect dependencies)
  const relatedFiles = new Set<string>();
  const directDeps = graph.edges
    .filter(({ from }) => from === targetFile)
    .map(({ to }) => to);
  const reverseDeps = graph.edges
    .filter(({ to }) => to === targetFile)
    .map(({ from }) => from);

  directDeps.forEach((d) => relatedFiles.add(d));
  reverseDeps.forEach((d) => relatedFiles.add(d));

  // Build dependency cluster
  const core = [...directDeps, ...reverseDeps];
  const surrounding = Array.from(relatedFiles).filter((f) => !core.includes(f));

  // Detect risk factors
  const riskFactors: string[] = [];
  const incomingCount = reverseDeps.length;
  const outgoingCount = directDeps.length;

  if (incomingCount > 10) {
    riskFactors.push(
      `High coupling: ${incomingCount} files depend on this file`
    );
  }
  if (outgoingCount > 10) {
    riskFactors.push(`High dependencies: file imports from ${outgoingCount} modules`);
  }

  // Check for circular dependencies involving this file
  const isInCycle = graph.cycles.some((cycle) => cycle.includes(targetFile));
  if (isInCycle) {
    riskFactors.push("File is part of a circular dependency");
  }

  // Generate recommendations
  const recommendations: string[] = [];
  if (incomingCount > 5) {
    recommendations.push("Consider making this file more modular to reduce coupling");
  }
  if (outgoingCount > 5) {
    recommendations.push("Consider consolidating imports from multiple modules");
  }
  if (isInCycle) {
    recommendations.push("Break circular dependency by refactoring imports");
  }

  const architecturalSummary = `
File: ${targetFile}
Direct Dependencies: ${outgoingCount}
Dependent Files: ${incomingCount}
Risk Level: ${riskFactors.length > 0 ? "HIGH" : "LOW"}
Role: ${reverseDeps.length > 5 ? "Core Module" : "Utility/Service"}
  `.trim();

  return {
    file: targetFile,
    relatedFiles: Array.from(relatedFiles),
    dependencyCluster: { core, surrounding },
    architecturalSummary,
    riskFactors,
    recommendations,
  };
}