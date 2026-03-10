import express from "express";
import path from "path";
import { TwineConfig } from "../core/config/TwineConfig";
import { RuleEngine } from "../core/rules/RuleEngine";
import { NoCircularDependencyRule } from "../core/rules/NoCircularDependencyRule";
import { NoOrphanFilesRule } from "../core/rules/NoOrphanFilesRule";
import { MaxDependencyDepthRule } from "../core/rules/MaxDependencyDepthRule";
import { NoCrossLayerRule } from "../core/rules/NoCrossLayerRule";
import { RuleLoader } from "../core/rules/RuleLoader";
import { ScoringEngine } from "../core/analysis/ScoringEngine";
import { HistoryManager } from "../core/storage/HistoryManager";
import { AnalysisCache } from "../core/analysis/AnalysisCache";
import { scanDirectory } from "../core/scanner/fileScanner";
import { extractImports } from "../core/extractor/importExtractor";
import { buildDependencyGraph } from "../core/graph/dependencyGraph";
import { LicenseManager } from "../core/auth/LicenseManager";
import { RepositoryFetcher } from "../core/import/RepositoryFetcher";

const app = express();
const PORT = 4000;
const DASHBOARD_PATH = path.join(path.resolve(process.cwd()), "dashboard");
let PROJECT_ROOT = path.resolve(process.cwd());
let historyManager = new HistoryManager(PROJECT_ROOT);

// Mock project database
const projectData: Record<string, { path: string, files: string[] }> = {
    'twine-engine-core': {
        path: path.resolve(process.cwd()),
        files: scanDirectory(path.resolve(process.cwd())),
    }
};
let currentProjectName = 'twine-engine-core';
let isAnalyzing = false;

// Serve static dashboard files
app.use(express.static(DASHBOARD_PATH));
app.use(express.json());

function runAnalysis() {
    if (isAnalyzing) throw new Error("Analysis already in progress. Please wait.");
    isAnalyzing = true;

    try {
        const config = new TwineConfig(path.join(PROJECT_ROOT, "twine.config.json"));
        const cache = new AnalysisCache(PROJECT_ROOT);
        
        const files = scanDirectory(PROJECT_ROOT);
        let cacheHits = 0;

        const structure = files.map((file: string) => {
            const fullPath = path.join(PROJECT_ROOT, file);
            let imports = cache.getFileImports(fullPath);
            if (imports) {
                cacheHits++;
            } else {
                imports = extractImports(fullPath);
                cache.updateFileImports(fullPath, imports);
            }
            return { file, imports };
        });

        cache.save();

        const graph = buildDependencyGraph(files, structure, PROJECT_ROOT);
        const engine = new RuleEngine();

        if (config.isRuleEnabled("noCircular")) engine.addRule(new NoCircularDependencyRule());
        if (config.isRuleEnabled("noOrphans")) engine.addRule(new NoOrphanFilesRule());
        if (config.isRuleEnabled("maxDepth")) engine.addRule(new MaxDependencyDepthRule(config.getMaxDepth()));
        if (config.isRuleEnabled("noCrossLayer")) engine.addRule(new NoCrossLayerRule(config.getLayers()));
        RuleLoader.loadPlugins(PROJECT_ROOT).forEach(p => engine.addRule(p));

        const start = Date.now();
        const result = engine.execute(graph, PROJECT_ROOT, config);
        const serverDurationMs = Date.now() - start;

        const scoring = ScoringEngine.calculateScore(result, config);
        historyManager.saveResult(result, scoring, graph);
        const delta = historyManager.getLatestDelta();

        const tier = LicenseManager.getTier(PROJECT_ROOT);

        return { 
            result, 
            graph, 
            cacheHits, 
            totalFiles: files.length, 
            serverDurationMs, 
            scoring, 
            tier,
            scoreDelta: delta?.scoreDelta || 0,
            violationDelta: delta?.violationDelta || 0
        };
    } finally {
        isAnalyzing = false;
    }
}

// GET /api/scan — unified endpoint for full analysis
app.get("/api/scan", (_req, res) => {
    try {
        const data = runAnalysis();
        res.json(data);
    } catch (e: any) {
        console.error('Scan Error:', e);
        res.status(500).json({ 
            error: "Architecture scan failed",
            details: e.message,
            projectName: currentProjectName
        });
    }
});

// GET /api/check — run all rules (legacy/internal)
app.get("/api/check", (_req, res) => {
    try {
        const { result, cacheHits, totalFiles, serverDurationMs, tier } = runAnalysis();
        res.json({ ...result, cacheHits, totalFiles, serverDurationMs, tier });
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

// GET /api/graph — return graph nodes and edges
app.get("/api/graph", (_req, res) => {
    try {
        const { graph, cacheHits, totalFiles } = runAnalysis();
        res.json({ ...graph, cacheHits, totalFiles });
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

// GET /api/analyze — return high-level stats
app.get("/api/analyze", (_req, res) => {
    try {
        const { graph, cacheHits, totalFiles, serverDurationMs, scoring, tier } = runAnalysis();
        const delta = historyManager.getLatestDelta();

        res.json({
            files: graph.nodes.length,
            edges: graph.edges.length,
            cycles: graph.cycles.length,
            cacheHits,
            totalFiles,
            durationMs: serverDurationMs,
            score: scoring.score,
            grade: scoring.grade,
            scoreDelta: delta?.scoreDelta || 0,
            violationDelta: delta?.violationDelta || 0,
            tier: tier
        });
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

// GET /api/history — return historical scan data
app.get("/api/history", (_req, res) => {
    try {
        if (!LicenseManager.isPro(PROJECT_ROOT)) {
            return res.status(403).json({ message: "Trend tracking is a Pro feature. Please activate your license." });
        }
        res.json(historyManager.getHistory());
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

// GET /api/delta — return the latest delta analysis
app.get("/api/delta", (_req, res) => {
    try {
        if (!LicenseManager.isPro(PROJECT_ROOT)) {
            return res.status(403).json({ message: "Trend tracking is a Pro feature. Please activate your license." });
        }
        const delta = historyManager.getLatestDelta();
        res.json(delta);
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

// POST /api/import — import a project from GitHub
app.post("/api/import", async (req, res) => {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: "GitHub URL is required" });

    try {
        console.log(`📥 Importing project from ${url}...`);
        const projectName = url.split("/").pop()?.replace(".git", "") || "Imported Project";
        
        // Clone the repository
        const clonedPath = RepositoryFetcher.cloneRepository(url);
        
        // Switch context
        PROJECT_ROOT = clonedPath;
        historyManager = new HistoryManager(PROJECT_ROOT);
        currentProjectName = projectName;

        // Mock project import by adding files to our database
        projectData[projectName] = {
            path: clonedPath,
            files: scanDirectory(clonedPath),
        };

        res.json({ 
            message: "Import successful. Analyzing project structure...", 
            url,
            projectName
        });
    } catch (e: any) {
        console.error(`Import error: ${e.message}`);
        res.status(500).json({ error: e.message });
    }
});

// POST /api/sync — sync results to "cloud"
app.post("/api/sync", async (req, res) => {
    const { results, scoring, graph } = req.body;
    
    try {
        if (!LicenseManager.isPro(PROJECT_ROOT)) {
            return res.status(403).json({ message: "Cloud Sync is a Pro feature." });
        }

        console.log(`☁️ Syncing scan results to Twine Cloud...`);
        // Mock cloud sync
        const syncId = Math.random().toString(36).substring(7);
        
        res.json({ 
            success: true, 
            syncId, 
            timestamp: new Date().toISOString(),
            message: "Successfully synced to Twine Cloud"
        });
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

// Catch-all: serve dashboard index
app.get("*", (_req, res) => {
    res.sendFile(path.join(DASHBOARD_PATH, "index.html"));
});

app.listen(PORT, () => {
    console.log(`\n🧵 TwineEngine Dashboard running at \x1b[36mhttp://localhost:${PORT}\x1b[0m\n`);
    console.log(`   Press Ctrl+C to stop.\n`);
});
