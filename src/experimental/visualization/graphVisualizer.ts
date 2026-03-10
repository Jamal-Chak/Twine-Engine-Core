import { DependencyGraph, GraphEdge } from "../graph/dependencyGraph";

export interface VisualizationNode {
  id: string;
  label: string;
  size: number;
  color: string;
  level: number;
}

export interface VisualizationEdge {
  from: string;
  to: string;
  weight: number;
}

export interface GraphVisualization {
  nodes: VisualizationNode[];
  edges: VisualizationEdge[];
  metadata: {
    highImpactNodes: string[];
    criticalPaths: string[][];
  };
}

export function visualizeGraph(graph: DependencyGraph): GraphVisualization {
  // Calculate node impact (in-degree + out-degree)
  const nodeImpact = new Map<string, number>();
  
  graph.nodes.forEach((node) => {
    const inbound = graph.edges.filter(({ to }) => to === node.id).length;
    const outbound = graph.edges.filter(({ from }) => from === node.id).length;
    nodeImpact.set(node.id, inbound + outbound);
  });

  // Find high-impact nodes (top 20%)
  const sortedByImpact = Array.from(nodeImpact.entries())
    .sort(([, a], [, b]) => b - a);
  const highImpactThreshold = sortedByImpact[Math.floor(sortedByImpact.length * 0.2)][1];
  const highImpactNodes = sortedByImpact
    .filter(([, impact]) => impact >= highImpactThreshold)
    .map(([id]) => id);

  // Create visualization nodes
  const nodes: VisualizationNode[] = graph.nodes.map((node) => {
    const impact = nodeImpact.get(node.id) || 0;
    const isHighImpact = highImpactNodes.includes(node.id);
    
    return {
      id: node.id,
      label: node.id.split("/").pop() || node.id,
      size: Math.min(30 + impact * 2, 100),
      color: isHighImpact ? "#FF6B6B" : "#4ECDC4",
      level: impact,
    };
  });

  // Create visualization edges with weights
  const edges: VisualizationEdge[] = graph.edges.map((edge) => ({
    from: edge.from,
    to: edge.to,
    weight: 1,
  }));

  // Find critical paths (longest dependency chains)
  const criticalPaths = findCriticalPaths(graph.edges, graph.nodes.map((n) => n.id));

  return {
    nodes,
    edges,
    metadata: {
      highImpactNodes,
      criticalPaths,
    },
  };
}

function findCriticalPaths(
  edges: GraphEdge[],
  nodes: string[]
): string[][] {
  const adjacencyMap = new Map<string, string[]>();
  nodes.forEach((node) => adjacencyMap.set(node, []));
  edges.forEach(({ from, to }) => {
    adjacencyMap.get(from)?.push(to);
  });

  const paths: string[][] = [];

  function dfs(node: string, path: string[], visited: Set<string>) {
    if (visited.has(node)) return;
    visited.add(node);
    path.push(node);

    const neighbors = adjacencyMap.get(node) || [];
    if (neighbors.length === 0) {
      if (path.length > 3) {
        paths.push([...path]);
      }
    } else {
      neighbors.forEach((neighbor) => {
        dfs(neighbor, path, new Set(visited));
      });
    }

    path.pop();
  }

  nodes.forEach((node) => {
    dfs(node, [], new Set());
  });

  return paths.sort((a, b) => b.length - a.length).slice(0, 5);
}