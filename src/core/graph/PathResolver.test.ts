import { PathResolver } from "./PathResolver";
import path from "path";
import fs from "fs";

// Mock fs to avoid real disk access during path resolution tests
jest.mock("fs");

describe("PathResolver", () => {
    const root = "C:\\project";

    beforeEach(() => {
        jest.clearAllMocks();
    });

    test("should resolve relative path with extension", () => {
        const from = path.join(root, "src/index.ts");
        const to = "./utils";

        (fs.existsSync as jest.Mock).mockReturnValue(true);

        const resolver = new PathResolver(root);
        const result = resolver.resolve(to, from);
        expect(result).toBe(path.join(root, "src/utils.ts"));
    });

    test("should resolve folder to index file", () => {
        const from = path.join(root, "src/index.ts");
        const to = "./core";

        (fs.existsSync as jest.Mock).mockImplementation((p: string) => {
            return p.endsWith("core\\index.ts") || p.endsWith("core/index.ts");
        });

        const resolver = new PathResolver(root);
        const result = resolver.resolve(to, from);
        expect(result).toBe(path.join(root, "src/core\\index.ts"));
    });

    test("should return null for external modules", () => {
        const from = path.join(root, "src/index.ts");
        const to = "express";

        (fs.existsSync as jest.Mock).mockReturnValue(false);

        const resolver = new PathResolver(root);
        const result = resolver.resolve(to, from);
        expect(result).toBeNull();
    });
});
