# No Cross-Layer Violations

Enforces architectural boundaries by restricting how different parts of your system can interact.

## Why it matters
Architectural layers (like `core`, `api`, `ui`) prevent "leaky abstractions." By restricting dependencies, you ensure that low-level logic (like database access) never directly depends on high-level concerns (like user interface logic).

## How to Configure
Define your layers in `twine.config.json` and specify which layers each one is allowed to depend on:

```json
{
  "layers": {
    "core": [],
    "logic": ["core"],
    "api": ["logic", "core"],
    "ui": ["api"]
  },
  "rules": {
    "noCrossLayer": true
  }
}
```

In this example, the `core` layer can't depend on anything, while the `ui` can only depend on `api`.

## How to Fix
- Move shared logic to a common "core" or "util" layer.
- Ensure that communication between layers happens through well-defined service or repository interfaces.
