import { NoOrphanFilesRule } from "./NoOrphanFilesRule";
import { DependencyGraph } from "../graph/dependencyGraph";
import { RuleViolation } from "./Rule";
import { TwineConfig } from "../config/TwineConfig";

describe("NoOrphanFilesRule", () => {
  const mockConfig = new TwineConfig({
    customSeverity: {
      "NoOrphanFiles": "error",
    },
  });

  it("should fail when an entry point file has no inbound dependencies", () => {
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
    const result = rule.evaluate(graph, mockConfig);

    expect(result.passed).toBe(false);
    expect(result.violations).toHaveLength(1);
    expect(result.violations.some((v: RuleViolation) => v.node === "a.ts")).toBe(true);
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
    const result = rule.evaluate(graph, mockConfig);

    expect(result.passed).toBe(false);
    expect(result.violations).toHaveLength(2);
    expect(result.violations.some((v: RuleViolation) => v.node === "orphan.ts")).toBe(true);
  });
});