# CI/CD Integration

Automating your architectural audits ensures that no "architectural drift" occurs over time as your team grows.

## GitHub Actions
TwineEngine generates professional **SARIF** reports that integrate directly with the GitHub Security tab.

### Example Workflow (`.github/workflows/ci.yml`)

```yaml
name: TwineEngine Audit

on: [push, pull_request]

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
      - run: npm install
      - name: Run Twine Scan
        run: npx twine check --format sarif > results.sarif
      - name: Upload Results
        uses: github/codeql-action/upload-sarif@v2
        with:
          sarif_file: results.sarif
```

## Failure in CI
By default, the `twine check` command exits with code `1` if any architectural violations are found, which will automatically fail your CI build and block pull requests that violate your defined boundaries.
