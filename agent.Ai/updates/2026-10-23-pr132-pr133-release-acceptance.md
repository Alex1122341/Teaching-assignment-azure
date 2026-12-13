# Agent Update — PR132 / PR133 review and production release

> **Historical/task-scoped record (2026-12-11):** Past approvals, reviews, holds, no-deploy instructions and acceptance conditions below belong to the recorded task, not standing release gates. Current release policy: [AGENTS.md](../../AGENTS.md). Preserve factual evidence and applicable product/security constraints.


**Date:** 2026-10-23  
**Agent/model:** Codex  
**Repository:** Alex1122341/Teaching-assignment-azure  
**Task status:** COMPLETE

## 1. Goal

Review PR132 and133 to the deployment standard and publish accepted changes under the Owner's standing release authorization.

## 2. Starting breakpoint

Main188451ebf824359cc2dfc2a93395c4f3de32fb21; PR132 f6493426ec9ac05e5c70114bae9c90c1ee9a1ef7; PR1332fa23fc26974d986f16c337313a931f0dbc52b19. PR125 remains separate/incomplete. Beta recovery already published7e9c9977da07f69d. Dedicated Windows account is not a new prerequisite; Owner waived local tests/installations.

## 3. Work performed

Used two independent Standards/Spec reviewers on original fixed SHAs, then explicit independent integrated freeze reviews. Original132: Standards0, Spec2 P2. Fixed SQL/API mixed-case role mapping and full-scope dedup before display truncation in d1f4450; reviewer inspected corrections. Original133:0findings. Integrated restored main without force/rebase and preserved cultures-please-skirt-tba.trycloudflare.com. Organized both new132assets in frontend folders and retained immutable historical governance receipts. Separate product/governance pairs1332946257/44b83af and1328570198/c36f090, no protection exclusions.

## 4. Files / components changed

Product changes in merged PRs: PR133 source layout/shared packaging/retired frontend terminology;132 read-only leadership API and dialogs. This acceptance update, PROJECT_STATE and TASK_CHAIN are documentation only. Private build/publication/served-byte/screenshots remain in each review worktree's .superpowers/release-pr13x-20261023 and School P:\PAWS\Runtime\Acceptance\Leadership-20261023. Never add private runtime/CLI outputs or Hosting staging to Git.

## 5. Architecture / invariants affected

Firebase Hosting/Auth → existing Cloudflare ingress → School API → VetMed-Ops retained. Current87static assets,114API runtime+3protected inputs, shared immutable product8570198ebf5db7676072e9dc4c3d97f5885ae5d2. No SQL/schema/grant/dependency changes, new identity or gate expansion. Testing18788 remains separate. Installed candidate dependencies copied completely from accepted924cc67 locked graph; no npm installation.112server source/package files verified against immutable source.

## 6. Data / algorithm changes

Exact role labels canonicalized case-insensitively in SQL and API. Distinct full recorded scopes no longer collapse after200character display truncation. Public directory only delivers allowlisted role/scope/name/status/date fields. Faculty identity/DOE/contact/source fields remain server-side. No business data migrated or edited.

## 7. Tests / CI evidence

No local suites/installations/manual workflow dispatch. Automatic CI actually ran. PR13344b83 Build39976433267 exposed inherited expired-ingress assertion (1002pass/1fail/52skip), fixed current expected hostname while retaining historical receipt. Accepted133a6eaaca81d02fa9185517b442aae067dac4abc13: Build39976811078 and CalendarSQL39976810814 success.

PR132c36 Build39977392380: root1016pass/0fail/52skip; server839pass/1fail/5skip. Failure assumed a future Alberta DST fallback invalid under current cloud tzdata; replaced future transition fixtures with stable2025 history, retained2026midnight behavior and Intl runtime. Source: https://www.alberta.ca/albertas-new-time-system-abt. CalendarSQL39977392233 success. Accepted latest132head27ae3d77612a2cb437787504098183527e5178ad Build39978930807 SUCCESS. Retrieved artifact metadata12513130795,digestsha256:5f1b5f254954a8c18660a1bbeb32e8c0d553a66b713dc2a3ad030e1141a4c7f9; this PR artifact was not downloaded or represented as the local exact-main deployment package. Original and failed evidence retained.

Exact merged-main trees equal accepted PR-head trees. Both exact-main combined builds and all4source/artifact static/API freeze checks passed on installed Node22. Local builds, not invented official main-CI artifacts, were published under Owner authorization.

## 8. Live operations

RDC bounded read-only reconciliation2026-27: HICC36,CC55,VISC35 active linked Faculty. Candidate c36 on loopback18789,27gatesfalse, SQL200, anonymousdirectory/me401. Actual supplied Faculty normal Firebase sign-in: directory200,91HICC/CC+35VISC; no unexpected fields; adminRoles403. Same checks passed through public HTTPS after cutover. Tokens were not printed or written into release receipts.

PR133 merged main e4fdb6128dbf0e37f53636c9e849115885f1e0e8, Hosting version2c1b706245ac0491/release1792769183086000 at15:26:23.086Z;85/85served rawhashes match. Real Chrome authenticated timetable restored after reload.

PR132 merged main2664feef74e340d0b3df4a6f422663c571bc7731. Guarded School API cutover15:37:16Z: exact-main release identity, anchor8570198, all27gate values unchanged, loopback18787, same tunnel/TLS/current Windows identity. Verified c36 source folder retained (server bytes match merged main exactly); path label denotes staged package, not current releaseSHA. Recovery config refreshed with hash-pinned launcher/source manifest and private rollback backup. OldAPI924cc67/launcher retained.

Hosting-only87file deployment version0bf901b15bb72eef/release1792770014392000 at2026-10-23T15:40:14.392Z.87/87served rawhashes match exact-main staged artifact,0mismatches. Public runtime/SQL200, anonymousme401. No Firestore rules/Functions/Auth configuration, SQL write, paid Azure operation or data reset. Verified candidate-only18789 stopped after acceptance; source/dependencies/evidence preserved.

## 9. Current state after task

Main2664fee and API release2664fee, shared trust anchor8570198. Current Hosting0bf901b15bb72eef supersedes133's85file receipt. Recovery CheckOnly15:40:55.546Z RUNTIME_AND_ORIGIN_MATCH,siteReady/apiReadytrue,startedApifalse,startedTunnelfalse. Chrome reconnected after transient CDP timeouts. Actual UI: HICC/CC default88of91,Showall91of91; VISC default31of35,Showall35of35; truthful dates/status;Refresh returns91;Shift+Tab traps toRefresh;Escape returns focus to launching button. Screenshots hicc-cc-live.png,hicc-cc-all-live.png,visc-live.png saved privately. Both PR bodies updated with actual publication evidence.

## 10. Blockers / unresolved questions

None for132/133 release. Existing QuickTunnel/unattended reboot limitation persists; no stable Named Tunnel or new scheduled-task registration is claimed. Separate125 Testing DB still requires actual authorized SQL creation; no dedicated Windows account policy blocker introduced.

## 11. Exact current breakpoint

132/133 reviewed, merged, published and live accepted. Do not repeat release or evaluate current87assets against superseded13385file artifact. PR125 remains on separate worktree/branche584d42 with documented failed DBA-creation attempt.

## 12. Next safe action

Resume independent remaining tasks or125 after authorized database creation. Integrate latest main2664fee/frontend layout into125 with explicit conflict/freeze review before its future release; never restore the dead oldcharge origin. Preserve all private rollback artifacts and retained candidate dependency folder.

## 13. DO NOT REDO

Do not rerun CCC replacement, work-activity migration, SQL DDL, Auth provisioning or Testing initialization for this release. Do not restart a healthy API/tunnel, modify gates, install desktop prerequisites or claim a local test suite ran.

## 14. Suggested next-agent prompt

Read this acceptance receipt and live-verify only mutable state needed for the next task. Both132/133 are complete;125's School Testing database authority remains independent.
