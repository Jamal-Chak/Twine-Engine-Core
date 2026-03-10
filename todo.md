📁 TwineEngine 2.0 – Strategic Roadmap

PHASE 1 — Foundation Upgrade (2–3 Weeks)
✅ Create Architecture Scoring Engine
    - Define scoring model
    - Circular dependency weight
    - Layer violation weight
    - Cross-boundary import weight
    - Output:
        - Numeric score
        - Severity breakdown
    - Store score in JSON output

✅ Refactor Rule Engine
    - Standardize Rule interface:
        - name
        - severity
        - weight
        - evaluate(graph): Violation[]
    - Allow rule weighting

✅ Add Persistent Result Storage
    - Create .twineengine/
    - Store:
        - scan timestamp
        - score
        - violation count
    - Enable historical comparison

PHASE 2 — Drift & Trend Tracking
✅ Implement History Tracker
    - Compare latest scan with previous
    - Calculate:
        - Violation delta
        - Score delta
        - New cycles introduced

✅ Add Trend Endpoint (Dashboard API)
    - /api/history
    - Return:
        - Scores over time
        - Violation trends

✅ Dashboard Trend View
    - Score graph
    - Violation growth chart
    - Highlight risk zones

PHASE 3 — GitHub PR Integration
✅ Create GitHub Action
    - On PR:
        - Run TwineEngine
        - Generate architecture report
        - Output summary comment

✅ PR Diff Analysis
    - Only analyze changed files
    - Calculate architecture impact delta

✅ Fail CI on Critical Violations
    - Configurable thresholds (minScore, failOnCritical, failOnError, failOnWarning)

PHASE 4 — Architecture Copilot
✅ Violation Explanation Engine
    - Convert violation to structured explanation:
        - Problem
        - Why it matters
        - Suggested fix

✅ “Explain This File” Feature
    - Analyze:
        - Number of dependencies
        - Role in graph
        - Risk level
    - Generate summary

PHASE 5 — Monetization Layer
✅ Add License Key System
    - Free:
        - CLI
        - Basic rules
    - Pro:
        - PR integration
        - Trend tracking
        - Advanced rules

✅ Add Cloud Dashboard Option
    - Store scans centrally
    - Team-level visibility
    - Add "Import Project" feature for GitHub integration

https://github.com/Jamal-Chak/Twine-Engine-Core.git


Below is a **focused `todo.md`** you and your team can execute to fix the **Import from GitHub / external repository issue** in TwineEngine. The goal is simple: make the **Import button reliably download a repo, scan it, and return analysis results to the dashboard.** :::writing{variant="standard" id="28451"} # TwineEngine – Import System Fix (`todo.md`) ## Goal Fix the **repository import pipeline** so users can import projects from platforms like GitHub and run the architecture analysis pipeline automatically. --- # Phase 1 — Diagnose Current Issue ## 1. Verify Import Button Trigger - [ ] Confirm the **Import button actually fires a frontend event** - [ ] Open browser dev tools → check **Network tab** - [ ] Verify request is sent to backend endpoint (example: `/api/import`) - [ ] Check console for JavaScript errors Expected result: ``` POST /api/import status: 200 or 500 ``` If no request appears → frontend handler is broken. --- ## 2. Verify Backend Route Exists Check `dashboardServer.ts`. You should have something like: ``` POST /api/import ``` Tasks: - [ ] Ensure route exists - [ ] Ensure JSON body parsing is enabled - [ ] Log incoming request Example debug: ``` console.log("Import request:", req.body.repoUrl) ``` --- ## Phase 2 — Implement Repository Fetcher TwineEngine needs a **RepositoryFetcher module**. Create: ``` src/core/import/RepositoryFetcher.ts ``` Responsibilities: - clone remote repositories - create temporary workspace - return project path Tasks: - [ ] implement `cloneRepository()` - [ ] create temp directory `/tmp/twineengine` - [ ] support HTTPS Git URLs Logic: ``` User repo URL ↓ git clone repo ↓ store locally ↓ return path ``` Edge cases to handle: - invalid repo URL - private repo - network failure --- ## Phase 3 — Connect Import Pipeline Modify server logic: ``` Import Request ↓ RepositoryFetcher ↓ FileScanner ↓ ImportExtractor ↓ DependencyGraph ↓ RuleEngine ↓ ScoringEngine ↓ Return results ``` Tasks: - [ ] connect repository path to `fileScanner.ts` - [ ] ensure scanner accepts dynamic root directory - [ ] confirm extractor parses imported repo files --- ## Phase 4 — Add Repository Filters Large repositories will break scanning if not filtered. Update `fileScanner.ts` ignore list. Ignore: ``` node_modules .git dist build coverage .next out ``` Tasks: - [ ] implement ignore directory filter - [ ] add max file count safeguard - [ ] skip binary files --- ## Phase 5 — Improve Error Handling Import failures must return clear errors. Cases to handle: ``` Repository not found Invalid Git URL Network failure No TypeScript files Scan timeout ``` Tasks: - [ ] implement try/catch in import pipeline - [ ] return structured error response Example: ``` { "status": "error", "message": "Repository clone failed" } ``` --- ## Phase 6 — Dashboard Feedback Improve UI feedback. Tasks: - [ ] show loading spinner during import - [ ] show progress messages: - cloning repo - scanning files - analyzing dependencies - [ ] display analysis results after completion --- ## Phase 7 — Testing Test with real repositories. Examples: ``` https://github.com/vercel/next.js https://github.com/expressjs/express https://github.com/nestjs/nest ``` Test cases: - [ ] small repo - [ ] large repo - [ ] invalid repo - [ ] repo without TypeScript --- ## Phase 8 — Security Hardening Prevent malicious repositories. Tasks: - [ ] enforce max repository size - [ ] limit scan time - [ ] sandbox temporary directories - [ ] prevent shell injection in clone command --- ## Phase 9 — Future Enhancements After basic import works: - [ ] GitHub OAuth login - [ ] repo selection UI - [ ] scheduled repository scans - [ ] pull request architecture analysis - [ ] cloud repository storage --- # Success Criteria Import should work like this: ``` User pastes repo URL ↓ TwineEngine clones repository ↓ Scanner analyzes TypeScript files ↓ Dependency graph built ↓ Rules executed ↓ Score generated ↓ Dashboard visualization updates ``` If this flow works reliably, the **Import feature is considered fixed**. ::: --- ## Practical tip When something like this breaks, don’t guess. **Trace the pipeline step-by-step:** 1. Button click 2. API request 3. Backend route 4. Repository clone 5. Scanner 6. Analysis One of those six is failing. Fix that stage and the whole system comes back to life. --- If you want, I can also show you **the single architectural upgrade that would make TwineEngine imports 10× more powerful** (something most dev tools miss): a **universal repository ingestion engine** that works with GitHub, GitLab, and local folders automatically.