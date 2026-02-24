import { DependencyGraph } from "../graph/dependencyGraph";
import { Rule, RuleResult } from "./Rule";

export interface RuleViolationSummary {
  totalViolations: number;
  byRule: { [key: string]: number };
  bySeverity: { [key: string]: number };
  failedRules: string[];
}

export interface RuleEngineResult {
  passed: boolean;
  results: RuleResult[];
  summary: RuleViolationSummary;
  severityScore: number;
}

export class RuleEngine {
  private rules: Rule[] = [];

  addRule(rule: Rule): void {
    this.rules.push(rule);
  }

  addRules(rules: Rule[]): void {
    this.rules.push(...rules);
  }

  execute(graph: DependencyGraph): RuleEngineResult {
    const results = this.rules.map((rule) => rule.validate(graph));

    const summary: RuleViolationSummary = {
      totalViolations: 0,
      byRule: {},
      bySeverity: {},
      failedRules: [],
    };

    let severityScore = 0;
    const severityMap = { info: 1, warning: 5, error: 10 };

    results.forEach((result) => {
      if (!result.passed) {
        summary.failedRules.push(result.ruleName);
      }

      summary.byRule[result.ruleName] = result.violations.length;
      summary.totalViolations += result.violations.length;

      result.violations.forEach((violation) => {
        severityScore += severityMap[violation.severity];
        summary.bySeverity[violation.severity] =
          (summary.bySeverity[violation.severity] || 0) + 1;
      });
    });

    return {
      passed: summary.failedRules.length === 0,
      results,
      summary,
      severityScore,
    };
  }
}