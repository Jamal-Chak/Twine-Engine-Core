import { RuleEngineResult } from "../core/rules/RuleEngine";

export type OutputFormat = "table" | "json" | "sarif" | "markdown";

export class OutputFormatter {
    static format(result: RuleEngineResult, format: OutputFormat): string {
        switch (format) {
            case "json":
                return JSON.stringify(result, null, 2);
            case "sarif":
                return this.toSarif(result);
            case "markdown":
                return this.toMarkdown(result);
            case "table":
            default:
                return this.toTable(result);
        }
    }

    private static toTable(result: RuleEngineResult): string {
        let output = `📊 TwineEngine Results\n`;
        output += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;

        result.results.forEach((r) => {
            const status = r.passed ? "✅ PASS" : "❌ FAIL";
            output += `${status} | ${r.ruleName.padEnd(20)} | ${r.violations.length} violations | ${r.durationMs}ms\n`;

            if (!r.passed) {
                r.violations.slice(0, 5).forEach((v) => {
                    output += `   └─ ${v.node}: ${v.reason}\n`;
                    if (v.suggestion) {
                        output += `      💡 Suggestion: ${v.suggestion}\n`;
                    }
                });
                if (r.violations.length > 5) {
                    output += `   └─ ... and ${r.violations.length - 5} more\n`;
                }
            }
        });

        output += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
        output += `📈 Summary:\n`;
        output += `  Status:           ${result.passed ? "✅ PASSED" : "❌ FAILED"}\n`;
        output += `  Total Violations: ${result.summary.totalViolations}\n`;
        output += `  Severity Score:   ${result.severityScore}\n`;
        output += `  Execution Time:   ${result.totalDurationMs}ms\n`;

        return output;
    }

    private static toSarif(result: RuleEngineResult): any {
        return JSON.stringify({
            $schema: "https://schemastore.azurewebsites.net/schemas/json/sarif-2.1.0-rtm.5.json",
            version: "2.1.0",
            runs: [
                {
                    tool: {
                        driver: {
                            name: "TwineEngine",
                            version: "1.0.0",
                            rules: result.results.map((r) => ({
                                id: r.ruleName,
                                shortDescription: { text: r.meta.description },
                                helpUri: r.meta.docsLink,
                            })),
                        },
                    },
                    results: result.results.flatMap((r) =>
                        r.violations.map((v) => ({
                            ruleId: r.ruleName,
                            level: this.mapSeverity(v.severity),
                            message: { text: v.reason },
                            locations: [
                                {
                                    physicalLocation: {
                                        artifactLocation: { uri: v.node },
                                    },
                                },
                            ],
                        }))
                    ),
                },
            ],
        }, null, 2);
    }

    private static toMarkdown(result: RuleEngineResult): string {
        let output = `## 🧵 TwineEngine Architecture Report\n\n`;

        output += `**Status:** ${result.passed ? "✅ PASSED" : "❌ FAILED"}\n`;
        output += `**Total Violations:** ${result.summary.totalViolations}\n`;
        output += `**Severity Score:** ${result.severityScore}\n`;
        output += `**Execution Time:** ${result.totalDurationMs}ms\n\n`;

        output += `### Rule Summary\n\n`;
        output += `| Status | Rule | Violations | Time |\n`;
        output += `|---|---|---|---|\n`;

        result.results.forEach((r) => {
            const status = r.passed ? "✅" : "❌";
            output += `| ${status} | \`${r.ruleName}\` | ${r.violations.length} | ${r.durationMs}ms |\n`;
        });

        if (!result.passed) {
            output += `\n### 🚩 Violations Detail\n\n`;

            result.results.filter(r => r.violations.length > 0).forEach((r) => {
                output += `<details>\n<summary><b>${r.ruleName} (${r.violations.length} violations)</b></summary>\n\n`;

                r.violations.forEach((v) => {
                    output += `- 📄 \`${v.node}\`: ${v.reason}\n`;
                    if (v.suggestion) {
                        output += `  - 💡 **Suggestion:** ${v.suggestion}\n`;
                    }
                });

                output += `\n</details>\n`;
            });
        }

        return output;
    }

    private static mapSeverity(severity: string): string {
        switch (severity) {
            case "error": return "error";
            case "warning": return "warning";
            case "info": return "note";
            default: return "warning";
        }
    }
}
