# PAWS Beta — Development, CI and Hosting

> **Current release policy:** [AGENTS.md](AGENTS.md) (2026-12-11) governs release authorization. This document supplies technical or product guidance, not additional standing approvals or release gates. Applicable actual controls and explicit product requirements remain in force; ordinary defects are follow-up work.


**Repository:** `Alex1122341/Teaching-assignment-azure` (controlled Beta, not automatically synchronized with Experimental).

## Active architecture

- **Web:** Firebase Hosting at https://tester-teaching.web.app (project `tester-teaching`).
- **Identity:** Firebase Authentication supplies identity only; the University API verifies bearer tokens and SQL decides role/scope.
- **API:** University-hosted Windows Node runtime, temporarily exposed via approved Cloudflare HTTPS ingress; its source includes historically named `swa-*` adapters that **remain active**.
- **Business authority:** SQL Server `ITAPPVETOPSDB01` / `VetMed-Ops`. SQL UserProfile establishes roles/scopes; no browser-to-SQL connection.
- **Not an active target:** Azure Static Web Apps (`red-cliff-04871ca0f.5.azurestaticapps.net`). Legacy SWA static deployments, configuration, and CLI scripts have been removed. The Azure Static Web Apps resource and any GitHub/Azure credentials are separate infrastructure and are **not** deleted by a code change.

## Source organization

Browser source is under `frontend/pages`, `frontend/scripts`, `frontend/styles` and `frontend/assets`. Public filenames in `tools/static-assets.json` are unchanged: the shared builder packages those sources into the existing flat Hosting URLs. Run `npm run build` and preview `.deploy-static/`, not the source folder directly. See [repository layout](docs/architecture/repository-layout.md).

## Local build and tests

Require Node.js 22 and install workspace dependencies without deploying anything:

```powershell
npm ci
npm ci --prefix server
npm test
npm test --prefix server
npm run test:emulator
node tools/build-beta-release.js
node tools/verify-beta-candidate.js
node tools/beta-freeze.js --artifact .azure-production/app
node tools/beta-api-freeze.js --artifact .azure-production/api
```

The combined `.azure-production` artifact deliberately contains **both** `app/` (the complete allowlist in `tools/static-assets.json`) and `api/` (the separately protected University/API-compatible package). This naming is historical and is retained for compatibility with the tested build and deployment workflows. `tools/build-static.js` independently creates the Firebase `.deploy-static` directory from `tools/static-assets.json`.

Azure SWA-specific `staticwebapp.config.json` is not required. The only faculty-dashboard redirect is specified by `firebase.json`.

## Safe release

1. Make changes on a feature branch; inspect existing modules and add/update tests.
2. Preserve every allowlisted static file and the frozen API input set using `tools/beta-freeze.js` and `tools/beta-api-freeze.js`. Intentionally changed protected bytes need explicit, technically verified baseline promotion within the already authorized scope; no duplicate approval.
3. Run applicable PR checks and merge under the Owner's release authorization. Satisfy actual enforced CI and exact-artifact requirements for the supported path. Ordinary known defects and incomplete optional checks are recorded as follow-up, not additional Markdown gates.
4. Release the *already-tested* artifact through `.github/workflows/firebase-hosting-deploy.yml` using its exact source run ID and main SHA. `static_only` is an explicit optional mode that attests unchanged live API source, exact live API SHA, and identical full write-gate fingerprints before/after Hosting. The normal mode retains stricter controls.
5. Confirm Firebase public bytes, SQL/API health, 401 authorization, CORS and unchanged live write gates. CI green and merge **do not automatically deploy**.
6. Use the supported Hosting-only CLI equivalent `firebase deploy --only hosting --project tester-teaching` when authorized and when it meets applicable artifact and platform requirements; never deploy Firestore rules, indexes, Functions or SQL incidentally.

Personal Azure ACA/ACR publishing and deployment workflows have been retired. The University API runs on the school Windows server; retaining `deploy/aca/Dockerfile` as a frozen packaging input does not authorize or perform an Azure deployment. `.github/workflows/azure-sql-migration-test.yml` and the other SQL acceptance workflows remain for isolated database verification.

The `azure-beta-build.yml` name and `swa-api` source tree remain to avoid breaking the active combined build and University Node API runtime. **Do not delete them during static-host retirement.**

## Legacy Spark / Firestore setup (historical)

Earlier Firebase/Firestore business-data setup, Azure SWA releases, and PR-preview procedures are historical records, **not instructions for this Azure Beta repository**. Those notes remain in dated `docs/superpowers/` specs/plans, `agent.Ai/updates/` and Git history. Do not replay old source imports, enable Firestore fallback, or perform database migrations just because the deployment guide was updated.

For current permissions, source authority, no-silent-publication, privacy, current branch/release evidence and change procedures, read `AGENTS.md`, `agent.Ai/ARCHITECTURE.md`, `agent.Ai/WORKFLOWS.md` and the latest `agent.Ai/updates/`.
