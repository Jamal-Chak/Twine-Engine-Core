import { MaxDependencyDepthRule } from "./MaxDependencyDepthRule";
import { DependencyGraph } from "../graph/dependencyGraph";

describe("MaxDependencyDepthRule", () => {
  it("should pass when depth is within limit", () => {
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

    const rule = new MaxDependencyDepthRule(5);
    const result = rule.validate(graph);

    expect(result.passed).toBe(true);
    expect(result.violations).toHaveLength(0);
  });

  it("should fail when depth exceeds limit", () => {
    const graph: DependencyGraph = {
      nodes: [
        { id: "a.ts" },
        { id: "b.ts" },
        { id: "c.ts" },
        { id: "d.ts" },
        { id: "e.ts" },
        { id: "f.ts" },
      ],
      edges: [
        { from: "a.ts", to: "b.ts" },
        { from: "b.ts", to: "c.ts" },
        { from: "c.ts", to: "d.ts" },
        { from: "d.ts", to: "e.ts" },
        { from: "e.ts", to: "f.ts" },
      ],
      cycles: [],
    };

    const rule = new MaxDependencyDepthRule(2);
    const result = rule.validate(graph);

    expect(result.passed).toBe(false);
    expect(result.violations.length).toBeGreaterThan(0);
  });
});