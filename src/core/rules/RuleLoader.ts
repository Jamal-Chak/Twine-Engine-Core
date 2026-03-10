import fs from "fs";
import path from "path";
import { Rule } from "./Rule";

import { LicenseManager } from "../auth/LicenseManager"; // Added import

export class RuleLoader {
    static loadPlugins(projectRoot: string, silent: boolean = false): Rule[] {
        if (!LicenseManager.isPro(projectRoot)) {
            if (!silent) {
                console.log("💡 Plugin rules are a Pro feature. Upgrade to TwineEngine Pro to load custom rules.");
            }
            return [];
        }

        const pluginsDir = path.join(projectRoot, "twine_rules");
        const rules: Rule[] = [];

        if (!fs.existsSync(pluginsDir)) {
            return rules;
        }

        const files = fs.readdirSync(pluginsDir)
            .filter(f => (f.endsWith(".ts") || f.endsWith(".js")) && !f.endsWith(".test.ts"));

        files.forEach(file => {
            try {
                const fullPath = path.join(pluginsDir, file);
                // In a real CLI environment, we'd need to handle ESM vs CJS and TS compilation
                // For this implementation, we'll assume they are loaded via ts-node or are pre-compiled js
                const module = require(fullPath);
                const RuleClass = module.default || module;

                if (typeof RuleClass === "function") {
                    const instance = new RuleClass();
                    if (this.isRule(instance)) {
                        rules.push(instance);
                        if (!silent) {
                            console.log(`🔌 Loaded plugin rule: ${instance.name}`);
                        }
                    }
                }
            } catch (e) {
                console.error(`❌ Failed to load plugin from ${file}:`, e);
            }
        });

        return rules;
    }

    private static isRule(obj: any): obj is Rule {
        return (
            obj &&
            typeof obj.name === "string" &&
            typeof obj.evaluate === "function" &&
            typeof obj.weight === "number" &&
            (obj.severity === "error" || obj.severity === "warning" || obj.severity === "info")
        );
    }
}
