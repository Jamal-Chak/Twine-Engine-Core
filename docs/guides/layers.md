# Defining Architectural Layers

Architectural layers are the core of how TwineEngine enforces your project's structure.

## What is a Layer?
A layer is a logical grouping of modules that share a common purpose (e.g., `core`, `api`, `services`, `ui`). In TwineEngine, layers are defined by their directory names.

## Configuration
Layers are defined in the `layers` object within `twine.config.json`. Each key is a layer name, and the value is an array of other layers it is **allowed** to depend on.

### Example: Strict 3-Tier Architecture
```json
{
  "layers": {
    "core": [],
    "services": ["core"],
    "api": ["services", "core"]
  }
}
```

- **`core`**: Cannot depend on anything.
- **`services`**: Can only depend on `core`.
- **`api`**: Can depend on both `services` and `core`.

## Best Practices
1. **Minimize Dependencies**: Try to keep your `core` or `base` layers as lean as possible.
2. **One-Way Flow**: Avoid bidirectional dependencies between layers.
3. **Use Interfaces**: If a lower-level layer needs to "talk" to a higher-level one, use interfaces (Dependency Inversion).
