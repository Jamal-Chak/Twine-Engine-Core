
> twine-engine-core@1.0.0 twine
> ts-node src/cli/index.ts check --format markdown

≡ƒöî Loaded plugin rule: CustomPluginRule
## ≡ƒº╡ TwineEngine Architecture Report

**Status:** Γ¥î FAILED
**Total Violations:** 9
**Severity Score:** 60
**Execution Time:** 33ms

### Rule Summary

| Status | Rule | Violations | Time |
|---|---|---|---|
| Γ£à | `NoCircularDependency` | 0 | 2ms |
| Γ¥î | `NoOrphanFiles` | 3 | 13ms |
| Γ¥î | `MaxDependencyDepth` | 3 | 6ms |
| Γ¥î | `NoCrossLayer` | 3 | 10ms |
| Γ£à | `CustomPluginRule` | 0 | 1ms |

### ≡ƒÜ⌐ Violations Detail

<details>
<summary><b>NoOrphanFiles (3 violations)</b></summary>

- ≡ƒôä `C:\Users\Administrator\twine-engine-core\dashboard\app.js`: File has no inbound dependencies (orphaned)
- ≡ƒôä `C:\Users\Administrator\twine-engine-core\src\server\dashboardServer.ts`: File has no inbound dependencies (orphaned)
- ≡ƒôä `C:\Users\Administrator\twine-engine-core\verify_dashboard.ts`: File has no inbound dependencies (orphaned)

</details>
<details>
<summary><b>MaxDependencyDepth (3 violations)</b></summary>

- ≡ƒôä `C:\Users\Administrator\twine-engine-core\src\cli\index.ts`: Dependency depth 6 exceeds max 5
- ≡ƒôä `C:\Users\Administrator\twine-engine-core\src\core\storage\HistoryManager.test.ts`: Dependency depth 6 exceeds max 5
- ≡ƒôä `C:\Users\Administrator\twine-engine-core\src\server\dashboardServer.ts`: Dependency depth 6 exceeds max 5

</details>
<details>
<summary><b>NoCrossLayer (3 violations)</b></summary>

- ≡ƒôä `C:\Users\Administrator\twine-engine-core\src\core\storage\HistoryManager.ts`: Illegal dependency from layer 'core' to layer 'analysis'. Allowed: [graph]
- ≡ƒôä `C:\Users\Administrator\twine-engine-core\src\server\dashboardServer.ts`: Illegal dependency from layer 'server' to layer 'analysis'. Allowed: [core, interfaces, graph]
- ≡ƒôä `C:\Users\Administrator\twine-engine-core\src\server\dashboardServer.ts`: Illegal dependency from layer 'server' to layer 'analysis'. Allowed: [core, interfaces, graph]

</details>

