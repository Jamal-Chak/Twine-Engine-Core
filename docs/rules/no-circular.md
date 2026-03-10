# No Circular Dependencies

Circular dependencies occur when two or more files depend on each other, either directly or indirectly. These cycles make code harder to reason about, test, and refactor.

## Why it matters
- **Maintenance**: Changes in one file in a cycle can have unpredictable side effects on others.
- **Testing**: It's often impossible to test a single module in isolation when it's part of a cycle.
- **Build Performance**: Some bundlers and tools struggle with complex cycles.

## How to Fix
1. **Refactor Shared Logic**: Move the common code causing the cycle to a third, lower-level module.
2. **Interface Abstraction**: Use interfaces or inversion of control to break the direct dependency.
3. **Dependency Inversion**: Ensure that higher-level modules do not depend on lower-level ones directly through concrete implementations.

## Rule Configuration
In `twine.config.json`:
```json
{
  "rules": {
    "noCircular": true
  }
}
```
