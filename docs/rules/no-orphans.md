# No Orphan Files

Detects files that exist in your source tree but are never imported by any other file.

## Why it matters
Orphaned files increase the complexity of your repository, bloat your build size, and can mislead developers into maintaining code that is no longer being used.

## Configuration
In `twine.config.json`:
```json
{
  "rules": {
    "noOrphans": true
  }
}
```

## How to Fix
1. **Delete the file**: If it's truly unused, remove it.
2. **Add Missing Import**: If it should be used, find where it's missing and import it.
3. **Exclusion**: If the file is a valid entry point (like a script or worker), you can exclude it in your configuration.
