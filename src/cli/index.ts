#!/usr/bin/env node

import path from "path";
import { scanDirectory } from "../core/scanner/fileScanner";
import { extractImports } from "../core/extractor/importExtractor";
import { buildDependencyGraph } from "../core/graph/dependencyGraph";
import { RuleEngine } from "../core/rules/RuleEngine";
import { NoCircularDependencyRule } from "../core/rules/NoCircularDependencyRule";
import { NoOrphanFilesRule } from "../core/rules/NoOrphanFilesRule";
import { MaxDependencyDepthRule } from "../core/rules/MaxDependencyDepthRule";
import { TwineConfig } from "../core/config/TwineConfig";

export function runCLI(command: string) {
  const config = new TwineConfig();
  const targetPath = path.resolve(process.cwd());

  switch (command) {
    case "scan":
      handleScan(targetPath);
      break;
    case "analyze":
      handleAnalyze(targetPath, config);
      break;
    case "check":
      handleCheck(targetPath, config);
      break;
    default:
      console.log("Usage: twine [scan|analyze|check]");
  }
}

function handleScan(targetPath: string) {
  console.log("📁 Scanning project...");
  const files = scanDirectory(targetPath);
  console.log(`✅ Found ${files.length} files`);
  console.log(files.slice(0, 5).join("\n"));
  if (files.length > 5) {
    console.log(`... and ${files.length - 5} more`);
  }
}

function handleAnalyze(targetPath: string, config: TwineConfig) {
  console.log("🔍 Analyzing dependencies...");
  const files = scanDirectory(targetPath);
  const structure = files.map((file) => ({
    file,
    imports: extractImports(path.join(targetPath, file)),
  }));
  const graph = buildDependencyGraph(files, structure, targetPath);

  console.log(`✅ Analysis complete:`);
  console.log(`  - Files: ${graph.nodes.length}`);
  console.log(`  - Dependencies: ${graph.edges.length}`);
  console.log(`  - Circular deps: ${graph.cycles.length}`);
}

function handleCheck(targetPath: string, config: TwineConfig) {
  console.log("✔️  Running architecture checks...\n");
  const files = scanDirectory(targetPath);
  const structure = files.map((file) => ({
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

  const result = engine.execute(graph);

  console.log(`📊 Results: ${result.results.length} rules checked\n`);

  result.results.forEach((ruleResult) => {
    const icon = ruleResult.passed ? "✅" : "❌";
    console.log(`${icon} ${ruleResult.ruleName}: ${ruleResult.violations.length} violations`);

    if (ruleResult.violations.length > 0) {
      ruleResult.violations.slice(0, 3).forEach((v) => {
        console.log(`   └─ ${v.node}: ${v.reason}`);
      });
      if (ruleResult.violations.length > 3) {
        console.log(`   └─ ... and ${ruleResult.violations.length - 3} more`);
      }
    }
  });

  console.log(`\n📈 Summary:`);
  console.log(`  Total Violations: ${result.summary.totalViolations}`);
  console.log(`  Severity Score: ${result.severityScore}`);
  console.log(`  Status: ${result.passed ? "✅ PASS" : "❌ FAIL"}`);

  process.exit(result.passed ? 0 : 1);
}

// Only run CLI if this is the main module
if (require.main === module) {
  const command = process.argv[2] || "check";
  runCLI(command);
}