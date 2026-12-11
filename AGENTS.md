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
- This repository is the controlled PAWS Beta line; `main` is deployable only after the Owner-authorized PR merge, exact-main CI, and the directed Firebase Hosting release.
- At the 2026-10-04 stabilization start, `main` was `783777f2dd0693cbc521ebc625817872514c2ada`; do not merge or automatically synchronize the Experimental/Demo repository.
- Current controlled Beta URL is Firebase Hosting: `https://tester-teaching.web.app`. Legacy Azure Static Web Apps deployment workflows/scripts and routing config have been deleted from the current tree; their dated evidence remains in Git history. Do not revive SWA static deployment. The historical `swa-api/` and `server/src/runtime/swa-*` names still denote live University API dependencies and must not be removed by SWA-static cleanup.
- Do not commit feature work directly to `main`; use a feature branch / worktree and open a PR.
- Build the static bundle with `node tools/build-static.js`. `node tools/build-beta-release.js` still creates the combined `.azure-production/app` + `.azure-production/api` CI artifact consumed by Firebase Hosting and the University Windows API release tooling. Its historical Azure naming and frozen Dockerfile remain for artifact compatibility; ACA/ACR publishing workflows are retired. The Azure Static Web App routing config is no longer staged.
- A normal push never releases Firebase Hosting; P1 release is the authorized `firebase deploy --only hosting --project tester-teaching` after exact-main CI is green. Do not deploy Firestore rules, indexes, or Functions as part of Hosting release.

## Owner authority, release authorization and completion

- The PAWS Beta project and repository Owner is the highest and final decision-making authority for **internal project governance**, including scope, architecture, change acceptance, merge, release, recovery and rollback. The Owner may authorize a change authored by the Owner or by an agent acting for the Owner.
- A separate human reviewer, independent approval, second signature or additional approval record is not required by PAWS project governance. Independent human review is optional at the Owner's discretion. The Owner's explicit instruction in the task, chat, issue or pull request is sufficient authorization for the stated scope; do not require another approval of the same decision or fabricate an independent review. This rule supersedes older PAWS-only procedural requirements for second-person review, including historical release notes.
- When the Owner says `上线` or `直接上线` for the current change, treat that as final release authorization for that change. The default destination is PAWS Beta Live at `https://tester-teaching.web.app`. Use a different destination only when the Owner names it. Do not include unrelated features or expand the authorized scope.
- Continue through technical self-checks, tests, applicable PR and merge steps, exact-main CI, artifact and runtime integrity checks, the authorized deployment, and live verification. Preserve existing freeze, rollback and release-receipt requirements. Verify the deployed version and affected user workflow before reporting completion; an API health check alone is not website acceptance.
- For an emergency origin-only Hosting recovery, the Owner may directly authorize the narrowly scoped repair without second-person review. Verify the actual live Hosting version, approved existing connector and pinned runtime, full application-file inventory and exact origin-only delta, then use an authorized publication path. Do not change authentication, permissions, API/SQL, write gates, credentials or unrelated configuration.
- Owner approval is not a grant of University IT, SQL Server, Firebase or other third-party administrator permissions, and does not waive externally mandated controls. Do not evade enforced GitHub/hosting approval gates, authentication or access controls. Align obsolete PAWS-owned technical workflow requirements through explicit authorized configuration/code changes rather than bypassing them. Report any real external or technical blocker, along with completed steps, without demanding a redundant internal human approval.

## Frozen runtime contract

- The immutable static/API freeze is promoted only through an explicit Owner-authorized governance commit anchored to the accepted product commit. P1's protected static and API runtime changes require their own separate freeze-promotion commit and technical integrity checks in the same coherent PR; never add drift exceptions or silently move the anchor. A second human approval is not required.
- The active Beta architecture is Firebase Hosting → Firebase Authentication (identity) → temporary Cloudflare HTTPS ingress → University Node API → `ITAPPVETOPSDB01` / `VetMed-Ops`. SQL is the business-data authority; do not restore Firestore business reads or writes.
- **All** shipped static runtime assets are protected. Derive the current protected counts from `tools/static-assets.json` and `tools/beta-api-freeze.js`; preserve the full union with the frozen manifests.
- The protected set is the union of the files named by the current manifest and by the manifest stored in the frozen baseline commit, so removing a path from the mutable manifest cannot remove it from the freeze.
- `tools/beta-freeze.js` compares each protected file against the blob stored in the frozen baseline commit (via `git cat-file`), not against any working-tree hash file. Run it with `node tools/beta-freeze.js`, or with `--artifact .azure-production/app` to validate a built or downloaded artifact.
- `tools/beta-baseline.json` is documentation and live-site reporting only. CI never trusts it as the immutable source: a coordinated edit of a runtime file plus that JSON still fails because verification reads the baseline Git objects.
- Normal CI fails if any shipped runtime asset drifts from the baseline. Existing CI freeze checks must validate both the repository and build artifact; Firebase Hosting release remains a static-only `--only hosting` action.
- Changing the baseline is explicit future release work: it requires updating the frozen baseline commit reference, the manifest-derived protection, and the documentation together, in an explicit Owner-authorized change. It is never an implicit side effect of a feature commit.
- The feature branch is not live until its pull request is merged, exact-main push CI passes, and the directed Firebase Hosting deployment succeeds. Never treat a candidate build as a deployment.
- **After every PR merge**, rebuild the Graphify raw index and both views from the exact merged `main` checkout before further dependency tracing or release signoff. Record the merge SHA, extraction warnings/counts and graph hash; verify a representative relationship against source. Do not reuse the feature-branch graph. Follow `docs/architecture/script-dependency-graph.md`; generated graphs remain local and outside deployment artifacts.

## Repository layout

- **Before tracing script relationships** (imports, calls, build/release wiring, API-to-repository dependencies or change impact), consult the local Graphify index `graphify-out/graph.json`, relationship overview `graphify-out/DEPENDENCIES.html` or file/symbol tree `graphify-out/SCRIPT_MAP.html`, following `docs/architecture/script-dependency-graph.md`. Query the index first, then confirm its file/line references in current source. If the index is absent or relevant source has changed, regenerate it using that document; an absent graph edge is not proof of no dependency.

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
- P1 enables only accepted, separately gated Beta write domains: existing-session edits, session create/batch, safe assignment replacement, AFC single/batch, and self-service AFC requests. DOE editing, Faculty/Role master edits, session deletion, AFC decision/artifact writes, unrestricted SQL, and all Firestore timetable writes are separate gated domains (for example `facultyAdmin` / `doeAdmin` in `server/src/data/write-gates.js`), disabled by default and enabled only by separate authorization; they are not part of the P1 baseline.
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

Server-side, general-purpose routes authorize only the roles in `server/src/auth/role-policy.js` (`SUPPORTED_ROLES`). The isolated `published_office_reader` role is authorized only by its dedicated Published Office API guard and SQL published-release readers; it remains unsupported on every general-purpose route. The retired `other_office` role remains denied. Unsupported roles fail closed. `owner` normalizes to `adfa_general`, and `administrator` / `admin` normalize to `adfa_regular` server-side; `adfa_general` and `adfa_regular` remain recognized. `editor` and `viewer` are frontend display mappings to `faculty` only and grant no server-side permission; `other_office` is retired and fails closed server-side. Use the shared role helpers in `faculty-access.js` instead of inventing new role checks.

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
- Run `npm test` before claiming a change is complete.
- Run the Firestore/Auth emulator suite for security-rule changes when the environment is available.
- Preserve existing audit logging, stale-request protection, DOE calculations, and approval checks.
- Avoid unrelated refactors in a feature PR.
