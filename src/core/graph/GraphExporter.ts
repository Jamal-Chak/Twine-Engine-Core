import { DependencyGraph } from "./dependencyGraph";
import path from "path";

export class GraphExporter {
    static export(graph: DependencyGraph, format: "json" | "dot"): string {
        switch (format) {
            case "json":
                return JSON.stringify(graph, null, 2);
            case "dot":
                return this.toDot(graph);
            default:
                throw new Error(`Unsupported export format: ${format}`);
        }
    }

    private static toDot(graph: DependencyGraph): string {
        let dot = "digraph DependencyGraph {\n";
        dot += '  rankdir="LR";\n';
        dot += '  node [shape="box", style="rounded,filled", fillcolor="#f0f0f0", fontname="Arial"];\n';
        dot += '  edge [color="#888888"];\n\n';

        // Group nodes by directory (subgraphs) for better layout
        const layers = new Map<string, string[]>();
        graph.nodes.forEach(node => {
            const dir = path.dirname(node.id);
            const layer = path.basename(dir);
            if (!layers.has(layer)) layers.set(layer, []);
            layers.get(layer)!.push(node.id);
        });

        layers.forEach((nodes, layerName) => {
            dot += `  subgraph cluster_${layerName} {\n`;
            dot += `    label = "${layerName}";\n`;
            dot += '    style = "dotted";\n';
            nodes.forEach(nodeId => {
                const label = path.basename(nodeId);
                dot += `    "${nodeId}" [label="${label}"];\n`;
            });
            dot += "  }\n";
        });

        graph.edges.forEach(edge => {
            dot += `  "${edge.from}" -> "${edge.to}";\n`;
        });

        dot += "}\n";
        return dot;
    }
}
