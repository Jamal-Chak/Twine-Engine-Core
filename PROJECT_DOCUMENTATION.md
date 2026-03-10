# 🧵 TwineEngine Project Documentation

TwineEngine is a comprehensive architecture governance and analysis suite for TypeScript projects. It helps developers maintain healthy project structures by detecting circular dependencies, enforcing layering rules, and tracking architectural drift over time.

---

## 🏗️ Core Architecture

The project is structured into several key modules, each responsible for a specific part of the analysis pipeline:

### 1. **Scanner & Extractor**
- **[fileScanner.ts](file:///c:/Users/Administrator/twine-engine-core/src/core/scanner/fileScanner.ts)**: Recursively scans the project directory to identify all relevant source files.
- **[importExtractor.ts](file:///c:/Users/Administrator/twine-engine-core/src/core/extractor/importExtractor.ts)**: Uses the TypeScript compiler API to parse files and extract all static and dynamic imports, including their types (relative, absolute, or node_module).

### 2. **Dependency Graph**
- **[dependencyGraph.ts](file:///c:/Users/Administrator/twine-engine-core/src/core/graph/dependencyGraph.ts)**: Builds a directed graph representing the project's structure. It identifies all nodes (files), edges (imports), and detects cycles using Tarjan's or similar algorithms.

### 3. **Rule Engine**
- **[RuleEngine.ts](file:///c:/Users/Administrator/twine-engine-core/src/core/rules/RuleEngine.ts)**: The orchestrator that executes a suite of architectural rules against the dependency graph.
- **Core Rules**:
    - **[NoCircularDependencyRule.ts](file:///c:/Users/Administrator/twine-engine-core/src/core/rules/NoCircularDependencyRule.ts)**: Detects import cycles.
    - **[NoCrossLayerRule.ts](file:///c:/Users/Administrator/twine-engine-core/src/core/rules/NoCrossLayerRule.ts)**: Enforces strict boundaries between defined layers (e.g., `api` cannot import from `ui`).
    - **[MaxDependencyDepthRule.ts](file:///c:/Users/Administrator/twine-engine-core/src/core/rules/MaxDependencyDepthRule.ts)**: Prevents excessively long dependency chains.
    - **[NoOrphanFilesRule.ts](file:///c:/Users/Administrator/twine-engine-core/src/core/rules/NoOrphanFilesRule.ts)**: Identifies files that are not imported by any other file.

### 4. **Analysis & Scoring**
- **[ScoringEngine.ts](file:///c:/Users/Administrator/twine-engine-core/src/core/analysis/ScoringEngine.ts)**: Calculates a numeric "Architecture Health Score" (0-100) based on weighted violations and project size.
- **[SuggestionEngine.ts](file:///c:/Users/Administrator/twine-engine-core/src/core/analysis/SuggestionEngine.ts)**: The "Architecture Copilot" that provides structured explanations (Problem, Why it matters, Suggested fix) for every violation.

### 5. **Storage & History**
- **[HistoryManager.ts](file:///c:/Users/Administrator/twine-engine-core/src/core/storage/HistoryManager.ts)**: Persists scan results in the `.twineengine/` directory, allowing the system to calculate "Deltas" (changes in score or violations) between runs.

---

## 🖥️ User Interfaces

### 1. **Command Line Interface (CLI)**
The CLI is the primary entry point for CI/CD pipelines.
- **Commands**:
    - `twine check`: Runs a full architectural scan.
    - `twine explain <file>`: Provides deep architectural context for a specific file (dependencies, risk level, role).
    - `twine graph`: Exports the dependency graph to JSON or DOT format.
- **Thresholds**: Configurable in `twine.config.json` to fail builds on specific criteria (e.g., `failOnCritical: true`).

### 2. **Web Dashboard**
A modern, real-time dashboard for visualizing project health.
- **[dashboardServer.ts](file:///c:/Users/Administrator/twine-engine-core/src/server/dashboardServer.ts)**: An Express server providing APIs for analysis, graph data, and historical trends.
- **Features**:
    - **Health Gauge**: Real-time visualization of the architecture score.
    - **Trend Charts**: Historical tracking of score and violations.
    - **Interactive Graph**: A D3.js-powered visualization of the dependency graph.
    - **Project Import**: Simulate onboarding new GitHub repositories into the engine.

---

## ⚙️ Configuration

The system is controlled via **[TwineConfig.ts](file:///c:/Users/Administrator/twine-engine-core/src/core/config/TwineConfig.ts)**, which reads from `twine.config.json`.

```json
{
  "layers": {
    "core": [],
    "logic": ["core"],
    "api": ["logic", "core"]
  },
  "rules": {
    "noCircular": true,
    "maxDepth": 5
  },
  "ruleWeights": {
    "NoCircularDependency": 15
  },
  "thresholds": {
    "minScore": 80,
    "failOnCritical": true
  }
}
```

---

## 💎 Monetization & Tiers

TwineEngine features a built-in licensing system managed by **[LicenseManager.ts](file:///c:/Users/Administrator/twine-engine-core/src/core/auth/LicenseManager.ts)**:
- **FREE Tier**: Basic CLI access, core rules, local dashboard.
- **PRO Tier**: GitHub PR integration, PR Diff analysis, Trend tracking, Cloud Sync, and Advanced Rules.

---

## 🚀 Future Roadmap
- **Cloud Dashboard**: Centralized storage for team-level visibility.
- **Slack/Discord Integration**: Real-time notifications for architecture regressions.
- **AI-Powered Refactoring**: Automatic code suggestions to break circular dependencies.
