import { GraphEdge } from "../graph/dependencyGraph";

export interface OrphanAnalysis {
  orphanFiles: string[];
  unusedModules: string[];
}

export function detectOrphans(
  files: string[],
  edges: GraphEdge[]
): OrphanAnalysis {
  // Files with no inbound edges (no one imports them)
  const filesWithInboundEdges = new Set<string>();
  
  edges.forEach(({ to }) => {
    filesWithInboundEdges.add(to);
  });

  const orphanFiles = files.filter((file) => !filesWithInboundEdges.has(file));

  // Files with no outbound edges (they don't import anything)
  const filesWithOutboundEdges = new Set<string>();
  
  edges.forEach(({ from }) => {
    filesWithOutboundEdges.add(from);
  });

  const unusedModules = files.filter(
    (file) => !filesWithOutboundEdges.has(file)
  );

  return { orphanFiles, unusedModules };
}