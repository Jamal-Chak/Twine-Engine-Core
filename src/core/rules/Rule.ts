import { DependencyGraph } from "../graph/dependencyGraph";

export type RuleSeverity = "info" | "warning" | "error";

export interface RuleViolation {
  node: string;
  reason: string;
  severity: RuleSeverity;
}

export interface RuleResult {
  ruleName: string;
  passed: boolean;
  violations: RuleViolation[];
  severity: RuleSeverity;
}

export interface Rule {
  name: string;
  severity: RuleSeverity;
  validate(graph: DependencyGraph): RuleResult;
}