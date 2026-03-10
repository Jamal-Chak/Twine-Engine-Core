import { NoCircularDependencyRule } from "./NoCircularDependencyRule";
import { DependencyGraph } from "../graph/dependencyGraph";
import { TwineConfig } from "../config/TwineConfig";

describe("NoCircularDependencyRule", () => {
  const mockConfig = new TwineConfig({
    customSeverity: {
      "NoCircularDependency": "error",
    },
  });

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
    const result = rule.evaluate(graph, mockConfig);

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
    const result = rule.evaluate(graph, mockConfig);

    expect(result.passed).toBe(false);
    expect(result.violations).toHaveLength(3);
    expect(result.ruleName).toBe("NoCircularDependency");
  });
});