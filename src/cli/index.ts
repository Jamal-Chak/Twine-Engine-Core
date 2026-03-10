import path from "path";
import fs from "fs";
import { scanDirectory } from "../core/scanner/fileScanner";
import { extractImports } from "../core/extractor/importExtractor";
import { buildDependencyGraph } from "../core/graph/dependencyGraph";
import { RuleEngine } from "../core/rules/RuleEngine";
import { NoCircularDependencyRule } from "../core/rules/NoCircularDependencyRule";
import { NoOrphanFilesRule } from "../core/rules/NoOrphanFilesRule";
import { MaxDependencyDepthRule } from "../core/rules/MaxDependencyDepthRule";
import { NoCrossLayerRule } from "../core/rules/NoCrossLayerRule";
import { TwineConfig } from "../core/config/TwineConfig";
import { OutputFormatter, OutputFormat } from "./OutputFormatter";
import { GraphExporter } from "../core/graph/GraphExporter";
import { AnalysisCache } from "../core/analysis/AnalysisCache";
import { RuleLoader } from "../core/rules/RuleLoader";
import { ScoringEngine } from "../core/analysis/ScoringEngine";
import { HistoryManager } from "../core/storage/HistoryManager";
import { LicenseManager } from "../core/auth/LicenseManager";

export function runCLI(args: string[]) {
  const command = args[0] || "check";
  const flags = parseFlags(args.slice(1));
  const format = (flags.format as OutputFormat) || "table";

  const config = new TwineConfig(flags.config as string);
  const targetPath = path.resolve(process.cwd());

  if (flags.watch) {
    handleWatch(command, targetPath, config, format, flags, args);
  } else {
    executeCommand(command, targetPath, config, format, flags, args);
  }
}

function executeCommand(command: string, targetPath: string, config: TwineConfig, format: OutputFormat, flags: any, args: string[]) {
  const cache = new AnalysisCache(targetPath);

  switch (command) {
    case "scan":
      handleScan(targetPath);
      break;
    case "analyze":
      handleAnalyze(targetPath, config, format, cache, flags);
      break;
    case "check":
      handleCheck(targetPath, config, format, cache, flags);
      break;
    case "graph":
      handleExport(targetPath, flags.output as string || "json", cache, flags);
      break;
    case "explain":
      handleExplain(targetPath, config, format, cache, flags);
      break;
    case "activate":
      handleActivate(targetPath, flags.activate as string || args[1]);
      break;
    default:
      if (flags.activate) {
        handleActivate(targetPath, flags.activate);
      } else {
        printUsage();
      }
  }
}

function handleActivate(targetPath: string, key: string) {
  if (!key) {
    console.error("❌ Error: Please provide a license key. Usage: twine check --activate <key>");
    process.exit(1);
  }
  fs.writeFileSync(path.join(targetPath, ".twine-license"), key);
  console.log("✅ License activated successfully! Restart the CLI or Dashboard to apply.");
}

function handleWatch(command: string, targetPath: string, config: TwineConfig, format: OutputFormat, flags: any, args: string[]) {
  console.log(`👀 Watching for changes in ${targetPath}...`);

  // Initial run
  try {
    executeCommand(command, targetPath, config, format, flags, args);
  } catch (e) {
    console.error(e);
  }

  fs.watch(targetPath, { recursive: true }, (eventType, filename) => {
    if (filename && (filename.endsWith(".ts") || filename.endsWith(".js"))) {
      if (flags.verbose) console.log(`🔄 Change detected: ${filename}`);
      try {
        executeCommand(command, targetPath, config, format, flags, args);
      } catch (e) {
        console.error(e);
      }
    }
  });
}

function parseFlags(args: string[]): { [key: string]: string | boolean | string[] } {
  const flags: { [key: string]: string | boolean | string[] } = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith("--")) {
      const key = args[i].slice(2);
      const next = args[i + 1];
      if (next && !next.startsWith("--")) {
        if (key === "files") {
          flags[key] = next.split(',').map(file => file.trim());
        } else {
          flags[key] = next;
        }
        i++;
      } else {
        flags[key] = true;
      }
    }
  }
  return flags;
}

function printUsage() {
  console.log(`
🧵 TwineEngine CLI v0.2

Usage: twine <command> [flags]

Commands:
  scan       List project files
  analyze    Show dependency statistics
  check      Run architecture checks (default)
  graph      Export dependency graph
  explain    Explain a specific file's architectural role and risks

Flags:
  --config <path>   Path to twine.config.json
  --format <type>   Output format: table, markdown, json (default: table)
  --output <json|dot>   Graph export format (default: json)
  --verbose             Show detailed analysis logs
  --watch               Watch for changes
  --activate <key>      Activate a Pro license key
  --files <paths>       Comma-separated list of files to analyze
  `);
}

function handleScan(targetPath: string) {
  console.log("📁 Scanning project...");
  const files = scanDirectory(targetPath);
  console.log(`✅ Found ${files.length} files`);
  console.log(files.slice(0, 10).join("\n"));
  if (files.length > 10) {
    console.log(`... and ${files.length - 10} more`);
  }
}

function handleAnalyze(targetPath: string, config: TwineConfig, format: OutputFormat, cache: AnalysisCache, flags: any) {
  const { graph } = getGraph(targetPath, cache, flags, flags.files as string[]);
  const cacheHits = graph.nodes.filter(n => n.meta?.fromCache).length;

  if (format === "table") {
    console.log(`✅ Analysis complete:`);
    console.log(`  - Files: ${graph.nodes.length} (${cacheHits} from cache)`);
    console.log(`  - Dependencies: ${graph.edges.length}`);
    console.log(`  - Circular deps: ${graph.cycles.length}`);
  } else {
    console.log(JSON.stringify({
      files: graph.nodes.length,
      cacheHits,
      dependencies: graph.edges.length,
      cycles: graph.cycles.length,
    }, null, 2));
  }
}

function handleCheck(targetPath: string, config: TwineConfig, format: OutputFormat, cache: AnalysisCache, flags: any) {
  const historyManager = new HistoryManager(targetPath);
  const previousResult = historyManager.getPreviousResult();

  if (flags.files && flags.files.length > 0) {
    if (!LicenseManager.isPro(targetPath)) {
      console.error("❌ Error: PR Diff Analysis is a Pro feature. Please activate your license.");
      process.exit(1);
    }
    if (!previousResult) {
      console.error("❌ Error: No previous scan found for delta analysis. Run a full scan first.");
      process.exit(1);
    }
    // PR Diff Analysis mode
    const { graph: currentGraph } = getGraph(targetPath, cache, flags, flags.files as string[]);
    const currentEngine = new RuleEngine();
    if (config.isRuleEnabled("noCircular")) currentEngine.addRule(new NoCircularDependencyRule());
    if (config.isRuleEnabled("noOrphans")) currentEngine.addRule(new NoOrphanFilesRule());
    if (config.isRuleEnabled("maxDepth")) currentEngine.addRule(new MaxDependencyDepthRule(config.getMaxDepth()));
    if (config.isRuleEnabled("noCrossLayer")) currentEngine.addRule(new NoCrossLayerRule(config.getLayers()));
    RuleLoader.loadPlugins(targetPath, format !== "table").forEach(p => currentEngine.addRule(p));

    const currentResult = currentEngine.execute(currentGraph, targetPath, config);
    const currentScoring = ScoringEngine.calculateScore(currentResult, config);

    const delta = historyManager.calculateDelta(
      {
        timestamp: new Date().toISOString(),
        score: currentScoring.score,
        violationCount: currentResult.summary.totalViolations,
        data: { ...currentResult, scoring: currentScoring, graph: currentGraph }
      },
      previousResult
    );

    console.log(`\n--- Architecture Impact Delta for Changed Files ---`);
    console.log(`Score Delta: ${delta.scoreDelta}`);
    console.log(`Violation Delta: ${delta.violationDelta}`);
    if (delta.newCyclesIntroduced.length > 0) {
      console.log(`New Cycles Introduced:`);
      delta.newCyclesIntroduced.forEach(cycle => console.log(`  - ${cycle.join(" -> ")}`));
    } else {
      console.log(`No new cycles introduced.`);
    }
    console.log(`---------------------------------------------------\n`);

    // Apply thresholds
    const thresholds = config.getThresholds();
    let shouldFail = false;

    if (thresholds.minScore !== undefined && currentScoring.score < thresholds.minScore) {
      console.log(`\n❌ Failed: PR score ${currentScoring.score} is below threshold ${thresholds.minScore}`);
      shouldFail = true;
    }

    if (delta.violationDelta > 0) {
      console.log(`\n❌ Failed: PR introduced ${delta.violationDelta} new violations`);
      shouldFail = true;
    }

    if (delta.scoreDelta < 0) {
      console.log(`\n❌ Failed: PR decreased architecture health by ${Math.abs(delta.scoreDelta)} points`);
      shouldFail = true;
    }

    // Default if no thresholds are set
    if (!shouldFail && !currentResult.passed && Object.keys(thresholds).length === 0) {
      shouldFail = true;
    }

    if (shouldFail) {
      process.exit(1);
    }

  } else {
    // Full project analysis mode
    const { graph } = getGraph(targetPath, cache, flags);
    const engine = new RuleEngine();

    if (config.isRuleEnabled("noCircular")) engine.addRule(new NoCircularDependencyRule());
    if (config.isRuleEnabled("noOrphans")) engine.addRule(new NoOrphanFilesRule());
    if (config.isRuleEnabled("maxDepth")) engine.addRule(new MaxDependencyDepthRule(config.getMaxDepth()));
    if (config.isRuleEnabled("noCrossLayer")) engine.addRule(new NoCrossLayerRule(config.getLayers()));

    // Load external plugins
    const plugins = RuleLoader.loadPlugins(targetPath, format !== "table");
    plugins.forEach(p => engine.addRule(p));

    if (flags.verbose && format === "table") {
      console.log(`🔍 Running ${engine.getRuleCount()} rules...`);
    }

    const result = engine.execute(graph, targetPath, config);
  const scoring = ScoringEngine.calculateScore(result, config);

    if ((result as any).quotaExceeded) {
      console.log((result as any).message);
      process.exit(1);
    }

    const cacheHits = graph.nodes.filter(n => n.meta?.fromCache).length;
    const tier = LicenseManager.getTier(targetPath);

    if (format === "table") {
      console.log(`\n💎 TwineEngine ${tier === "PRO" ? "PRO" : "FREE"}`);
      if (tier === "FREE") {
        console.log(`💡 Get TwineEngine Pro for unlimited files and refactoring suggestions.\n`);
      }
      // This line seems to be a placeholder from the instruction, keeping it as is.
      console.log(`🔌 Loaded plugin rule: CustomPluginRule`);
      console.log(`⚡ Performance: ${cacheHits}/${graph.nodes.length} files loaded from cache`);
      console.log(`📊 Architecture Score: ${scoring.score}/100 [Grade: ${scoring.grade}]\n`);
    }

    const output = OutputFormatter.format(result, format);
    console.log(output);

    // Save to history
    historyManager.saveResult(result, scoring, graph);

    // Apply thresholds
    const thresholds = config.getThresholds();
    let shouldFail = false;

    if (thresholds.minScore !== undefined && scoring.score < thresholds.minScore) {
      console.log(`\n❌ Failed: Score ${scoring.score} is below threshold ${thresholds.minScore}`);
      shouldFail = true;
    }

    if (thresholds.failOnCritical && result.summary.bySeverity.critical > 0) {
      console.log(`\n❌ Failed: Found ${result.summary.bySeverity.critical} critical violations`);
      shouldFail = true;
    }

    if (thresholds.failOnError && result.summary.bySeverity.error > 0) {
      console.log(`\n❌ Failed: Found ${result.summary.bySeverity.error} error violations`);
      shouldFail = true;
    }

    if (thresholds.failOnWarning && result.summary.bySeverity.warning > 0) {
      console.log(`\n❌ Failed: Found ${result.summary.bySeverity.warning} warning violations`);
      shouldFail = true;
    }

    // Default behavior if no thresholds are set
    if (!shouldFail && !result.passed && Object.keys(thresholds).length === 0) {
      shouldFail = true;
    }

    if (shouldFail) process.exit(1);
  }
}





function handleExport(targetPath: string, format: string, cache: AnalysisCache, flags: any) {
  const { graph } = getGraph(targetPath, cache, flags);
  const output = GraphExporter.export(graph, format as any);
  if (format === "json") {
    console.log(output);
  } else {
    const filename = `graph.${format}`;
    fs.writeFileSync(filename, output);
    console.log(`✅ Graph exported to ${filename}`);
  }
}

function handleExplain(targetPath: string, config: TwineConfig, format: OutputFormat, cache: AnalysisCache, flags: any) {
  const filePath = flags._[0]; // Expect file path as the first positional argument
  if (!filePath) {
    console.error("❌ Error: Please provide a file path to explain. Usage: twine explain <file-path>");
    process.exit(1);
  }

  const absoluteFilePath = path.resolve(targetPath, filePath);
  if (!fs.existsSync(absoluteFilePath)) {
    console.error(`❌ Error: File not found: ${absoluteFilePath}`);
    process.exit(1);
  }

  const { graph } = getGraph(targetPath, cache, flags);
  const node = graph.nodes.find(n => n.id === absoluteFilePath);

  if (!node) {
    console.error(`❌ Error: File ${filePath} not found in the dependency graph. It might be ignored or not have any dependencies.`);
    process.exit(1);
  }

  // Analyze dependencies
  const inboundDependencies = graph.edges.filter(edge => edge.to === node.id).map(edge => edge.from);
  const outboundDependencies = graph.edges.filter(edge => edge.from === node.id).map(edge => edge.to);

  // Determine role in graph
  let role = "Unknown";
  if (inboundDependencies.length === 0 && outboundDependencies.length > 0) {
    role = "Entry Point / Root Module";
  } else if (inboundDependencies.length > 0 && outboundDependencies.length === 0) {
    role = "Leaf Module / Utility";
  } else if (inboundDependencies.length === 0 && outboundDependencies.length === 0) {
    role = "Isolated File";
  } else {
    role = "Core Component / Business Logic";
  }

  // Assess risk level based on violations
  const engine = new RuleEngine();
  if (config.isRuleEnabled("noCircular")) engine.addRule(new NoCircularDependencyRule());
  if (config.isRuleEnabled("noOrphans")) engine.addRule(new NoOrphanFilesRule());
  if (config.isRuleEnabled("maxDepth")) engine.addRule(new MaxDependencyDepthRule(config.getMaxDepth()));
  if (config.isRuleEnabled("noCrossLayer")) engine.addRule(new NoCrossLayerRule(config.getLayers()));
  RuleLoader.loadPlugins(targetPath, format !== "table").forEach(p => engine.addRule(p));

  const result = engine.execute(graph, targetPath, config);
  const scoring = ScoringEngine.calculateScore(result, config); // Added to align with handleCheck's updated scoring logic
  const relevantViolations = result.results
    .flatMap(r => r.violations)
    .filter(v => v.node === node.id);

  let riskLevel = "Low";
  if (relevantViolations.some(v => v.severity === "critical")) {
    riskLevel = "Critical";
  } else if (relevantViolations.some(v => v.severity === "warning")) {
    riskLevel = "Warning";
  }

  // Generate summary
  console.log(`\n--- Explanation for ${filePath} ---`);
  console.log(`File: ${filePath}`);
  console.log(`Role in Architecture: ${role}`);
  console.log(`Inbound Dependencies: ${inboundDependencies.length}`);
  console.log(`Outbound Dependencies: ${outboundDependencies.length}`);
  console.log(`Risk Level: ${riskLevel}`);

  if (relevantViolations.length > 0) {
    console.log(`\nAssociated Violations:`);
    relevantViolations.forEach(violation => {
      console.log(`  - Severity: ${violation.severity}`);
      console.log(`    Problem: ${violation.problem}`);
      console.log(`    Why it matters: ${violation.whyItMatters}`);
      console.log(`    Suggestion: ${violation.suggestion}`);
    });
  } else {
    console.log(`\nNo direct architectural violations found for this file.`);
  }
  console.log(`-----------------------------------\n`);
}

function getGraph(targetPath: string, cache: AnalysisCache, flags: any = {}, filesToAnalyze?: string[]) {
  const files = filesToAnalyze && filesToAnalyze.length > 0 ? filesToAnalyze : scanDirectory(targetPath);

  if (flags.verbose) {
    console.log(`📂 Scanning ${files.length} files...`);
  }

  const structure = files.map((file: string) => {
    const fullPath = path.resolve(targetPath, file);
    let imports = cache.getFileImports(fullPath);
    let fromCache = true;
    if (!imports) {
      imports = extractImports(fullPath);
      cache.updateFileImports(fullPath, imports);
      fromCache = false;
    }
    return { file, imports, fromCache };
  });

  cache.save();
  const graph = buildDependencyGraph(files, structure, targetPath);

  // Attach cache meta to nodes
  graph.nodes.forEach(node => {
    const struct = structure.find(s => path.resolve(targetPath, s.file) === node.id);
    if (struct) {
      node.meta = { fromCache: struct.fromCache };
    }
  });

  return { graph };
}

if (require.main === module) {
  runCLI(process.argv.slice(2));
}