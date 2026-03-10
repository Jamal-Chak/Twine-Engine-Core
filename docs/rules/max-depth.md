# Max Dependency Depth

Limits how deep a dependency chain can go (e.g., A -> B -> C -> D).

## Why it matters
Deep dependency chains are often a sign of high "coupling." They make code brittle—a change at the bottom of the chain can break everything above it in complex, non-obvious ways.

## Configuration
In `twine.config.json`:
```json
{
  "rules": {
    "maxDepth": 5
  }
}
```

## How to Fix
- **Flatten the graph**: Combine closely related small modules into larger, more cohesive ones.
- **Service Injection**: Use dependency injection to avoid long chains of concrete module requirements.
- **Interface Segregation**: Break large interfaces into smaller ones to reduce the number of modules a single file needs to know about.
