import fs from "fs";
import path from "path";
import { RuleEngineResult } from "../rules/RuleEngine";
import { ScoringResult } from "../analysis/ScoringEngine";
import { DependencyGraph } from "../graph/dependencyGraph"; // Added import

export interface HistoricalEntry {
    timestamp: string;
    score: number;
    violationCount: number;
    data: RuleEngineResult & { scoring: ScoringResult; graph: DependencyGraph }; // Added graph
}

export interface HistoryDelta {
    scoreDelta: number;
    violationDelta: number;
    newCyclesIntroduced: string[][];
}

export class HistoryManager {
    private historyDir: string;

    constructor(projectRoot: string) {
        this.historyDir = path.join(projectRoot, ".twineengine", "history");
        this.ensureDirectory();
    }

    private ensureDirectory() {
        if (!fs.existsSync(this.historyDir)) {
            fs.mkdirSync(this.historyDir, { recursive: true });
        }
    }

    saveResult(result: RuleEngineResult, scoring: ScoringResult, graph: DependencyGraph) { // Added graph parameter
        const entry: HistoricalEntry = {
            timestamp: new Date().toISOString(),
            score: scoring.score,
            violationCount: result.summary.totalViolations,
            data: { ...result, scoring, graph } // Storing graph with cycles
        };

        const fileName = `scan_${Date.now()}.json`;
        fs.writeFileSync(
            path.join(this.historyDir, fileName),
            JSON.stringify(entry, null, 2)
        );

        // Also update a 'latest.json' for quick access
        fs.writeFileSync(
            path.join(this.historyDir, "latest.json"),
            JSON.stringify(entry, null, 2)
        );
    }

    getHistory(limit: number = 50): HistoricalEntry[] {
        if (!fs.existsSync(this.historyDir)) return [];

        const files = fs.readdirSync(this.historyDir)
            .filter(f => f.startsWith("scan_") && f.endsWith(".json"))
            .sort((a, b) => b.localeCompare(a)) // Sort by filename (timestamp-based) descending
            .slice(0, limit);

        const history: HistoricalEntry[] = [];
        for (const f of files) {
            try {
                const content = fs.readFileSync(path.join(this.historyDir, f), "utf-8");
                if (content.trim()) {
                    history.push(JSON.parse(content));
                }
            } catch (e) {
                console.error(`Failed to parse history file ${f}:`, e);
            }
        }
        return history;
    }

    getPreviousResult(): HistoricalEntry | null {
        const history = this.getHistory();
        if (history.length < 2) return null;
        return history[1];
    }

    calculateDelta(current: HistoricalEntry, previous: HistoricalEntry): HistoryDelta { // Updated return type
        const currentCycles = this.getCircularDependencies(current);
        const previousCycles = this.getCircularDependencies(previous);
        const newCyclesIntroduced = this.findNewCycles(currentCycles, previousCycles);

        return {
            scoreDelta: current.score - previous.score,
            violationDelta: current.violationCount - previous.violationCount,
            newCyclesIntroduced: newCyclesIntroduced
        };
    }

    getLatestDelta(): HistoryDelta | null { // Updated return type
        const history = this.getHistory();
        if (history.length < 2) return null;

        return this.calculateDelta(history[0], history[1]);
    }

    private getCircularDependencies(entry: HistoricalEntry): string[][] {
        const circularDependencyRuleResult = entry.data.results.find(
            (result) => result.ruleName === "NoCircularDependency"
        );
        if (!circularDependencyRuleResult) {
            return [];
        }

        // Extract cycles from the violations. Each violation for NoCircularDependency
        // contains the full cycle in its 'reason' field.
        const cycles: string[][] = [];
        const uniqueCycleStrings = new Set<string>();

        circularDependencyRuleResult.violations.forEach(violation => {
            const cycleString = violation.reason.replace("Part of circular dependency: ", "");
            if (!uniqueCycleStrings.has(cycleString)) {
                uniqueCycleStrings.add(cycleString);
                cycles.push(cycleString.split(" -> "));
            }
        });
        return cycles;
    }

    private findNewCycles(currentCycles: string[][], previousCycles: string[][]): string[][] {
        const newCycles: string[][] = [];
        const previousCycleStrings = new Set(previousCycles.map(cycle => cycle.sort().join(" -> ")));

        currentCycles.forEach(currentCycle => {
            const sortedCurrentCycleString = currentCycle.sort().join(" -> ");
            if (!previousCycleStrings.has(sortedCurrentCycleString)) {
                newCycles.push(currentCycle);
            }
        });
        return newCycles;
    }
}
