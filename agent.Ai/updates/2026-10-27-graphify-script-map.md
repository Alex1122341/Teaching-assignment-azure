# Graphify script map and lookup rule

> **Historical/task-scoped record (2026-12-11):** Past approvals, reviews, holds, no-deploy instructions and acceptance conditions below belong to the recorded task, not standing release gates. Current release policy: [AGENTS.md](../../AGENTS.md). Preserve factual evidence and applicable product/security constraints.


The owner requested a Graphify map and a persistent instruction to consult it every time script relationships are investigated. This applies to the current Teaching-assignment-azure / Beta / University SQL worktree; do not modify or index a different application as its replacement.

AGENTS.md now requires Graphify-first lookup, followed by current-source verification. Read `docs/architecture/script-dependency-graph.md` for regeneration and query commands. Local outputs are `graphify-out/graph.json`, `graphify-out/DEPENDENCIES.html` and `graphify-out/SCRIPT_MAP.html`; they are Git-ignored and excluded from application deployment. The overview aggregates444 communities; raw JSON retains all6,444 nodes /14,347 edges. Clustering ran on a copy with `--no-label` and did not replace raw relationships or invoke an external model.

Graphify0.9.97 ran code-only AST extraction without remote model calls. Its optional SQL parser was installed into the existing user-scoped Graphify environment.846 code files produced6,444 nodes and14,347 raw edges at source8547479171514203093def8b87428063fdfdea22. No dangling endpoints or exact duplicate edges were found; unsupported/symbol-free files and multigraph-projection loss remain documented limitations. `graphify update` indexed documentation as well during verification; restore a clean code-only output and use the documented extraction command instead.

Verified `createSwaSqlRuntime → createLeadershipAccessApi` as a direct extracted call at `server/src/runtime/swa-sql-runtime.js:120`, then confirmed the source. The HTML tree loads, expands server/src subsystems and resets; browser console returned no error/warning. Local preview is `http://127.0.0.1:19067/`; screenshot is in the private2026-10-27 preflight directory. The viewer uses D3's official CDN and may require horizontally scrolling back after a reset.

## Existing PR148 work continues

The Graphify work does not release PR148 or finish its multi-role acceptance. Exact8547479171514203093def8b87428063fdfdea22 passes all six isolated SQL workflows; Account SQL run40628160864/job122617982193 passes35 markers, including history/empty-year arrays and063 exact restore. Local full server1004pass/0fail/7skip; latest related frontend/auth/client76/76. Full root run40628160924 has1270pass/46fail/55skip; all remaining failures concern unpromoted immutable/historical runtime governance. No freeze exception/promotion was made, and emulator/artifact steps were skipped after root failed. Tim mapping/recovery preview, final independent product/governance review and coordinated release remain. No school061/062/063, Tim grant, Auth account creation, production restart, merge or release occurred here. Continue `2026-10-27-teaching-roles-management-ui.md`; do not reimplement Tasks1–3.
