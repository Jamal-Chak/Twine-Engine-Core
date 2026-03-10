import fs from "fs";
import path from "path";

const DEFAULT_IGNORE = ["node_modules", "dist", ".git", ".next", "build", "coverage", "out"];
const MAX_FILES = 1000; // Safeguard for very large repositories

export function scanDirectory(
  rootPath: string,
  ignorePatterns: string[] = DEFAULT_IGNORE
): string[] {
  const files: string[] = [];

  function walk(dir: string) {
    if (files.length >= MAX_FILES) return;

    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true });

      for (const entry of entries) {
        if (files.length >= MAX_FILES) break;

        const fullPath = path.join(dir, entry.name);
        const relativePath = path.relative(rootPath, fullPath);

        // More robust ignore check
        const isIgnored = ignorePatterns.some((pattern) => {
          const parts = relativePath.split(path.sep);
          return parts.includes(pattern) || parts.some(p => p.startsWith(pattern));
        });

        if (isIgnored) {
          continue;
        }

        if (entry.isDirectory()) {
          walk(fullPath);
        } else if (entry.isFile() && /\.(ts|js)x?$/.test(entry.name)) {
          // Skip binary files (already filtered by extension, but good to be explicit)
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