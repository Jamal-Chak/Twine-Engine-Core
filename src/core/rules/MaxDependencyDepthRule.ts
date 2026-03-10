import { DependencyGraph } from "../graph/dependencyGraph";
import { Rule, RuleResult, RuleViolation } from "./Rule";
import { SuggestionEngine } from "../analysis/SuggestionEngine";
import { TwineConfig } from "../config/TwineConfig";

export class MaxDependencyDepthRule implements Rule {
  name = "MaxDependencyDepth";
  severity: "warning" = "warning";
  weight = 5;
  maxDepth: number;

  constructor(maxDepth: number = 5) {
    this.maxDepth = maxDepth;
  }

  meta = {
    description: "Limits how deep a dependency chain can go to promote modularity.",
    docsLink: "https://github.com/Jamal-Chak/Twine-Engine-Core/blob/main/docs/rules/max-depth.md"
  };

  evaluate(graph: DependencyGraph, config: TwineConfig): RuleResult {
    const customSeverity = config.getCustomSeverity(this.name) || this.severity;
    const violations: RuleViolation[] = [];
    const adjacencyMap = new Map<string, string[]>();

    graph.nodes.forEach((node: any) => adjacencyMap.set(node.id, []));
    graph.edges.forEach(({ from, to }: { from: string; to: string }) => {
      adjacencyMap.get(from)?.push(to);
    });

    const depths = new Map<string, number>();

    const calculateDepth = (node: string, visited = new Set<string>()): number => {
      if (depths.has(node)) return depths.get(node)!;
      if (visited.has(node)) return 0;

      visited.add(node);
      const deps = adjacencyMap.get(node) || [];

      if (deps.length === 0) {
        depths.set(node, 0);
        return 0;
      }

      const maxChildDepth = Math.max(
        ...deps.map((dep) => calculateDepth(dep, new Set(visited)))
      );
      const depth = maxChildDepth + 1;
      depths.set(node, depth);
      return depth;
    };

    graph.nodes.forEach((node: any) => {
      const depth = calculateDepth(node.id);
      if (depth > this.maxDepth) {
        const reason = `Dependency depth ${depth} exceeds max ${this.maxDepth}`;
        const { problem, whyItMatters, suggestedFix } = SuggestionEngine.getSuggestion(this.name, reason);
        violations.push({
          node: node.id,
          reason,
          severity: customSeverity,
          problem,
          whyItMatters,
          suggestion: suggestedFix
        });
      }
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