import fs from "fs";
import * as ts from "typescript";

export interface Import {
  module: string;
  type: "relative" | "absolute" | "node_module";
  isDynamic?: boolean;
}

export function extractImports(filePath: string): Import[] {
  try {
    const sourceCode = fs.readFileSync(filePath, "utf-8");
    const sourceFile = ts.createSourceFile(
      filePath,
      sourceCode,
      ts.ScriptTarget.Latest,
      true
    );

    const imports: Import[] = [];

    function visit(node: ts.Node) {
      // static import/export
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
        if (node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
          const module = node.moduleSpecifier.text;
          imports.push({
            module,
            type: classifyImport(module),
          });
        }
      }
      // dynamic import() or require()
      else if (ts.isCallExpression(node)) {
        const expression = node.expression;
        if (
          ts.isIdentifier(expression) &&
          expression.text === "require" &&
          node.arguments.length === 1 &&
          ts.isStringLiteral(node.arguments[0])
        ) {
          const module = (node.arguments[0] as ts.StringLiteral).text;
          imports.push({
            module,
            type: classifyImport(module),
          });
        } else if (node.expression.kind === ts.SyntaxKind.ImportKeyword) {
          if (node.arguments.length === 1 && ts.isStringLiteral(node.arguments[0])) {
            const module = (node.arguments[0] as ts.StringLiteral).text;
            imports.push({
              module,
              type: classifyImport(module),
              isDynamic: true,
            });
          }
        }
      }

      ts.forEachChild(node, visit);
    }

    visit(sourceFile);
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