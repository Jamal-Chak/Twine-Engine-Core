import { NoCrossLayerRule } from "./NoCrossLayerRule";
import { DependencyGraph } from "../graph/dependencyGraph";
import { TwineConfig } from "../config/TwineConfig";

describe("NoCrossLayerRule", () => {
    const layers = {
        "core": [],
        "api": ["core"]
    };

    const mockConfig = new TwineConfig({
        layers: layers,
        customSeverity: {
            "NoCrossLayer": "error",
        },
    });

    const rule = new NoCrossLayerRule(layers);

    test("should pass for valid dependencies", () => {
        const graph: DependencyGraph = {
            nodes: [
                { id: "C:\\src\\core\\logic.ts" },
                { id: "C:\\src\\api\\endpoint.ts" }
            ],
            edges: [
                { from: "C:\\src\\api\\endpoint.ts", to: "C:\\src\\core\\logic.ts" }
            ],
            cycles: []
        };

        const result = rule.evaluate(graph, mockConfig);
        expect(result.passed).toBe(true);
    });

    test("should fail for illegal dependencies", () => {
        const graph: DependencyGraph = {
            nodes: [
                { id: "C:\\src\\core\\logic.ts" },
                { id: "C:\\src\\api\\endpoint.ts" }
            ],
            edges: [
                { from: "C:\\src\\core\\logic.ts", to: "C:\\src\\api\\endpoint.ts" }
            ],
            cycles: []
        };

        const result = rule.evaluate(graph, mockConfig);
        expect(result.passed).toBe(false);
        expect(result.violations[0].reason).toContain("Illegal dependency from layer 'core' to layer 'api'");
    });
});
