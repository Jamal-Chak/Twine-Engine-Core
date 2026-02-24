import { DependencyGraph } from "../graph/dependencyGraph";
import { Rule, RuleResult, RuleViolation } from "./Rule";

export class NoCircularDependencyRule implements Rule {
  name = "NoCircularDependency";
  severity: "error" = "error";

  validate(graph: DependencyGraph): RuleResult {
    const violations: RuleViolation[] = graph.cycles.flatMap((cycle: string[]) =>
      cycle.map((node: string) => ({
        node,
        reason: `Part of circular dependency: ${cycle.join(" -> ")}`,
        severity: this.severity,
      }))
    );

    return {
      ruleName: this.name,
      passed: violations.length === 0,
      violations,
      severity: this.severity,
    };
  }
}