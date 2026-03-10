import { DependencyGraph } from "../graph/dependencyGraph";
import { TwineConfig } from "../config/TwineConfig"; // Added import

export type RuleSeverity = "error" | "warning" | "info" | "critical";

export interface RuleViolation {
  node: string;
  reason: string;
  severity: RuleSeverity;
  problem?: string;
  whyItMatters?: string;
  suggestion?: string;
}

export interface RuleResult {
  ruleName: string;
  passed: boolean;
  violations: RuleViolation[];
  severity: RuleSeverity;
  weight: number;
  durationMs: number;
  meta: {
    description: string;
    docsLink: string;
  };
}

export interface Rule {
  name: string;
  severity: RuleSeverity;
  weight: number;
  meta: {
    description: string;
    docsLink: string;
  };
  evaluate(graph: DependencyGraph, config: TwineConfig): RuleResult; // Added config parameter
}