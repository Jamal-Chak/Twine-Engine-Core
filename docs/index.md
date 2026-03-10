# TwineEngine Documentation

Welcome to the official TwineEngine documentation. Use the links below to learn how to keep your TypeScript architecture clean and resilient.

## 🚀 Guides
- [Getting Started](guides/getting-started.md) - Install and run your first scan in minutes.
- [Defining Layers](guides/layers.md) - Learn how to define architectural boundaries.
- [CI/CD Integration](guides/ci-cd.md) - Automate your architecture checks with GitHub Actions.

## 🛡️ Rule Reference
- [No Circular Dependencies](rules/no-circular.md) - Track and eliminate import cycles.
- [No Orphan Files](rules/no-orphans.md) - Identify unused files in your source tree.
- [Max Dependency Depth](rules/max-depth.md) - Prevent "spaghetti" chains.
- [No Cross-Layer Violations](rules/no-cross-layer.md) - Enforce architectural boundaries.

## 🔬 Core Concepts
- [AST Analysis](../README.md#why-twineengine) - Why we use the TypeScript Compiler API.
- [Dependency Graphs](../README.md#visual-analysis) - Understanding how Twine views your code.
