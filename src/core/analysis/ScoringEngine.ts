import { RuleEngineResult } from "../rules/RuleEngine";
import { TwineConfig } from "../config/TwineConfig"; // Added import

export interface ScoringResult {
    score: number;
    grade: "A" | "B" | "C" | "D" | "F";
    breakdown: {
        criticalViolations: number;
        warningViolations: number;
        infoViolations: number;
    };
}

export class ScoringEngine {
    private static defaultRulePenaltyFactors: { [key: string]: number } = {
        NoCircularDependency: 2, // Example: Circular dependencies are more severe
        NoCrossLayer: 1.5,       // Example: Cross-layer violations are moderately severe
        // Add other rule names and their factors as needed
    };

    static calculateScore(engineResult: RuleEngineResult, config: TwineConfig): ScoringResult { // Added config parameter
        const MAX_SCORE = 100;
        let penalty = 0;

        const breakdown = {
            criticalViolations: 0,
            warningViolations: 0,
            infoViolations: 0,
        };

        engineResult.results.forEach(result => {
            const customWeight = config.getRuleWeight(result.ruleName);
            const penaltyFactor = customWeight !== undefined ? customWeight : ScoringEngine.defaultRulePenaltyFactors[result.ruleName] || 1; // Use custom weight if available, else default
            const rulePenalty = result.violations.length * result.weight * penaltyFactor;

            result.violations.forEach(violation => {
                if (violation.severity === "error") breakdown.criticalViolations++;
                else if (violation.severity === "warning") breakdown.warningViolations++;
                else breakdown.infoViolations++;
            });

            penalty += rulePenalty;
        });

        const score = Math.max(0, MAX_SCORE - penalty);

        return {
            score,
            grade: this.getGrade(score),
            breakdown
        };
    }

    private static getGrade(score: number): "A" | "B" | "C" | "D" | "F" {
        if (score >= 90) return "A";
        if (score >= 75) return "B";
        if (score >= 60) return "C";
        if (score >= 40) return "D";
        return "F";
    }
}
