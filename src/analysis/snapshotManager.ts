import { DependencyGraph } from "../graph/dependencyGraph";
import fs from "fs";
import path from "path";

export interface Snapshot {
  timestamp: string;
  rootPath: string;
  fileCount: number;
  graph: DependencyGraph;
  metadata: {
    totalFiles: number;
    totalEdges: number;
    cycleCount: number;
  };
}

export function createSnapshot(
  rootPath: string,
  graph: DependencyGraph
): Snapshot {
  return {
    timestamp: new Date().toISOString(),
    rootPath,
    fileCount: graph.nodes.length,
    graph,
    metadata: {
      totalFiles: graph.nodes.length,
      totalEdges: graph.edges.length,
      cycleCount: graph.cycles.length,
    },
  };
}

export function saveSnapshot(snapshot: Snapshot, name: string): string {
  const snapshotDir = path.join(process.cwd(), ".twine-snapshots");
  if (!fs.existsSync(snapshotDir)) {
    fs.mkdirSync(snapshotDir, { recursive: true });
  }

  const fileName = `${name}-${Date.now()}.json`;
  const filePath = path.join(snapshotDir, fileName);
  fs.writeFileSync(filePath, JSON.stringify(snapshot, null, 2));

  return filePath;
}

export function loadSnapshot(fileName: string): Snapshot {
  const snapshotDir = path.join(process.cwd(), ".twine-snapshots");
  const filePath = path.join(snapshotDir, fileName);
  const data = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(data);
}