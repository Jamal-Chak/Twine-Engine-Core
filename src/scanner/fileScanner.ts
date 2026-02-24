import fs from "fs";
import path from "path";

const DEFAULT_IGNORE = ["node_modules", "dist", ".git", ".next", "build"];

export function scanDirectory(
  rootPath: string,
  ignorePatterns: string[] = DEFAULT_IGNORE
): string[] {
  const files: string[] = [];

  function walk(dir: string) {
    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        const relativePath = path.relative(rootPath, fullPath);

        // Check if should ignore
        if (ignorePatterns.some((pattern) => relativePath.includes(pattern))) {
          continue;
        }

        if (entry.isDirectory()) {
          walk(fullPath);
        } else if (entry.isFile() && /\.(ts|js)x?$/.test(entry.name)) {
          files.push(relativePath);
        }
      }
    } catch (err) {
      console.error(`Error reading directory ${dir}:`, err);
    }
  }

  walk(rootPath);
  return files;
}
