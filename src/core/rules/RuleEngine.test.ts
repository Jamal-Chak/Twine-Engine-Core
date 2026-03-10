import { RuleEngine } from "./RuleEngine";
import { Rule, RuleResult, RuleSeverity } from "./Rule";
import { TwineConfig } from "../config/TwineConfig";
import { DependencyGraph } from "../graph/dependencyGraph";

class MockRule implements Rule {
  name = "MockRule";
  severity: RuleSeverity = "warning";
  weight: number = 1;
  meta = {
    description: "Mock Rule",
    docsLink: "http://example.com/mock-rule" // Added docsLink
  };

  passed: boolean;

  constructor(passed: boolean = true) {
    this.passed = passed;
  }

  evaluate(graph: DependencyGraph, config: TwineConfig): RuleResult { // Updated signature
    return {
      ruleName: this.name,
      passed: this.passed,
      violations: this.passed
        ? []
        : [
            {
              node: "test.ts",
              reason: "Mock violation",
              severity: config.getCustomSeverity(this.name) || this.severity, // Use custom severity
              problem: "Mock Problem",
              whyItMatters: "Mock Why it matters",
              suggestion: "Mock Suggested Fix",
            },
          ],
      severity: config.getCustomSeverity(this.name) || this.severity, // Use custom severity
      weight: this.weight,
      durationMs: 0,
      meta: this.meta,
    };
  }
}

describe("RuleEngine", () => {
    const graph: DependencyGraph = { nodes: [], edges: [], cycles: [] };
    const mockConfig = new TwineConfig({}); // Mock TwineConfig

    it("should add rules correctly", () => {
        const engine = new RuleEngine();
        engine.addRule(new MockRule(true));
        expect(engine.getRuleCount()).toBe(1);
    });

    it("should execute all rules and return a passed result if all pass", () => {
        const engine = new RuleEngine();
        engine.addRule(new MockRule(true));
        engine.addRule(new MockRule(true));

        const result = engine.execute(graph, ".", mockConfig); // Pass mockConfig
        expect(result.passed).toBe(true);
        expect(result.results).toHaveLength(2);
        expect(result.summary.totalViolations).toBe(0);
    });

    it("should execute all rules and return a failed result if any rule fails", () => {
        const engine = new RuleEngine();
        engine.addRule(new MockRule(true));
        engine.addRule(new MockRule(false));

        const result = engine.execute(graph, ".", mockConfig); // Pass mockConfig
        expect(result.passed).toBe(false);
        expect(result.results).toHaveLength(2);
        expect(result.summary.totalViolations).toBe(1);
        expect(result.summary.failedRules).toEqual(["MockRule"]);
    });

    it("should calculate severity score correctly", () => {
        const engine = new RuleEngine();
        engine.addRule(new MockRule(false)); // 1 warning violation (severity 5)

        const result = engine.execute(graph, ".", mockConfig); // Pass mockConfig
        expect(result.severityScore).toBe(5);
    });
});