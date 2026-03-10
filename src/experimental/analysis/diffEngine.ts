import { Snapshot } from "./snapshotManager";

export interface SnapshotDiff {
  timestamp: string;
  filesAdded: string[];
  filesRemoved: string[];
  edgesAdded: { from: string; to: string }[];
  edgesRemoved: { from: string; to: string }[];
  cyclesAdded: string[][];
  cyclesRemoved: string[][];
  architectureShift: string;
}

export function compareSnapshots(
  before: Snapshot,
  after: Snapshot
): SnapshotDiff {
  const beforeNodeIds = new Set(before.graph.nodes.map((n) => n.id));
  const afterNodeIds = new Set(after.graph.nodes.map((n) => n.id));

  const filesAdded = Array.from(afterNodeIds).filter(
    (f) => !beforeNodeIds.has(f)
  );
  const filesRemoved = Array.from(beforeNodeIds).filter(
    (f) => !afterNodeIds.has(f)
  );

  const beforeEdges = new Set(
    before.graph.edges.map((e) => `${e.from}->${e.to}`)
  );
  const afterEdges = new Set(
    after.graph.edges.map((e) => `${e.from}->${e.to}`)
  );

  const edgesAdded = Array.from(afterEdges)
    .filter((e) => !beforeEdges.has(e))
    .map((e) => {
      const [from, to] = e.split("->");
      return { from, to };
    });

  const edgesRemoved = Array.from(beforeEdges)
    .filter((e) => !afterEdges.has(e))
    .map((e) => {
      const [from, to] = e.split("->");
      return { from, to };
    });

  const beforeCycles = new Set(before.graph.cycles.map((c) => JSON.stringify(c)));
  const afterCycles = new Set(after.graph.cycles.map((c) => JSON.stringify(c)));

  const cyclesAdded = Array.from(afterCycles)
    .filter((c) => !beforeCycles.has(c))
    .map((c) => JSON.parse(c));

  const cyclesRemoved = Array.from(beforeCycles)
    .filter((c) => !afterCycles.has(c))
    .map((c) => JSON.parse(c));

  const architectureShift =
    filesAdded.length > 0 || filesRemoved.length > 0
      ? "major"
      : edgesAdded.length > 5 || edgesRemoved.length > 5
        ? "significant"
        : "minor";

  return {
    timestamp: new Date().toISOString(),
    filesAdded,
    filesRemoved,
    edgesAdded,
    edgesRemoved,
    cyclesAdded,
    cyclesRemoved,
    architectureShift,
  };
}