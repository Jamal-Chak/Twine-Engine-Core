# 🧵 TwineEngine

[![CI](https://github.com/Jamal-Chak/Twine-Engine-Core/actions/workflows/ci.yml/badge.svg)](https://github.com/Jamal-Chak/Twine-Engine-Core/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Version](https://img.shields.io/badge/version-0.2.0--beta-blue.svg)](https://github.com/Jamal-Chak/Twine-Engine-Core)

**TwineEngine** is a specialized architectural linter for TypeScript projects. Unlike traditional linters that focus on code style, TwineEngine protects your project's structural integrity using AST-based dependency analysis.

## 🚀 Why TwineEngine?

- **AST-Powered Accuracy**: Uses the TypeScript Compiler API to extract static imports, dynamic `import()`, and CommonJS `require()` with 100% precision.
- **Architectural Guardrails**: Define layers (e.g., `core`, `api`, `ui`) and strictly enforce allowed dependency directions.
- **Fast & Incremental**: Optimized for large codebases with microsecond-level rule execution.
- **Developer First**: Features a real-time `--watch` mode and human-friendly table reporting.

## 📦 Quick Start

```bash
# Install (Global or Local)
npm install -g twine-engine

# Initialize configuration
twine init

# Run architectural check
twine check
```

## 🛠 Configuration

Define your architectural layers in `twine.config.json`:

```json
{
  "layers": {
    "core": [],
    "logic": ["core"],
    "api": ["logic", "core"],
    "ui": ["api"]
  },
  "rules": {
    "noCircular": true,
    "noOrphans": true,
    "maxDepth": 5,
    "noCrossLayer": true
  }
}
```

## 📊 Visual Analysis

TwineEngine can export your project's architecture to DOT format for visualization:

```bash
twine graph --output dot
```

## 📖 Learn More

- [Getting Started Guide](docs/guides/getting-started.md)
- [Rule Reference](docs/rules/index.md)
- [CI/CD Integration](docs/guides/ci-cd.md)

---
Developed by **Jamal Chak**
