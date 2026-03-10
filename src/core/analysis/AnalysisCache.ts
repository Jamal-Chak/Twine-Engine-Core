import fs from "fs";
import path from "path";
import crypto from "crypto";
import { Import } from "../extractor/importExtractor";

interface CacheData {
    files: {
        [filePath: string]: {
            hash: string;
            imports: Import[];
            mtime: number;
        };
    };
}

export class AnalysisCache {
    private cachePath: string;
    private data: CacheData;

    constructor(projectRoot: string) {
        const twineDir = path.join(projectRoot, ".twine");
        fs.mkdirSync(twineDir, { recursive: true });
        this.cachePath = path.join(twineDir, "cache.json");
        this.data = this.load();
    }

    private load(): CacheData {
        if (fs.existsSync(this.cachePath)) {
            try {
                return JSON.parse(fs.readFileSync(this.cachePath, "utf-8"));
            } catch (e) {
                return { files: {} };
            }
        }
        return { files: {} };
    }

    save(): void {
        fs.writeFileSync(this.cachePath, JSON.stringify(this.data, null, 2));
    }

    getFileImports(filePath: string): Import[] | null {
        const absolutePath = path.resolve(filePath);
        const stats = fs.statSync(absolutePath);
        const mtime = stats.mtimeMs;

        const cached = this.data.files[absolutePath];
        if (cached && cached.mtime === mtime) {
            return cached.imports;
        }

        const content = fs.readFileSync(absolutePath, "utf-8");
        const hash = crypto.createHash("md5").update(content).digest("hex");

        if (cached && cached.hash === hash) {
            // Content is same even if mtime changed (e.g. git checkout)
            this.data.files[absolutePath].mtime = mtime;
            return cached.imports;
        }

        return null;
    }

    updateFileImports(filePath: string, imports: Import[]): void {
        const absolutePath = path.resolve(filePath);
        const stats = fs.statSync(absolutePath);
        const content = fs.readFileSync(absolutePath, "utf-8");
        const hash = crypto.createHash("md5").update(content).digest("hex");

        this.data.files[absolutePath] = {
            hash,
            imports,
            mtime: stats.mtimeMs
        };
    }

    getStats() {
        return {
            totalFiles: Object.keys(this.data.files).length
        };
    }
}
