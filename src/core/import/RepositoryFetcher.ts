import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import os from "os";

export class RepositoryFetcher {
  private static TEMP_ROOT = path.join(os.tmpdir(), "twineengine");

  /**
   * Clones a Git repository to a temporary directory.
   * @param repoUrl The URL of the repository to clone.
   * @returns The path to the cloned repository.
   */
  static cloneRepository(repoUrl: string): string {
    if (!fs.existsSync(this.TEMP_ROOT)) {
      fs.mkdirSync(this.TEMP_ROOT, { recursive: true });
    }

    const projectName = repoUrl.split("/").pop()?.replace(".git", "") || "imported-project";
    const projectPath = path.join(this.TEMP_ROOT, `${projectName}-${Date.now()}`);

    try {
      console.log(`[RepositoryFetcher] Cloning ${repoUrl} into ${projectPath}...`);
      
      // Use execSync with detailed error capturing
      try {
        execSync(`git clone --depth 1 ${repoUrl} "${projectPath}"`, { 
          stdio: "pipe", // Change to pipe to capture stderr/stdout
          timeout: 60000 
        });
      } catch (execError: any) {
        const stderr = execError.stderr?.toString() || "";
        const stdout = execError.stdout?.toString() || "";
        console.error(`[RepositoryFetcher] Git Clone Failed:`, stderr);
        throw new Error(`Git clone failed: ${stderr || execError.message}`);
      }

      if (!fs.existsSync(projectPath)) {
        throw new Error("Git clone completed but directory does not exist.");
      }

      // Basic security check: max file count after clone
      const files = this.getFileCount(projectPath);
      console.log(`[RepositoryFetcher] Clone successful. Found ${files} files.`);
      if (files > 2000) { // Limit to 2000 files for now
        this.cleanup(projectPath);
        throw new Error("Repository is too large for analysis (max 2000 files).");
      }

      return projectPath;
    } catch (error: any) {
      console.error(`Failed to clone repository: ${error.message}`);
      throw new Error(`Repository clone failed: ${error.message}`);
    }
  }

  /**
   * Cleans up the temporary project directory.
   * @param projectPath The path to the directory to remove.
   */
  static cleanup(projectPath: string): void {
    if (fs.existsSync(projectPath)) {
      fs.rmSync(projectPath, { recursive: true, force: true });
    }
  }

  private static getFileCount(dir: string): number {
    let count = 0;
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name === '.git') continue;
        count += this.getFileCount(path.join(dir, entry.name));
      } else {
        count++;
      }
      if (count > 2000) break; // Optimization: stop counting if we exceed the limit
    }

    return count;
  }
}
