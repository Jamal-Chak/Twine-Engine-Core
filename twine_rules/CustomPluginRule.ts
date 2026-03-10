import { Rule, RuleResult } from "../src/core/rules/Rule";

export default class CustomPluginRule implements Rule {
    name = "CustomPluginRule";
    severity: "info" = "info";
    weight: number = 0;
    meta = {
        description: "A custom plugin rule example",
        docsLink: ""
    };

    evaluate(graph: any, config: any): RuleResult {
        return {
            ruleName: this.name,
            passed: true,
            violations: [],
            severity: this.severity,
            weight: this.weight,
            durationMs: 0,
            meta: this.meta
        };
    }
}
