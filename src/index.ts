import express from "express";
import cors from "cors";
import path from "path";
import { scanDirectory } from "./core/scanner/fileScanner";
import { extractImports } from "./core/extractor/importExtractor";
import { buildDependencyGraph } from "./core/graph/dependencyGraph";
import { RuleEngine } from "./core/rules/RuleEngine";
import { NoCircularDependencyRule } from "./core/rules/NoCircularDependencyRule";
import { NoOrphanFilesRule } from "./core/rules/NoOrphanFilesRule";
import { MaxDependencyDepthRule } from "./core/rules/MaxDependencyDepthRule";
import { NoCrossLayerRule } from "./core/rules/NoCrossLayerRule";
import { TwineConfig } from "./core/config/TwineConfig";

const app = express();
app.use(cors());
app.use(express.json());

const config = new TwineConfig();

app.get("/", (req, res) => {
  res.json({
    name: "TwineEngine",
    description: "Architecture analysis and governance",
    status: "running",
  });
});

app.get("/scan", (req, res) => {
  const targetPath = path.resolve(process.cwd());
  const files = scanDirectory(targetPath);

  const structure = files.map((file: string) => ({
    file,
    imports: extractImports(path.join(targetPath, file)),
  }));

  const graph = buildDependencyGraph(files, structure, targetPath);

  res.json({ files: files.length, dependencies: graph.edges.length, graph });
});

app.get("/analyze", (req, res) => {
  const targetPath = path.resolve(process.cwd());
  const files = scanDirectory(targetPath);

  const structure = files.map((file: string) => ({
    file,
    imports: extractImports(path.join(targetPath, file)),
  }));

  const graph = buildDependencyGraph(files, structure, targetPath);

  res.json({
    summary: {
      files: graph.nodes.length,
      dependencies: graph.edges.length,
      cycles: graph.cycles.length,
    },
  });
});

app.get("/check", (req, res) => {
  const targetPath = path.resolve(process.cwd());
  const files = scanDirectory(targetPath);

  const structure = files.map((file: string) => ({
    file,
    imports: extractImports(path.join(targetPath, file)),
  }));

  const graph = buildDependencyGraph(files, structure, targetPath);

  const engine = new RuleEngine();

  if (config.isRuleEnabled("noCircular")) {
    engine.addRule(new NoCircularDependencyRule());
  }
  if (config.isRuleEnabled("noOrphans")) {
    engine.addRule(new NoOrphanFilesRule());
  }
  if (config.isRuleEnabled("maxDepth")) {
    engine.addRule(new MaxDependencyDepthRule(config.getMaxDepth()));
  }
  if (config.isRuleEnabled("noCrossLayer")) {
    engine.addRule(new NoCrossLayerRule(config.getLayers()));
  }

  const result = engine.execute(graph, targetPath, config);

  res.status(result.passed ? 200 : 400).json(result);
});

const PORT = 4000;

app.listen(PORT, () => {
  console.log(`🧵 TwineEngine running on http://localhost:${PORT}`);
  console.log(`⚙️  Config loaded from twine.config.json`);
});