import fs from "fs";
import path from "path";

export interface Import {
  module: string;
  type: "relative" | "absolute" | "node_module";
}

export function extractImports(filePath: string): Import[] {
  try {
    const content = fs.readFileSync(filePath, "utf-8");
    const imports: Import[] = [];

    // Match: import x from "module"
    const importRegex = /import\s+(?:.*?)\s+from\s+['"]([^'"]+)['"]/g;
    // Match: require("module")
    const requireRegex = /require\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

    let match;
    while ((match = importRegex.exec(content)) !== null) {
      imports.push({
        module: match[1],
        type: classifyImport(match[1]),
      });
    }

    while ((match = requireRegex.exec(content)) !== null) {
      imports.push({
        module: match[1],
        type: classifyImport(match[1]),
      });
    }

    return imports;
  } catch (err) {
    console.error(`Error reading file ${filePath}:`, err);
    return [];
  }
}

function classifyImport(module: string): "relative" | "absolute" | "node_module" {
  if (module.startsWith(".")) {
    return "relative";
  }
  if (module.startsWith("/")) {
    return "absolute";
  }
  return "node_module";
}
