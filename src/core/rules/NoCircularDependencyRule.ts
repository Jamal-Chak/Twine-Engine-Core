import { DependencyGraph } from "../graph/dependencyGraph";
import { Rule, RuleResult, RuleViolation } from "./Rule";
import { SuggestionEngine } from "../analysis/SuggestionEngine";
import { TwineConfig } from "../config/TwineConfig";

export class NoCircularDependencyRule implements Rule {
  name = "NoCircularDependency";
  severity: "error" = "error";
  weight = 10;
  meta = {
    description: "Identifies import cycles that can lead to runtime issues and tight coupling.",
    docsLink: "https://github.com/Jamal-Chak/Twine-Engine-Core/blob/main/docs/rules/no-circular.md"
  };

  evaluate(graph: DependencyGraph, config: TwineConfig): RuleResult {
    const customSeverity = config.getCustomSeverity(this.name) || this.severity;
    const violations: RuleViolation[] = graph.cycles.flatMap((cycle: string[]) =>
      cycle.map((node: string) => {
        const reason = `Part of circular dependency: ${cycle.join(" -> ")}`;
        const { problem, whyItMatters, suggestedFix } = SuggestionEngine.getSuggestion(this.name, reason);
        return {
          node,
          reason,
          severity: customSeverity,
          problem,
          whyItMatters,
          suggestion: suggestedFix
        };
      })
    );

    return {
      ruleName: this.name,
      passed: violations.length === 0,
      violations,
      severity: customSeverity,
      weight: this.weight,
      durationMs: 0, // Set by RuleEngine
      meta: this.meta
    };
  }
}