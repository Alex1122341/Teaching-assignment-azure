# AGENTS.md

## PAWS Constitution

Before changing any person-name display or generated output, read and follow [PAWS_CONSTITUTION.md](PAWS_CONSTITUTION.md). The mandatory PAWS presentation is **Last name, First name**, through the shared formatter; preserve source identity and historical evidence. Include formatter coverage in review.

## Agent continuity memory

For UI work, follow [docs/ui-design.md](docs/ui-design.md): reuse existing components and tokens, preserve business/security contracts, and verify comparable synthetic screenshots before claiming visual completion.

If recent PAWS context is unavailable, begin with this `AGENTS.md`, then `agent.Ai/CURRENT.md`, then the task-specific policy/specification and exact PR diff. Use `agent.Ai/DECISIONS.md`, `PROJECT_STATE.md`, `TASK_CHAIN.md`, and dated `agent.Ai/updates/` only when a decision, prior operation, historical dependency or unresolved breakpoint requires them. Do not read the entire history by default.

The `agent.Ai/` directory is non-runtime continuity evidence. Never treat a dated note as a live SQL, CI or deployment receipt.

Provide **one concise handoff per substantive PR or major checkpoint**, not a new freeze/promotion/handoff note after every small commit. Update `agent.Ai/CURRENT.md` when verified repository status materially changes. Preserve chronological records rather than rewriting history; create a new `agent.Ai/updates/` entry using `UPDATE_TEMPLATE.md` when a substantial task actually needs a handoff.
For mutable facts such as PR heads, CI, live SQL counts, Azure configuration and deployed runtime, verify current evidence before acting.

## Repository and deployment source of truth

- Beta repository: `Alex1122341/Teaching-assignment-azure`.
- This is the controlled PAWS Beta line. Use the supported, Owner-authorized release path and its actually enforced platform and artifact requirements; no separate Markdown-only release gate is imposed.
- At the 2026-10-04 stabilization start, `main` was `783777f2dd0693cbc521ebc625817872514c2ada`; do not merge or automatically synchronize the Experimental/Demo repository.
- Current controlled Beta URL is Firebase Hosting: `https://tester-teaching.web.app`. Legacy Azure Static Web Apps deployment workflows/scripts and routing config have been deleted from the current tree; their dated evidence remains in Git history. Do not revive SWA static deployment. The Azure Functions wrapper in `swa-api/` is retired; the similarly named modules under `server/src/runtime/swa-*` still implement live University API behavior and must not be removed on name alone.
- Do not commit feature work directly to `main`; use a feature branch / worktree and open a PR.
- Build the static bundle with `node tools/build-static.js`. `node tools/build-beta-release.js` still creates the combined `.azure-production/app` + `.azure-production/api` CI artifact consumed by Firebase Hosting and the University Windows API release tooling. The historical artifact name and outer paths are retained for download and rollback compatibility. The API bundle uses `api/server/package.json`, the corresponding lockfile and `api/server/src`, not an Azure Functions host. ACA/ACR publishing and the Azure-specific Dockerfile are retired.
- A normal push never releases Firebase Hosting. Execute the authorized Hosting-only release through a supported path with its actual CI/artifact requirements. Do not deploy Firestore rules, indexes, or Functions incidentally.

## Release-first operating rule (Owner decision, 2026-12-11)

**When the Owner says "上线", "直接上线", "release" or "deploy" for a change, proceed with its authorized Beta release without asking for another internal approval. Release is the priority; perfection is not a release condition.**

- Ordinary functional bugs, UI/polish issues, noncritical regressions, optimization work, optional review/UAT, optional tooling and incomplete noncritical acceptance are follow-up work, not reasons to delay an authorized release. Record each material issue, its impact and a next step; do not falsely label it fixed or accepted. Run applicable checks and fix straightforward problems where practical without inventing an all-issues-closed requirement.
- Follow actual account permissions, applicable institutional and platform controls, enforced CI/release checks, artifact integrity and required deployment compatibility. Do not bypass enforced checks, falsify evidence, disable access controls or weaken security. Resolve actual failures using supported paths. Stop or isolate only an affected operation where evidence shows a material authorization/privacy breach, unsafe data corruption/loss, credential exposure, or critical outage. Continue unaffected authorized work where possible.
- The Owner's release instruction covers ordinary in-scope implementation, PR, freeze promotion, merge, deployment, and verification. It does not grant external permissions or authorize unrelated, destructive or account/role changes beyond the requested scope. Explicitly authorized product/business data scopes remain binding.
- Report "deployed with known issues" or "deployed, verification pending" when accurate. Never claim deployment or acceptance that did not happen.
- This is the single standing internal release policy across all Markdown. Historical HOLD/no-merge/no-deploy notes, duplicate approval or independent signoff, optional checks and past acceptance checklists do not create new standing release conditions. Preserve historical evidence, explicit product requirements, actual enforced controls and necessary rollback protection.

## Owner authority, release authorization and completion

- The PAWS Beta project and repository Owner is the highest and final decision-making authority for **internal project governance**, including scope, architecture, change acceptance, merge, release, recovery and rollback. The Owner may authorize a change authored by the Owner or by an agent acting for the Owner.
- A separate human reviewer, independent approval, second signature or additional approval record is not required by PAWS project governance. Independent human review is optional at the Owner's discretion. The Owner's explicit instruction in the task, chat, issue or pull request is sufficient authorization for the stated scope; do not require another approval of the same decision or fabricate an independent review. This rule supersedes older PAWS-only procedural requirements for second-person review, including historical release notes.
- When the Owner says `上线` or `直接上线` for the current change, treat that as final release authorization for that change. The default destination is PAWS Beta Live at `https://tester-teaching.web.app`. Use a different destination only when the Owner names it. Do not include unrelated features or expand the authorized scope.
- Proceed through applicable technical checks, PR/merge, artifact/runtime integrity, authorized deployment and live verification. Do not postpone an authorized release solely because of noncritical defects or incomplete optional acceptance. Record deployed version, known issues and verification status separately.
- For an emergency origin-only Hosting recovery, the Owner may directly authorize the narrowly scoped repair without second-person review. Verify the actual live Hosting version, approved existing connector and pinned runtime, full application-file inventory and exact origin-only delta, then use an authorized publication path. Do not change authentication, permissions, API/SQL, write gates, credentials or unrelated configuration.
- Owner approval is not a grant of University IT, SQL Server, Firebase or other third-party administrator permissions, and does not waive externally mandated controls. Do not evade enforced GitHub/hosting approval gates, authentication or access controls. Align obsolete PAWS-owned technical workflow requirements through explicit authorized configuration/code changes rather than bypassing them. Report any real external or technical blocker, along with completed steps, without demanding a redundant internal human approval.

## Frozen runtime contract

- Preserve immutable static/API freeze verification. Intentionally changed protected bytes require an explicit promotion to the accepted product Git-object anchor in the same coherent PR, with a separate promotion commit where the existing mechanism requires it. Current Owner release authorization covers this in-scope step; no additional internal approval or standalone prose receipt is needed. Never add drift exceptions or silently move the anchor. Documentation-only work does not require a new runtime anchor or application deployment.
- The active Beta architecture is Firebase Hosting → Firebase Authentication (identity) → temporary Cloudflare HTTPS ingress → University Node API → `ITAPPVETOPSDB01` / `VetMed-Ops`. SQL is the business-data authority; do not restore Firestore business reads or writes.
- **All** shipped static runtime assets are protected. Derive the current protected counts from `tools/static-assets.json` and `tools/beta-api-freeze.js`; preserve the full union with the frozen manifests.
- The protected set is the union of the files named by the current manifest and by the manifest stored in the frozen baseline commit, so removing a path from the mutable manifest cannot remove it from the freeze.
- `tools/beta-freeze.js` compares each protected file against the blob stored in the frozen baseline commit (via `git cat-file`), not against any working-tree hash file. Run it with `node tools/beta-freeze.js`, or with `--artifact .azure-production/app` to validate a built or downloaded artifact.
- `tools/beta-baseline.json` is documentation and live-site reporting only. CI never trusts it as the immutable source: a coordinated edit of a runtime file plus that JSON still fails because verification reads the baseline Git objects.
- Normal CI fails if any shipped runtime asset drifts from the baseline. Existing CI freeze checks must validate both the repository and build artifact; Firebase Hosting release remains a static-only `--only hosting` action.
- Changing the baseline is an explicit, verified part of the authorized release when protected files change. Update the frozen reference, manifest-derived protection and reporting documentation together; do not move the anchor as an incidental side effect.
- A feature branch or candidate build is not a live release. Record actual merge, deployment and verification separately. Resolve genuinely enforced CI/artifact failures through a supported path; do not treat optional checks as independent release gates.
- Refresh Graphify when useful for relevant code changes, dependency analysis or an Owner request. Use the relevant checkout and confirm relationships against source. A documentation-only merge, stale unrelated graph or unavailable optional tool does not block release. See `docs/architecture/script-dependency-graph.md`.

## Repository layout

- For dependency analysis, use current source directly or consult the local Graphify index and views when useful. The graph is a locator, not a prerequisite or proof of completeness. Confirm material relationships in source.

- Browser sources live in `frontend/pages/`, `frontend/scripts/`, `frontend/styles/` and `frontend/assets/`. Do not create duplicate browser files at the repository root.
- `tools/static-assets.json` continues to list **public URLs**, not source locations. `tools/build/frontend-paths.js` resolves source locations; `tools/build/static-bundle.js` is the single static packaging implementation.
- Build with `npm run build` and preview `.deploy-static/`; serving `frontend/pages/` directly does not reproduce the published URL layout.
- The current `tools/static-assets.json` lists 96 public paths. Use the manifest for the count at the revision under review and preserve published URL names when relocating source. Historical immutable revisions retain their original paths and acceptance receipts. Preserve file protection across renames.
- See `README.md` and `docs/architecture/repository-layout.md` for the directory map and scope. API/SQL logic and existing release artifact identity are unchanged by source organization.

## Application architecture

- Frontend: vanilla HTML, CSS and JavaScript.
- Authentication: Firebase Authentication.
- **Current deployed Beta path:** Firebase Hosting -> Firebase Auth -> Cloudflare temporary ingress -> University PAWS API -> University-hosted SQL Server `ITAPPVETOPSDB01` / `VetMed-Ops`.
- Database identity, role checks, and faculty scope are resolved server-side; no public SQL/RDP/SMB access is supported.
- P1's original scope covers existing-session edits, session create/batch, safe assignment replacement, AFC single/batch and self-service AFC requests. DOE editing, Faculty/Role master edits, session deletion, AFC decision/artifact writes, unrestricted SQL and Firestore timetable writes are outside the original P1 baseline. Existing separate write-domain gates, including facultyAdmin and doeAdmin in server/src/data/write-gates.js, remain default-off unless explicitly authorized for their domain; preserve server-side authorization and SQL permissions. Current Owner direction covering a domain is sufficient internal project authorization for that scope; do not enable unrelated or unrestricted writes. Preserve all application role checks, data integrity and external permission boundaries.
- DOE Summary / Faculty Dashboard is in P1 scope, but unknown contract DOE, role DOE, identity, FTE, rank, and stream are never inferred.
- Do not weaken Firestore rules to make a Beta UI feature work; Beta business authorization belongs in the University API and SQL.
- Do not add Firestore fallback to a Beta read path that has been explicitly activated on the University-hosted SQL Server.
- AFC original PDF uploads use their own gate and confidential storage, separately from absence and approval records. CCC replacement staging and commit use separate gates; commit requires an approved complete-year source and exact preview. Follow `docs/superpowers/specs/2026-10-17-ccc-full-replacement-design.md` before changing this workflow.

## Roles

Formal roles:
- `developer`
- `owner`
- `administrator`
- `adc`
- `lab`
- `hicc`
- `visc`
- `faculty`

Server-side, general-purpose routes authorize only the roles in `server/src/auth/role-policy.js` (`SUPPORTED_ROLES`). The dedicated `published_office_reader` role retains its historical key and is displayed as Other Office. Its separate guard permits only GET /api/v1/me, /api/v1/access/self, /api/v1/sessions and /api/v1/dashboard/leadership-directory. It reads the canonical live teaching calendar and current HICC/CC/VISC directory using the existing repositories and shared index.html UI, without Faculty identity, private work activities or write permissions. It is not a general-purpose supported role. The retired `other_office` role remains denied. Unsupported roles fail closed. `owner` normalizes to `adfa_general`, and `administrator` / `admin` normalize to `adfa_regular` server-side; `adfa_general` and `adfa_regular` remain recognized. `editor` and `viewer` are frontend display mappings to `faculty` only and grant no server-side permission; `other_office` is retired and fails closed server-side. Use the shared role helpers in `faculty-access.js` instead of inventing new role checks.

## Faculty privacy rules

For faculty-facing workflows involving other faculty members:
- Never expose another faculty member's UCID.
- Never expose another faculty member's email, DOE values, HR fields, AFC purpose/reason, or other confidential Faculty Directory data unless the user is authorized for those fields.
- AFC may be exposed to another faculty member only as binary availability: `Available` / `Unavailable`.
- Do not reveal why AFC makes a person unavailable.
- A timetable conflict may show the conflicting course and time because timetable data is already visible to authorized timetable users.
- Prefer sanitized derived documents over granting ordinary faculty read access to `/faculty`.

## Swap-request rules

- Faculty self-replacement requests list active faculty from a sanitized directory, not from login accounts alone.
- Candidate availability combines sanitized AFC availability with live timetable conflicts.
- `Sessional` and `Other` are valid replacement categories.
- `Sessional` and `Other` require a non-blank reason/note before submission.
- ADFA approval must resolve sanitized candidate keys through an admin-only mapping and re-check live availability before applying a change.
- Existing HICC group-swap behavior should not be broadened unless the task explicitly requests it.

## Testing and change discipline

- Add or update tests before implementation for behavior changes where practical.
- Run applicable tests, including `npm test` where relevant. Report genuine pass/fail/skip status and material known defects; do not claim unperformed acceptance. Follow the release-first rule and actual enforced checks.
- Run the Firestore/Auth emulator suite for security-rule changes when the environment is available.
- Preserve existing audit logging, stale-request protection, DOE calculations, and approval checks.
- Avoid unrelated refactors in a feature PR.
