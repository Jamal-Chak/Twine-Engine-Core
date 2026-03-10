import { HistoryManager, HistoricalEntry } from "./HistoryManager";
import fs from "fs";
import path from "path";
import os from "os";

describe("HistoryManager", () => {
    let historyManager: HistoryManager;
    let tempDir: string;

    beforeEach(() => {
        tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "twine-test-history-"));
        historyManager = new HistoryManager(tempDir);
        // Overwrite historyDir to point directly to tempDir for testing
        (historyManager as any).historyDir = tempDir;
    });

    afterEach(() => {
        fs.rmSync(tempDir, { recursive: true, force: true });
    });

    test("calculateDelta calculates the correct score and violation deltas", () => {
        const current: HistoricalEntry = {
            timestamp: "2023-01-02",
            score: 85,
            violationCount: 5,
            data: {
                results: [
                    {
                        ruleName: "NoCircularDependency",
                        passed: false,
                        violations: [
                            { node: "a.ts", reason: "Part of circular dependency: a.ts -> b.ts -> a.ts", severity: "error" },
                        ],
                        severity: "error",
                        weight: 1,
                        durationMs: 10,
                        meta: { description: "Circular Dependency", docsLink: "" }
                    }
                ],
                passed: false,
                severityScore: 10,
                totalDurationMs: 10,
                summary: {
                    totalViolations: 5,
                    byRule: {},
                    bySeverity: {},
                    failedRules: []
                },
                scoring: { score: 85, grade: "B", breakdown: { criticalViolations: 1, warningViolations: 0, infoViolations: 0 } },
                graph: { nodes: [], edges: [], cycles: [["a.ts", "b.ts", "a.ts"]] }
            }
        };
        const previous: HistoricalEntry = {
            timestamp: "2023-01-01",
            score: 75,
            violationCount: 10,
            data: {
                results: [],
                passed: true,
                severityScore: 0,
                totalDurationMs: 0,
                summary: {
                    totalViolations: 10,
                    byRule: {},
                    bySeverity: {},
                    failedRules: []
                },
                scoring: { score: 75, grade: "C", breakdown: { criticalViolations: 0, warningViolations: 0, infoViolations: 0 } },
                graph: { nodes: [], edges: [], cycles: [] }
            }
        };

        const delta = historyManager.calculateDelta(current, previous);

        expect(delta.scoreDelta).toBe(10); // 85 - 75
        expect(delta.violationDelta).toBe(-5); // 5 - 10
        expect(delta.newCyclesIntroduced.map(cycle => cycle.sort())).toEqual([["a.ts", "b.ts", "a.ts"].sort()]);
    });

    test("getPreviousResult returns the second most recent history entry", () => {
        // Mock getHistory
        const entries: HistoricalEntry[] = [
            { timestamp: "2023-01-03", score: 90, violationCount: 2, data: {} as any },
            { timestamp: "2023-01-02", score: 85, violationCount: 5, data: {} as any },
            { timestamp: "2023-01-01", score: 75, violationCount: 10, data: {} as any },
        ];

        jest.spyOn(historyManager, "getHistory").mockReturnValue(entries);

        const previous = historyManager.getPreviousResult();
        expect(previous).toBeDefined();
        expect(previous!.score).toBe(85);
        expect(previous!.violationCount).toBe(5);
    });

    test("getPreviousResult returns null if less than 2 entries", () => {
        jest.spyOn(historyManager, "getHistory").mockReturnValue([
            { timestamp: "2023-01-03", score: 90, violationCount: 2, data: {} as any }
        ]);

        const previous = historyManager.getPreviousResult();
        expect(previous).toBeNull();
    });
});
