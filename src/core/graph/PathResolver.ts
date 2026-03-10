import path from "path";
import fs from "fs";

export class PathResolver {
    private rootPath: string;
    private extensions: string[] = [".ts", ".js", ".tsx", ".jsx"];
    private tsConfigCache: any = null;

    constructor(rootPath: string) {
        this.rootPath = rootPath;
    }

    resolve(modulePath: string, containingFile: string): string | null {
        // 1. Resolve relative paths
        if (modulePath.startsWith(".")) {
            const absoluteBase = path.dirname(containingFile);
            const resolvedPath = path.resolve(absoluteBase, modulePath);
            return this.resolveRelative(resolvedPath);
        }

        // 2. Support tsconfig path aliases
        const tsConfig = this.loadTsConfig();
        if (tsConfig && tsConfig.compilerOptions && tsConfig.compilerOptions.paths) {
            const baseUrl = tsConfig.compilerOptions.baseUrl || ".";
            const paths = tsConfig.compilerOptions.paths;

            for (const alias in paths) {
                const aliasPattern = alias.replace("*", "(.*)");
                const regex = new RegExp(`^${aliasPattern}$`);
                const match = modulePath.match(regex);

                if (match) {
                    const targets = paths[alias];
                    for (const target of targets) {
                        const targetPath = target.replace("*", match[1] || "");
                        const resolvedAlias = path.resolve(this.rootPath, baseUrl, targetPath);

                        const resolvedFile = this.resolveRelative(resolvedAlias);
                        if (resolvedFile) return resolvedFile;
                    }
                }
            }
        }

        return null;
    }

    private resolveRelative(absolutePath: string): string | null {
        // 1. Try file with extensions
        for (const ext of this.extensions) {
            if (fs.existsSync(absolutePath + ext)) {
                return absolutePath + ext;
            }
        }

        // 2. Try index file in directory
        for (const ext of this.extensions) {
            const indexPath = path.join(absolutePath, "index" + ext);
            if (fs.existsSync(indexPath)) {
                return indexPath;
            }
        }

        // 3. Try exact path
        if (fs.existsSync(absolutePath)) {
            return absolutePath;
        }

        return null;
    }

    private loadTsConfig(): any {
        if (this.tsConfigCache) return this.tsConfigCache;
        const tsConfigPath = path.join(this.rootPath, "tsconfig.json");
        if (fs.existsSync(tsConfigPath)) {
            try {
                this.tsConfigCache = JSON.parse(fs.readFileSync(tsConfigPath, "utf-8"));
                return this.tsConfigCache;
            } catch (e) {
                return null;
            }
        }
        return null;
    }
}
