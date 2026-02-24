import { NoCircularDependencyRule } from "./NoCircularDependencyRule";
import { DependencyGraph } from "../graph/dependencyGraph";

describe("NoCircularDependencyRule", () => {
  it("should pass when there are no cycles", () => {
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

    const rule = new NoCircularDependencyRule();
    const result = rule.validate(graph);

    expect(result.passed).toBe(true);
    expect(result.violations).toHaveLength(0);
  });

  it("should fail when there are cycles", () => {
    const graph: DependencyGraph = {
      nodes: [
        { id: "a.ts" },
        { id: "b.ts" },
        { id: "c.ts" },
      ],
      edges: [
        { from: "a.ts", to: "b.ts" },
        { from: "b.ts", to: "c.ts" },
        { from: "c.ts", to: "a.ts" },
      ],
      cycles: [["a.ts", "b.ts", "c.ts"]],
    };

    const rule = new NoCircularDependencyRule();
    const result = rule.validate(graph);

    expect(result.passed).toBe(false);
    expect(result.violations).toHaveLength(3);
    expect(result.ruleName).toBe("NoCircularDependency");
  });
});