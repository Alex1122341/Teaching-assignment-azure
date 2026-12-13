# PAWS Beta

> **Current release policy:** [AGENTS.md](AGENTS.md) (2026-12-11) governs release authorization. This document supplies technical or product guidance, not additional standing approvals or release gates. Applicable actual controls and explicit product requirements remain in force; ordinary defects are follow-up work.


Faculty teaching assignment, timetable and workload administration for UCVM. This is the controlled Beta repository, not the Experimental track.

## Repository map

| Directory / entry | Contents |
| --- | --- |
| [frontend/](frontend/README.md) | Browser pages, scripts, styles and public form templates |
| server/src/ | University Node API, authorization and business-domain logic |
| server/test/ | API and SQL-domain tests |
| database/ | SQL schema, migrations, permissions and rollback evidence |
| tests/ | Browser, build, security and immutable-release regression tests |
| test-support/ | Shared test harness and source-contract helpers |
| tools/build/ | Shared static packaging and source-path utilities |
| tools/ | Operational, migration and release tools; inspect each runbook before use |
| deploy/windows/ | University-hosted runtime and recovery setup |
| docs/ | Architecture, operations, accepted designs and historical evidence |
| agent.Ai/ | Agent continuity and decision records, not runtime code |
| .github/workflows/ | CI and separately authorized release workflows |

## Development

Use Node.js 22. Install locked dependencies with `npm ci` and `npm ci --prefix server`. Run `npm test`; `npm run test:emulator` includes Auth/Firestore security tests.

- `npm run build`: the Firebase static application in `.deploy-static/`.
- `npm run build:release`: the existing combined CI artifact.
- `node tools/verify-beta-candidate.js`: immutable static/API checks.

These commands do not publish a release. Serve the generated static folder, not `frontend/pages`, because production URLs intentionally remain flat.

## Deployment boundary

The active path is Firebase Hosting + Firebase Authentication -> University Windows Node API -> VetMed-Ops SQL Server. Firebase configuration stays at the root for CLI compatibility. Firestore is not the authority for teaching data. The legacy collaboration store (groups, Information Center announcements, and account audit) and first-password page still depend on Firestore. The maintenance banner still attempts a Firestore read that the tracked database rules deny; verify the deployed behavior before replacing it. The Azure retirement and directory cleanup do not authorize database changes, API upgrades or publishing.

The old Azure Functions wrapper and Docker build are retired. CI keeps the historical artifact name and `.azure-production` outer layout for existing consumers and rollback. The `api/server/` workspace is a native, locked University Node application. See [SETUP.md](SETUP.md), [AGENTS.md](AGENTS.md), and [the Azure audit](docs/azure-frontend-retirement-audit-20261022.md).

The current allowlist in `tools/static-assets.json` contains 96 public paths. The builder keeps their flat published URLs when resolving source under `frontend/`. The PR133 relocation evidence records the count for its own checkpoint.
