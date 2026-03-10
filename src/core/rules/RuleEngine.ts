import { DependencyGraph } from "../graph/dependencyGraph";
import { Rule, RuleResult } from "./Rule";
import { TwineConfig } from "../config/TwineConfig";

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
  totalDurationMs: number;
}

export class RuleEngine {
  private rules: Rule[] = [];

  addRule(rule: Rule): void {
    this.rules.push(rule);
  }

  addRules(rules: Rule[]): void {
    const uniqueRules = rules.filter(r => !this.rules.find(existing => existing.name === r.name));
    this.rules.push(...uniqueRules);
  }

  getRuleCount(): number {
    return this.rules.length;
  }

  execute(graph: DependencyGraph, projectRoot: string = process.cwd(), config: TwineConfig): RuleEngineResult {
    const tier = require("../auth/LicenseManager").LicenseManager.getTier(projectRoot);
    const start = Date.now();

    if (tier === "FREE" && graph.nodes.length > 50) {
      return {
        passed: false,
        results: [],
        severityScore: 0,
        totalDurationMs: 0,
        summary: {
          totalViolations: 0,
          byRule: {},
          bySeverity: {},
          failedRules: ["QuotaExceeded"],
        },
        quotaExceeded: true,
        message: `🚫 Quota Exceeded: Your current tier (FREE) is limited to 50 files. This project has ${graph.nodes.length} files. Upgrade to PRO to scan larger projects.`
      } as any;
    }

    const results = this.rules.map((rule) => {
      const ruleStart = Date.now();
      const result = rule.evaluate(graph, config);
      const ruleEnd = Date.now();

      return {
        ...result,
        durationMs: ruleEnd - ruleStart,
        meta: rule.meta,
        weight: rule.weight
      };
    });

    const end = Date.now();

    const summary: RuleViolationSummary = {
      totalViolations: 0,
      byRule: {},
      bySeverity: {},
      failedRules: [],
    };

    let severityScore = 0;
    const severityMap = { info: 1, warning: 5, error: 10, critical: 20 };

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
      totalDurationMs: end - start
    };
  }
}