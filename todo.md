# TwineEngine – Stabilization & Product Direction TODO

## 🚨 PHASE 1 – STOP FEATURE EXPANSION
- [ ] No new analysis modules
- [ ] No new visualization features
- [ ] No performance optimizations
- [ ] No additional endpoints

Focus: structural integrity + product core only.

---

# 🧱 PHASE 2 – ARCHITECTURE RESTRUCTURE (CRITICAL)

## 1. Create Proper Core Boundary
- [ ] Create `src/core/`
- [ ] Move pure logic into:
  - [ ] `core/graph/`
  - [ ] `core/analysis/`
- [ ] Ensure core has:
  - ❌ No Express
  - ❌ No HTTP
  - ❌ No direct file system side effects (except clearly isolated snapshot module)
- [ ] Confirm core can run independently via simple function call

Goal: Engine must be framework-agnostic.

---

## 2. Separate Interface Layer
- [ ] Create `src/interfaces/`
- [ ] Move Express server into:
  - [ ] `interfaces/server/`
- [ ] Prepare future folders:
  - [ ] `interfaces/cli/`
  - [ ] `interfaces/github-action/`

Goal: Core engine must not know how it’s being used.

---

# 🧠 PHASE 3 – RULE ENGINE (THIS IS THE PRODUCT)

## 3. Define Rule Interface
- [ ] Create `core/rules/Rule.ts`
- [ ] Define:

```ts
export interface Rule {
  name: string;
  validate(graph: DependencyGraph): RuleResult;
}
4. Implement Core Rules

 NoCircularDependencyRule (wrap existing logic)

 NoOrphanRule

 MaxDependencyDepthRule

 NoCrossLayerRule (based on config)

Each rule must:

Return structured result

Include severity (info / warning / error)

Include affected nodes

5. Rule Engine Executor

 Create RuleEngine

 Accept:

Graph

Active rule list

 Return:

Summary

Violations

Severity score

Goal: Architecture governance layer.

⚙️ PHASE 4 – CONFIG SYSTEM
6. Add twine.config.json

 Define allowed layer dependencies

 Define enabled rules

 Define max depth

 Define severity levels

Example structure:

{
  "layers": {
    "analysis": ["graph"],
    "graph": [],
    "scanner": []
  },
  "rules": {
    "noCircular": true,
    "maxDepth": 5
  }
}

 Load config safely

 Validate config structure

Goal: Make Twine adaptable to different teams.

🚀 PHASE 5 – CLI ENTRY POINT
7. Build CLI

 Add bin/twine.ts

 Support:

twine scan

twine analyze

twine check

 Exit with non-zero code on rule violations

Goal: CI compatibility.

🧪 PHASE 6 – STABILITY
8. Add Basic Tests

 Graph construction test

 Cycle detection test

 Rule validation test

 Config parsing test

Minimum viable reliability.

📦 PHASE 7 – PRODUCT READINESS
9. Define Product Identity

 Write 1-paragraph product description

 Define target user (CTO? Tech Lead?)

 Define core value proposition

 Define 1-sentence differentiation