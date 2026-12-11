# Script relationships - Graphify and source inspection

> **Current release policy:** [AGENTS.md](../../AGENTS.md) (2026-12-11) governs release authorization. This document supplies technical or product guidance, not additional standing approvals or release gates. Applicable actual controls and explicit product requirements remain in force; ordinary defects are follow-up work.


Graphify is an optional locator for imports, calls, frontend/API/SQL relationships, build wiring and change impact. Use it when useful, or inspect current source directly; confirm relevant relationships against source.

## Local index

- Machine-readable relationships: `graphify-out/graph.json`.
- Interactive relationship overview: `graphify-out/DEPENDENCIES.html`.
- Interactive file/symbol tree: `graphify-out/SCRIPT_MAP.html`.
- The output is local, generated and Git-ignored. It is never part of Firebase Hosting or the API artifact. Another checkout must generate its own copy.
- This index belongs to `Alex1122341/Teaching-assignment-azure` / Beta / University SQL. It does not describe the separate Pages / Firestore application.
- The HTML tree groups symbols by file and uses D3 v7 from `d3js.org`; its visible totals are not the full raw graph node count. Use `graph.json` for the complete extracted relation list. After expanding far to the right, scroll horizontally back to the root if Reset View leaves the container offset.

## Generate or refresh

**Refresh when relevant:** rerun code-only extraction and visualizations when source relationships change, dependency analysis needs them or the Owner requests them. Verify relevant relationships against current source. Missing, stale or unavailable optional graph tooling and documentation-only merges do not block a release; actual CI and artifact integrity checks remain applicable.

Use the installed Graphify CLI with its SQL extra (`graphifyy[sql]`). Run from the repository root:

```powershell
graphify extract . --code-only --no-cluster --max-workers 4 --force
graphify tree --graph graphify-out/graph.json --output graphify-out/SCRIPT_MAP.html --root . --label 'PAWS Beta script relationships'
```

Code-only extraction is local AST analysis; do not enable semantic extraction, remote model labeling or upload source just to refresh this index. `.graphifyignore` and the repository ignore rules exclude private inputs, dependencies, generated packages and scratch work. Review extraction warnings, including unsupported or symbol-free files. Regenerate after changes relevant to the relationship being investigated. Record the checkout SHA and dirty-source status with any acceptance evidence derived from a generated graph.

To regenerate the relationship overview, cluster a copy so Graphify cannot replace the full raw relationship list with its simple-graph projection:

```powershell
$graphVisualRoot = Join-Path (Get-Location) 'graphify-out/visual'
New-Item -ItemType Directory -Path "$graphVisualRoot/graphify-out" -Force
Copy-Item graphify-out/graph.json "$graphVisualRoot/graphify-out/graph.json"
graphify cluster-only $graphVisualRoot --no-label
Copy-Item "$graphVisualRoot/graphify-out/graph.html" graphify-out/DEPENDENCIES.html
Copy-Item "$graphVisualRoot/graphify-out/GRAPH_REPORT.md" graphify-out/GRAPH_REPORT.md
```

The graph exceeds Graphify's5,000-node visualization limit, so the overview aggregates444 communities and1,359 inter-community relationships. The full symbols and all raw edges remain in `graph.json`; use CLI queries for an exact script/function and the tree for its file location. `--no-label` avoids external model calls. Use the explicit code-only extraction command above rather than `graphify update`, which also indexed documentation in Graphify0.9.97 during verification. If an existing index contains a semantic/document layer, extract code-only into a fresh output directory and copy its graph/manifest back before rebuilding the views.

## Find a relationship

```powershell
graphify explain 'createLeadershipAccessApi' --all --graph graphify-out/graph.json
graphify query 'leadership access' --seed 'createLeadershipAccessApi' --budget 1500 --graph graphify-out/graph.json
graphify path 'createSwaSqlRuntime' 'createLeadershipAccessApi' --graph graphify-out/graph.json
graphify affected 'createLeadershipAccessApi' --depth 2 --graph graphify-out/graph.json
```

Use the exact node ID printed by Graphify if a label is ambiguous. Imports and calls are directed; an undirected path is a navigation aid, not proof of execution order.

## Confirm against source

The graph is a locator, not the authorization or release authority. Dynamic imports, browser globals, HTML script tags, runtime strings, stored-procedure names and SQL Server dialect constructs may be incomplete. Check source with `rg`, especially `tools/static-assets.json`, `tools/runtime-bundles.json`, HTML entry points and `server/src/runtime/swa-sql-runtime.js`. Never infer that an unmapped script is unused, remove a runtime dependency from the allowlist, broaden permissions, or promote a freeze solely because of the graph.

The 2026-10-27 extraction scanned846 code files and produced6,444 nodes /14,347 raw edges.101 files yielded no modeled symbols, including SQL Server permission scripts and some small browser wrappers. The multigraph diagnostic found no dangling endpoints or exact duplicate edges; converting to a simple graph loses different same-endpoint relationships. Preserve the raw JSON; do not use a projected count to claim complete call coverage. Exact counts and the source commit are recorded in `docs/audits/2026-10-27-graphify-script-map.json`.
