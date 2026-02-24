import { DependencyGraph } from "../graph/dependencyGraph";
import { Rule, RuleResult, RuleViolation } from "./Rule";

export class MaxDependencyDepthRule implements Rule {
  name = "MaxDependencyDepth";
  severity: "warning" = "warning";
  maxDepth: number;

  constructor(maxDepth: number = 5) {
    this.maxDepth = maxDepth;
  }

  validate(graph: DependencyGraph): RuleResult {
    const violations: RuleViolation[] = [];
    const adjacencyMap = new Map<string, string[]>();

    graph.nodes.forEach((node) => adjacencyMap.set(node.id, []));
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

    graph.nodes.forEach((node) => {
      const depth = calculateDepth(node.id);
      if (depth > this.maxDepth) {
        violations.push({
          node: node.id,
          reason: `Dependency depth ${depth} exceeds max ${this.maxDepth}`,
          severity: this.severity,
        });
      }
    });

    return {
      ruleName: this.name,
      passed: violations.length === 0,
      violations,
      severity: this.severity,
    };
  }
}