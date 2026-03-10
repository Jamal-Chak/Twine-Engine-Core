import { DependencyGraph } from "../graph/dependencyGraph";
import { Rule, RuleResult, RuleViolation } from "./Rule";
import { SuggestionEngine } from "../analysis/SuggestionEngine";
import { TwineConfig } from "../config/TwineConfig";

export class NoOrphanFilesRule implements Rule {
  name = "NoOrphanFiles";
  severity: "warning" = "warning";
  weight = 5;

  meta = {
    description: "Detects files that are not imported by any other file in the project.",
    docsLink: "https://github.com/Jamal-Chak/Twine-Engine-Core/blob/main/docs/rules/no-orphans.md"
  };

  evaluate(graph: DependencyGraph, config: TwineConfig): RuleResult {
    const customSeverity = config.getCustomSeverity(this.name) || this.severity;
    const filesWithInbound = new Set<string>();
    graph.edges.forEach(({ to }: { to: string }) => filesWithInbound.add(to));

    const ignoredPatterns = [
      /\.test\.ts$/,
      /\.config\.js$/,
      /\.config\.json$/,
      /node_modules/,
      /experimental/,
      /twine_rules[\\/]/, // Plugin rules are intentionally standalone
      /\.md$/,
      /package\.json$/,
      /tsconfig\.json$/,
      /[\\/]index\.ts$/, // Entry points are often index.ts
    ];

    const violations: RuleViolation[] = graph.nodes
      .filter((node: any) => {
        const isIgnored = ignoredPatterns.some(pattern => pattern.test(node.id));
        return !isIgnored && !filesWithInbound.has(node.id);
      })
      .map((node: any) => {
        const reason = "File has no inbound dependencies (orphaned)";
        const { problem, whyItMatters, suggestedFix } = SuggestionEngine.getSuggestion(this.name, reason);
        return {
          node: node.id,
          reason,
          severity: customSeverity,
          problem,
          whyItMatters,
          suggestion: suggestedFix
        };
      });

    return {
      ruleName: this.name,
      passed: violations.length === 0,
      violations,
      severity: customSeverity,
      weight: this.weight,
      durationMs: 0,
      meta: this.meta
    };
  }
}