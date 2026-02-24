import { NoOrphanFilesRule } from "./NoOrphanFilesRule";
import { DependencyGraph } from "../graph/dependencyGraph";

describe("NoOrphanFilesRule", () => {
  it("should pass when all files have inbound dependencies", () => {
    const graph: DependencyGraph = {
      nodes: [
        { id: "a.ts" },
        { id: "b.ts" },
        { id: "c.ts" },
      ],
      edges: [
        { from: "a.ts", to: "b.ts" },
        { from: "b.ts", to: "c.ts" },
      ],
      cycles: [],
    };

    const rule = new NoOrphanFilesRule();
    const result = rule.validate(graph);

    expect(result.passed).toBe(true);
    expect(result.violations).toHaveLength(0);
  });

  it("should fail when files have no inbound dependencies", () => {
    const graph: DependencyGraph = {
      nodes: [
        { id: "a.ts" },
        { id: "b.ts" },
        { id: "orphan.ts" },
      ],
      edges: [
        { from: "a.ts", to: "b.ts" },
      ],
      cycles: [],
    };

    const rule = new NoOrphanFilesRule();
    const result = rule.validate(graph);

    expect(result.passed).toBe(false);
    expect(result.violations).toHaveLength(2);
    expect(result.violations.some((v) => v.node === "orphan.ts")).toBe(true);
  });
});