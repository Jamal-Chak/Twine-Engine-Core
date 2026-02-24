import { RuleEngine } from "./RuleEngine";
import { Rule, RuleResult } from "./Rule";
import { DependencyGraph } from "../graph/dependencyGraph";

class MockRule implements Rule {
  name = "MockRule";
  severity: "warning" = "warning";
  passed: boolean;

  constructor(passed: boolean = true) {
    this.passed = passed;
  }

  validate(graph: DependencyGraph): RuleResult {
    return {
      ruleName: this.name,
      passed: this.passed,
      violations: this.passed
        ? []
        : [
            {
              node: "test.ts",
              reason: "Mock violation",
              severity: this.severity,
            },
          ],
      severity: this.severity,
    };
  }
}

describe("RuleEngine", () => {
  it("should execute all rules", () => {
    const engine = new RuleEngine();
    engine.addRule(new MockRule(true));
    engine.addRule(new MockRule(true));

    const graph: DependencyGraph = {
      nodes: [{ id: "a.ts" }],
      edges: [],
      cycles: [],
    };

    const result = engine.execute(graph);

    expect(result.results).toHaveLength(2);
    expect(result.passed).toBe(true);
  });

  it("should aggregate violations from all rules", () => {
    const engine = new RuleEngine();
    engine.addRule(new MockRule(false));
    engine.addRule(new MockRule(false));

    const graph: DependencyGraph = {
      nodes: [{ id: "a.ts" }],
      edges: [],
      cycles: [],
    };

    const result = engine.execute(graph);

    expect(result.summary.totalViolations).toBe(2);
    expect(result.passed).toBe(false);
  });

  it("should calculate severity score", () => {
    const engine = new RuleEngine();
    engine.addRule(new MockRule(false));

    const graph: DependencyGraph = {
      nodes: [{ id: "a.ts" }],
      edges: [],
      cycles: [],
    };

    const result = engine.execute(graph);

    expect(result.severityScore).toBeGreaterThan(0);
  });
});