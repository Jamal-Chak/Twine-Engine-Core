import { extractImports } from "./importExtractor";
import fs from "fs";

// Mock fs to provide synthetic source code for testing imports
jest.mock("fs");

describe("importExtractor", () => {
    test("should extract static imports", () => {
        const code = `
      import { x } from './a';
      import * as b from './b';
      export { y } from './c';
    `;
        (fs.readFileSync as jest.Mock).mockReturnValue(code);

        const imports = extractImports("test.ts");
        const paths = imports.map(i => i.module);

        expect(paths).toContain("./a");
        expect(paths).toContain("./b");
        expect(paths).toContain("./c");
        expect(imports[0].isDynamic).toBeUndefined(); // It's undefined by default now
    });

    test("should extract dynamic imports", () => {
        const code = `
      const x = await import('./dynamic');
    `;
        (fs.readFileSync as jest.Mock).mockReturnValue(code);

        const imports = extractImports("test.ts");
        expect(imports[0].module).toBe("./dynamic");
        expect(imports[0].isDynamic).toBe(true);
    });

    test("should extract require calls", () => {
        const code = `
      const fs = require('fs');
      const local = require('./local');
    `;
        (fs.readFileSync as jest.Mock).mockReturnValue(code);

        const imports = extractImports("test.ts");
        const paths = imports.map(i => i.module);
        expect(paths).toContain("fs");
        expect(paths).toContain("./local");
    });
});
