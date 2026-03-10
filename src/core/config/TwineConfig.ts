import fs from "fs";
import path from "path";

export interface TwineConfigFile {
  layers?: {
    [layerName: string]: string[];
  };
  rules?: {
    noCircular?: boolean;
    noOrphans?: boolean;
    maxDepth?: number;
  };
  severity?: {
    error?: string[];
    warning?: string[];
    info?: string[];
  };
  ruleWeights?: {
    [ruleName: string]: number;
  };
  customSeverity?: {
    [ruleName: string]: "error" | "warning" | "info" | "critical";
  };
  thresholds?: {
    minScore?: number;
    failOnCritical?: boolean;
    failOnError?: boolean;
    failOnWarning?: boolean;
  };
}

export class TwineConfig {
  private config: TwineConfigFile;

  constructor(configPathOrObject?: string | TwineConfigFile) {
    if (typeof configPathOrObject === "string" || configPathOrObject === undefined) {
      const searchPath = configPathOrObject || path.join(process.cwd(), "twine.config.json");

      if (fs.existsSync(searchPath)) {
        const raw = fs.readFileSync(searchPath, "utf-8");
        this.config = JSON.parse(raw);
      } else {
        this.config = this.getDefaults();
      }
    } else {
      this.config = configPathOrObject;
    }

    this.validate();
  }

  private getDefaults(): TwineConfigFile {
    return {
      rules: {
        noCircular: true,
        noOrphans: true,
        maxDepth: 5,
      },
      layers: {},
    };
  }

  private validate(): void {
    if (!this.config.rules) this.config.rules = {};
    if (!this.config.layers) this.config.layers = {};
  }

  getRules(): TwineConfigFile["rules"] {
    return this.config.rules || {};
  }

  getLayers(): TwineConfigFile["layers"] {
    return this.config.layers || {};
  }

  getMaxDepth(): number {
    return this.config.rules?.maxDepth || 5;
  }

  isRuleEnabled(ruleName: string): boolean {
    const rules = (this.config.rules as any) || {};
    return rules[ruleName] !== false;
  }

  getRuleWeight(ruleName: string): number | undefined {
    return this.config.ruleWeights?.[ruleName];
  }

  getCustomSeverity(ruleName: string): "error" | "warning" | "info" | "critical" | undefined {
    return this.config.customSeverity?.[ruleName];
  }

  getThresholds() {
    return this.config.thresholds || {};
  }

  private camelToSnake(str: string): string {
    return str.replace(/([A-Z])/g, (letter) => `_${letter.toLowerCase()}`);
  }
}