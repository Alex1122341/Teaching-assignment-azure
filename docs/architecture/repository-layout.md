# Repository organization and simplification

> **Current release policy:** [AGENTS.md](../../AGENTS.md) (2026-12-11) governs release authorization. This document supplies technical or product guidance, not additional standing approvals or release gates. Applicable actual controls and explicit product requirements remain in force; ordinary defects are follow-up work.


> **Historical PR #133 work journal (October 2026):** Its original unchecked implementation tasks are not current work orders. Inspect the present source tree and current `SETUP.md` before treating these items as unfinished.


## Goal and scope
The Owner requested additional cleanup in existing PR #133: make source easier to locate, simplify unnecessary repetition, and preserve the active application. Starting checkpoint: `8249a331a2069d2172db304cc7dff586a7f8df02`.

## Decisions
- Move all 95 public-source files out of the root into `frontend/pages` (5 HTML), `frontend/scripts` (74 JS), `frontend/styles` (15 CSS), and `frontend/assets` (1 public PDF template).
- Preserve public URLs, HTML script/style order, module-relative imports and all browser file bytes. This is a source-layout refactor, not a URL migration or business rewrite.
- Keep CLI configuration and dependency manifests at the root; they have tool-defined locations.
- Keep established server/domain, database, test, deployment and operational tool directories. Do not move operational scripts without evidence that every caller is updated.
- Replace the duplicated static copy loops with `tools/build/static-bundle.js`. Both existing build entrypoints delegate to it. No new package dependency is needed.
- Resolve source locations in one small explicit helper. Tests use `repositoryPath` or direct organized module imports; no global fs patch, symlink aliases or duplicate root files are introduced.
- Historical Git revisions must be read with their own source layout. `sourcePathAtCommit` recognizes the committed frontend README marker; immutable historical commits continue to use original paths. Firebase deployment reads its API-origin configuration from the requested commit, not the current checkout.

## Simplification audit
Removed: duplicate static-file copying/manifest-validation implementation in the two build entrypoints; root-level copies of browser source; ambiguous root file organization; the loose historical performance report (relocated, not erased).

Retained deliberately: runtime authorization and fail-closed legacy interfaces, frozen historical acceptance receipts, SQL migrations, shared `swa-*` University API modules, and deployed business functions. A small or apparently inactive module is not proven dead solely by its name. Deleting legacy approval guards, import recovery, role compatibility or security tests would require a separate dependency/behavior audit.

Deferred: split of the large `timetable.js` and `faculty-admin.js` into smaller business modules. Removal of non-database Azure deployment infrastructure is partly done: the ACA/ACR deployment workflows have been removed from active CI; `deploy/aca/Dockerfile`, the `swa-api` compatibility package and the `.azure-production` layout are retained pending a separate migration. Combining those changes with physical relocation would obscure review and regressions. Their current features and security gates remain intact.

## Verification contract
1. All four new layout tests fail on the pre-refactor tree (observed: 0 pass / 4 fail).
2. All 85 moved source files compare to immutable PR133 checkpoint content under existing CRLF canonicalization; the public manifest remains exactly unchanged.
3. Static and combined builds have the same public contents and URLs. Only allowlisted assets are packaged.
4. Missing/duplicate/traversal input and unsafe output paths fail closed; invalid input must not delete a previous good static bundle.
5. Root, API and Firebase Emulator regression suites; source and built-artifact freezes; exact-PR CI.
6. This historical repository-layout cleanup did not authorize database, live API, Firebase, production deployment, permission or write-gate changes. New work follows current Owner scope and root AGENTS.md.

## Existing protections
At the 2026-10-29 pre-PR151 main checkpoint, the reviewed runtime anchor is `2c87d5c6121284db36ade094b0652de6f2c3f91c`; `19d5042473917bc96434b141ab1f9a41f8e8eb1e` and `f78b10a…` were older checkpoints. Check the actual current `tools/beta-freeze.js` and `tools/beta-baseline.json` before claiming an anchor is live/current. `tools/beta-freeze.js` reads working assets from organized source but still compares every byte to immutable Git blobs. The previous product/governance receipt is checked against its historical accepted checkpoint, and new layout tests separately prove current source equivalence. Do not update reporting hashes to hide drift.

## Execution checklist
- [x] Inspect current PR branch, clean workspace and dependency paths.
- [x] Add failing layout tests.
- [x] Move sources, centralize build logic and retain public paths.
- [x] Update test imports/source reads and Firebase source-origin lookup.
- [x] Add root/frontend guides and preserve the historical performance report.
- [ ] Run complete test suites, review diff, resolve real regressions.
- [ ] Push to the existing PR branch, verify final CI and update PR evidence.
