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
}

export class TwineConfig {
  private config: TwineConfigFile;

  constructor(configPath?: string) {
    const searchPath = configPath || path.join(process.cwd(), "twine.config.json");

    if (fs.existsSync(searchPath)) {
      const raw = fs.readFileSync(searchPath, "utf-8");
      this.config = JSON.parse(raw);
    } else {
      this.config = this.getDefaults();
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
    const rules = this.config.rules || {};
    const key = this.camelToSnake(ruleName);
    return rules[key as keyof typeof rules] !== false;
  }

  private camelToSnake(str: string): string {
    return str.replace(/([A-Z])/g, (letter) => `_${letter.toLowerCase()}`);
  }
}