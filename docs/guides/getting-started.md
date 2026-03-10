# Getting Started with TwineEngine

TwineEngine helps you maintain a clean architecture by automating dependency analysis and enforcing structural rules.

## Installation

```bash
# We recommend installing locally as a dev dependency
npm install --save-dev twine-engine-core
```

## Initialization

Run the following command to create a default `twine.config.json`:

```bash
npx twine init
```

## Running Your First Scan

Start by analyzing your project's current state:

```bash
npx twine analyze
```

This will output the number of files, total dependencies, and any existing circular imports.

## Enforcing Architectural Rules

To run the full suite of architectural checks:

```bash
npx twine check
```

If violations are found (e.g., orphan files or cross-layer dependencies), the command will exit with code `1`, making it perfect for CI/CD pipelines.

## Real-time Development

Keep TwineEngine running in the background to get instant feedback as you refactor:

```bash
npx twine check --watch
```
