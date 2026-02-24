import { DependencyGraph } from "../graph/dependencyGraph";
import { Rule, RuleResult, RuleViolation } from "./Rule";

export class NoOrphanFilesRule implements Rule {
  name = "NoOrphanFiles";
  severity: "warning" = "warning";

  validate(graph: DependencyGraph): RuleResult {
    const filesWithInbound = new Set<string>();
    graph.edges.forEach(({ to }: { to: string }) => filesWithInbound.add(to));

    const violations: RuleViolation[] = graph.nodes
      .filter((node) => !filesWithInbound.has(node.id))
      .map((node) => ({
        node: node.id,
        reason: "File has no inbound dependencies (orphaned)",
        severity: this.severity,
      }));

    return {
      ruleName: this.name,
      passed: violations.length === 0,
      violations,
      severity: this.severity,
    };
  }
}