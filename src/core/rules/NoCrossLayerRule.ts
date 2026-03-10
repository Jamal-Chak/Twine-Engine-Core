import { DependencyGraph } from "../graph/dependencyGraph";
import { Rule, RuleResult, RuleViolation } from "./Rule";
import { SuggestionEngine } from "../analysis/SuggestionEngine";
import { TwineConfig } from "../config/TwineConfig";
import path from "path";

export class NoCrossLayerRule implements Rule {
    name = "NoCrossLayer";
    severity: "error" = "error";
    weight = 10;
    meta = {
        description: "Enforces strict boundaries between defined project layers.",
        docsLink: "https://github.com/Jamal-Chak/Twine-Engine-Core/blob/main/docs/rules/no-cross-layer.md"
    };

    private layers: { [layerName: string]: string[] };

    constructor(layers: { [layerName: string]: string[] } = {}) {
        this.layers = layers;
    }

    evaluate(graph: DependencyGraph, config: TwineConfig): RuleResult {
    const customSeverity = config.getCustomSeverity(this.name) || this.severity;
    const violations: RuleViolation[] = [];

    // 1. Map files to layers
    const fileToLayer = new Map<string, string>();
    graph.nodes.forEach((node: any) => {
      const layerName = this.getLayerForFile(node.id);
      if (layerName) {
        fileToLayer.set(node.id, layerName);
      }
    });

    // 2. Check edges for cross-layer violations
    graph.edges.forEach(edge => {
      const fromLayer = fileToLayer.get(edge.from);
      const toLayer = fileToLayer.get(edge.to);

      if (fromLayer && toLayer && fromLayer !== toLayer) {
        const allowedDependencies = this.layers[fromLayer] || [];
        if (!allowedDependencies.includes(toLayer)) {
          const reason = `Illegal dependency from layer '${fromLayer}' to layer '${toLayer}'. Allowed: [${allowedDependencies.join(", ")}]`;
          const { problem, whyItMatters, suggestedFix } = SuggestionEngine.getSuggestion(this.name, reason);
        violations.push({
          node: edge.from,
          reason,
          severity: customSeverity,
          problem,
          whyItMatters,
          suggestion: suggestedFix
          });
        }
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

    private getLayerForFile(filePath: string): string | null {
        const segments = filePath.split(/[\\/]/);
        // Search from the end to find the most specific layer (e.g. src/core/graph/ -> core)
        for (let i = segments.length - 1; i >= 0; i--) {
            const segment = segments[i];
            if (this.layers[segment]) {
                return segment;
            }
        }
        return null;
    }
}
