import { LicenseManager } from "../auth/LicenseManager";

export interface StructuredSuggestion {
    problem: string;
    whyItMatters: string;
    suggestedFix: string;
}

export class SuggestionEngine {
    static getSuggestion(ruleName: string, reason: string, projectRoot: string = process.cwd()): StructuredSuggestion {
        const tier = LicenseManager.getTier(projectRoot);

        if (tier === "FREE") {
            return {
                problem: reason,
                whyItMatters: "Architecture violations can lead to maintainability issues, increased coupling, and slower development.",
                suggestedFix: "Upgrade to TwineEngine Pro to unlock actionable refactoring advice for this violation."
            };
        }

        switch (ruleName) {
            case "NoCircularDependency":
                return {
                    problem: `Circular dependency detected: ${reason}`,
                    whyItMatters: "Circular dependencies create tight coupling between modules, making them harder to test, refactor, and reuse. They can also lead to runtime issues and make the codebase difficult to understand.",
                    suggestedFix: "Analyze the import chain and extract shared interfaces or logic into a separate, lower-level module to break the cycle. Consider using dependency inversion principles."
                };
            case "NoOrphanFiles":
                return {
                    problem: `Orphaned file detected: ${reason}`,
                    whyItMatters: "Orphaned files are not imported by any other file in the project, indicating dead code or an incomplete module. This can lead to code bloat and confusion.",
                    suggestedFix: "If this file is intended as an entry point or is dynamically loaded, add it to the 'ignored' list in your TwineEngine configuration. Otherwise, determine if it's dead code that can be removed or if it should be imported by another module."
                };
            case "MaxDependencyDepth":
                return {
                    problem: `Excessive dependency depth detected: ${reason}`,
                    whyItMatters: "Deep dependency chains increase the cognitive load for developers, making the system harder to understand and maintain. Changes in deeply nested modules can have ripple effects across the codebase.",
                    suggestedFix: "The dependency chain is too deep. Consider flattening the structure by merging closely related modules or using a more horizontal architecture. Introduce interfaces to decouple layers."
                };
            case "NoCrossLayer":
                return {
                    problem: `Cross-layer dependency violation: ${reason}`,
                    whyItMatters: "Violating layer boundaries leads to architectural erosion, where higher-level logic leaks into lower layers. This compromises the system's modularity, testability, and scalability.",
                    suggestedFix: "Logic from a higher layer is leaking into a lower layer. Use dependency injection, interfaces, or an event-based system to maintain layer boundaries. Ensure dependencies flow in the intended direction."
                };
            default:
                return {
                    problem: reason,
                    whyItMatters: "This architectural violation indicates a deviation from best practices, potentially leading to maintainability issues, increased coupling, and slower development.",
                    suggestedFix: "Review the architecture design and consider decoupling components to improve modularity. Consult your team's architectural guidelines."
                };
        }
    }
}
