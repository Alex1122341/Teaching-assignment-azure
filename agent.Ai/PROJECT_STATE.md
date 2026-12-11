> **Historical/task-scoped record (2026-12-11):** Past approvals, reviews, holds, no-deploy instructions and acceptance conditions below belong to the recorded task, not standing release gates. Current release policy: [AGENTS.md](../AGENTS.md). Preserve factual evidence and applicable product/security constraints.

## Current: UX-03 Change History search fix PR — 2026-11-03

Read `updates/2026-11-03-ux03-change-history-search.md`. Year filter and six columns verified working; keyword search now finds names typed "Last, First" as displayed. One API file; separate freeze promotion.

## Current: current MASTER DOE reconciliation — 2026-10-30

Branch `fix/doe-master-reconciliation-20261030` from verified main `beca0d9`. Two source-bound data transactions committed 111 audited operations; independent fresh SELECT readback passed every operation at 17:12:58 UTC. DO NOT REPLAY. All 195 numeric source role details match current SQL. Optional annual contract-reserve product `09ae583` and separate freeze governance `a7cc4d3` each passed independent review. New policy is Draft `0FFAECE8-3152-498D-9FDB-43B286E4270F` revision 2, structurally valid but impact has 107 unresolved source review rows. Owner explicitly retains three queried missing DOE/contract values as unavailable. Do not fabricate zero inputs or bypass publication gates. Existing Active policy unchanged; no merge/deployment. Final checks are running; Chrome detached during final Dashboard refresh. Private six-tab reconciliation workbook exists outside Git/Hosting. See `updates/2026-10-30-live-master-doe-reconciliation.md`.

## Previous: UX-07 AFC date edit PR (stacked on UX-01) — 2026-10-29

Read `updates/2026-10-29-ux07-afc-date-edit.md`. Product `3425cba`: office "Edit dates" (direct, history old->new), faculty "Change dates" on approved requests (new approval; old dates stay until approved; old request superseded), pending must be withdrawn. Migration 064 + gate `PAWS_AFC_EDIT_WRITE_ENABLED`; not applied/enabled. Merge UX-01 first.

## Current: UX-01 AFC Withdraw / Withdrawn wording PR — 2026-10-29

Read `updates/2026-10-29-ux01-afc-withdraw-wording.md`. Product `7dca82e` makes the admin AFC record removal say Withdraw / Withdrawn everywhere (list, filter, profile, messages, API errors); governance commit promotes the two-static/one-API freeze. No SQL/data/permission change. Awaiting review, merge and release.

## Current: Tim real roles accepted; finish existing-owner correction and PR148 release — 2026-10-28

Read `updates/2026-10-28-pr148-role-accepted-owner-picker.md`. Actual2grants/1audit confirmed by sameUUID twice; ExtraRolesEnabled=1, Faculty retained,505HICC+BovineVISC/date bounds verified. No duplicate operations, source/MASTER/profile changes or Firestorewrites. Existing Bovine owner actuallyTim(oldSeptember8source); oldGupta claim came from faultybase-rolepicker. Product2c87d5c corrects picker/currentownerretention,30relatedtests/independentreview pass. Separate one-static/one-API freeze, newofficialcandidatevisual check, exactmerge/mainGraphify/fullrelease and originalExcel remain. Live18787/Hosting/rules stillold.

## Current: PR148 real-role acceptance; retry persisted operation after GUID fix — 2026-10-28

Read `updates/2026-10-28-pr148-live-role-acceptance.md`. School061/062/063 installed, source/profile snapshots preserved. Two approved Tim grants committed once with one audit but oldcandidateAPI503 from uppercaseSQLGUIDs. ExtraRolesEnabled=0. NEVER submit a new operation: retry5d4e1c5a-b696-4cf2-8a1b-24a1548fc71e against corrected candidate. Product8df12ef38related tests green, including canonical own-name components; final governed freeze targetsit. Live18787/Hosting/rules unchanged; officialnewcandidate, realTim acceptance, exactmerge/mainrelease/Graphify and Excel remain.

## Current: PR148 MASTER compatibility accepted; final release gates — 2026-10-28

Continue `updates/2026-10-28-pr148-master-compatibility.md`. Product2974df3 passes all six SQL workflows; Account40694847142/job122838749541 has37 markers. Two fresh standards/spec reviews report no additional code findings. Separate freeze promotion, controlled full server, final root/emulator/artifact, Tim exact mapping/live roles and coordinated release remain. Every merge requires Graphify regenerated on exact merged main before tracing/signoff. No school061–063/grant/restart/merge/deploy.

## Current: Graphify-first script lookup; PR148 Task4 continues — 2026-10-27

Before tracing any script dependency or call relationship, consult `graphify-out/graph.json` / `graphify-out/SCRIPT_MAP.html`, then verify current source. Regenerate if absent or stale using `docs/architecture/script-dependency-graph.md`. Read `updates/2026-10-27-graphify-script-map.md` for the accepted graph evidence and current PR148 breakpoint. The generated graph is local-only; no release occurred.

Latest product0deedde includes Owner leadership catalog/preview/commit/history, own multi-role summary, scope/year guard, effective-HICC existing-owned collaboration and package-capability UI. Local full server1004pass/0fail/7skip; focused frontend34/34; synthetic desktop/narrow/long-name/preview/readback/history/keyboard/year-reset checks pass. The new SQL history test hit INSERT EXEC's outer transaction, then incompatible sqlcmd output options; fixtures corrected in441f886/b809f6b without weakening the standalone procedure guard. Fresh SQL35 proof is pending. Continue `updates/2026-10-27-teaching-roles-management-ui.md`; do not repeat Tasks1–3 or claim live roles/release. Original Excel unchanged in this continuation.

Latest8547479 supersedes that pending status: all six isolated SQL workflows SUCCESS; Account40628160864/job122617982193 passes35 markers. SQL062 empty arrays and stale frontend own-scope assignment were reproduced/fixed;76 related tests pass. Full root1270pass/46runtime-governance failures/55skip, no emulator/official artifact after root fails. Tim configuration/recovery, independent complete-branch product/freeze review and final coordinated release remain. Graphify is refreshed to8547479 and both generated views work; see its dated JSON receipt. No actual grant/new account/restart/merge/release.

## Prior checkpoint: PR148 scoped leadership SQL accepted; identity/workflow next — 2026-10-27

**Newest:** Own effective identity is now mounted in candidate source for access/self and Teaching Assignments; latest full server991pass/0fail/7skip. Scoped queue/capabilities and awaited profile/package/history rechecks are implemented. Review reproduced approval scope expansion (6fd5526/run40608758073); hardened061/062 now bind approved definition and assignee windows plus complete recovery values. SQL063 source/actual acceptance/guarded exact rollback implemented after expected missing-feature RED (c8f1a46/run40608110192). New hardened061–063 actual SQL proof remains pending; prior27-marker success applies only to eba55eb. No live migrations/grants/accounts/deploy/merge. Read updates/2026-10-27-teaching-roles-workflow-integration.md first; then collect SQL and complete Task3/4. Keep anchorcb4298c until final reviewed product promotion.

Task2 accepted in isolated SQL at eba55eb: run40605457721/job122543708622 passes27 required060/061/062 markers, including recorded VISC area/date bounds, exact HICC, concurrent commands, atomic audit/replay and guarded used/unused rollback. Owner API/repository are implemented but unmounted. Local current81focused pass; earlier full server975pass/0fail/7skip after installing pinned npm dependencies, new full suite collection pending. Root full1275pass/32expected unfinished freeze drift/56skip; anchorcb4298c unchanged. Task3's request-time Calgary/year identity composer is tested locally, not wired. No live061/062/Tim grant/new Auth identity/restart/deploy/merge. Owner authorizes extra suitable Faculty login only if needed; none created. Continue updates/2026-10-27-teaching-roles-sql-accepted.md and the new multiple-role plan. Original workbook remains under acceptance.

## Historical: PR148 multiple-role initial foundation — 2026-10-27

Latest continuation:52 focused checks pass for source/date/overlap/version-bound grant intent, retained empty-list ABA epoch, canonical snapshot reader and original account/collaboration. SQL061 foundation/guarded rollback and disposable actual-SQL acceptance are ready for Draft CI; no command/integration/live061 claim yet. Existing ScheduleVersion reused. Owner permits an additional suitably scoped Faculty Auth account only if needed; none created. Continue updates/2026-10-27-multiple-role-grant-foundation.md before the older checkpoint below; current local full-suite results and new SQL CI must be collected.

Pushed candidate8311e99 has all7CIgreen, official ZIP12752511137 verified; Calendar and actual Owner/Faculty read acceptance pass. Default-database service IAM and bounded reads are resolved. SQL060 is installed,15existing profile business values preserved,0access operations/audits; current Windows runtime is its only role member, pre-existing db_owner unchanged. Production API still e7d3ffec/ef2d053/27gates, Hosting95/95 matches PR14919d504. Candidate18789 has both new gates false. No merge/API restart/Hosting/rules release.

Owner then explicitly approved using Tim and extending this PR to concurrent Faculty + HICC/CC505 + VISC Bovine by year/dates. Tim has corresponding business appointments but no workflow assignee mapping; previous smoke covers Faculty only. Follow specs/plans2026-10-27-effective-multiple-teaching-roles.md sequentially. Pure policy committed5e0f9a1;9new tests pass, existing access/collaboration combined30/30. New bounded SQL-reader seam adds4tests; combined34/34 pass but no SQL061 function yet and not wired/live. New runtime is unfinished expected freeze drift; keep cb4298c anchor until independently reviewed new product promotion. Original Excel26/27 updated19cells/0styles, human signatures retained, SHA7c32bd52…1a9d43, SEC01 remains under acceptance. Exact receipts/paths and no-redo notes: updates/2026-10-27-service-acceptance-and-multiple-roles.md. Do not ask for HICC credentials again as a substitute for implementing the approved multi-role model.

## Historical: PR148 Calendar default / service access corrected — 2026-10-27

Product cb4298c implements teaching-only Calendar initial/Reset defaults with explicit work/Rotation opt-ins;38 focused checks pass and independent product/governance review has no outstanding findings. Current anchor protects96static/130API inputs. Existing DPAPI credential authenticates; earlier ADC-only absence diagnosis was wrong. After explicit action-time owner approval, five-permission pawsSqlCollaboration was bound to the existing verifier principal with default-database-only condition. School-server named-app bounded group/info/audit reads now pass; announcement document absent. Fresh final-head CI/artifact, full real-role adapters, SQL060 and coordinated API/Hosting/rules release remain pending. No business writes/restart/merge/deployment. Continue updates/2026-10-27-calendar-default-and-service-access.md and RELEASE_CHECKLIST.md; preserve legacy storage until University hosting transition.

## Historical: Ledger26–27 / PR148 candidate verified — 2026-10-26

Product179fa70 reviewed; governancec17f351 independently reviewed; candidate7a7ebde all seven workflows pass (root1299/server934/emulator1335,0fail; skips separate). Official PR artifact12708131502 digest and downloaded app/API freezes verified. Original Excel26/27 updated27cells with native features/formulas/signatures preserved;39/46/16passed/29open/1NA. PR remains Draft/unmerged/unpublished: server ADC_UNAVAILABLE blocks actual HICC/info adapter and role acceptance. This is separate from the waived Windows SQL account. Live APIe7d3ffec/anchoref2d053/27gates unchanged, latest main42622acf integrated. Continue updates/2026-10-26-effective-access-candidate-verified.md and RELEASE_CHECKLIST.md; do not replay imports, weaken rules, or restart production before credential readiness.

## Historical: Ledger26–27 initial implementation checkpoint — 2026-10-26

Owner explicitly reconfirmed Teaching-assignment-azure/Beta/SQL for26–27, then approved all five grilling recommendations and stopped grilling. Branch feat/effective-access-20261026, plan2026-10-26-effective-access.md, design/plan3548082. Fresh18:18Z95/95 public assets/main/APIe7d3ffec/anchoref2d053/27gates/SQL/401/CORS; read-only7readyOwners,3Admin,1Developer,2Faculty,1HICC,1VISC; SQLprofile still10columns/noAccessVersion. Account-access API/policy/repository core/new12tests pass, not wired/live. SQL060 and guarded disposable acceptance source prepared, actual SQL execution pending. Group/info server replacement, restrictive rules, runtime/client/UI, review/governance/full CI/merge/release and Excel26–27 remain. No production writes or deployment. Continue updates/2026-10-26-effective-access-started.md; previous future-Pages note does not override this explicit task target.

## Historical: Custom Reports23–25 published and original workbook updated — 2026-10-26

PR146/147 merged; deployed main e7d3ffec1609fef4b5b503ff92a21df6a8a4fafe, anchor ef2d053ff9963aad972c22ec6c3fa8fc53bcb149. Exact-main Build40364636235 passed root1252/server902/emulator1285,0fail; official artifact12670375863. Hosting1793035279588000/version5e4d032f63f916d8,95/95 public bytes match; API119inputs/27gates/SQL/CORS/401/403/recovery verified. Real Admin119/2710/201 and restricted History11; Faculty denied and Reports unmounted. Both accounts signed out, candidate stopped. Original Excel23–25 published/technical accepted; R01–R03 human business checks pending;39tasks/46checks/16passed/29open/1N/A. Latest Desktop AGENTS now selects Teaching-assignment/Pages/vista-teaching-lab for future development; local note aligned. This completed Beta release does not authorize architecture synchronization or more Beta development. Continue from updates/2026-10-26-custom-reports-published.md; do not redeploy or repeat imports.

## Historical: Custom Reports23–25 product implemented; review/release pending — 2026-10-26

Owner explicitly reaffirmed Teaching-assignment-azure/Beta/SQL; downloaded AGENTS note corrected at owner request. Branch feat/custom-reports-20261025, basec0970caf. Registry/adapters/API/runtime/client/lazy Reports tab implemented;160 Dashboard-related tests pass. Four selectable sources, per-source columns/conditions/sort, private snapshots, CSVcurrent/XLSXall. Slim10001-sentinel roster avoids ordinary200-row truncation. Synthetic browser downloads117/94/15 verified. Product independent review, separate freeze governance, full checks, coordinated API+Hosting release and original Excel23–25 remain pending. Report PR/merge/live status: the implementation described here is present in the HEAD main tree (see `server/src/reports/*`, `frontend/scripts/faculty-reports.js`, Reports tab); its merge PR, release and live acceptance still need separate verification — the earlier “no merge yet” statement is superseded for source presence. Follow plan docs/superpowers/plans/2026-10-25-custom-reports.md.

## Current: Custom reports23–25 target clarification — 2026-10-25

Owner requested all report families selectable. Branch feat/custom-reports-20261025 HEAD fc912804: registry/adapters committed; snapshot/export API and tests uncommitted, targeted25/25 pass. UI/runtime/release not completed. Latest user-supplied AGENTS points to Teaching-assignment/Pages/Firestore whereas existing explicitly selected Beta work uses Teaching-assignment-azure/SQL. Await pending target answer before dependent wiring or deployment. Preserve both directories and uncommitted work. See updates/2026-10-25-custom-reports-target-clarification.md.

## Current: PR145 published; custom reports23–25 await requirements — 2026-10-25

Rotation Calendar / independent Other working activities is complete and published. PR145/mainc0970caf, producta28f02dc, governancea280edd. Exact-main CI40258712593 SUCCESS; Hosting1792981645109000/d623422b9538772f;93/93 raw assets match officialartifact12623975651.119 API inputs,114 live API sources,27gates/recovery config unchanged. Local serial root1235/1288pass0fail53skip; mainCI root1236/server868/emulator1269 all0fail. Real published ADFA327/50 other ranges, exclusive current-weekRotation2; Faculty own2026–27 empty sample; both signed out. Original Excel updated27cells, human signoffs and39/43/16/26/1 totals preserved. Reports23–25 remain unimplemented; owner has been asked audience/privacy scope, first concrete reports and academic-year/history semantics. Resume only after answers from updates/2026-10-25-rotation-calendar-published.md. Do not rerun540 migration/413CCC replacement or republish local artifacts.

## Current: Rotation Calendar / Other work Dashboard — 2026-10-25

Published main62dfa3c is the base. Branch feat/rotation-calendar-workspace-20261025, independently reviewed product5826454: exclusive Rotation Year, scheduled CCC/Rotation projections, independent paginated Other working activities, display defaults08:30–16:30. Source evidence, DOE, API/SQL and27gates unchanged. Review fixes for Month overflow, canonical multiword search and overlapping time positioning verified. Separate93static/119API governance c0e404b awaits review; full CI/merge/Hosting/ledger and real-role smoke remain pending. Custom reports23–25 require owner clarification after this slice. Resume from updates/2026-10-25-rotation-calendar-workspace.md.

## Current: PR139–144 integrated release acceptance — 2026-10-25

PR139 delivered via140;140/143 already published. PR144 reviewed head5a2e292 passes full CI40221355164 and mergesc7ca3d9. Calendar141 + History142 product90b8c2f integrates all four histories; cancellation race fixed with three RED→GREEN regressions; focused80pass; independent product reviews clear. Separate92static/119API governance and final full candidate/main CI/Hosting-only publication remain pending. Current APIc2/trust50 and27gates unchanged. Follow updates/2026-10-25-pr139-144-integrated-release.md.

## Historical: Calendar search responsiveness on an open PR — 2026-10-24

Branch perf/calendar-search-responsiveness, PR open against main8bb40c6. Correction round for two review defects: product02388d6 (cancelled activity loads now report an explicit cancellation and are never cached; module-absent session-click fallback keeps the delegated binding) and separate governance26edea6 on top of productb7d9861. Static protection stays92 with three content changes (calendar-activities.js, calendar-search.js, timetable.js) and no addition or removal; API115+3 byte-identical. Root suite1222/1170/0/52; cancellation suite 9/13 failed on b7d9861 and passes13/13 now; A->B->A benchmark pass/fail/pass across baseline/previous/current. No SQL/auth/DOE/AFC/write-gate/config change. Not merged, not deployed; independent re-review pending.

## Historical: Saturday API recovery complete; new ingress candidate — 2026-10-24

School RDC is online. API/SQL/public HTTPS health pass at main8bb/trust58 with27 unchanged gates. Preserved old admin-owned PID/log evidence and ACLs; approved launcher copy changes only output directory, recovery config only launcher path/hash/log directory, backed up atomically. New temporary ingress gibson-strand-telecharger-governor.trycloudflare.com; product486ea03 changes only paws-api-origin.js, separate governancebb424dd. Focused58/governance5 and combined build/four freezes pass; independent supplemental repo review has no findings. Faculty/admin normal login enter Calendar; own/admin/other403 checks and Dashboard/Assignments verified through private GET-only bridge. Current Hosting still old origin, so not yet recovered frontend/publication. Fresh exact-head CI/artifact required; earlier884 CI40109471683 is historical. See updates/2026-10-24-saturday-runtime-recovery.md. No SQL/API/gate/CORS/ACL mutation or merge/deploy.

## Historical: PR140 supplemental name-search correction — 2026-10-24

Productfcc3623/governance8133ecd corrects aggregate searching by the displayed shared name label. Focused57/57, governance4/4 and actual1280/390 browser searches pass; independent supplemental review has no findings. Previous d441daf CI40103482274 was successful but is historical for this new product; fresh exact-candidate verification is required. API/SQL/permissions remain identical to main8bb. School RDC still offline, API DNS NXDOMAIN; no merge/deploy. Resume from updates/2026-10-24-office-search-acceptance.md. Do not redo initial UI or weaken the frozen runtime.

## Historical: PR140 integrated office candidate verified; release blocked — 2026-10-24

Branch feat/paws-workspace-release-ready-20261023, PR140 targets main8bb40c6. Final producta6c5092, separate governance4de4a3e;91static/115API+3inputs, main API/SQL unchanged. Whole-branch reviewer2Important fixed with regressions; targeted216 and corrected fixtures54 green. Full automatic run40102576801 atf42e01d SUCCESS (root1103/server854/emulator1136/supplemental62;0fail), merge checkout tree identical to HEAD; downloaded artifact12562494826 digest verified and artifact freezes pass. Local isolated server855/0/4skip; sequential build/all4freezes pass. Final documentation-only HEAD requires fresh CI before claims. Four-width synthetic screenshots and real own/admin/other403 read checks completed before later outage. Fresh Hosting87/87 matches main, raw rollback saved privately. API temporary DNS now NXDOMAIN and school RDC offline: release blocked, no merge/deploy. Native200percent zoom and complete populated lazy-tab visuals remain unverified. Preserve PR136/139 until accepted supersession; PR125 unrelated. Continue from updates/2026-10-24-office-workspace-release-candidate.md and docs/ui/office-workspace-release-20261024.md. Owner chooses recommended routine options; no approval loop.

## Current: integrated office workspace implementation — 2026-10-23

Branch feat/paws-workspace-release-ready-20261023 integrates current main8bb40c6 and UI139/138fdc1. Main role-period frontend/API/SQL repairs retained; final product and separate governance are pending. Active main anchor58daab3 is intentionally unchanged during product work, so UI drift is expected until reviewed promotion. Continue plan2026-10-23-office-workspace-release.md; owner selects recommended routine options, no approval loop. No live writes, merge or deployment.

## Current: Demo-guided Calendar workspace / stacked UI Phase 2 — 2026-10-23

Branch feat/paws-calendar-workspace-20261023 is stacked on open PR136 exact0baedfef; draft PR139 is published and attached. Product6447700, governance6381fc8: dated single-row weeks, removable content chips, adaptive64/224px Schedule navigation and width-aware Tasks; actual source helpers/handlers retained. Independent product/governance review complete;17 new tests and combined89static/115API build plus all4freezes pass. Final corrected Node22 full-root:1101total1048pass0fail53skip, exit0; test-only correction commit4a55faf. Synthetic seven-width before/after and light/dark/long/large/empty/loading/error browser evidence in docs/ui-evidence/phase2/. Local preview19041/after. Real-role/API negatives and native200%zoom remain unverified. Fresh main8bb40c6 includes merged PR137/138 role-period frontend/API/SQL repairs absent from this stack; preserve them and create a fresh integrated product/governance before retargeting to main. No merge/deploy authorization under latest UI directive. Next: guarded Faculty/Assignments shell adapters; reconcile main/PR136 and new governance before integration. See updates/2026-10-23-calendar-workspace-ui.md and docs/ui/paws-demo-alignment.md.

PR136 exact-head CI40004215338 succeeded at0baedfef; its earlier pending-final-CI statement below is historical. Do not treat that Phase1 result as Phase2 CI or reuse old live Hosting receipts.

## Current: office UI phase 1 / PR136 — 2026-10-23

Branch feat/paws-office-ui-20261023; product16027769, governance30f763d, PR136. Compact Schedule filters and searchable HICC/CC/VISC lists; actual synthetic screenshots and independent critique/fix completed. Targeted15/15 plus governance4/4 pass; final local1083tests:1030pass0fail53skip; sequential build/source/artifact freezes pass. CI40002951608 head46e6ed0 SUCCESS (root/server/emulator/container/allfreezes), final doc-only head requires fresh CI in PR136. Source inventory covers5routes, other populated views and native200%zoom remain unverified. See updates/2026-10-23-office-ui-phase1.md and docs/ui-design.md. Latest UI brief forbids automatic merge/deploy. Names PR135 remains published; do not roll back/redo live data. PR125 isolated.

## Current: person-name constitution published; UI inspection started — 2026-10-23

PR135 merged main9734d2d9ba6cd927dbec3585838689f235ed0e9f, product5a3117d4aec48b685e734651f4caa24d9050ba4f. Exact-main automatic Build39988089596 passed; Hostingd491d9394e8eb9d7/release1792773691703000 at16:41:31.703Z;87/87servedrawhashesmatch. School API live9734d2d/trust5a3117d,113sourcefilesverified,115APIinventory,27gatesunchanged. PublicHTTPS normalFacultylogin directory91HICC/CC+35VISC/publicfieldsonly/adminRoles403. RecoveryCheckOnlysiteReady/apiReadytrue;candidate18789stopped. Originaldata/audits/PDFs/signatures/DOE/Authunchanged;newPDFrenderer1.1.0. Names are complete. Next: requested Teaching Schedule/leadership UI density/search/consistency, local preview and desktop/narrow screenshots using existing code. See updates/2026-10-23-person-name-release-and-ui-start.md.


## Role & Appointment rowversion SQL root fix (candidate) — 2026-10-23

Previous Production release 49f34d0 remains live; the owner saw "Appointment version is unavailable" when editing Active Period. Read-only DB inspection proved existing SQL rowversion serialization was raw binary bytes, not hex; this is not a user mistake. New product 58daab3 corrects both SQL Dashboard queries and introduces additive stored-proc migration 058 (2 identical source conversion corrections), with no data/schema/permission/DOE changes. Keep the prior 035 migration unchanged, maintain strict optimistic concurrency and existing PR137 front-end guard. New SQL conversion TDD 3/3 passed. Separate immutable freeze governance/CI is pending; no SQL migration, merge or deployment is authorized by the latest user question. Review docs/role-appointment-rowversion-root-cause-20261023.md and agent.Ai/updates/2026-10-23-role-period-sql-rowversion-root-cause.md.
## Current: Role & Appointment version-format bug candidate - 2026-10-23

Branch fix/role-appointment-period-version-20261023 from main 9734d2d, product 4c23f7f. The exact UI error is Dashboard API HTTP 400 INVALID_ROLE_VERSION, not SQL concurrent-write HTTP 409. The browser and server now canonicalize only supported eight-byte SQL version forms (0x hex, bare hex and Buffer JSON); invalid tokens fail closed, 409 stale protection stays intact. Focused tests 11/11 and adjacent tests 113/113 passed. Freeze governance / exact PR CI require verification. No live DB/API/Firebase write or release. See docs/role-period-version-fix-20261023.md and agent.Ai/updates/2026-10-23-role-period-version-compat.md.
## Current: PAWS name constitution candidate — 2026-10-23

Branch feat/paws-person-name-constitution-20261023 starts from accepted main2664fee. Implements shared Last name, First name labels, structured/partial names, new output names and PAWS_CONSTITUTION.md; source identities, audits, immutable PDFs and DOE remain untouched. Product review corrections are in progress; no merge/deploy for this candidate. No local suites/install. Follow-on requested UI work targets Teaching Schedule and leadership lists after names acceptance.

## Current: PR132 and PR133 published and live accepted — 2026-10-23

Main/API2664feef74e340d0b3df4a6f422663c571bc7731,shared product8570198,Hosting0bf901b15bb72eef/release1792770014392000.87/87served rawhashes match; runtime/SQL200;27gates unchanged; actual Faculty directory91HICC/CC+35VISC/adminRoles403; Chrome dialogs/showall/refresh/focus accepted. Recovery siteReadytrue, candidate18789 stopped. Independent product/spec/governance review and latest exact-PR-head automatic Build39978930807 succeeded; no local suites/install. PR133's earlier85file receipt is superseded. No SQL data/schema/grant/Auth change. Read updates/2026-10-23-pr132-pr133-release-acceptance.md. PR125 remains separate/incomplete; its prior Azure-only-blocker statements below are historical and superseded by its approved School Testing design.

## Historical: HICC–CC / VISC directory candidate (not merged/released) — 2026-10-22

Read updates/2026-10-22-hicc-visc-directory.md and docs/hicc-visc-directory-20261022.md. Branch feature/hicc-visc-directory-20261022 on main 924cc676: Course List replaced by HICC–CC List / VISC List, read-only /api/v1/dashboard/leadership-directory (no DOE, no migration). Governance anchor 5b135df -> de4d3ca (static 87 / API 114 / protected 117) pending review. Production release blocked on Owner access; no live operations.

## Current: PR #133 source organization and build simplification - 2026-10-22

The Owner extended the same PR to tidy the repository. From checkpoint `8249a33`, all 85 browser sources moved into `frontend/{pages,scripts,styles,assets}` without changing public URLs or runtime bytes. Root files reduced from 96 to 11. Static packaging is shared in `tools/build/static-bundle.js`; test source resolution and exact-commit Firebase API-origin lookup follow the new layout. Immutable runtime anchor `f78b10a` stays unchanged. Initial 46 targeted checks passed; corrected path-harness suite passed 57 with one Windows symlink-permission skip. Final exact-HEAD CI remains the completion authority. No merge, database mutation or live deployment. See `docs/architecture/repository-layout.md`.

## Current: Azure frontend dependency retirement PR #133 — 2026-10-22

Draft PR #133, branch \`chore/retire-azure-frontend-coupling-20261022\`, starts from Beta main \`ad605dbb\`. Product commit \`f78b10a\` replaces stale Azure names in two published browser assets and updates related tests; 54 targeted tests passed. A separate freeze governance commit promotes this exact product commit; final CI acceptance still must be confirmed. Full audit: \`docs/azure-frontend-retirement-audit-20261022.md\`. No merge, SQL write or Production deploy. Independent PR #125 is blocked by retired non-DB Azure Testing architecture and must be reviewed separately.

## Current: faculty name display PR #131 corrected product SHA — 2026-10-22

PR #131 (`feature/faculty-display-last-first-20261022`) corrects the previous headless and legacy test breakage: browser-only name presentation now gracefully falls back when DOM globals are absent, the historical CCC freeze test stays pinned to its old product receipt, input-display separators preserve spacing, and only UI assertions are updated to `Last, First`. Final candidate product SHA `ba915e99ca06677d58e129f6fb671bd40d21600e`, prior product candidate `5948db79e8bccb4170c15a79bbbc127cfe37e155` superseded. Exactly 18 of 85 static protected files differ from original anchor, zero API/SQL source differences; governance follows product with no protected runtime blob changes. Initial PR CI at previous candidate returned 941 PASS / 40 FAIL / 52 SKIP; current SHA CI unverified. PR remains DRAFT, no merge/deploy. See `agent.Ai/updates/2026-10-22-faculty-name-ci-regression-corrections.md`.

## Current: Last-name-first display presentation-only PR — 2026-10-22

Branch `feature/faculty-display-last-first-20261022` starts at Beta `main` `924cc6761a3b2dfba4f19c2df912436cbd965b43`. Candidate product SHA `5948db79e8bccb4170c15a79bbbc127cfe37e155` changes the on-screen presentation of faculty names to `Last, First` with a single shared formatter and minimal render-time overrides. Protects original names/IDs for matching, filtering, writes and SQL. Exactly 18 of 85 existing static protected files changed; zero API/SQL changes; separate Freeze Governance promotion points to the product SHA. Regression and complete GitHub CI are pending. **NOT MERGED, NOT DEPLOYED.** See `agent.Ai/updates/2026-10-22-faculty-name-last-first.md`. PR #125 remains separate.

## Current: CCC Schedule PR #130 candidate verification — 2026-10-21

PR130 remains Draft/unmerged, branch `feature/ccc-schedule-readonly-20261021`. The last accepted starting main is `a46c3bd9075af146177b7a0b614a4955e829c2fd`. Product fix `0be27151369aff17c71419a9fc92a96d99b3e0cf` protects distinct CCC source end-date ranges in the UI and sets `Cache-Control: private, no-store` on every CCC Schedule API result; targeted tests were extended. These new code bytes have **not yet been independently executed/accepted**. Prior executor evidence at `c10c662da9e8d5f3ea6ab83a09b8ea4e822b97e4`: CCC focused22pass, server805pass/0fail/4skip, partial root229pass/2freeze-drift failures. Node22/npm ci remains stuck, emulator and SQL057 disposable testing unrun, GitHub Actions zero-step failures, independent product/security and freeze governance incomplete. No merge, production SQL057, API cutover or Firebase deployment. Next executor action: verify fresh HEAD, run dependency-free Node22 targeted tests and `node --check`, then collect full install/root/emulator/SQL evidence as available; do not claim earlier test totals cover new code. See `agent.Ai/updates/2026-10-21-ccc-schedule-cache-and-range-fix.md`.

## Current: CCC Schedule product corrected; freeze promoted to 5b135df — 2026-10-21

PR130 (Draft) product commit `5b135dfc91332a6fad29376d1d88d9acd33fd62a` fixes two reviewed defects: the CCC API rejected names longer than 256 characters although the SQL contract produces up to 260 (whole-year 503 from one long name), and the browser viewer aborted module setup when `firebase.auth()` threw before `initializeApp()`, so `PAWS_CCC_SCHEDULE` never existed and the top-bar button did nothing. `057` now also requires `paws.Course`. Freeze governance is anchored to that product commit: static 83→85 (adds `ccc-schedule.css`/`ccc-schedule.js`, changes `index.html`/`paws-data-client.js`/`timetable.js`, removes none), API 107→110 (three new CCC runtime files, removes none); `beta-freeze` `ok:true, protected:85`, `beta-api-freeze` `ok:true, runtimeFiles:110, drift:[]`, and the built artifacts reproduce the same source drift with no artifact-only drift. Server suite 810/806pass/4skip/0fail; the previously failing `verifyFreeze` governance assertions now pass. **Release is still blocked:** GitHub Actions jobs never start (account payment/spending-limit annotation, last success 2026-10-21T02:32Z), there is no disposable SQL Server for 057 execution/permission/rollback acceptance, no independent product or governance reviewer has approved, no production SQL credential is available, and the University API cutover is owner-side. No merge, no SQL057 on production, no API cutover, no Firebase release. Next: restore Actions, run exact-head CI, execute SQL057 on an isolated instance, obtain independent review, then coordinate SQL/API/Hosting. See `agent.Ai/updates/2026-10-21-pr130-product-fixes-and-freeze-promotion.md`.

## Current: Availability local acceptance complete; cloud CI handoff — 2026-10-21

Latest cloud follow-up reports Node22/full Git/PowerShell/Java/Docker restored and root964/0fail/52skip; one server recovery test fails before hash validation. Local unchanged test reproduces exact error with TEMP inside repository and passes with normal external TEMP. Cloud path itself must still be verified. Keep recovery restrictions intact; next cloud prompt verifies external temp then targeted/server tests. SQL image/emulator/GitHub403 and40-character SHA receipt remain unresolved. See updates/2026-10-21-availability-cloud-recovery-temp-diagnosis.md. No source, HEAD or deployment changes.

Cloud return: unsupported Node24, missing historical Git objects/PowerShell/disposable SQL and HTTP403 emulator/GitHub access prevent valid acceptance. Owner-pasted SHA was39 characters; local checked target is32f3dd0fc06ba07aaa875f2e65838d7cf14b1931. Preserve local passing results, require prerequisite-first cloud verification, and keep this target stable. New cloud-result records are local/uncommitted; no source changes or network CI polling. See updates/2026-10-21-availability-cloud-environment-blocked.md.

PR124 remains unmerged on feature/faculty-availability-single-20261020. Product370c30a21d99ae7227f97f1e0cb781864c674768 preserves latest main33c4e9f History restoration and original23e35c8 Availability bytes; independent product READY85 affected tests. Governancead2493629420fe66e107f95a75c222e3457f60f4 READY,193 protected paths,247 current/historical hashes and7 mutation checks preserved. SQL056 applied once with106 business-table fingerprints/counts, original schema/permissions/memberships and27 gates unchanged. Actual Node SQL contract, pagination, canonical teaching241, work143, AFC37 and role5 samples passed; these are not authenticated API acceptance. Current live API33c4e9f/a3317b1 and SQL healthy; old2731631/a0c candidate is loopback18793 only and MUST NOT be cut over over newer History. GitHub Actions09e5 jobs never started due payment/spending-limit restriction; owner says temporarily cannot resolve, complete local checks. All local checks complete: root1016/964pass/52skip, server802/798pass/4skip, emulator1016/997pass/19skip, all0fail. Build/static/API artifact freezes and191-file local ZIP verification pass; local bundle is not a CI artifact. Original progress Excel updated only12 scoped evidence/date cells plus2 row heights; other statuses and human signoffs preserved. Real Admin/Faculty API/browser acceptance outstanding; browser connection currently times out. See docs/faculty-availability-archive-reconciliation-20261020.md and plan-scoped progress. Do not replay056, earlier540 migration, MASTER source imports, CCC replacement or DOE publication/recalculation. Blocked report: docs/faculty-availability-acceptance-release-report-20261021.md. Next: restore Actions, obtain fresh exact-head CI/artifact, complete real authenticated acceptance, then exact-main coordinated release; preserve every remaining gate. Owner now requests CI checks in a separate cloud conversation: provide an exact-HEAD prompt at each CI gate; do not create that conversation, poll or rerun CI here. See updates/2026-10-21-availability-local-acceptance-ci-handoff.md.

## Current: owner superseded reset, restoring original grouped Dashboard History — 2026-10-20

Dashboard display now reads preserved historical SQL AuditEvent/DOE sources from 2026-10-05 UTC, groups by real submission, shows all academic years by default and keeps field/role allowlists. Owner expressly supersedes only 2026-10-20 display-reset floor; no SQL audit, migration, DOE, AFC, role, My History or Calendar Changes mutation is authorized. Candidate product `a3317b1d30b1caa66c81ee5f4be2932f941b565b` on `feat/dashboard-history-archive-restoration-20261020`; freeze promotion, CI, PR and full real-data release still pending. See `docs/dashboard-history-archive-restoration-20261020.md`.

## Current: Owner-approved Dashboard History one-time presentation reset — 2026-10-20

Fixed Dashboard-only SQL read baseline at `2026-10-20T21:13:42.660Z`; keep all underlying AuditEvent/DOE audits and other History scopes. Branch `feat/dashboard-history-reset-baseline-20261020` product `573dbe468eb23b177d92317f9a6e3ec04d2c94ec` from main `15dd7390d613bd3bd2163f411b81bc4ffdf22fd1`; code/tests are candidate-only until freeze governance, full CI, PR acceptance and separate real-data University API/Hosting release. No SQL deletion, replay, migration, DOE publish, recalculation, or changes to 27 gates. See `docs/dashboard-history-reset-baseline-20261020.md`.

## Current: Azure SWA static-hosting code retirement candidate — 2026-10-19

Owner requested unused Azure Static Web Apps release code removal. See `agent.Ai/updates/2026-10-19-retire-azure-swa-static.md`. Branch `chore/remove-retired-azure-swa-static-20261019` (base main `9fcabc0`); removed static-only Azure workflows, PS deployer, SWA config and associated tests, retained Firebase Hosting + exact artifact freeze and University API/SQL/ACA runtime. **Candidate only:** PR, CI, merge and deployment status must be verified; no live mutations performed. Do not delete `swa-api/` or `server/src/runtime/swa-*` due to active API dependencies.

## Current: MASTER source applied; PR120 empty-search SQL acceptance - 2026-10-19

Read updates/2026-10-19-master-source-applied-empty-search.md. Live API6bc6a64/b5d3376 healthy. Approved CCC161→413 receiptB76EFA22,appointments139/held4 receipt860D6463,trainees110/held8 receiptF888977C all committed once;school/local private recovery verified. Existing role/override/raw supervision DOE protected. PR119/main501e9ed exact-mainCI39279311555 green,186files equal live. One fresh valid sourceDraftA0C1E7FD revision2 created;227matched/18mismatched/7missing/1removal/3unresolved, old policies/facts intact, no publication/recalc. Actual ADFA stats329/73 and119-row full/1-row filtered CSV verified. Original Excel source-applied snapshot4ef4d21c needs final Draft/fix phase. New real self empty-search test found SQL NULL projection; PR120 SQL055 narrowly fixes explicit[] and guarded rollback, final independent review one Important reproduced/fixed24focused green; full/SQLCI pending. No runtime/freeze change, no migration/source replay. OneDrive hash changed but0 cell/formula changes against approved snapshot.

## Current: MASTER6bc6a64 released; trusted Draft CLI follow-up - 2026-10-19

Read updates/2026-10-19-master-released-draft-cli.md. PR118/main6bc6a64 is LIVE: SQL052-054,101 attested API files,Hosting81 protected matches, all27 gates unchanged,98 existing table fingerprints/counts unchanged. Exact-mainCI39261350102/SQL39261350093 green;186 candidate/main files raw-identical. Task8 source application still pending. Actual fresh Draft transaction rolled back because SQL clone returns flat metadata while MASTER expects a bundle; new CLI-only adapter and2regressions23/23green, focused independent review/CI pending on fix/master-draft-hydration-20261019. No static/API runtime or freeze changes in this follow-up. Original source unchanged; latest private comparison243matched/13held among256, one new appointment aggregate safe. Keep failed private Draft output, fresh retry path. Exact413CCC preview confirmation remains mandatory; no540replay or Active publication/recalculation. Original Excel needs release/source refresh. Recovery configs repinned/CheckOnly; task not installed.
## Current: MASTER product fixes verified; separate freeze review pending - 2026-10-19

Read updates/2026-10-19-master-review-fixes.md, docs/master-assignment-refresh-acceptance-20261018.md and the plan-scoped ledger. Tasks1-7 implemented; one fresh reviewer found5 Important, all reproduced and fixed in one pass at b5d3376. Fullserver772/768pass4skip0fail; affected68 and runtimecontracts65 pass. SQL39258233965 all four modes green with actual aggregate/history/transactions/races/rollback markers. New credit holds incomplete/changed applied DOE. Governance candidate promotes894090c->b5d3376, static81/API103runtime106protected, no path removal; needs separate governance review and fresh full root/CI/artifacts. Draft PR118; no live schema/data/gate/policy/merge/release. Original Excel updated56 scoped cells preserving native parts/signoffs; final phase refresh remains. Exact fresh413 CCC preview confirmation required; no540replay.

## Current: MASTER Tasks1-5 accepted; Task6 trainee API candidate - 2026-10-18

Read updates/2026-10-18-master-trainees-candidate.md and plan-scoped ledger. Draft PR118, sequential implementation. Task5 at b4ad21c passed complete CCC SQL CI39187518020, actual v2/legacy races and rollback markers. Complete source remains413=402+11. Task6 API/repository/HTTP CSV56 focused tests pass; SQL054 candidate, not executed yet. Source333 assignments includes4 inactive; active110rows/329 assignments. No live schema/data/policy/gate/deploy changes. Tasks6-8 remain; exact destructive CCC preview confirmation required later. Original progress Excel implementation update outstanding.

## Current: MASTER Tasks1-4 accepted; Task5 complete-CCC candidate active - 2026-10-18

Read updates/2026-10-18-master-ccc-candidate.md and the plan-scoped ignored ledger. Draft PR118; native sequential implementation. Task3 engine SQL accepted d3d92fd (CI39186051541), Task4 slot/public/personal/timing/legacy-receipt/rollback accepted8cafbd0 (CI39186919075; all actual markers checked). Task5 candidate42 focused pass, trusted adapter preserves413=402+11; source adapter manifest FEB1009B4353AD42648617A9738A548EE8BC9D663B0AC92AE82560A9753737C6. Changed SQL053 and replacement paths need fresh SQL CI, compatibility/races, and recovery export verification. No live schema/staging/data/policy/gate/deploy changes. Preserve DOEmismatches, CCCcommitfalse, original540 AFC migration; Tasks5-8 remain. Exact destructive source manifest confirmation still required later. Original progress Excel not yet updated for this implementation phase.

## Current: MASTER Task2 accepted, Task3 engine candidate active - 2026-10-18

Read updates/2026-10-18-master-engine-guard-candidate.md and the plan-scoped ledger. Draft PR118 on feat/master-assignment-refresh-20261018; Task1 a807add/parser21pass. Task2 SQL accepted at024fb90:39185897459 has actual transaction, four observed races and MASTER_EMPTY_ROLLBACK_OK markers. Task3 candidate focused63pass; source/engine guard, fresh exception-preserving Draft, private Plan comparison implemented; changed SQL needs new CI. Prior251 source comparison has242 executable agreement+1 departed identity excluded+2mismatch+6missing. No live writes/policy/gate/release. Preserve DOE differences, CCCcommitfalse, no540replay; Tasks4-8 remain. Continue native sequential execution without another design prompt.

## Current: MASTER Task1 parser implemented; Task2 active — 2026-10-18

Read updates/2026-10-18-master-parser-task1-implemented.md and the plan-scoped ignored ledger. Owner approved exact plan/native execution. Task1 a807add/focused21pass; accepted private Plan v3 has70appointments/50rotation roles/413CCC slots/11Locum/22annualCCC allocations/113trainees. Task2 uncommitted service/repository and9pass1SQLskip; SQL/CLI/DTO guard not implemented. Root982/923pass7freeze-fail52skip (promotion stillTask8); server713/706pass4timeouts3skip, affected41tests pass bounded rerun. No live writes/release; preserve DOE holds, CCCcommitfalse, no540replay. Continue sequentially without another plan permission prompt.

## Current: MASTER design approved; implementation plan review pending — 2026-10-18

Read updates/2026-10-18-master-refresh-implementation-plan.md. Owner approved design; concrete8-task plan saved at docs/superpowers/plans/2026-10-18-master-assignment-refresh-implementation.md, self-reviewed against spec/current interfaces. Preserve native sequential implementation plus final independent review. Await concrete plan confirmation per writing-plans, then executing-plans/Task1 synthetic TDD. CCC annual22 allocations distinct from413slots; fresh policy clone must includeExceptions=true/reuseWorkingDraft=false. No code/schema/data/policy/gate/deploy/test operation this planning turn. Existing private discrepancies and source evidence unchanged; no540replay or DOE overwrite.

## Current: MASTER source reconciliation; design review pending — 2026-10-18

Read updates/2026-10-18-master-source-reconciliation.md and docs/superpowers/specs/2026-10-18-master-assignment-refresh-design.md. New feature branch from d9a200a; source34sheets/hash cb85141c. Private owner workbook saved under Desktop/PAWS进度管理/outputs/master-20261018. CCC413slots=402resolved+11Locum versus161current; not committed. Exact engine251comparisons:243match/2differences/6sourceDOEabsent. Preserve mismatching DOE; no broad recalculation, no540replay, CCCcommitfalse. HICC/VISC periods, new/removed appointments and Trainee tab need implementation after design review. Live d9a200a/894healthy; no SQL business writes, source import, merge or deployment. Original ledger39tasks43checks remains unchanged. Private source data stays outside Git and synthetic lab.

## Current: SWAP DOE columns released; Excel current — 2026-10-18

Read updates/2026-10-18-swap-doe-columns-released.md. PR117/main d9a200ade6ff7c664fbab4ef7c022277853c3014 and accepted anchor894090c5204f8df97671b0dc4588f661534bad32 are LIVE after exact-mainCI39137313144.176 candidate/main rawfiles identical;school93filesattested/2API changes;Hosting79/79,SQLhealthy,27gates unchanged;32protectedtable fingerprints/counts unchanged. NoSQLmigration;SQL050/051 remains. Outgoing Current/Course/Projected DOE;candidate Availability,raw Contract,Current,pre-SWAP Remaining,Projected separate. Independent reviewsReady,root971/919pass52skip andserver704/701pass3skip0fail;CIroot919/API700/emulator952/final65 all0fail. Excel29checks15pass13open1N/A,S04technicalpass,S01/S02manual/fullSWAP retained. Recovery school+desktop repinned/CheckOnlyhealthy,taskNOTinstalled. Never replay540 or enableCCCcommit without approvedsource/exactpreview. This post-merge continuitycloseout is local pending future docsintegration.
## Current: SWAP DOE column update reviewed; final acceptance/release pending — 2026-10-18

Read updates/2026-10-18-swap-doe-columns-candidate.md. Branch feat/swap-doe-columns-20261018 from main55813f8;product894090c and governance1dfd7f9. Outgoing Current/Course/Projected DOE;candidate Availability,raw Contract,current Remaining and server Projected separate columns. Independent product Ready,19UI/17API checks;executor fullserver704total701pass3skip0fail. Static79/API95/98protected unchanged;root/governance review/PR/CI/artifact/releasepending. Live55813f8/d7e4887/SQL050-051 remains healthy. No new SQL migration needed;preserve27gates,CCCcommitfalse and completed540migration. Previous History release/Excel28checks14pass13open1NA complete.
## Current: History/PDF/template released; Excel current — 2026-10-18

Read updates/2026-10-18-history-record-originals-released.md. PR116/main55813f81b8fe2d7a1f6fd95178e79a993e3953c5 and accepted anchor d7e4887 are LIVE: SQL050/051,93 attested API files,Hosting79/79. Exact-main CI39134175843/39134175883 success;176 files raw-identical to candidate.31 protected tables/counts unchanged,all27 gates identical,CCC commitfalse. History compact six columns/academic-year full-authorized keywords/exports; CCC genuine header-only template; optional record-linked PDF and faculty-own archive/download. Original Excel28 checks14pass13open1N/A;H02/F03/C08 technical passed;H01/F02/C07/O01 still manual. Recovery school+desktop config repinned;CheckOnly healthy,task NOT installed. Never replay540 or blindly reapply050/051. Local post-merge continuity changes are uncommitted pending future docs integration.
## Current: AFC/CCC released; original Excel updated; human acceptance pending — 2026-10-17

Read updates/2026-10-17-afc-ccc-released-excel-acceptance.md. PR115/main27d339b and exact-main CI39065616080 passed. SQL048/049, API27d339b/9eb2daf and Hosting are LIVE;79/79 public raw bytes match,91 school source files attested,28 protected tables/counts unchanged. New gates: AFC form=true, CCC stage=true, CCC commit=false; old24 unchanged. Fresh SQL540activities/540recovery/161CCC,0forms/stages/CCC receipts. Original Excel25checks=11pass/13open/1N/A; tasks12/14 updated. Open PR0; accepted-but-unreleased0. Real source/actual PDF/native picker/new live tab interaction, existing13checks and restart installation/reboot remain. Never replay540 or blindly apply048/049. Recovery config repinned/CheckOnly healthy, task NOT installed.

## Current: Task12/14 product accepted with review corrections; governance/release pending — 2026-10-17

Read updates/2026-10-17-afc-ccc-product-and-governance.md. Product9eb2daf on feat/afc-form-ccc-replacement-20261017 implements AFC original uploads and whole-year CCC replacement; fullserver684pass/3skip, parser33, SQL39064333728 incl six observed races/rollback passed. Independent review Important fixed RED→GREEN, Minor existing target faculty GUID label deferred. Separate freeze promotion to9eb2daf/fullCI/PR/release/Excel pending. Live6b5e744/331a636/SQL047 unchanged; never replay540. CCC commit stays closed until approved complete source and exact preview. Existing approved runtime identity allowed.

## Current: PR114 merged; login live; human task installation remains — 2026-10-17

Read updates/2026-10-17-startup-recovery-pr114-merged.md. Ops PR114/main3632b89 and exact-main CI39043651675 passed.160 runtime artifact files identical to live6b5e744/331a636; no redundant app redeploy. Login/SQL047/API/Hosting restored and verified. Recovery scripts on school server P:\PAWS\Runtime\Recovery validated in CheckOnly/export-only, NOT installed. Human local credential registration, reboot acceptance and fixed hostname remain. Original Excel09–11 live/pending manual acceptance;9pass8open1N/A;12–14 preserved. Never replay540 migration.

## Current: login restored; restart recovery prepared — 2026-10-17

Read updates/2026-10-17-login-restored-startup-recovery.md. PR113/main6b5e744 and anchor331a636 are LIVE: SQL047/API/Hosting released after exact-main CI39041652862;77/77 public bytes match; Chrome login/timetable restored. No540 replay. Startup scripts independently reviewed and real-server CheckOnly/TaskScheduler XML validated; copied P:\PAWS\Runtime\Recovery, NOT installed. Full-root tests/ops PR pending. Human local credential registration and reboot acceptance remain; no fixed hostname, so Quick Tunnel origin changes still require reviewed frontend update. Original Excel09–11 now live/pending manual acceptance;9pass8open1N/A;12–14 retained.

## Current: login outage ingress recovery — 2026-10-17

Read updates/2026-10-17-login-outage-recovery.md. SaturdayrebootstoppedAPI/tunnel; oldquickhostnameNXDOMAIN. Deviceonline, accepted9287APIrestoredSQL200; newverifiedcharge-concerning-hypothesis-represents.trycloudflare.com ingress. Product331a636/configonlyandseparategovernanceReady; candidate/mainCI+coordinated047/API/Hostingpending. No540replay. Ownerrequeststartup/healthscripts,noNamedTunnelavailable; prepareafterloginrelease.

## Current: history CI contract correction — 2026-10-17

PR112 product0798408/governance95ad477 reviewed Ready. Both95ad SQL suites passed. Build39035901918 found10stale pre-history test expectations; eight test files corrected without runtime changes,119/119local and60/60independent pass. Fullroot/retry pending. Read updates/2026-10-17-history-ci-contract-corrections.md. School device offline, SQL047/API/Hosting deferred;540migration never replay. OriginalExcel09–11验收中/待发布.

## Current: history09–11 reviewed product; final CI and release preparation — 2026-10-17

PR112 accepted product0798408fa819f6040953ccf325d5cfb5e06ca7fc, feat/faculty-change-history-20261016 in Beta .worktrees/faculty-change-history-20261016. Shared SQL history/My/Calendar/Dashboard filters and complete CSV/realXLSX implemented. Independent whole-branch review and scoped corrections Ready. Fullserver651/654+3skip/0fail; realChrome synthetic desktop/mobile and changed-surface48/48 pass. SQL through0b47765 passed; accepted0798408 SQL39035297902 pending. Separate freeze promotion to0798408: static77/API81+3=84, no exceptions, governance review pending. School remote device offline; SQL047/API/Hosting/live acceptance deferred. No live release this phase. Never repeat completed540 migration. Read updates/2026-10-17-faculty-history-candidate-and-release-blocker.md.

## Historical: approved540 migration complete; history09–11 next — 2026-10-16

PR111merged9394db6/exact-mainCI38999106281success; SQL046applied, no runtimebytechanges from9287/3d. Actual540Calendar/1receipt/540recoveryrows/0exactAFC/0RemoteWorkactivities, receipt743D9E51-EC04-469F-B634-2E0E8CBE3AE8. PrivateUTF16LErecovery529712bytes/SHA FD02F92FBA63798F597C9520B8F4F49824031F49E8ACB7578EADF6A64B9DF5BE verifiedSQL/readback/ACL; existingdb_owner sessiondboexport+REVERT, no grants.28protectedfingerprintsunchanged. ActualAPI7filters/540NeedsReview/sourcefields/8weekendstarts/47individualrows pass. OriginalExcel9pass8open1N/A. Chrome707482486ADFA shows11currentweekworkranges; completeclickinteractionC01/C05manualpending, ownerdirectsskiphumansteps/continue09–11. Newworktree .worktrees/faculty-change-history-20261016 onfeat/faculty-change-history-20261016 from9394. Latestauthoritative update2026-10-16-calendar-work-migration-complete-history-next.md. Do not rerunmigration/key/apply. Task09ownaffectedhistory,Task10allfaculty sanitizedpublictimetablechanges,Task11filtersCSV/XLSX; latestowneraddsFacultyDashboardLookup/AFC/DOERuleBookchanges. No questions; recommendeddesign/plan/TDDnext, separatePR.

## Historical: PR110 live; PR111 commit preflight correction — 2026-10-16

PR1109287/3d fullyreleasedHosting+SQL045+API,75/75publicandSQLhealthpassed. Exactv2preview540/256/4/12,C62manifest verifiedIDs/versions/dates=old541minusRemote245. NormalAPIcommit timedout90sec; DURABLE CHECK staged/Calendar0/receipt0/all540AFCintact, privateportclosed/tokenremoved. Keep originalprivateidempotencykey+beforefingerprints; neverblindlyreplayorcreateanotherkey. ReadonlyserializableprobeisolatedidentityIFEXISTS>60sec vs materialized47names15.7sec/identicalevidence; exactAFC139ms. PR111draft/fb8b761 testfirst onfix/calendar-commit-preflight-20261016, implementation046notyetwritten. Excelnow7pass10open1N/A,C02passed. Continue updates/2026-10-16-calendar-commit-timeout-performance-diagnosis.md. CurrentSQLCI38990381610awaitingmeaningfulRED.

## PR110 merged; release preparation — 2026-10-16

Main9287d91 and exact-main CI38986507704 passed. SQL045 acceptance38981843686 passed; independent product/governance Ready. Downloaded candidate/main153raw files match; freezes75static/76API79protected pass. Runtime9287 prepared74attested; live stillb2ecc/0be, SQLhealthy,newgatesclosed. Hosting9287 released from exact-main package and75/75 public bytes verified. SQL045 apply, APIcutover and540 migration NOT done; originalExcel updated andnative/manual preservationverified (6pass11open1N/A). Operational release review ongoing; follow updates/2026-10-16-away-pr110-merged-release-preparation.md. Do not execute superseded541manifest.

## Owner revises Away classification — active breakpoint 2026-10-16

PR108 filters Hosting e74bdba and PR109 timeout API b2ecc6ceba1786af3ea6496c70c36cacdacf4764 are LIVE. Public75/75 match; API anchor0be7e75, SQLok, all gates unchanged; main CI41638943232695, candidate415 and SQL8138941925510 passed,153file artifacts verified. Private preview successfully returned541accepted/255retained/4excluded/12quarantined, manifest745874D4…0CC057B7, batch2a0718fe-3f30-4fd4-8df1-de84d2beec2e; no Calendar insert/AFC deletion/receipt. Owner CONDITIONALLY confirmed migration but excludedRemoteWork and classified12abnormal asAway. Owner then approved bounded design: RemoteWorkremainsAFC and removedfromworkfilter/migration; abnormalAway+NeedsReview, preserveissues, no guesseddate/identity/source-rowmatching, no duplicateinsert. Old541manifest MUST NOT EXECUTE. Expected newscope540subjecttofreshversionedpreview; conditional approval covers this defined subset, not extra targets. Newbranchfeat/calendar-away-classification-20261016fromorigin/mainb2ecc6c. Parser2testsRED→implementationinprogress; no new product commit/release yet. NewSQLrevision045planned, notwritten/applied. SameExcelnowupdatedoriginalsuccessfullyafterownerclosed,25tasks18checks6pass11open1N/A, manualcells/nativepackagepreservedverified. Temporarypreview33892stoppedandprivateauthtokenremoved; publiclive38184on18787 and unrelated25196on18788preserved. Resume updates/2026-10-16-away-classification-owner-revision.md.

## Tasks12–14: work filters live; source preview timeout correction — 2026-10-16

PR108 unified teaching/eight-work grouped filters merged e74bdba and Hosting-only published after candidate413/main414CI, downloaded153file raw equality/freezes and75/75public checks. Actual signed-in Chrome clear/all/count/Reset and real sessions passed, Calendar0ranges truthful. Source workbook hash unchanged4FDB517F…3E2DF. One812row batch staged through private loopback stage gate; its preview hit native15s timeout. No Calendar insert/AFC counterpart deletion/receipt. Native rollback proof90s pool succeeds16350ms; request.timeout ignored by installeddriver. Narrow accepted product0be7e75 uses dedicated lazy90s import pool only stage/preview/commit, default others, closeboth; independent product/governanceReady, focused73/77pass, server614/617+3envskip, root872/923+51envskip,0fail. API correction branchfix/calendar-import-timeout-20261016, candidate/main CI and APIrelease pending. Exact manifest/recovery confirmation still required before migration. See updates/2026-10-16-work-filter-release-and-import-timeout.md. Preserve owner untrackedpreview and privatefiles; do not repeatstage withnewkey. Excel update pending this milestone.

## Fresh release/workbook reconciliation — 2026-10-16

Owner requested recheck→release accepted code→update Excel. Fresh main750db6e/open-PR search and CI412/410 confirmed; public75/75 matches deployedab8b587, API9eb03c2healthy and new four write gates remainfalse. No unreleased accepted runtime delta. Fresh root863pass/49skip/0fail. Actual Tasks937/50rows, Calendar0ranges and actual250row CSV download verified. Same Excel now25tasks/18checks:6pass/11open/1N/A; G02passed, full live S02/S03/C01 and human E05 remain pending. Full source migrations/DOE D01/D02 remain separate. See updates/2026-10-16-beta-release-recheck-workbook.md. No redundant deploy or business write.

## Requested PR acceptance and Beta release complete — 2026-10-16

PR103/106 DOE UI is accepted and live; same Excel updated (25tasks,18checks:5pass,12open,1N/A;Task22partial,D01/D02pending). PR55 refreshed and merged asd75d8eb with CI405/406 passed and no runtime change. PR73 AFC safeguards improved, independently reviewed, merged asab8b587 and Hosting-only released after CI409/main410, package/freezes and75/75public-byte checks. Actual authenticated AFC page loaded810records/809active-filterrows with no console errors; no live business write. Final runtime anchor d049fe0 retains75static/76APIruntime79protectedinputs, APIbytes unchanged. See updates/2026-10-16-pr103-73-55-release-complete.md and docs/beta-pr103-73-55-closeout-20261016.md. Wider DOE source reconciliation and remaining workbook checks stay open. No SQL/API/rules/policy/permission/gate mutation. Final docs-only feature PR preserves this evidence; no repeat deployment required.

## PR73 wiring test follows accepted module split — 2026-10-16

CI408 on2c39af8 found one obsolete static-wiring assertion (912 total,862pass,49skip,1fail); it still required the create call in the main controller. Updated the test to verify actual controller API injection, helper create call, both Firestore denials and present/ordered script references. Both test-only reviews Ready;64/64 focused flow/controller/wiring and12/12 final B1 checks passed. Runtime product/anchor d049fe0 unchanged. Fresh candidate CI/artifact and exact-main CI remain required before release. See updates/2026-10-16-pr73-module-wiring-test-followup.md. No failed candidate was merged or released.

## PR73 corrected candidate; full verification running — 2026-10-16

Previous candidate CI407 and local root each found one controller-size failure (60,938 LF bytes; limit below 60,000). No merge/release. Corrective product `d049fe0` moves manual AFC confirmation into the existing AFC records module; controller 58,397 bytes. Refreshed server capability now survives final button updates. Both corrective product reviews Ready; 52/52 focused checks pass. Separate three-file static promotion RED→GREEN (1/1), same 75 static / 76 API runtime / 79 protected API inputs, API bytes unchanged. Final full-root/build and corrected governance review pending. See updates/2026-10-16-pr73-controller-bound-correction.md. PR55 is merged with main CI406 passed; Hosting remains accepted DOE release21c2db7; Excel D03pass, Task22partial.

## PR55 complete; PR73 bounded AFC candidate — 2026-10-16

PR55 updated, independently reviewed and merged asd75d8eb;candidate405/main406CIallpass,153runtimefiles unchanged from accepted21c. PR73 retains useful AFC confirmation/uncertain-write/date/signature safeguards only;obsoleteDOEcode replaced bycurrentmain. Product9898266 (5d3a7e8 plusPR55integration),focused25/25andbothproductreviewsReady. Separate75static/76APIruntime79inputfreeze proposalhasexact2staticdelta,APIunchanged;promotionRED→GREEN1/1;fullrootandfinalgovernancereviewpending. Resumeupdates/2026-10-16-pr73-afc-candidate-and-pr55-closeout.md. NoAPI/SQL/rules/policy/gatemutation. PriorDOEUI/Excelacceptanceintact.

## DOE UI live accepted; PR73/55 triage active — 2026-10-16

PR103/106 completed release and actual Chrome acceptance on main21c2db7. Exact-main CI404: root851/899,server609/613,emulator883/899,governance61/61,zero failures. Downloaded153file artifact verified and Hosting-only published;75public files match. Three-column31row summary fits;Active read-only;Worksheet bottom;Working Activities preserved. Same Excel updated:18checks,5pass,12open,1N/A;Task22partial,D01/D02pending. See updates/2026-10-16-1505-pr103-106-live-acceptance-and-pr-triage.md. PR55 current-main integration/docs-test refresh under verification; PR73 independent unique-value audit underway. No SQL/API/rules/policy/gate mutation.

## PR103 live; bounded Lookup layout correction in progress — 2026-10-16

PR103 merged asbfe175b after candidate401/main402fullCI and artifact verification. Hosting-only release succeeded;75public protected assets match exact-main artifact12051797951. Connected Chrome confirms read-only Active rules, source Worksheet and31grouped teaching rows at profile bottom, existing Working Activities and no console errors. Final visual check found new3-column table inherited1150pxmin-width in793pxprofile. On separate feature branch `fix/doe-lookup-summary-layout-20261016`, product3cd51ca changes only scoped summary CSS; actual renderer/stylesheet fixtures fit793/340pxcontainers after reproducing old overflow, and both product reviews passed. Separate immutable governance and full CI/release gates remain. Resume `updates/2026-10-16-pr103-release-and-layout-followup.md`; preserve owner preview. Final D03/Excel update and PR73/55 review follow correction acceptance. No business-data/API/policy mutation is part of this work.

## PR103 reviewed product and separate freeze candidate — 2026-10-16

Current work remains Beta PR103 in `C:/Users/xinyu.zhu1/PAWS-DOE-Preview`. Integrated product `6b1d2fe` includes reviewed fixes `85d0cb9` and main `d8b2109`; product/final-merge and separate governance Standards/Spec reviews have no remaining findings. Static75/API76runtime79protected coverage preserved; only four reviewed DOE frontend files differ from prior `bb6b866` anchor. Focused20/20, root850/898+48explicit environment/browser skips and server610/613+3explicit SQL-environment skips passed, all0fail; canonical build and repository/artifact freezes passed. New exact-candidate CI/artifact remains pending. Actual read-only Chrome Faculty Lookup loaded31grouped rows through20successful API reads, with no errors/writes. No PR103 merge/release yet. Owner already authorized acceptance→merge→Beta Hosting release using current identity; then assess PR73/55. Exact resume: `updates/2026-10-16-pr103-reviewed-product-and-freeze-candidate.md`. Preserve untracked owner preview; no policy publication/recalculate/API/SQL/source import operations.

## Owner directs acceptance then release with existing Beta identity — 2026-10-15

Latest explicit instructions: all current development proceeds without requiring a new dedicated University runtime account; publish once acceptance passes, and focus acceptance now. This supersedes the dedicated-account prerequisite for this controlled Beta milestone in earlier decisions/release notes. Use the existing authorized environment; do not claim least privilege was verified or change account credentials/authority. Future production identity hardening remains debt. Exact integrated-main CI/artifact, coherent API/Hosting cutover, live acceptance, independent domain gates and rollback remain required. The owner has already authorized merge/publication of accepted scope; no repeat permission question is needed. Fresh source-bound Calendar/AFC import and permanent counterpart deletion remain a separate operation requiring exact preview/recovery acceptance. PR103 stays separate. Do not advance Task04 during this acceptance/release phase.

## Task03 technical candidate accepted; Excel final save verified — 2026-10-15

Draft PR104 stacked on100; tested e76878c protects independently accepted product bb6b866. Whole-product/fix-pass and separate governance Ready;29/29focused incl9Chrome, exact-candidate CI38838908757 SUCCESS(root829/877,server609/613,emulator861/877,59/59governance,all0fail,explicit48/4/16skips). Artifact12020660903 ZIPdigest0383861eb4d766b56811afbf9b7861d6d7a12b5d0691b2093ec661056b3fe8b9,153files and both package freezes verified. SQL health endpoint returned ok; no database mutation/merge/release. User confirmed dedicated account absent and chose independentacceptancefirst; frontend server migration only deferred. Upstream98/99/100 remainunmerged/mergeable=false. Task01 fullS01notpassed;Task22uses101/102/priorhandoff,separate103unchanged. Excel initially EBUSY, user saved/closed and retry succeeded; independent ZIP/XML/render checks confirm25tasks/18checks/4pass/14open, manual entries and Task22 preserved. E05actual user/live acceptance remains pending. Resume updates/2026-10-15-task03-technical-candidate-accepted.md; publication waits for identity/stack integration, no Task04 scope expansion.

## Historical: Task03 independent acceptance active; Task22 tracker corrected — 2026-10-15

Owner resumed acceptance then release, confirmed service identity is not ready and chose independent acceptance first. Frontend server migration only is deferred; existing Firebase UI acceptance/release permitted. Task03 product bb6b866 (independent fix-pass Ready,29/29 focused incl9Chrome; real client/API/SQL-query-builder/loader seam covered). Separate governance proposal75static/76API runtime/79protected, focused3/3, reviewer /root/review_task03_freeze retry after first credit error; full root/server tests running. Do not commit governance without final Ready. Task01 full workflow S01 not passed; preserve prior narrow ADFA acceptance. Task22 now reflects merged documentation PR101/102 and prior handoff/separate draft PR103, no DOE runtime change. Excel updated25tasks/18acceptance/1passed/17open. Fresh origin/main a367a96;98/99/100 openDraft/unmerged/mergeable=false. No database mutation/merge/release. Exact resume updates/2026-10-15-task03-independent-acceptance-active.md.

## Local Excel progress tracker created — 2026-10-15

Owner requested a local workbook for ongoing progress updates and all currently pending acceptance items. Saved C:/Users/xinyu.zhu1/Desktop/PAWS进度管理/outputs/paws-20261015/PAWS任务进度.xlsx with25-task table and15-item acceptance checklist, editable status/owner/date/result fields, filters, dropdowns, frozen headers/IDs and formula-linked counts. File/controls/caches independently verified and both sheets visually checked. See updates/2026-10-15-progress-workbook.md. On future authorized progress updates, maintain this workbook alongside continuity records, preserving any manual owner entries. No further product work or acceptance was performed; Task03 small-stage stopping point below remains.

## Task03 local responsive export slice verified; stop at this small stage — 2026-10-15

Owner approved the bounded design and TDD, then clarified to stop at the current small stage. Latest resume completes the layout/interaction slice only: selected schedule export model/modal, public CSV projection and fresh-read guards remain local/uncommitted on feat/selected-schedule-export-20261015 (HEAD fcb2bda). Desktop1120px/mobile390px layout and keyboard/selection/preview/download/error/scope flows passed22/22 focused tests, including5 actual Chrome tests. No independent Task03 review, governance promotion, new PR, CI, merge or release yet. Resume updates/2026-10-15-task03-responsive-slice.md. Stop after recording this checkpoint; do not advance Task04 or silently treat Task03 as accepted. Preserve the external untracked SQL fixture.

Full local npm test869:823pass/44environment-browser skips/2fail, both static-freeze checks for the3 changed runtime files against unchanged a3dd9ca. No other failures. Freeze promotion remains a later independently reviewed stage.

## Historical: Task03 repository reviewed; short design pending — 2026-10-15

Now on separate branch feat/selected-schedule-export-20261015 from6ab3a52 (Task02 accepted candidate a356df1 plus docs only). Six-part review is docs/selected-schedule-export-review-20261015.md. Existing CSV/filter/selection/authorized reads are reusable; add read-only selection/preview and safe public CSV projection after the pending bounded-design approval. No Task03 product changes. Resume updates/2026-10-15-task03-repository-review.md. PR100 remains accepted draft/unmerged/undeployed; original plan workspace retained after automatic cleanup rejection, with verified Temp evidence copy.

## Task02 candidate accepted; Task03 next — 2026-10-15

Tested candidate a356df1, immutable product a3dd9ca; draft PR100 remains unmerged/undeployed, stacked on99/98. Independent governance retry returned Ready with no findings. Exact-candidate Beta Build38806801078 and SQL38806807330 SUCCESS; root821pass/39skips, server609pass/4skips, emulator853pass/7browser skips, governance58/58; actual Chrome/adapter9/9 separate. Downloaded artifact12006518723 digest/inventories/static+API freezes verified. Resume updates/2026-10-15-task02-candidate-acceptance.md. Dedicated University service identity and explicit release authorization remain outstanding. Continue Task03 existing selected-schedule export flow, beginning with six-part repository review and short bounded design; preserve edit restrictions and safe public CSV fields. No grilling.

## Task02 review fixes verified; freeze review unavailable — 2026-10-15

Product a3dd9ca pushed to draft PR100; four Important findings reproduced and fixed. Actual SQL38771955259 SUCCESS, Chrome/real-adapter9/9, server610pass/3environment skips. Proposed governance tests69/69 and sequential full root821pass/39environment skips/0fail. Canonical local static/API builds and repository/artifact freezes pass (75static/76API,79API protected paths);153-file inventory checked. Independent freeze reviewer failed on workspace credits before final report; preserve uncommitted governance draft and do not promote it. Final exact-head CI/emulator/downloaded artifact remains after review; Java unavailable locally. Resume updates/2026-10-15-task02-review-fixes-and-governance-hold.md. No live operation.

## Task02 product implemented; independent review active — 2026-10-15

Draft PR100, branch feat/scheduling-conflict-tasks-20261015, review base b53c23e/product277a51c. SQL detection/review, seven observed races and guarded rollback passed38769250842; API focused46/46, full Windows server610pass/613 with3environment skips, actual Chrome UI5/5. Root suite still finishing; immutable governance not promoted. Reviewer /root/review_scheduling_tasks is active; preliminary possible empty-assignment review-evidence gap awaits final review/fix pass. Supplemental identity-quality SQL tests being added. Resume updates/2026-10-15-task02-product-review-active.md and this plan's ledger. No live operation; preserve external fixture and earlier Calendar workspace.

## Task02 design approved; implementation plan ready — 2026-10-15

Owner approved written design and ADFA-only review. Five-task plan docs/superpowers/plans/2026-10-15-scheduling-conflict-tasks-implementation.md is self-reviewed and awaits concrete plan approval. Sequential native execution plus final independent review already selected. No product/live changes. Resume updates/2026-10-15-task02-implementation-plan.md; do not repeat design approval or ask for execution method again.

## Task02 written design ready for owner review — 2026-10-15

On feat/scheduling-conflict-tasks-20261015 from b53c23e, repository review and proposed design are saved in docs/superpowers/specs/2026-10-15-scheduling-conflict-tasks-design.md. Extend existing Tasks with scoped SQL issues and review metadata; reviewed unresolved issues stay visible. ADFA-only review authority is proposed. Existing SWAP availability scalar cannot classify all unknown times as Task02 confirmed conflicts. Written-design review pending; no implementation plan/product code/live operations. Resume updates/2026-10-15-task02-written-design.md. Preserve external untracked SQL fixture and accepted PR98/99 work. No grilling.

## ADFA SWAP candidate accepted; Task02 next — 2026-10-15

ADFA current/projected DOE and availability extension is implemented and independently reviewed in draft PR99, stacked on PR98. Product0f81c3e; separate reviewed governancec6dab5d. Exact-head Beta38678006715, SQL38678006632 and migration38678007053 passed; emulator849/849, thirteen observed SQL races and ADFA read-preview/rollback accepted. Static75/API73 runtime files protected. Downloaded artifact digest and both freezes verified. See updates/2026-10-15-adfa-swap-acceptance.md. No merge or live release; dedicated least-privilege principal prerequisite remains unresolved. Next: extend existing Tasks for Task02 after repository reuse/gap review. Owner permits essential questions, prohibits grilling, and requests automatic continuation. Preserve external untracked SQL fixture and prior Calendar live-phase workspace.

## Calendar review and release preparation accepted — 2026-10-14

Tasks1–6 complete; Task7 review/preparation accepted, live release/data phase incomplete. Owner confirmed no dedicated Windows service account and requested preparation only. Accepted runtime7526e86, independently reviewed governance9f4290d plus test-only correction9202ad0. Candidate CI38671919004 passed root799/831+32 skips, server588/590+2 skips, full Auth/Firestore831/831 zero skips, build/container/freeze; SQL38671919009 passed13 real races and guarded rollback. Windows server589/590+1 SQL skip; positive Windows ACL acceptance.74 static/73 API runtime files protected. Read updates/2026-10-14-2045-calendar-review-release-preparation.md and docs/calendar-working-activities-release-20261014.md. Draft PR98 unmerged; no live schema/data/role/gate/release change. Dedicated least-privilege principal, private recovery destination, fresh exact preview and separate authorizations remain prerequisites. Preserve ledger/workspace and unrelated untracked fixture; do not repeat completed implementation/review/archive/row812/prior release.
## Calendar activity implementation active — 2026-10-14

Tasks1–6 complete on feat/calendar-working-activities-20261014 / draft PR98; Task7 whole-module acceptance, fresh independent review and release preparation in progress. Actual SQL038–041 and eleven two-connection wait proofs passed38643556361; full server588pass/1SQL-environment skip. Calendar SQL range lane, authorized profile schedule and gated admin preview implemented, latest focused closure99/99. Whole root suite is not yet green: six old freeze checks await separately reviewed governance; other initial failures were corrected and focused-tested. No new live mutation or publication. Resume updates/2026-10-14-1610-calendar-activity-ui-acceptance.md and the canonical plan ledger. Preserve all rulings; continue final review and concrete release/source approvals.

## Historical: Calendar activity design approved; plan review pending — 2026-10-14

Owner approved PR97's written range-activity design and requested the implementation plan. Seven-task plan docs/superpowers/plans/2026-10-14-calendar-working-activities-implementation.md is ready and self-reviewed, with exact source-bound staging/atomic commands, activity-aware SWAP snapshots/locks, scoped API/Calendar/profile UI, synthetic acceptance and separate reviewed release/data operation. Proposed Native execution plus independent whole-branch review; owner plan review/method selection pending under writing-plans. No product code or live operation this turn. Draft PR97 remains documentation only. Runtime ca465bf/trustfb2c625 unchanged. Resume updates/2026-10-14-1040-calendar-activity-plan.md; do not repeat archived-person or prior release work.

## Full directive audit, source exclusions and Archive — 2026-10-14

Current task is the owner-selected Teaching-assignment-azure / Beta full25-task directive. Branch docs/paws-directive-assessment-20261014 from main0d4b4d9. Full matrix and first activity-import design are independently reviewed in draft PR97; documentation commit ad01271. No new product implementation/merge/release. Runtime remains ca465bf/trustfb2c625. Source workbook hash4FDB517FE0B6CDF26678643E6B606D9F8388701AAF7EA540206BEF8A5733E2DF; raw812 rows, OPA retained, actual work moves to Calendar atomically with exact AFC deletion, Course Calendar capability only. Four rows of one departed unmatched person are excluded by owner; no new active identity. Refreshed SELECT-only reconciliation still541 exact work targets; previously-new retained row812 nowexists. Concurrent AFC changes require fresh commit preview.

One owner-authorized existing Faculty archive completed with original SQL guards/audit through a parameterized admin batch. Active119/inactive2, one archive audit; Sessions1937/Assignments4970 unchanged; Chrome Inactive Faculty proof saved. Existing DeactivateFaculty stored metadata has QUOTED_IDENTIFIER0, causing SQL1934/API503; no module/schema repair or gate/permission expansion performed. Do not repeat archive. See updates/2026-10-14-1015-full-directive-source-and-archive.md. Next: review written activity design, then plan; separately prepare reviewed Faculty SQL metadata correction.

# Current Beta checkpoint — 2026-10-15

**Basis:** GitHub main 0d4b4d9ea2e658719e87f16ef5132b82544bc6c1, documentation review. The most recent **documented deployed API + Firebase Hosting** remains ca465bf1401b457ca3b74048cfaf170bedc7694a (2026-10-14); immutable product/trust anchor fb2c625745957fa7d9990033f15a7b1ef91974a5. The main commit is documentation-ahead of deployed runtime. Verify mutable live state and PR heads before acting. This document-only update is neither deployment nor SQL evidence.

## Current architecture and authority

- **Repository split:** Teaching-assignment-azure is stability-sensitive Beta; Teaching-assignment is Experimental/feature-forward. No automatic merge/parity.
- **Actual Beta:** https://tester-teaching.web.app; Firebase Hosting (vanilla HTML/CSS/JS) -> Firebase Auth ID token -> temporary Cloudflare HTTPS Quick Tunnel -> Windows-loopback University Node.js API -> private university SQL Server ITAPPVETOPSDB01 / VetMed-Ops. Do not call this direct browser SQL or assume an Azure SQL Database.
- **Business roles:** SQL paws.UserProfile.BaseRole/Active/MustChangePassword/FacultyId; developer, adfa_general, adfa_regular, faculty, hicc, visc, adc, lab. Role, linked Faculty, current TeachingResponsibility/group scope, exact-true API write gates and narrow SQL procedure grants jointly authorize changes. Firestore roles/UI controls are not SQL business permissions.
- **Legacy:** account/old HICC group helpers still use some Firebase/Firestore features. Never add a Firestore business-data fallback for migrated SQL domains.
- **Production risk:** temporary ingress and a previously observed over-privileged SQL runtime principal; need IT-approved nonpersonal least-privilege service identity, institutional HTTPS/certificate/host, supported restart, secure secrets, backup and monitoring.

## Main/accepted functionality (subject to exact live capability checks)

- SQL timetable Day/Week/Month/List, filters, CSV/ICS exports; gated Session edit/create/batch and Faculty assignment replacement.
- Faculty Dashboard Lookup, Teaching Summary, role appointments/effective periods, DOE Overview/List/Worksheet, annual DOE Rule Book UI/API, Manual DOE and target overrides, Faculty Edit and admin AFC Records.
- Scoped HICC/VISC/ADFAD Teaching Assignment suggestions, work queues, revisioned review/finalization and explicitly Published snapshots; final assignment remains in SessionAssignment.
- AFC self-service request/signature/approval/artifact flows subject to gates; admin single/batch create and cancel. **Oct14 release:** SQL036/037, exact cancellation/version-token/audit rollback tests, browser name-only labels (no displayed UID), enabled Create/Delete controls and real grouped LAB/SRL data. Postflight reported 803 active imported AFC, 0 manual and 0 cancellations; no live UI create/cancel was executed.
- SWAP released 2026-10-09 with form/queue read acceptance; actual live final approval/apply unproven, reviewer identities for some offices missing. Developer Support released with 30-minute audited contexts/guarded Undo; no live Undo operation exercised. All-year Tasks for quality/unpositioned sessions and SWAP released; full SQL conflict detection not yet live.
- Outlook Microsoft Graph automated invites and D2L Brightspace synchronization **not implemented**; existing .ics/Outlook export is not automatic external synchronization.

## DOE current evidence, not speculation

- 34 Guidelines/reference entries in code; not all are automatically applied formulas. The deterministic calculator and SQL annual rule engine are separate layers.
- A candidate **2026-27 Master/Guidelines Draft revision 2** was recorded: 58 rules, 56 course mappings, 25 literal subject groups, 25 assignment-scoped source allocations. Preview against 5282 records had zero changes/Needs Review/mapping gaps/delta **only for that Draft preview**.
- Last documented SQL Active policy remained Faculty Master List/FTE snapshot-based. Do not equate Draft to Active or claim all live worksheets are complete without a fresh SQL read. Missing targets, HR/source facts and supervision remain Needs Review, not guessed zero. Signed manual DOE may be negative with an approved reason and is applied once after reserve; role dates do not auto-prorate DOE.
- Current calculation reference detail: agent.Ai/ALGORITHMS.md; actual published policy must be verified separately.

## Open implementation chain: all Draft / unmerged / not deployed

- PR #97: owner-reviewed design and seven-step implementation plan (docs only).
- PR #98: reviewed Calendar working activities and exact AFC counterpart migration candidate. No new live SQL Calendar objects, source deletion, gate activation, or new deployment. Dedicated narrow runtime identity/recovery and separate destructive-source approval are prerequisites.
- PR #99: ADFA SWAP authoritative DOE + availability read-only preview candidate **stacked on #98**, not live.
- PR #100: full SQL scheduling conflicts in Tasks, **stacked on #99/#98**; implementation/acceptance pending. At last check Azure Beta Build #386 (run 38771955326) failed; SQL migration and Calendar Activity acceptance tests had passed. Do not merge based on partial green CI.
- Also unmerged older PR #73 (AFC/DOE draft) and #55 (Firestore rule publication). Do not presume any open PR is part of main.

## Next safe action / DO NOT REDO

- Recheck current main/PR heads, exact CI, actual live runtime gates and SQL Active DOE policy before assigning work; follow the latest owner/Architect directive rather than stale notes.
- Do not rerun SQL reset/initial import, previously accepted corrections/SQL migrations 001–037, DOE source reconciliation, SQL036/037, or Oct14 Hosting/API release simply to resume.
- Do not authorize destructive source migration, DOE Publish/Recalculate, new broad SQL grants, merge, deploy or Firebase rules updates from this documentation pass. Keep audit/history and rollback evidence.
- Historical entries below remain append-only evidence, not a live status report. For current layered maps see ARCHITECTURE.md, DOMAINS.md, MODULE_MAP.md, DATA_MODEL.md and WORKFLOWS.md.

---

## Historical chronological checkpoints below (older "current" headings are superseded)

## AFC and grouped LAB published — 2026-10-14

PR94/95 merged; live API and Hosting release ca465bf1401b457ca3b74048cfaf170bedc7694a, immutable product/trust fb2c625745957fa7d9990033f15a7b1ef91974a5, API PID17348 on18787. SQL036/037 and all manual/imported/stale/denied/concurrent rollback acceptance passed; exact narrow runtime role bound and afcCancel enabled. Existing gate values retained. Exact-main Beta38453614170 / SQL38453614145 succeeded; all71 protected public assets match the accepted artifact after Hosting-only CLI release. The old Hosting workflow stopped before deployment on its stale DOE-off check; its guard was not changed.

Connected Chrome confirmed course206 /2026-10-16 grouped LAB/SRL tables, real intervals/instructors, explicit missing rooms/groups and row controls. AFC creation enabled, no GUID labels,803 Delete controls; confirmation dismissed and fresh read remains803. No real UI create/cancel. Last SQL counts803 active imported /0 manual /0 cancellation audits /0 invalid version tokens. Release complete; final documentation only. See updates/2026-10-14-afc-lab-release.md. Do not rerun migrations/imports/acceptance fixtures or redeploy; documentation-only main commits do not change the published release.

## AFC release correction — 2026-10-13

PR94 merged b9dc273; exact-main CI/artifact succeeded. Owner authorized release. SQL036 applied with cancellation closed; rollback acceptance exposed timestamp encoding. Reviewed037 passes encoding+manual rollback preview; 0 manual/803 active imported/0 cancellation audits. Public API remains a9b8061, candidateb9 on18789 only. Resume updates/2026-10-13-afc-version-encoding-hotfix.md for hotfix PR/CI and coordinated release. No imports or unrelated18788 stop.

## AFC/LAB PR94 — 2026-10-13

Candidate: https://github.com/Alex1122341/Teaching-assignment-azure/pull/94, branch fix/afc-record-management-20261013. Product/trust fb2c625745957fa7d9990033f15a7b1ef91974a5; separate reviewed governance a1aed94f78bfdc757778434a5da917606c70735d. Latest-head CI/evidence are authoritative in PR94. No live SQL, data, permission, gate, merge or deployment operation. Resume from updates/2026-10-13-afc-lab-pr94.md; directed coordinated release remains pending.

## AFC/LAB candidate — 2026-10-13

User confirmed Teaching-assignment-azure / Beta. Branch fix/afc-record-management-20261013 from3f8db17; reviewed candidate adds capability refresh, name-only AFC labels, audited row cancellation and grouped LAB/SRL tables with explicit missing groups and per-row actions. Final PR/freeze verification pending. No live SQL, permission, gate, data, merge or deployment change. Resume from updates/2026-10-13-afc-record-management-lab-candidate.md and docs/afc-record-management-lab-release-20261013.md.

## Developer support and Tasks published — 2026-10-09

PR80/81/82 merged. Live725622029369a1b1fc97ed316701c16490cd275f, trust b200e27db7993b915b951641fe00e8f0d972e56e, API PID31904. Exact-main Beta37990808638 and migration37990808543 succeeded. SQL033/034 applied;62 reversible tables,0 support operations. Hosting68 files released; source66 attested. Chrome ADFA acceptance confirmed35 all-week tasks,571 search, close/reopen and Nov23 Prions detail/week jump. Existing Developer required for support entry; live write/Undo not exercised with ADFA. No business test records or guessed login. See updates/2026-10-09-developer-support-release-complete.md. Work complete; do not repeat migrations/imports/releases.

## Active Session SWAP release — 2026-10-09

PR79 merged and published. Live release789963e85223f6fd3c813bc84e7720e1bd1f3db4, anchor404e3bdf6a2cf3947ab76f41bb13ea9120c833a0, API PID10976. Exact-main CI37957382593 succeeded; SQL030/031/032 applied;97 guarded HR names imported,24 blank. Hosting65 assets deployed and Chrome SWAP form/inbox verified read-only. See updates/2026-10-09-session-swap-release-complete.md. No repeated import/release. Missing actual office reviewers remain explicit.

# Current checkpoint — Faculty UI and DOE Rule Book published

2026-10-09: PR77 and PR78 merged and deployed. Live release2b48f7d4131d562a9b3e3ac29e9d88ab4ebb737a, trust902a6cc6a876e24badf12df1deb7853fc0cc2993, API PID31700. PR CI37947427258 and exact-main CI37947990687 succeeded; 60 source files attested and 62-file Hosting-only release completed. Public API and SQL health both ok. Faculty/Rule Book screenshots saved and inspected.

SQL draft-save compilation and atomic cloning fixes included. Original normalized Draft A607… has6 rules; old failed clone327C… remains empty and untouched. Annual Active policy/source data/deferred targets/allocations preserved. Server C is full; live runtime/temp/logs use P with prior release rollback launcher retained. No remaining runtime work under this instruction.

See updates/2026-10-09-faculty-rulebook-release-complete.md. Continue only on a new concrete instruction; do not repeat imports or releases.

---
# Current checkpoint — Faculty reference UI deployed; SQL hotfix releasing

2026-10-09: PR77 merged c5f7106cc429b4f082682f004e1545dad834fc29; exact-main CI37944509892 and Hosting-only62-file release completed. Live University API c5f7106/trust0f9ce1c/PID20056; DOE operation gates enabled under owner's explicit request, existing scoped roles bound. Source data, annual Active policy and allocations preserved.

Follow-up PR78 branch fix/doe-sql-draft-clone-20261009 fixes SQL error2717 (nvarchar8000), atomic cloning and guarded publication checksum query; product/trust902a6cc6a876e24badf12df1deb7853fc0cc2993 reviewed, governance reviewed. C drive0 free; new source-attested60-file runtime staged under P:\PAWS\Runtime\Staging\DoeDraftHotfix-20261009. Resume final PR/exact-main CI, guarded cutover with c5 rollback and Hosting-only release. Original normalized Draft A607… remains6 rules; failed clone327C… remains empty revision0; do not silently edit/archive it. No source reimport or filling deferred targets.

See updates/2026-10-09-faculty-rulebook-deployed-and-sql-hotfix.md. Completion evidence will supersede this pending checkpoint after release.

---
# Current checkpoint — Master targets applied, remainder deferred

Owner authorized Master values and leaves other blanks unfilled. Batch71f5ecd1-6298-4e44-8986-f10e5dc7d128 inserted Andrew60% and Jennifer30%, with2 audit events. Active target coverage111; live totals49.50% and14.00%, both Calculated. Remaining Derrick/Douglas/Renate/Shannon/Thilo targets verified null and intentionally deferred. No code/deployment/gate change; live d423137/PID19656. See updates/2026-10-08-master-target-recovery.md. Do not rerun imports or fill remaining blanks.

---
# Current task — DOE Worksheet release 2026-10-08

Live API and Hosting: d42313746f6edfca34d22055d11d7d89df720d96; PR75 merged; exact-main CI37850151374/37850151391 successful. Trust anchor0e6f7a20dae9f0ba86f4157aabefda0a1fa8fb5f; API PID19656. Source import committed116/569.25/42; do not rerun. Live Alanna Worksheet complete and source-labelled.109 real faculty have complete totals; seven real faculty need formal contract targets, requested from owner. Four placeholders and inactive fixture remain without source/target. See updates/2026-10-08-doe-worksheet-source-release.md for exact evidence and next breakpoint. All gates/credentials preserved; annual draft not published.

---
# Current task — DOE Worksheet source recovery 2026-10-08

Status: source import committed; PR #75 under CI, release pending.
Branch: fix/doe-worksheet-evidence-20261008. Base/live API: 092122c84d5a5ab49c1de19a829fe82d6650598d. Product/trust anchor: 0e6f7a20dae9f0ba86f4157aabefda0a1fa8fb5f.
User confirms Derrick Rancourt, Shannon Toy, Emma Vaasjo, Tara Arndt and Douglas Morck trainee counts zero; missing source formula rows may use existing formulas. Workload Guidelines PDF and # Trainees worksheet are approved evidence.
Migration 028 and guarded import committed on ITAPPVETOPSDB01/VetMed-Ops: 116 snapshots, raw aggregate 569.25, 42 explicit zeros. Rollback preview matched before commit. Do not rerun import or prior role batch. Source plan retained privately in outputs/worksheet-recovery-20261008 and server Acceptance/WorksheetDOE-20261008.
Reviewed product/governance; scoped source SELECT grants and NULL-safe guards fixed. PR CI exposed stale baseline report count and source permission fixture, now corrected. No manual/new tests run. Existing CI checks must pass before merge and exact-main release.
Next: require final PR CI, merge #75, require exact-main CI, deploy exact server runtime and Firebase Hosting static-only. Preserve all write gates, configured credentials and draft annual policy. Verify live Worksheet amounts/status and record final release evidence. Missing source/target values must remain explicit rather than inferred.

---
# Current task — P3 all-status Faculty roster hotfix release and closeout

**Status:** Functional and freeze/governance commits are preserved locally under Architect #6 approval. PR, merge, exact-main CI/artifact, runtime redeployment, and live roster verification remain outstanding.
**Repository:** Alex1122341/Teaching-assignment-azure
**Base / origin/main:** 436d9a5e79bb1ce62997902ebe665fb1ae14318b
**Branch:** fix/p3-faculty-all-roster
**Functional commit / runtime trust anchor:** d6b433f3b7f5bb62400deedba537e47b970b34d2
**Governance commit:** separate freeze-promotion commit at branch HEAD; see `git log -2` for its SHA.

- Functional diff fixes the optional Faculty roster `WHERE` clause and adds query-generation plus API authorization/validation regressions. Freeze governance advances the trust anchor; static hashes are unchanged.
- The synthetic fixture remains FacultyId 7AE9027A-BFD3-4795-B79F-8621E351C291, inactive. Expected counts remain 120 active / 1 inactive. Do not change or recreate it; do not rerun migrations 023/024.
- Focused roster/API tests: 75/75; P3-focused tests: 89/89; full server suite: 398/398. Root suite is being rerun after updating anchor assertions; its prior run exposed four expected stale-anchor assertions, now updated.
- Candidate verifier, static/API repository and artifact freezes: zero drift; static build: 56 files / 1,835,569 bytes. `git diff --check` passes.
- No PR, merge, hosted CI, new artifact download, runtime deployment, or live business mutation has occurred in this checkpoint. Existing merge `436d9a5e…` remains deployed.
- Next: finish tests and added-diff secret scan, push two commits, open one narrow PR, hosted CI, merge commit, exact-main CI/artifact, deploy only API to ITAPPVETOPSDB01, then verify roster routes and existing P1/P2 health/read surfaces. No Hosting redeploy if static bytes remain unchanged. Do not use ACR/ACA or start P4.

---

# Historical checkpoint — P0 W1Q0 Static anonymous auth boundary coverage

**Status:** Governance correction is implemented and hosted CI accepted; PR #58 is open and intentionally unmerged. No deployment or live mutation.
**Repository:** `Alex1122341/Teaching-assignment-azure`
**Base:** `main` / `origin/main` `d81c1e9117bfccb2044724ede72036e994a58a35`
**Branch:** `fix/beta-w1q0-static-auth-boundary`
**Governance commit:** `6d334d5953f01191a450169c8b796f529c7c6aed`
**PR:** https://github.com/Alex1122341/Teaching-assignment-azure/pull/58
**PR head at accepted CI:** `6d334d5953f01191a450169c8b796f529c7c6aed`

- Static deployment workflow checks all nine intended anonymous protected-read routes before and after Static upload, requiring HTTP 401 for each.
- Regression test compares the exact nine-route set independently on both sides of upload and independently requires each section to enforce 401.
- `Azure Beta Build` PR run `37491345772`, job `112364580460`, passed on the exact PR head. SQL Migration Tests did not trigger under its path filters. Local root suite: 775 total / 743 pass / 32 skipped / 0 failed; focused workflow suite 7/7; governance suite 55/55.
- Static freeze 52 / zero drift; API runtime freeze 34 / zero drift; candidate verifier zero drift; product trust anchor remains `06b517dff59a07e802cb8dff09400532fb195fe4`; ACA deploy workflow unchanged.
- No runtime, API-origin, freeze-authority, ACA, Azure, SQL, Firebase, Firestore, Cloudflare, IIS, or business-data changes. No merge, deployment, API restart, migration, permission change, or write-gate activation.
- Chronological evidence: `agent.Ai/updates/2026-10-06-1559-paws-w1q0-static-auth-boundary.md`.

**Next:** Architect #6 performs final review. Do not merge PR #58 or deploy Static without a new explicit instruction.

---

# Historical checkpoint — P0 W1M runtime attestation + static release governance

**Status:** Product and separate freeze/governance commits are locally accepted. Exact feature branch push follows continuity update. No PR, merge, or deployment.
**Repository:** `Alex1122341/Teaching-assignment-azure`
**Base:** `main` / `origin/main` `ab8f8085ddfe073c0b872a6678b0a8d2174b220b`
**Branch:** `feature/beta-w1m-runtime-attestation-static-governance`
**Product commit:** `06b517dff59a07e802cb8dff09400532fb195fe4`
**Governance commit:** `951fbb3b20414594273e0bb056caea07c88b198c`

- University HTTP adapter serves `GET /api/health/runtime`, validating `PAWS_RELEASE_SHA` and `PAWS_RUNTIME_TRUST_ANCHOR` as lowercase 40-character Git SHAs at server construction. It reports configured identity, `vetmed-ops-sql` authority, and the six existing `createWriteGates(env)` booleans; it is anonymous, GET-only, no-store/nosniff, and bypasses generic runtime/Firebase/SQL.
- Static Deploy derives the HTTPS API origin from `paws-api-origin.js`; it checks SQL health, runtime attestation/release SHA/trust anchor, all six gates false, anonymous auth boundaries and exact CORS preflight before and after static-only release. Existing exact-main, successful build, exact artifact, freeze, and public byte convergence remain. Public convergence covers seven named files including `afc-workflow-sql.js`.
- Freeze promotion is a separate governance commit anchored at product SHA `06b517d…`. Coverage remains 52 static and 34 API runtime paths (37 protected items including build/repository inputs); protected static delta from W1H is empty, protected API delta is only `server/src/runtime/university-http-server.js`.
- Runbook records that the endpoint is an operational self-report, not cryptographic proof. API origin and separate ACA deploy workflow/tooling are unchanged.
- Verification: server 340/340; root 775 total / 743 pass / 32 skipped / 0 fail; Auth/Firestore emulator 775/775; runtime/workflow focused 11/11; repository/artifact freeze and candidate verifier zero drift; combined static/API artifact built at governance SHA and zero drift; YAML, syntax, diff, ACA unchanged, and targeted added-line secret checks pass. Local Node 24.19.0 versus declared server Node 22.x noted in chronological update.
- No live server access, API requests, SQL/Firebase/Firestore mutation, write-gate change, deployment, PR, merge, or main modification.
- Chronological evidence: `agent.Ai/updates/2026-10-06-0846-paws-w1m-runtime-attestation-static-governance.md`.

**Next:** push only this feature branch after final branch-state verification; then Architect #6 reviews. No PR, merge, deployment, service restart, live mutation, or gate activation.

---
---
# Current task — P0 W1F W1C + W1D + W1E integration / hosted CI

**Status:** Local integration and freeze reconciliation verified; governance commit `d45e4d5` is committed on the existing W1E branch. Continuity/evidence commit, push, PR, and hosted CI are pending.
**Repository:** `Alex1122341/Teaching-assignment-azure`
**Base:** `main` / `origin/main` `1dca1037f61e8dbb054cc53b119d2b73982ab810`
**Branch:** `feature/beta-w1e-identity-runtime-least-privilege`
**Starting SHA:** `ef7d925c4393d0d3c5e5d93ebd99e9870bc4d59c`
**Governance commit:** `d45e4d5` — freeze/governance only; continuity/evidence documentation is a separate commit.
**PR:** not created yet

- Accepted sequence verified: main → W1C product `08633276663b71d7a6fc995e9be2d20c7cba4065` → W1C checkpoint `916a90cc2e3e9f55c01e26ace6a14f21c7d2cca9` → W1D product `da21223a1d92572ff72767796229a655d122efb4` → W1D checkpoint `2d40117eb34ce309826a0e0d357b694fcf86801a` → W1E `ef7d925c4393d0d3c5e5d93ebd99e9870bc4d59c`. No unrelated commits are inside the promoted product anchor.
- W1F promotes immutable static/API freeze anchor to W1D product commit `da21223a1d92572ff72767796229a655d122efb4`. Static protected set remains 52/52; API protected set is 34 runtime + 1 build definition + 2 repository inputs = 37. All accepted old paths remain protected; every static/API protected blob at the new anchor equals W1E head. No whitelist or path exclusion was added.
- Root Node 22.23.3 suite: 772 total / 740 pass / 0 fail / 32 skipped. Firestore/Auth emulator suite: 772/772 pass / 0 skipped. Server suite: 329/329 pass. W1E + write-gate focused suite: 12/12. W1C/W1D/AFC/session/auth focused suite: 96/96. Migration 016/W1E permission-contract/domain suite: 92/92. Baseline/deployment-governance suite: 46/46.
- Static repository freeze: 52/52, zero drift. API repository freeze: 37/37, zero drift. Release artifact built from source SHA `ef7d925…` in an isolated temporary copy; static artifact 52 protected files + routing config and API artifact 34 runtime files both report zero drift. Candidate verifier passes. Exact local artifact proof is in the W1F update.
- Custom six-pattern scan over added lines from `origin/main` to the current worktree: zero findings. `gitleaks` is not installed locally. Changed JavaScript syntax check: 43 files, zero failures. `git diff --check`: pass.
- AFC correction: build run `37366171691`, attempt 3, job `112055470521` succeeded; static deploy `37397731687` succeeded; artifact ID `11384380488`, SHA-256 `a223964c33808ed4c535ae32610dc6f3b85b417bed7d3eb3a9f241b5d99076be`. Date cases 2027/2/3 and 2027/2/5 passed; invalid 2027/2/30 blocked submission. AFC remains PARTIAL only for screenshot, independently captured authenticated `/api/v1/me`, and zero-write network evidence. No release rerun is required. The older W1E time-stamped update is retained as historical chronology; this current state supersedes its stale AFC status.
- W1C gates remain three independent exact-lowercase-`true` checks and default OFF; client capabilities remain false; migration 016 is unexecuted. W1D canonical Firestore business writers remain denied; rules are not published. W1E SQL `UserProfile` remains API authorization authority; migration 017 is unexecuted and has no principal binding. Live runtime still uses the previously observed personal identity with broad database permissions; write activation remains NO-GO.
- No deployment, SQL mutation/permission change, Firestore write/rules publication, Firebase config change, service identity/config change, gate activation, migration execution, main change, or merge.

**Next:** commit the continuity/evidence update separately, reverify that `origin/main` and the remote W1E ref have not moved, push this same branch, create exactly one PR to `main`, and wait for every required hosted CI job on its exact head. Do not merge; Architect #6 performs final integration review. University IT runtime identity provisioning and AFC evidence closure remain separate blockers and do not block repository integration.

# Superseded checkpoint — P0 W1D Firestore authority containment

**Last verified:** 2026-10-05
**Repository:** `Alex1122341/Teaching-assignment-azure`
**Base:** `feature/beta-w1c-write-containment` @ `916a90cc2e3e9f55c01e26ace6a14f21c7d2cca9`
**Branch:** `feature/beta-w1d-firestore-authority-containment`
**Status:** W1D implementation commit `da21223a1d92572ff72767796229a655d122efb4` is pushed; independent review found no Critical/Important defects and its Minor matrix mismatch was corrected. No PR.

- Canonical SQL business paths are denied in local `firestore.rules` independent of maintenance state. Reachable timetable/AFC/User Management and legacy approval writers are removed or fail closed as recorded in `docs/superpowers/specs/2026-10-05-paws-w1d-firestore-authority-matrix.md`.
- Firebase Auth, the established Firestore user/group functions and append-only account audit remain separate. `users.role` / `facultyRoles` versus SQL `UserProfile.BaseRole` remains an Architect decision; no mapping was inferred.
- W1C remains default-disabled; no Firestore rules publish, Firebase/SQL/Azure mutation, migration 016, deployment, PR, merge, or main change occurred.
- Latest local verification: root/emulator/server results are recorded in the W1D update. The five strict static/API freeze failures remain unmodified and are recorded as protected baseline drift for review.
- Live University SQL identity remains `UC\\sa-xinyu.zhu1` with prior broad `db_owner` / `CONTROL DATABASE` evidence; W1D does not change it. Runtime exact-main attestation and AFC release completion are not reverified here.

**Next:** Architect #6 reviews the pushed branch and A–L report. Do not open a PR, merge, publish rules, enable W1C, mutate SQL/Firebase/Azure, or deploy. Use `git log -1` and the matching remote ref for the current branch SHA.

---

# Current checkpoint — P0 W1C containment ready for Architect #6 review

**Last verified:** 2026-10-05
**Repository:** `Alex1122341/Teaching-assignment-azure`
**Base:** `main` @ `1dca1037f61e8dbb054cc53b119d2b73982ab810`
**Branch:** `feature/beta-w1c-write-containment`
**Implementation commit:** `08633276663b71d7a6fc995e9be2d20c7cba4065` (pushed; no PR)
**Status:** W1C implementation and requested local verification complete; P0 write readiness remains PARTIAL / activation NO-GO.

- AFC single, AFC batch and Session PATCH have independent fail-closed server gates; only exact lowercase `true` enables a gate. Client capabilities are false. Migration 016 is a local-only, exact-hash-guarded artifact; it was not executed.
- Focused W1C 70/70; migration 3/3; gates 1/1; AFC single 15/15; batch 21/21; Session PATCH 10/10; authorization/authority 21/21; server 318/318. Root 771 total / 738 pass / 4 expected immutable-freeze failures / 29 skipped. No unrelated protected drift; do not weaken freeze checks.
- Live Beta path is configured through temporary Cloudflare ingress to the University Node API and VetMed-Ops; exact main/build identity is not attested. Runtime SQL identity `UC\\sa-xinyu.zhu1` has `db_owner` and `CONTROL DATABASE`, so it is unsafe for write activation.
- Deployed Firestore rules match repository rules by normalized SHA-256 `315f494e4692968a8dea92a29ba35aed4df412d37cd4b2ffe6539c8eb45b353a`. `settings/system_state` was absent; legacy client paths therefore remain reachable and allowed. This is a P0 SQL-authority bypass.
- Read-only Azure/VetMed fingerprints show drift in Faculty, Session, RoleAssignment, AFC, and DOE seed; SessionAssignment matches. Target-only DOE/API objects are preserved. See `agent.Ai/updates/2026-10-05-1702-paws-w1c-write-containment.md` and `docs/superpowers/specs/2026-10-05-paws-w1c-runtime-and-firestore-audit.md`.

**Next:** Architect #6 reviews the pushed branch and evidence. Do not create a PR, merge, activate writes, change permissions/rules, execute migration 016, or deploy without a new explicit instruction.

---

# Current checkpoint — AFC Multi Input date paste normalization in progress

**Last verified:** 2026-10-05
**Repository:** `Alex1122341/Teaching-assignment-azure`
**Base:** `main` @ `1a6e04b895650718cdd4bc41ddfaa9c7014a05a1` (confirmed current `origin/main`)
**Branch:** `fix/beta-afc-paste-date-normalization`
**Product commit:** `51ed5f7aa0851aac5f20133ea213666028e018a3`
**Freeze candidate:** product commit above; governance promotion prepared as a separate commit.
**Status:** implementation and local governance changes ready; no PR/push/merge/deployment/live acceptance yet.

- Strict parser accepts `YYYY-MM-DD` and year-first `YYYY/M/D`, validates Gregorian dates, and stores canonical ISO values before rendering native date inputs.
- Invalid non-empty paste tokens retain field-specific row errors; blanks remain distinct and existing batch requiredness is unchanged. Whole-batch submit is blocked while any row is invalid.
- Focused UI/parser + AFC API contract tests: 31/31 pass. Root `npm test` after baseline promotion: 771 total / 742 pass / 29 skipped / 0 failed. Server suite: 309/309 pass.
- `node tools/verify-beta-candidate.js`: static 52 protected / zero drift and API zero drift. Static and API artifact checks pass; `node tools/build-beta-release.js` succeeds. `git diff --check` passes; working-diff secret-pattern scan has no matches (gitleaks is not installed).
- Emulator suite remains local-environment limited: default startup crashed the Firestore JVM on native memory allocation; a serial/low-memory retry started emulators but encountered a Windows child-process access violation (`git show`, exit 3221225477) and a hosting-boundary test failure. No code changes were made in response; standard GitHub CI must verify this step.
- No backend/SQL/API/auth/Firebase or business-data changes. No synthetic AFC rows or deployment.
- The product commit changes `faculty-admin-afc-batch.js`, `faculty-admin.js`, `faculty-admin.html`, and its UI regression test. No manifest paths were added or removed; `tools/static-assets.json` remains 52 entries.

**Next:** commit the separate freeze/documentation promotion, inspect the final diff, push/open one focused PR, and let the standard Linux Node 22/Java 21 CI verify the emulator suite. Then continue through green CI and the authorized exact-main Beta release. Do not create synthetic business rows for live UI acceptance. Experimental and PR #76 remain untouched.

---
# Superseded checkpoint — Firebase Admin security patch locally verified; PR pending

**Last verified:** 2026-10-05
**Repository:** `Alex1122341/Teaching-assignment-azure`
**Base:** `main` @ `99906c6b9abb29ae5e0932368ccb352798e111d0`
**Branch:** `fix/beta-firebase-admin-security`
**Product commit:** `ae45597cc1bd9da38bccdb1807ba763c9f763ca8`
**Freeze/governance commit:** `810873d672a4ea04720ac105667faf56641a8bc6`
**Status:** local checks accepted; push/PR/hosted CI and any runtime activation are pending.

- Product diff changes only `server/package.json` and `server/package-lock.json`; Firebase Admin is exact-pinned at 13.10.0. Top-level msnodesqlv8, mssql, and pdf-lib remain unchanged.
- Before production audit: 9 findings (2 HIGH, 7 MODERATE, 0 CRITICAL). After: 8 MODERATE, 0 HIGH, 0 CRITICAL. Remaining grouped moderate findings are in the Firebase Admin production dependency tree; see `agent.Ai/updates/2026-10-05-firebase-admin-security.md` for packages, paths, advisory and fix classification.
- Node 22.23.2 verification: focused 40/40; server 309/309; root 764 total / 735 passed / 29 skipped / 0 failed. Static freeze 52 protected / zero drift; API freeze and candidate verifier zero drift; secret scan no matches; diff check passes.
- Freeze anchor is the immutable product commit above. Governance was committed separately; zero-drift assertions remain strict.
- The previously staged vulnerable runtime remains preserved and inactive. No SQL/Firebase/Azure/Cloudflare/service/configuration/data mutation, migration replay, deployment, or synthetic-record work occurred.

**Next:** review the final branch diff, push `fix/beta-firebase-admin-security`, open the focused PR, and wait for required hosted CI. Do not activate/deploy until the exact-main release process is authorized and the production audit still has HIGH=0 and CRITICAL=0. Do not start Work Queue or touch the Experimental repository.

---
# Superseded checkpoint — migration 015 applied; live AFC/session acceptance partial

**Last verified:** 2026-10-05
**Repository:** `Alex1122341/Teaching-assignment-azure`
**Base:** `main` / start `340f599e13de98847b2e41a057be32517e79fee7`
**Branch:** `feature/beta-doe-afc-data-completion`
**Working head:** still base SHA; milestone changes remain uncommitted. No PR, push, merge, or deployment.

- Prior Architect-accepted work: role/source terminology, DOE/FTE + 33 rule references, latest AFC source reconciliation (803 imported/active baseline, 799/799 valid rows represented), and AFC Multi Input are recorded in the SDD ledger. Do not rerun the AFC source import.
- Session-edit frontend remains locally complete and role-gated; no Firestore write path exists. Migration 015 guard now records pre-existing temporary `db_owner` debt, avoids a redundant grant, and uses dynamic DDL for newly-added column references plus required filtered-index SET options.
- Verification after the migration fix: AFC Multi Input/migration tests 19/19; full server suite 309/309; root `npm test` 762 total / 726 pass / 29 skipped / 7 fail (all immutable freeze-baseline drift checks); `git diff --check` passes with line-ending warnings. No freeze gates were changed.
- Live runtime SQL identity was proven through the deployed API factory as the same exact Windows/SQL principal already present in `db_owner`; migration 015 applied successfully to VetMed-Ops. `ManualPurpose nvarchar(1000) NULL`, legacy `ReasonCode nvarchar(32) NULL`, batch columns, two trusted constraints, filtered unique index, unified view projection, and batch procedure exist. Procedure definition hash matches local source after SQL Server header/line-ending normalization. Imported active AFC remains 803; manual AFC remains 0; the only explicit permission row remains CONNECT; effective procedure EXECUTE is true through the unchanged pre-existing role. No role/grant widening or business rows were created.
- The first two migration attempts rolled back cleanly: attempt one exposed SQL batch name-resolution behavior for columns added and referenced within one batch; attempt two exposed required filtered-index SET options. The script was corrected and re-tested before successful apply. Current schema is post-migration; do not rerun 015.
- Live Beta remains at “Sign in required.” New local real-browser probe of frozen `6cd77eb` and current feature source shows one click listener, one callback invocation, stable button node, and a visible login-choice modal. The same fresh click on live Beta still produces no modal/toast/navigation and no console error. The public HTML GET does not statically reference `approval-workflow.js`, but the live DOM contains that script with an app-specific marker and the timetable alignment style; the extra script node's origin is not established. Do not infer causality or guess at a fix. See `agent.Ai/updates/2026-10-05-0954-signin-reproduction.md`.
- Root baseline drift remains unresolved; no gates were weakened. No synthetic AFC/session rows, audit events, deployment, commit, push, PR, or merge. See `agent.Ai/updates/2026-10-05-0931-afc-migration-and-signin.md` for evidence.

**Next:** ask Architect#5 to direct a supported check for the live listener/callback and the extra DOM node's source. Treat the sign-in root cause as unisolated and do not change auth code. After normal sign-in is restored, continue the previously authorized synthetic AFC and Session Edit API acceptance and cleanup. Reconcile each intentional static/API difference through the normal freeze review, rerun `npm test`, and keep the branch uncommitted/unreleased until acceptance and gates are complete.

---
# PAWS POST-P3 STABILIZATION — RELEASED / ACCEPTANCE PARTIAL

**Last verified:** 2026-10-04 (Beta release workflows completed 2026-10-05 UTC)
**Repository:** `Alex1122341/Teaching-assignment-azure`
**Released application main:** `e03fd867c4b5af36a2d980e7a515bd13af2d34d3` (PR #48)
**Release evidence:** exact-main Build `37255508927`, SQL Migration Tests `37255508911`, ACR Publish `37255826375`, ACA Deploy `37255946409`, Static Deploy `37256161825` — all successful.
**Live ACA revision:** `paws-sql-beta-api-260926--re03fd867c4b5`; deployed digest `sha256:f689c1fb4910c56f94bb52dc348132dbf8c572c46553f14441a1b2d7bf9d3786`.
**Repository hygiene:** 57 branches / 10 open PRs immediately before cleanup; 3 branches / 0 open PRs after cleanup. PR #48 merged; PRs #2, #4, #5, and #8–#13 closed. Retained: `docs/agent-ai-continuity` and `feature/faculty-enrichment-phase-a`.
**Task status:** PARTIAL. ADFA General login, timetable/list read, timeout-notice recovery, and DOE dashboard load verified. Full-year list shows 1,902 grid-ready and 35 check-needed unknown-time sessions (1,937 unique session IDs total). No live business rows were changed. Session-edit API code exists, but the client write capability remains fail-closed; no live edit/AuditEvent or Faculty-denial acceptance was performed because the admin test login failed and no test-safe session exists.

DOE/source blockers remain: no deterministic normalization; 91 session assignments lack DOE fields and TeachingRole; 78 role assignments lack effective DOE; all 162 role assignments lack category/effective/expiration dates; FTE is NULL for 108/120 active faculty; policy and faculty-target tables remain empty (0/120 target coverage). The approved DOE workbook dry-run had 0 exact active identity matches, 112 name mismatches, and 3 no-match rows, so no import was applied. See `docs/PAWS-Data-Quality-Needs-Review.md` and `docs/PAWS-DOE-Data-Readiness.md`.

**Next safe action:** obtain an approved test-only session or isolated test path and a working secure admin sign-in, then perform bounded edit/AuditEvent and Faculty-denial acceptance. Obtain authoritative faculty contract DOE, assignment-role/rate, role mapping, and role-date sources before any data import/normalization. Do not reapply migrations 012/013 or edit real timetable rows as tests.

---

# Historical checkpoint — PAWS POST-P3 STABILIZATION BEFORE RELEASE

**Last verified:** 2026-10-04
**Repository:** `Alex1122341/Teaching-assignment-azure`
**Base:** `main` @ `783777f2dd0693cbc521ebc625817872514c2ada`
**Branch:** `feature/beta-post-p3-stabilization`
**Candidate commits:** implementation `a224b26d0d7d2f27410f6b94260c09233fbaccea`; navigation-continuity merge `6cd77eb53d532b1f2279777452d45e55182b49ee`; freeze promotion `2be44d8a8adc14486411e88b1aef35efac302b48`.
**Status:** PR #48 OPEN / ORIGINAL HOSTED CI GREEN / SELF-REVIEW FOUND AND FIXED THREE SAFETY GAPS LOCALLY / FIX COMMIT AND FRESH CI PENDING / LIVE ROLLOUT AND BETA ACCEPTANCE PENDING.

The stabilization work adds the narrow authenticated SQL-backed scalar session edit endpoint and audit path; leaves assignment, DOE, add, and bulk mutation controls disabled; fixes timeout-notice cleanup after successful PAWS bootstrap; adds full-academic-year ALL/GRID-READY/CHECK NEEDED list modes; and prepares a source-driven DOE target/allocation domain without inventing values. Navigation/login recovery work from the audited unique B2B branches is merged locally. The immutable candidate runtime anchor is `6cd77eb53d532b1f2279777452d45e55182b49ee`. Local self-review found and fixed: session edit dates must be within May 1–April 30 of the stored academic year; DOE Apply must reject any no-match/inactive source row; and the DOE import script must execute only on the SQL host over local shared memory rather than bypass TLS certificate validation.

Live read-only audit found no deterministic data normalization safe to apply. The DOE workbook dry run had 115 rows, 0 parser validation errors, 112 UCID/name mismatches, and 3 no-match rows; the zero-conflict import gate therefore prevented data import. Live `DoePolicyVersion`, `DoeFacultyTarget`, and `DoeFacultyAllocation` remain empty; migrations 012 and 013 are present, but the candidate API runtime has not yet been activated. The database migration objects were applied during the earlier authorized phase; no DOE import or session edit has occurred.

Verification after review fixes: root suite 734 total / 705 pass / 29 skip / 0 fail; server suite 283/283; focused importer/session-edit tests 9/9; PowerShell parser passed; release build and candidate verification passed; static/API repository and artifact freezes passed with 50/32 protected files and zero drift. The root test runner emits a `git show` fatal line from a negative fixture while all TAP cases pass. Docker is not installed locally; fresh hosted CI must verify the container build. The latest successful PR CI run `37253643982` covered the prior PR head `ddb4cbf4e2b33586a9ca9d57aa085f0071ec0a89`, not the uncommitted review fixes. Remote repository at audit start had 56 branches and 9 draft PRs; see `docs/PAWS-Beta-Repo-Hygiene.md` for exact classification and heads.

**Current breakpoint:** PR #48 is open on remote head `ddb4cbf`; three review fixes and current continuity updates are still local. The Beta page login succeeded with the authorized ADFA General account after one network retry, but the visible Beta is still the old main release. The authorized admin test login's saved credential was rejected; no secret was read or recorded. Read-only SQL search found no synthetic sentinel session, so no real course session has been edited. The DOE source dry-run remains 0 exact active UCID+name matches, 112 name mismatches, and 3 no-match; no import was applied. Next: commit review fixes/state, push PR #48, verify fresh exact-head CI, finish the diff review record, merge with a merge commit only after gates, release via exact-main workflow, then continue authorized acceptance and repository cleanup. Do not import ambiguous DOE rows or edit a real course as a test.

---

# Historical checkpoint — P3 BETA END-TO-END CONNECTION — CI ACCEPTED / LIVE E2E GATE PENDING

**Last verified:** 2026-10-04 21:42 UTC
**Repository:** `Alex1122341/Teaching-assignment-azure`
**Base:** `feature/p3-stage-a-activation-prep` @ `45d06cfc5e528409e820fea05a7d8205317b30eb`
**Branch:** `feature/p3-beta-end-to-end-cutover`
**Product commit:** `6fc77fb94e0de3aa116c9c4d5743d4aec45da61c`
**Status:** PRODUCT + GOVERNANCE PUSHED / PR #47 OPEN / EXACT-HEAD AZURE BETA BUILD SUCCESS / NOT MERGED / NOT DEPLOYED.

The candidate combines the accepted P3B3 SQL AFC workflow and duplicate-submit protection, P3B4 immutable approved-PDF UI/client, Firebase continuity, and a centralized temporary University API origin. The temporary origin is configured only in `paws-api-origin.js`; it targets the public HTTPS Cloudflare Quick Tunnel whose server-side origin is exactly `http://127.0.0.1:18787`. No SQL/RDP/SMB endpoint is exposed. The dashboard and faculty pages load the shared origin config before the shared client. VetMed-Ops mode remains SQL-authoritative with no Firestore AFC fallback; 401-only one-refresh/replay and binary PDF behavior are preserved.

Live read-only reconciliation reconfirmed the required AFC tables/procedures, aggregate counts `AfcRecord=791`, `AfcManualRecord=0`, `AfcRequest=0`, `AfcApproval=0`, `AfcArtifact=0`; migration 009/010/011 state is accepted as applied and was not re-run. University runtime health is 200, anonymous protected routes are 401, and exact Beta SWA CORS preflight is 204. The external Quick Tunnel returned the same expected health/auth boundary responses. No authenticated Firebase session was available during this checkpoint; no AFC test request or artifact was created.

Local validation on Node 24.19.0: root suite 686 total / 657 passed / 29 skipped / 0 failed; root suite under Firebase Auth/Firestore emulators 686/686 passed; server suite 270/270 passed; release build passed; static/API candidate verification and both built-artifact freeze checks passed with 50 static paths and 32 API runtime files, zero drift. Hosted Azure Beta Build run `37240070237` passed on exact SHA `6a197270d7bd65f61871fe55c54476cf1c51f277` using Node 22.

The current public Beta page displays an authorized admin-role session, but a read-only static asset check confirms the deployed page does not contain `paws-api-origin.js` or `afc-workflow-sql.js`; it is an older frontend and cannot exercise the new AFC lifecycle. No credentials or tokens were inspected. Thus this browser session does not yet provide a safe UI path for authenticated P3 submit/approval/artifact acceptance.

The active deployment workflow requires an exact successful `main` build and a narrow reviewed release path; public frontend deployment is additionally gated on authenticated University backend E2E (including AFC submit/approval/artifact integrity and idempotence). Do not deploy, merge, or perform an authenticated AFC write before the backend gate is proven. The owner must complete Firebase login in the prepared Beta browser when requested. Separate UCalgary IT hardening requests are drafted in `docs/PAWS-UCalgary-IT-Production-Hardening-Requests.md` and are not transmitted to IT.

**Current breakpoint:** PR #47 is open and exact-head CI is green. Do not merge or deploy because authenticated backend E2E has not passed. The live UI is authenticated but predates P3B3/P3B4 and lacks the candidate routes, creating a release-gate cycle: the prompt requires backend E2E before frontend deployment, while the deployed UI cannot exercise that API lifecycle. Continue only if an already-approved non-production preview route or another safe authenticated client exists; otherwise report this concrete gate to Architect #5/owner for direction. Do not bypass the backend gate.

# Historical accepted checkpoint — P3B4 AFC artifact candidate

# P3B4 — APPROVED AFC ARTIFACT / CANDIDATE ACCEPTED BY CI

**Last verified:** 2026-10-04
**Branch:** `feature/p3b4-afc-approved-artifact`
**CI-validated candidate head:** `5caecdda95786ce24a3fcdbbb2fdda7f93dbbd7e` (Azure Beta Build `37227596042` succeeded on this exact SHA).
**Current branch tip:** docs-only closeout commit(s) on top of the CI-validated candidate; verify exact tip with Git before use.
**Status:** PRODUCT + GOVERNANCE + REMEDIATION COMMITS PUSHED / AZURE BETA BUILD SUCCESS / BRANCH-ONLY / NOT MERGED / NOT DEPLOYED.

P3B4 product commit: `b7b9ed45bcc88ea774fb2c64bbca8c753da41393`. Original governance anchor: `7ff3b50d8bcd73b75b8e0a12005fda6371548164`; the immutable product freeze anchor remains the product commit. Remediation commits: `46b93dbf3825bd891f595dc644862ec042cc9c3b` and `5caecdda95786ce24a3fcdbbb2fdda7f93dbbd7e`. The remote matched `5caecdd` before documentation closure; the final docs-only tip is verified in the closeout report.

Azure Beta Build run `37227596042` completed **success** for exact head `5caecdda95786ce24a3fcdbbb2fdda7f93dbbd7e`. Earlier failed runs remain part of the record: `37226440192` failed because CI lacked server workspace dependencies and the pushed spec omitted the SQL NVARCHAR/UTF-16LE hash contract; `37226741275` failed the UTF-16LE specification assertion. The remediation installs dependencies in root → server → swa-api order, states that SQL NVARCHAR bytes and Node `Buffer.from(sourceSnapshotJson, 'utf16le')` use the same UTF-16LE encoding, prohibits UTF-8 substitution, and adds a known-hash regression fixture.

Authoritative local validation used Node `22.23.3`: root tests 679 total / 650 passed / 29 skipped / 0 failed; server tests 270/270 passed. Focused P3B4 suite passed 45/45; runtime regression group passed 38/38; workflow governance test passed 11/11. Static freeze: 49 protected paths, zero drift in repository and built artifact. API freeze: 32 runtime files plus Dockerfile and 2 repository-only package inputs, zero drift in repository and built artifact. SWA production artifact build passed and contains the route, repository, renderer, PDF template, and pinned `pdf-lib@1.17.1` runtime dependency.

SQL migration 011 and rollback received static review and contract-test PASS; a local SQL Server parser was unavailable, so no SQL execution or live semantic parse was performed. Migration 011 remains branch-only and unapplied. No live SQL grants/mutation, Firebase mutation, Cloudflare change, deployment, main merge, or Remote Desktop Commander action occurred. PR: none. Server audit remains 9 findings (7 moderate, 2 high); SWA API audit remains 12 (8 moderate, 4 high); neither lists `pdf-lib@1.17.1`, so no new dependency advisory was identified.

**Current breakpoint:** Candidate and CI acceptance are complete. Live AFC activation remains a separate task and must not start from this checkpoint.

# P3B3 — AFC FRONTEND/API MIGRATION (IMPLEMENTED; REVIEW ONLY; NOT LIVE)

**Last verified:** 2026-10-04
**Starting branch/base:** `feature/p3b2-afc-approval-foundation` at `a45d63a986e18808b02cd36599e35a6479ec574c`
**Feature branch:** `feature/p3b3-afc-frontend-api`
**Product candidate:** `2adafc731d3eaeec10ca08e058c1272ca2a463fb`
**Governance baseline commit:** `0d16194cac6e9c9c5ac052db2b6465712035b3cd`
**Remote branch head verified before continuity sync:** `0d16194cac6e9c9c5ac052db2b6465712035b3cd`
**Status:** P3B3 IMPLEMENTED / REVIEW BASELINE PROMOTED / BRANCH PUSHED / PR NOT OPENED / NOT MERGED / NOT DEPLOYED.

The AFC browser workflow now uses the authenticated University API for request listing, submission, withdrawal, Reports-To decisions, and administrator decisions when VetMed-Ops is the selected backend. The existing Firestore backend path remains behind its existing backend guard. Browser payloads omit server-derived identity, role, status, workday, teaching-evidence, and audit fields. Approved-PDF delivery remains pending until a documented artifact API exists.

Static protection grows from 48 to 49 paths by adding only `afc-workflow-sql.js`. The P3B3 product candidate is the immutable static/API trust anchor. Governance commit `0d16194...` changes only the baseline references, hashes, tests, deployment evidence label, and freeze comments; it does not change runtime product bytes.

Verification on the candidate and governance working tree: root `npm.cmd test` — 662 tests, 633 passed, 29 skipped, 0 failed; server `npm.cmd test` — 224/224 passed; P3B3/client/legacy focused tests — 29/29 passed; baseline suite after correction — 26/26 passed; JS syntax checks passed; `node tools/beta-freeze.js` reported 49 protected paths with zero drift; `node tools/beta-api-freeze.js` reported 27 runtime files with zero drift. Remote GitHub CI was not verified: `gh` is not installed on the target and the Actions page fetch returned 404.

Unresolved gates: multi-user University API ingress is still restricted to the tested `10.58.160.21/32`; approved-PDF artifact API/transport is not defined; the DOE source blocker and deferred IAM cleanup remain outside P3B3. No PR was opened.

No SQL/database, Firebase, Azure, firewall, IAM, service, certificate, deployment, merge, or live PAWS mutation occurred. Next: send the factual checkpoint to Architect #5 and await review/instructions; do not merge or deploy this candidate.

# Historical checkpoint — PAWS B3B — University API Host / Infrastructure Partial

**Last verified:** 2026-10-03
**Accepted main base:** `e52b55b57136dbe5690c1ffdf8bfec610c254819` (PR #44 merged)
**Feature branch:** `feature/vetmedops-university-api-host`
**Runtime candidate:** `b85d6420a66ddb24513d8c9fa4aa838906012074`
**Status:** LOCAL UNIVERSITY API VERIFIED / INFRASTRUCTURE PARTIAL / NOT ACTIVATED / NOT CUT OVER.

The Node HTTP API is constrained to loopback. A process-local test-only TLS bypass verified SQL health 200; anonymous `/api/v1/me` and Dashboard summary returned 401. `PAWSApi` remained STOPPED/DISABLED with an inert placeholder path.

Verification: server suite 184/184; root suite 623 passed / 29 skipped / 0 failed; freeze/deployment focused tests 49/49; static freeze 48 paths and API freeze 20 paths, with zero drift.

Blockers: `SERVICE_IDENTITY_SQL_LOGIN_ADMIN_REQUIRED` (DBA review/provisioning required) and `SHARED_SQL_RESTART_DEFERRED` (SQL Agent inventory/restart safety unproven). Strict TLS, authenticated service runtime, complete data transfer, and cutover remain pending.

No SQL login/permission/data/schema mutation, SQL restart, service activation, external bind, Azure/Firebase change, merge of the new PR, or deployment occurred.

# Historical checkpoint — PAWS VETMED-OPS WINDOWS AUTH / PR #44

**Last verified:** 2026-10-03
**Accepted main base:** `c99b064002d0cf07a9ef44b7914321f3921777ad`
**Windows Auth source candidate:** `e80d73558c137f9d2cb6de316e2179e4ad073353`
**Current implementation/test head before continuity sync:** `37bb5a6b28a1ee18000ccbce85423c694c4de626`
**Feature branch:** `feature/vetmedops-windows-auth-runtime`
**PR:** #44 — https://github.com/Alex1122341/Teaching-assignment-azure/pull/44
**Status:** WINDOWS AUTH + LIVE READ + CONTROLLED ROLLBACK PROOF COMPLETE / PR OPEN / CI GREEN / NOT MERGED / NOT DEPLOYED.

The opt-in `PAWS_SQL_DRIVER=msnodesqlv8` path is pinned to `msnodesqlv8@5.5.0` in the server workspace. Default Tedious and Azure Managed Identity behavior remain covered and unchanged. ODBC Driver 18.6.1.1 is installed on ITAPPVETOPSDB01. Windows authentication uses the current process identity, with no SQL password.

Local verification: server suite 174/174; root suite 623 passed, 29 skipped, 0 failed. Static freeze protects 48 files with zero drift; API freeze protects 18 runtime files with zero path-set drift. CI run `37138852302` passed for code head `37bb5a6b28a1ee18000ccbce85423c694c4de626`. This run validates the implementation/test head; the continuity documentation records that verified checkpoint.

The actual PAWS runtime `GET /api/health/sql` returned 200 and the identity/read query selected VetMed-Ops. Strict TLS correctly fails against the current untrusted self-signed certificate and remains classified `EXPECTED_PRODUCTION_TLS_BLOCKER`. The AFC procedure was exercised through its repository path inside an outer transaction; both the test row and audit event were rolled back and no residue remains.

No permanent test data, SQL schema/permissions/configuration/certificate, Firebase, Azure, deployment, or main-branch mutation occurred. The temporary migration principal is NOT approved as the production runtime identity. A dedicated least-privilege Windows service identity requires server-level login administration; the current principal lacks `ALTER ANY LOGIN` and `CREATE LOGIN`.

Next stage: Architect review of PR #44, then service identity and trusted certificate provisioning. Do not merge or deploy this PR as part of the current task.

# B2B-PERF-PR — SERVER TIMING BASELINE PROMOTION / PR GATE

**Last verified:** 2026-09-30
**Accepted B2B-PERF runtime candidate:** `6bfd637af57955ded38e6a39d2c055bec67a0aa0`
**Previous frozen baseline:** `65766bcf9fc57e50ff8b4fe7dd7cedcffb6825be`
**Promoted frozen baseline:** `6bfd637af57955ded38e6a39d2c055bec67a0aa0`
**Feature branch:** `feature/beta-b2b-perf-server-timing`
**Origin/main before PR:** `742b624584b9fabcc853cdcf34812ea1862204e7`
**Status:** B2B-PERF ACCEPTED / BASELINE PROMOTED / PR PENDING / NOT LIVE.

B2B-PERF adds opt-in `Server-Timing` instrumentation to `GET /api/v1/me` with the
fixed metric allowlist `firebase_verify`, `sql_connect`, `sql_user_query`,
`profile_validate`, `me_total`. Durations come from monotonic `performance.now()`
and live only in request-local state; there is no persistence, telemetry backend,
logging sink, or token/UID/FacultyId/email/name exposure. Anonymous and invalid
Firebase token requests receive no detailed `Server-Timing`.

`sql_connect;desc="cold"` means only that the current Node runtime had no reusable
SQL pool and executed a new `ConnectionPool.connect()`; `desc="warm"` means only
that the process already had a reusable pool. `me_total` is application-side timing
beginning inside the `/me` application path, not full browser-visible latency. The
derived remainder after subtracting the four phase metrics may be described only as
`in-process unattributed remainder` — never as ACA cold start, network time, SQL
resume time, or Functions startup time.

The static protected set remains 48 paths: zero added, zero removed, zero content
drift, and all 11 recorded `sha256` values are unchanged. `tools/static-assets.json`
is unchanged. The API runtime set grows from 17 to 18: the only new protected path
is `server/src/perf/request-timing.js`, and the accepted modified set is exactly
`server/src/data/data-api.js`, `server/src/data/sql-connection.js`,
`server/src/data/sql-user-repository.js`, and `server/src/runtime/swa-functions.js`.
Dockerfile delta is zero. Static and API freezes share the reviewed B2B-PERF
candidate as one immutable trust anchor.

This promotion is governance only: no product runtime bytes changed during
promotion, no deployment was performed, no Azure scaling change occurred, and no
SQL, Firebase, Firestore, secret, merge, B3, or DOE action has occurred.

# B2B-PR — LOGIN UX / PERFORMANCE BASELINE PROMOTION / PR PENDING

**Last verified:** 2026-09-30
**Accepted B2B runtime candidate:** `65766bcf9fc57e50ff8b4fe7dd7cedcffb6825be`
**Previous frozen baseline:** `f2d76449a4881cb24196289ebf63fd4cfaaa7d05`
**Promoted frozen baseline:** `65766bcf9fc57e50ff8b4fe7dd7cedcffb6825be`
**Feature branch:** `feature/beta-b2b-login-ux-performance`
**Origin/main before PR:** `c2a71e8f92a6ced8d080e30dbaf39b9d6fd3725b`
**Status:** B2B LOGIN UX / PERFORMANCE ACCEPTED / BASELINE PROMOTED / PR PENDING / NOT LIVE.

B2B preserves B2A authentication continuity while adding bounded Email/Phone
single-flight UX, sanitized in-memory T0–T7 timing, and the protected
`paws-login-performance.js` helper. Optional Firestore Faculty enrichment stays
after T7, SQL FacultyId remains authoritative, late My Timetable enrichment is
locally reconciled without refetching auth or sessions, stale cross-user
enrichment is rejected, and password-change diagnostics use
`password-change-required`.

The static protected set increases from 47 to 48 paths. All 47 B2A paths remain
protected; the only added path is `paws-login-performance.js`. Static and API
freezes share the reviewed B2B candidate as the immutable trust anchor. This
promotion is governance only: no product runtime bytes changed during promotion,
and no merge, deployment, SQL, Firebase, Firestore, Azure, B3, or DOE mutation
has occurred.

# B2A-PR — AUTHENTICATION CONTINUITY BASELINE PROMOTION / PR PENDING

**Last verified:** 2026-09-30
**Accepted B2A candidate runtime:** `f2d76449a4881cb24196289ebf63fd4cfaaa7d05`
**Previous frozen baseline:** `5a7f8a535caaf42992598c6fc8fe301818075e67`
**Promoted frozen baseline:** `f2d76449a4881cb24196289ebf63fd4cfaaa7d05`
**Feature branch:** `feature/beta-r4d12b2a-auth-continuity`
**Origin/main before PR:** `5b705321d9564d00bd0e8cc97f4087347454276a`
**Status:** B2A AUTHENTICATION CONTINUITY ACCEPTED / BASELINE PROMOTED / PR PENDING / NOT LIVE.

B2A preserves a valid Firebase session across transient API/SQL failures, uses one
forced token refresh and one replay only after an explicit first HTTP 401, keeps
inactive/unauthorized accounts fail-closed without automatic signout, and exposes
Faculty Dashboard self-service navigation to Faculty/HICC/VISC while retired
`other_office` fails closed at that capability boundary.

The static protected set increases from 46 to 47 paths. All 46 previous paths
remain protected; the only added path is `paws-auth-continuity.js`. Static and
API freezes share the accepted B2A candidate as one immutable trust anchor.
This promotion is governance only: no SQL, Firebase, Firestore, Azure, merge, or
deployment mutation has occurred, and B2B has not started.

# BETA-R4D-12B1D-RG — CORRECTED API BASELINE PROMOTION / PR INTEGRATION GATE

**Last verified:** 2026-09-29
**Superseded frozen baseline:** `68bda43a71034089a57d3369128e5dafd80f06eb`
**Promoted frozen baseline (corrected runtime):** `5a7f8a535caaf42992598c6fc8fe301818075e67`
**Feature branch:** `feature/beta-r4d12b1d-r-afc-unfiltered-list`
**Origin/main before merge:** `c83faeb39ab637ba1fa17ca066c74004d8a9d620`
**Status:** B1D-R CORRECTED / BASELINE PROMOTED / PR-PENDING / NOT LIVE.

B1D-R found and fixed a live defect: an unfiltered AFC list
(`GET /api/v1/dashboard/afc-records`) returned 503 `SQL_UNAVAILABLE` because
`listAfcRecords()` emitted a bare `WHERE` when no predicates were supplied.
B1D-RG promotes the corrected runtime as the single static/API freeze trust
anchor. The superseded anchor `68bda43...` remains readable as history only.

The promotion is exactly scoped and proved: the static protected set is 46
paths with **zero** delta, and the API protected set (17 runtime files plus
`deploy/aca/Dockerfile`) has **exactly one** delta —
`server/src/data/sql-dashboard-repository.js`, the intended correction. All nine
recorded static `sha256` values are unchanged. `tools/beta-freeze.js` reports
`protected: 46, drift: []`; `tools/verify-beta-candidate.js` reports static
drift `[]` and API drift `[]`.

The governance diff is restricted to freeze trust-anchor configuration,
baseline/governance tests, active static release evidence metadata, and
continuity docs. No product static bytes, API/runtime bytes beyond the already
accepted correction, SQL artifacts, business tests, or Dockerfile are in scope.

B1D-RG performs no ACR publish, no ACA deploy, and no SWA cutover. The live API
still carries the unfiltered-list defect until B1D-RD publishes and activates the
corrected digest. ACR publish, ACA redeploy, C10 acceptance resume, C11 static
cutover, B2A, B2B, B3, and DOE remain queued and must not start automatically.

# BETA-R4D-12B1G — BASELINE PROMOTION / PR PENDING / NOT LIVE

**Last verified:** 2026-09-29
**Starting `origin/main`:** `68cd57074bbcf7916da6a031a238175d5530ae0b`
**Accepted B1 candidate:** `68bda43a71034089a57d3369128e5dafd80f06eb`
**Feature branch:** `feature/beta-r4d12b1-afc-dashboard-write-foundation`
**Parent required for governance commit:** `68bda43a71034089a57d3369128e5dafd80f06eb`
**Status:** B1 IMPLEMENTED / B1R+B1R2 ACCEPTED / BASELINE PROMOTED / PR PENDING / NOT LIVE.

B1G promotes exactly the accepted B1 dual-runtime candidate as the single
static/API freeze trust anchor. `tools/beta-freeze.js` and
`tools/beta-baseline.json` now reference the candidate; API freeze continues to
import the static baseline. Static protected count remains 46 with zero drift;
the API protected set is 17 runtime files plus the ACA Dockerfile with zero
runtime/build-definition drift. The new AFC write repository is now protected
by the candidate baseline rather than missing-at-baseline.

The governance diff is restricted to freeze trust-anchor configuration,
candidate-derived hashes, baseline/governance tests, active static release
evidence metadata, and continuity docs. Product static bytes, API/runtime
bytes, SQL artifacts, business tests, Dockerfile, and AFC behavior remain
unchanged. B1 remains NOT LIVE: migration 007, permissions, deployment, AFC
create, SQL grants, Firestore/Firebase/Auth/Rules mutations, Azure mutations,
A2B, Work Queue, B2A, B2B, and DOE changes were not performed.

Current B1G actions: full local validation, one governance-only commit with
parent exactly the accepted candidate, push, then one PR to `main` using a
merge commit only. Do not start B1D automatically. B1D, B2A, B2B, B3, and DOE
remain queued.

# BETA-R4D-12B1R2 — EXACT AFC SQL PERMISSION CONTRACT CORRECTION / NOT LIVE

**Last verified:** 2026-09-29
**Starting `origin/main`:** `68cd57074bbcf7916da6a031a238175d5530ae0b`
**Feature branch:** `feature/beta-r4d12b1-afc-dashboard-write-foundation`
**Frozen baseline:** `b3458f79a05353ce1255874754e1c6c1ec8ee683`
**Starting B1R2 HEAD:** `b38afabeba683f728e751cfca0bfd144e471d5ee`
**B1R2 correction commit:** `87026ec216ffbd418e2c61fb2f78d6a4862c2584`
**Remote branch HEAD:** `87026ec216ffbd418e2c61fb2f78d6a4862c2584`
**Status:** B1R2 CORRECTED / PENDING ARCHITECT FINAL REVIEW / NOT LIVE.

B1R2 changes only the proposal-only SQL permission contract and offline
contract fixtures. Both 007 permission artifacts now normalize database,
schema, whole-object, and column-level rows into an explicit exact allowlist.
The apply script accepts only the reviewed pre-B1 state or the idempotent
post-B1 state, then grants exactly `paws.vAfcRecordUnified` SELECT and
`paws_api.CreateAfcRecord` EXECUTE, and verifies the exact post-state after the
transaction. The proof script validates the same post-state without mutation.

The class=1/class=3 regression is covered by deterministic fixtures: legitimate
column SELECT and schema DENY rows no longer trip the database-level guard;
unexpected database, schema, full-object, provenance-column, direct AFC,
extra EXECUTE, grant-option, permission-type, missing-DENY, and public-
broadening variants fail closed. No runtime business, API, UI, auth, or data
model redesign was made.

Focused B1/B1R/B1R2/UI/client tests pass 30/30 and the server suite passes
145/145. Root Beta and emulator suites report zero behavioral failures and the
same expected three static frozen-baseline drift failures. API freeze reports
the same six intentional B1 runtime drifts, including the new write repository
missing at the frozen baseline. `git diff --check` and changed-test syntax
checks pass. Baseline, manifest, and freeze governance remain unchanged.

Migration 007, permissions, proof against live, AFC inserts, SQL grants,
Firestore/Firebase/Auth/Rules changes, Azure mutations, deployments, A2B,
Work Queue, B2A, B2B, and DOE changes were not performed. B1G, B1D, B2A, B2B,
B3, and DOE remain queued. Do not open a PR, promote the baseline, apply SQL,
or deploy.

Next exact action: report the two separated sections requested by the architect,
then wait for final review. The B1R2 correction is committed and pushed.

# BETA-R4D-12B1R — AFC WRITE SECURITY + DATA INTEGRITY CORRECTIONS / NOT LIVE

**Last verified:** 2026-09-29
**Starting `origin/main`:** `68cd57074bbcf7916da6a031a238175d5530ae0b`
**Feature branch:** `feature/beta-r4d12b1-afc-dashboard-write-foundation`
**Frozen baseline:** `b3458f79a05353ce1255874754e1c6c1ec8ee683`
**Starting B1R HEAD:** `59632a1f6c04650fabc177bbb1687ebb904a203f`
**Correction commit:** `438dba9cce6f0c917614643c13e6e011b6a0b668`
**Status:** B1R CORRECTED / PENDING ARCHITECT FINAL REVIEW / NOT LIVE.

B0 remains LIVE ACCEPTED / CLOSED. B1 adds an isolated Azure SQL AFC manual
record proposal, unified imported/manual AFC reads, an administrator-only
Dashboard GET/POST surface, and an administrator-only AFC Records UI. B1R
hardens the exact case-sensitive ReasonCode contract, wide SQL validation
inputs, schema/object ownership chain, permission preflight/proof, inactive-
Faculty historical reads, and post-commit procedure response reliability.

Migration 007, its permission proposal, and its least-privilege proof are
proposal artifacts only. No SQL migration, permission grant, manual AFC row,
Firestore write, Firebase/Auth/Rules change, Azure mutation, ACR publish, ACA
deploy, SWA deploy, PR, or merge was performed. Timetable/session writes,
Teaching Assignment authority, HICC/VISC authority, AssignmentMode, DOE, A2B,
Work Queue, B2A, B2B, and B3 remain untouched.

Focused B1/B1R tests pass 25/25 and the server suite passes 140/140. The full
root Beta suite and emulator suite each have only the expected three
frozen-baseline drift assertions failing; behavioral tests pass. Expected static drift is
`faculty-admin.html`, `faculty-admin.js`, and `paws-data-client.js`. Expected
API drift is `server/src/data/dashboard-api.js`,
`server/src/data/sql-afc-write-repository.js` (missing at baseline),
`server/src/data/sql-dashboard-repository.js`,
`server/src/runtime/swa-dashboard-functions.js`,
`server/src/runtime/swa-sql-runtime.js`, and `swa-api/index.js`.

Next exact action: push the B1R correction on this same feature branch, then
send the required B1R A–L report to the architect. Do not open a PR, promote
the baseline, apply SQL, grant permissions, deploy, or start B1G/B1D/B2A.

# PAWS Current Project State

## BETA-R4D-12B0G — FROZEN BASELINE PROMOTED / PENDING PR / NOT LIVE

**Last verified:** 2026-09-29
**Runtime candidate:** `b3458f79a05353ce1255874754e1c6c1ec8ee683`
**Previous frozen baseline:** `8b1388f5afe210c761d6dbc3b4240536758f7342`
**Branch:** `feature/beta-r4d12b0-approval-queue-real-data-cleanup`
**Expected `origin/main`:** `5e5d947fd4c24b340185c1b8bb1a4bbe2c27d67d`

B0/B0R is runtime-accepted. B0G promotes the exact reviewed candidate as the
immutable static/API trust anchor. The protected manifest remains 46 paths with
zero missing previous paths and zero newly added paths. The governance unit is
pending PR/integration and is **NOT LIVE**; B0D remains the separate controlled
static release and live-acceptance gate.

The old visible Approval Queue came from Firestore `change_requests` and
`afc_requests`, not Azure SQL. The live pending legacy records were backed up
and cleared; the B0R read-only recheck remains zero for pending
`change_requests`, `pending_report_to`, and `pending_admin`, and no completed,
signed, audit, or history records were deleted.

The canonical runtime rule is that legacy Firestore approval/AFC business
behavior executes only when `sessionBackend() === 'firestore'`. Azure SQL,
missing, unknown, and throwing backend states fail closed. The current Beta
client remains `sessionBackend() === 'azure-sql'` and
`sessionWritesEnabled() === false`.

The old baseline references retained in historical update/spec/plan records
are intentionally historical references and are not rewritten.

## BETA-R4D-12B0 — LEGACY FIRESTORE APPROVAL CONTAINMENT / CLEANUP COMPLETE

**Last verified:** 2026-09-29
**Starting main:** `5e5d947fd4c24b340185c1b8bb1a4bbe2c27d67d`
**Feature branch:** `feature/beta-r4d12b0-approval-queue-real-data-cleanup`
**Status:** B0 IMPLEMENTED / RUNTIME ACCEPTED / FROZEN BASELINE PROMOTED / PENDING PR-INTEGRATION; LIVE CODE NOT DEPLOYED.

The exact Beta Firebase project was verified as `tester-teaching`. Only the
`change_requests` and `afc_requests` collections were enumerated. The private
pre-cleanup snapshot is outside Git at
`C:\Users\xinyu\Documents\Codex\2026-08-31\outputs\b0\PAWS_BETA_B0_Legacy_Pending_Approval_Backup_2026-09-29.json`.
Its SHA-256 is
`e8bbf5e61d1dd60ff44918e0b7d140456f842fcb2c6a66864f59ed5d932ab572`.

The live legacy queue contained two pending `change_requests` and one
`pending_admin` AFC request. No pending record had finalized signature/PDF
evidence. Those three pending parents were deleted after backup; no AFC child
documents were present. Post-cleanup counts are zero for pending
`change_requests`, `pending_report_to`, and `pending_admin`; one approved AFC
record and one rejected change request remain. No audit/history collection was
modified.

B0 code containment is limited to `asset-loader.js`, `approval-workflow.js`,
and `afc-workflow.js`, plus focused containment tests. Azure SQL mode no longer
loads or initializes the legacy approval workflow, direct legacy script loading
fails closed before `UCVM.init()`, and the AFC panel keeps teaching/history
navigation while showing the temporary Azure SQL migration message without a
request or approval action. No SQL write, migration, seed, deployment, B1/B2,
DOE, Firebase Auth, or Firestore-rules change was made.

## BETA-R4D-12A5G — CONCURRENT AUTHORITY FOUNDATION ACCEPTED / CONTINUITY SYNC

**Last verified:** 2026-09-29
**Accepted branch:** `feature/beta-r4d12a5-concurrent-responsibility-assignees`
**Accepted implementation HEAD before continuity commit:** `e9a415247c80ade128210384a87992257b4c4959`
**Expected `origin/main`:** `342b45ab7433997ed2961dc13a68a2978fa989a5`

R4D-12A5/A5R is **FOUNDATION ACCEPTED / NOT LIVE / NOT SEEDED**. The
concurrent responsibility foundation remains dormant. Migration 005 is merged
but NOT applied. Migration 006 is merged after the A5R fail-closed correction
but NOT applied. No authority seed, Work Queue, AFC, DOE, API/UI route, or
deployment is part of this unit.

Accepted authority semantics:

- `AssignmentMode` is exactly `exclusive` or `concurrent`.
- A stable responsibility may have multiple concurrent Faculty assignees.
- Overlap is valid only for different Faculty rows when both rows are
  `concurrent`; same-Faculty overlap and every overlap involving `exclusive`
  are invalid.
- Touching handoff boundaries and deliberate temporal gaps are valid.
- Co-HICC assignees share one stable responsibility and one package.
- Co-VISC assignees share one stable leader responsibility and do not
  automatically create another group.
- Package identity is independent of the assignee set. DOE remains separate.

Migration 006 fails closed when existing assignee rows are present before
`AssignmentMode` is introduced; it does not infer their mode. The `WITH
VALUES` default is reachable only for a zero-row assignee table.

Continuity evidence retained for the next review gate:

- R1/R2/R3/R4/R5 = `9 / 9 / 0 / 0 / 0`.
- Four exact Faculty lookups remain `NO_MATCH`; no identities were guessed.
- 18 legacy-only HICC courses remain historical/not-current candidates.
- Exact live evidence: 539 Session rows, 24 legacy ambiguous HICC
  RoleAssignment rows, and all 18 `paws.Course` rows exist.
- Private Owner Review V2.1 artifacts remain outside the repository and must
  not be committed.

Owner-dependent review remains intentionally unresolved: OD-01 source
currentness, OD-02 unresolved responsibility patterns, OD-03 legacy-only
disposition, OD-04 temporal bounds, OD-05 Teaching Assignment Group
crosswalk, and OD-06 Faculty identity. A2B remains blocked.

The next independent product queue is ordered as follows and is recorded only
for future work: B0 Beta Approval Queue real-data cleanup; B1 AFC line-by-line
and controlled create; B2 Login UX plus measured performance diagnostics; B3
remaining Dashboard/UI cleanup; then DOE semantic/source repair. None of these
is implemented in A5G.

## BETA-R4D-12A1 — FOUNDATION ACCEPTED / NOT LIVE / MIGRATION NOT APPLIED

**Last verified:** 2026-09-29
**Accepted branch:** `feature/beta-r4d12a1-ta-authority-foundation`
**Accepted branch HEAD:** `bae3d11784575b4b4dc5f17c9789c023e54de5bf`
**Live deployed release remains:** `dcf0607c027a08e5341710a449091fca4c7aa106`
**Current accepted runtime remains:** R4D-11.

R4D-12A1 is a dormant, SELECT-only Teaching Assignment authority foundation.
Merging dormant foundation code does not deploy it. Migration
`005_teaching_assignment_authority_foundation.sql` remains a proposal and has
not been applied. No Subject, responsibility, group, package, or
session-ownership production rows exist from this task unless separately
authorized later.

The immediate next bounded unit is **BETA-R4D-12A2 — CONTROLLED TEACHING
ASSIGNMENT SEED / SOURCE RECONCILIATION AUDIT**. A2 is read-only first and
must produce deterministic reviewed seed evidence for canonical Subjects,
stable HICC/VISC responsibilities, exact HICC Course/Subject scopes,
temporal assignees, groups, memberships, VISC leaders, packages, and working
session ownership. No fuzzy or guessed seeding and no live seed/apply occur
without a later Architect gate. A2 is not Work Queue UI implementation.

Queued follow-up units, not implemented here:

- SQL-backed read-only Work Queue after approved foundation and controlled seed data.
- Owner-directed Dashboard/UI repair without restarting visual design.
- AFC line-by-line records and separately controlled Dashboard write design.
- DOE semantic/source repair, including source reconciliation and removal of meaningless cross-faculty percentage totals.

## 0. Current live state — BETA-R4D-11 CLOSED

**BETA-R4D-11: LIVE DEPLOYED / AUTHENTICATED ACCEPTANCE PASSED / RELEASE CLOSED**

**Last verified:** 2026-09-29
**Repository:** `Alex1122341/Teaching-assignment-azure`
**Deployed release SHA:** `dcf0607c027a08e5341710a449091fca4c7aa106`
**Repository main:** may advance after this point for documentation-only continuity work; a main-branch advance is not a new deployment unless a separately authorized release is performed.

The BETA-R4D-11 release is complete, live, and accepted. The release chain is closed:

- Dashboard/DOE presentation accepted within the documented boundary.
- ACR guard defect fixed.
- Exact-main Build #134 passed (run `36574888135`).
- Immutable ACR image published by ACR Publish #9 (run `36575614909`).
- ACA exact-digest activation passed by ACA Deploy #2 (run `36582044521`).
- Static cutover passed by Static Deploy #7 (run `36582983859`).
- ADFA authenticated acceptance passed.
- Faculty authenticated acceptance passed, including exact `153/153` scoped `SessionId` set equality.

Accepted release artifacts:

- Tested artifact: `azure-beta-dcf0607c027a08e5341710a449091fca4c7aa106` (artifact ID `11036059566`).
- Artifact digest: `sha256:2adbfbdcd94ec580d8f5ee84878dab4ebee66d82091ae65b2c5feb4675c00103`.
- Immutable ACR image digest: `sha256:a9d9021fec23439fa33bd4f67cc958cec8d2737d0cb9afa90f85912948b12503`.
- Active ACA revision: `paws-sql-beta-api-260926--rdcf0607c027a`.

Current architecture and release boundary:

`Browser → Firebase Authentication → Firebase ID token → PAWS Azure Container Apps API → Azure SQL`

- The static frontend is hosted by Azure Static Web Apps.
- Timetable and dashboard business reads use the Azure SQL/API path.
- Session writes are disabled and fail closed.
- There is no Firestore business-data fallback for the migrated timetable/dashboard path.
- DOE evidence is presentation-only from stored SQL evidence: `DOE_PRESENTATION_PARITY=YES`; `FULL_DOE_ENGINE_PARITY=NO`. The Experimental DOE engine is not claimed as migrated.

Canonical accepted SQL counts are Faculty 120, Session 1,937, SessionAssignment 4,970, RoleAssignment 162, and AFC 791. The live Beta has an active faculty-scoped UserProfile for the accepted faculty account; private identity keys are intentionally not recorded, and no total UserProfile count is claimed here.

ACA Deploy #1 (run `36581374421`) remains a **SAFE FAILURE BEFORE MUTATION**: its OIDC identity lacked `Microsoft.App/containerApps/read`, `activationPerformed=false`, and no revision or image mutation occurred. The remediation used the exact target Container Apps Contributor role; private service-principal object identifiers are not recorded.

The earlier ACR G1 failure also remains historical and safe: no image build/push occurred, the absence-classification defect was fixed, and the single-publish/no-overwrite invariant remained intact.

**Next task:** `AWAITING OWNER / ARCHITECT SCOPING`. No R4D-12 is invented here.

The sections below are retained as historical continuity records and are superseded by the current live state above.

## BETA-R4D-11G3 — ACR guard PR continuity synchronized / awaiting merge gate

**Last verified:** 2026-09-29

- Verified `origin/main` is `22194b098ddde312c16af5af01633387374cdd72`.
- The G2 implementation commit `378dd79...` was based on historical `a4550c...`; it was cherry-picked onto the new clean branch `fix/beta-r4d11g2-acr-tag-guard` as local commit `295cc8c...`.
- Scope is limited to the ACR guard, behavior-level regression coverage, and continuity documentation. Product/runtime drift is not introduced.
- R4D-11G1 remains `BLOCKED / SAFE FAILURE / NO IMAGE PUSH / NO LIVE MUTATION`; live Beta remains R4D-10G.
- PR #32 exists from `fix/beta-r4d11g2-acr-tag-guard` to `main`; the accepted implementation head before the continuity sync was `16aac238426fafcc59c72719ba3fa6bae35c5171`.
- PR #32 CI passed: Azure Beta Build #132, run ID `36572092893`; synthetic PR merge SHA `b6929c5dfdd3bc21e522beb18a033e71cbb2a8d7`.
- Protected static runtime verification is 46 paths / zero drift; protected API runtime verification is 16 runtime files plus `deploy/aca/Dockerfile` / zero drift.
- No merge, deployment, ACR/ACA/SWA action, SQL mutation, or Firebase mutation occurred. No release workflow has started.

The current breakpoint is PR #32 accepted through implementation/CI review and awaiting the final merge gate. Do not merge from this checkpoint; after an authorized future merge, start a new exact-main Build and do not reuse Build #131 or artifact `11013550164` for the post-G2 release.

## BETA-R4D-11A — Dashboard UI parity + DOE evidence (IMPLEMENTED / AWAITING ARCHITECT REVIEW)

**Branch:** `feature/beta-r4d11a-dashboard-ui-doe-parity`
**Base:** `6adf40cd8cd89a915e23bcd505d0e3110f91b2e4`

The Azure Dashboard now has four administrator read-only views (Lookup, Teaching
Summary, Roles & Appointments, DOE Overview), lazy server-side aggregate reads,
rich faculty detail sections, deterministic Year → Course → Session expansion,
and self-service profile scope. Stored `DoeCredit` and server-provided effective
role DOE remain authoritative; null, zero, and negative values are preserved.
The Dashboard runtime remains Firebase Auth → PAWS API → Azure SQL with no
Firestore SDK, fallback, writes, imports, rule editing, or N+1 detail loading.

No Azure resource, SQL, Firebase, Firestore, SWA, deployment, merge, baseline
promotion, or PR mutation was performed. Full server tests pass 102/102;
focused R4D-11A frontend tests pass. The freeze check reports intentional
protected drift only in the intentional candidate runtime files
`faculty-admin.html`, `faculty-admin.js`, `paws-data-client.js`, and the new
`dashboard-view-model.js` asset (missing from the older frozen baseline).

**Last verified:** 2026-09-27
**Repository:** `Alex1122341/Teaching-assignment-azure`

## 0. BETA-R4D-11D dual-runtime baseline promoted — AWAITING ARCHITECT REVIEW

**Last verified:** 2026-09-28

- **Accepted product/API runtime candidate:** `8b1388f5afe210c761d6dbc3b4240536758f7342`
- **Promoted frozen baseline:** `8b1388f5afe210c761d6dbc3b4240536758f7342` (previous: `25e8f483b7d2455c0f96b00c82f3fde30760ac17`)

The Faculty Dashboard is now an API-only, read-only surface. `faculty-admin.html` loads exactly five script
elements (Firebase app + auth compat CDN, `session-guard.js`, `paws-data-client.js`, `faculty-admin.js`) and no
longer loads the Firestore SDK, `faculty-access.js`, the legacy auto-start Dashboard modules, or the legacy tabs
and write/import controls. `faculty-admin.js` contains zero Firestore and zero `UCVM.` runtime references; all
Dashboard business data comes from the PAWS Azure SQL Dashboard API with Firebase Authentication only.

The frontend role policy now matches the server exactly: ADMIN = owner / administrator / adfa_general /
adfa_regular / admin, SELF-SERVICE = faculty / hicc / visc, and `other_office` is retired and denied on both sides.

R4D-11D promoted the shared static/API frozen trust anchor to the accepted product/API runtime candidate with
**zero static and API drift**. `verifyFreeze` reports 46 protected static paths; the API freeze reports 16 runtime
files plus the protected ACA Dockerfile. Governance promotion PASS; release readiness is NO pending the existing
faculty-swap source-contract test failures. No merge, PR, deployment, or Azure/SQL/Firebase mutation was performed.

---
## 0. BETA-R4D-10B Stage 2 — IMPLEMENTED / AWAITING ARCHITECT REVIEW

Stage 2 is implemented on `feature/beta-r4d10b-dashboard-api-client-auth` from
exact main `db777d721ccff5665bc103fba89482a356dc0041`. The shared browser data
client now exposes the three existing read-only Dashboard endpoints, and the
Faculty Dashboard authorization gate now resolves `/api/v1/me` through
`UCVM_PAWS_DATA.currentUser()` instead of reading Firestore `users/{uid}` or
calling `UCVM.ready()` / `UCVM.watch()` / `linkFacultyIdentity()`.

This is intentionally not the business-data cutover: the existing Dashboard
roster/detail/session Firestore reads and mutation controls remain for Stage 3,
and this branch has not been deployed. Protected runtime drift is expected for
`faculty-admin.html`, `faculty-admin.js`, and `paws-data-client.js`; frozen
baseline promotion remains Stage 4. No API, SQL, Firebase, Firestore, ACA, or
SWA live mutation was performed.

## 0. BETA-R4D-10A Dashboard read API foundation — IMPLEMENTED ON BRANCH

R4D-10A is implemented on `feature/beta-r4d10a-dashboard-api-read` from main
`7c0d857ed48ca5864aea78e58502066b568004d1` (the true merge commit of PR #21 /
BETA-R4D-9J2). It adds a READ-ONLY Azure SQL Dashboard surface:
`GET /api/v1/dashboard/summary`, `/faculty`, and `/faculty/:facultyId`.
Administrator roles are `owner`, `administrator`, `adfa_general`, `adfa_regular`,
and `admin`; self-service roles are `faculty`, `hicc`, and `visc`; `viewer` is
denied and `other_office` is deliberately NOT introduced. Faculty scope is a
server-side SQL predicate, not a presentation-side filter, and a faculty-scoped
caller with no linked FacultyId is refused with 403 `FACULTY_LINK_REQUIRED`
before any SQL read. Any non-GET method on a Dashboard path returns 405 with
`Allow: GET`.

The reviewed timetable wrapper is unchanged and no protected runtime asset was
touched, so the frozen baseline still reports zero drift. The Dashboard frontend
is NOT switched and no SWA deployment is part of this step. Tests: server 39/39,
root 357 pass / 1 environment-only fail / 29 skipped, Python 64/64. ACA
deployment and live acceptance follow the merge on the exact merged main SHA.

## 0C. BETA-R4D-9J2 owner 24-hour session patch — LANDED ON MAIN

R4D-9J2 replaced the inferred 423-entry session-time proposal with the
owner-supplied `PAWS_Faculty_Summaries_SQL_24h.csv`
(SHA-256 `de62f81cfed0bcd3a79f70a34bc6a6c352a2b68770fafa52c0516ce614ad4cde`).
Matching was exact-SessionId only: 224/224 matched, 0 material identity
mismatches, 179 already correct, 45 differing. All 45 are now grid-positionable
(39 AM→PM shifts, 6 reversed-interval repairs). The apply ran in a single
committed transaction through the approved device-code operator path
(rowsUpdated=45, 0 inserts, 0 deletes); `paws.Session` stayed 1,937,
`paws.SessionAssignment` stayed 4,970, and the SessionId set was unchanged.

The default repair manifest is now a 45-entry CSV-backed patch
(`tools/azure_sql_migration/session_time_corrections.json`, SHA-256
`ec79244237af3de374fff70e1c26ca1f652a381e8ab4b345b184ae3d5d781204`); the retired
423-entry set is retained as history only. Delivered via PR #21, merged to main as
`7c0d857ed48ca5864aea78e58502066b568004d1`.

## 0. BETA-R4D-4A hardening breakpoint

The R4D-4 feature branch `task/beta-r4d4-aca-packaging` starts from the
verified Azure-Beta `main` SHA `ffd870ee5faae298049df08d1bcb616832a07d87`.
It prepares a Node.js 22 Functions-on-Container-Apps image and a UAMI-aware
SQL adapter only. No image has been pushed, no Azure resource has been
created or changed, and no SQL/Firebase/SWA/GitHub live mutation has been
performed. R4D-4A hardening is implemented on the branch and Draft PR #14 is
open. GitHub Azure Beta Build run `36289550648` passed, including the Linux
Docker build step:
https://github.com/Alex1122341/Teaching-assignment-azure/pull/14

This file is intentionally concise. Detailed history belongs in `updates/`.

## 0A. R4D-8B / R4D-9E breakpoint

R4D-8B authenticated proof is complete for both approved ADFA General
accounts. The ACA API returns 1,937 SQL-backed sessions; Account A also has a
deterministic ordered SQL TOP 3 source check. R4D-9E Runtime Commit E adds the
existing academic semester/week mapping to normalized SQL rows so calendar views
accept them; SQL/API/auth/CORS behavior remains unchanged. Runtime E is being
implemented on a feature branch from main `37b4db8a556cb12e588a0f95b08a83e793960851`:
the browser data client will call the exact ACA origin directly, while the
manual SWA deployment remains static-only. Governance Commit F must promote
the frozen baseline separately after review. No frontend deployment has been
performed and no tokens, UIDs, or credentials are stored here.

## 0B. BETA-R4D-9J session-time reconciliation — LIVE ACCEPTANCE PASSED

R4D-9J is implemented on `feature/beta-r4d9j-session-time-reconciliation`
from main `c090f73836d31ff02677b11f06a50dc8421d34af`. The source-backed
reconciliation covers all 1,937 Azure SQL sessions and preserves the stable
SessionId set while applying 423 exact StartTime/EndTime corrections from
`ucvm_timetable_master_2026-09-27.xlsx`. The full rebuild gate passed:
4,974 raw Teaching Assignments -> 4,970 canonical SessionAssignments, 1,937
sessions before/after, identical SessionId sets, identical assignment
relationships, and zero approved-time mismatches.

The reviewed live operator path completed successfully on 2026-09-27. The
operator-safety fix removed the out-of-bound `UpdatedAtUtc` mutation so the SQL
UPDATE changes only `StartTime` and `EndTime` under the exact old-value guard.
A pre-update backup was written outside Git to
`C:\Users\xinyu\Desktop\PAWS-R4D9J-Live-Backup\PAWS_BETA_R4D9J_SQL_TIME_BACKUP.csv`
with SHA-256
`3c47c9890e56d65e3319947da2a88e92aa0cd3ea3d2d803d8ff819ecc7817ad8`.
The transaction committed 423/423 updates, 0 inserts, and 0 deletes.
`paws.Session` stayed 1,937, `paws.SessionAssignment` stayed 4,970, and
the SessionId-set SHA-256 stayed
`2a105c0086ac52dc574a732d7aef2b2eb9cac0cdfe9648d6ca346c4db1093224`.

Post-apply acceptance passed: all 423 manifest times match SQL,
`paws.vCalendarSession` = 1,937, 20/20 corrected view samples match,
the live browser reports `azure-sql`, writes disabled, and 1,937 API sessions,
with 20/20 corrected API samples matching. Calendar partition checks passed for
Fall W1 (52 grid + 25 check = 77), Fall W5 (60 + 9 = 69), Fall W6
(60 + 19 = 79), and Spring W4 (10 + 7 = 17), with unique SessionId counts equal
to totals. Fall W5 changed from 37 grid / 32 check to 60 grid / 9 check while
preserving 69 total sessions. Remaining unresolved SQL classification is
493 early-clock, 65 reversed, 35 00:00 sentinels, 0 other, total 593
Check-needed. Rollback preview passed with zero writes.

No protected frontend file changed, no Firestore timetable fallback was added,
and no SWA deployment is required for R4D-9J. PR #20 is the final review/merge
vehicle; merge only after the continuity commit CI is green.

## 1. Immediate owner priority

**P0: connect the existing Azure Beta frontend to the existing Azure SQL database and get the Beta running.**

Not current priority:

- DOE engine migration
- DOE algorithm redesign
- new DOE engine
- full P3.1 Azure implementation
- Published Timetable implementation
- complete Firestore retirement
- broad future-domain redesign

DOE remains in the Experimental/Firebase demo track for now.

## 2. Repository tracks

### Experimental / Demo

Repository: `Alex1122341/Teaching-assignment`

Purpose:

- feature-forward development
- Firebase/Firestore demo
- DOE algorithm and engine work
- P3.1 architecture and future workflows
- synthetic/lab validation

Important P3.1 PR:

- PR #76
- branch `feature/scoped-parallel-assignment-workflow`
- accepted review HEAD `6ce74ef832d5d3a801d48d5e3cb03943c7cc47a1`
- open, Draft, mergeable at last verification

### Azure Beta

Repository: `Alex1122341/Teaching-assignment-azure`

Purpose:

- controlled real-user Beta
- Azure SQL migration/integration
- Azure runtime/release validation
- stability-sensitive feature ports

Current main:

- `4071f7f339418162e473d9a3c7830f625bc1fa35` (pre-R4D-9E main)

Frozen application baseline:

- `2b10aca5b9ab26ffecdffb685bddd33ae4de70f5` (Runtime Commit I — BETA-R4D-9H admin timetable access: automatic administrator Dashboard landing removed so authorized ADFA/admin accounts stay in the timetable)
- previous baselines `f74443d945a9f6c917e7e634eb2e7825f02c7ab0` (Runtime Commit G) and `6eeb1a4ac8c9565a4afbf479277a7e2f543f9e26` are retained only as historical evidence
- Governance Commit F is pending review; deployment remains a separate exact-main step.

## 3. Current Azure SQL checkpoint

Server:

`ucvm-teaching-lab-xz-20260911.database.windows.net`

Database:

`teaching-assignment-lab`

Accepted loaded checkpoint:

| Object | Count/status |
|---|---:|
| `paws.Faculty` | 120 |
| `paws.Session` | 1,937 |
| `paws.SessionAssignment` | 4,970 |
| `paws.AfcRecord` | 791 |
| `paws.RoleAssignment` | 162 |
| `paws.vCalendarSession` | 1,937 |
| `paws.UserProfile` | 0 at last accepted checkpoint |
| `staging.ImportRow` | 6,838 |

The reset/load already completed.

**Do not rerun reset or the initial empty-database loader.**

## 4. Current Beta runtime before BETA-R1 deployment

The currently deployed Beta site still uses:

- Firebase Authentication
- Firestore project `tester-teaching` for the current deployed business runtime

Azure hosting does not by itself mean the deployed page is SQL-backed.

Saved read-only Firestore snapshot (2026-09-25) included:

- users 7
- faculty 117 (116 real + 1 synthetic placeholder)
- sessions 1,861
- faculty_groups 1
- change_requests 3
- afc_requests 2
- afc_audit 3
- session_change_log 8
- faculty_change_log 17
- account_audit 10
- public_schedule 1
- settings 5 derived documents

P3.1 future collections and LAB collections contained no Beta rows in that snapshot.

The Firestore/SQL session difference is a **net count difference**, not proof of exactly 76 missing sessions. It still requires deterministic reconciliation before any destructive session migration.

## 5. Current Beta PR state

### PR #3 — Azure SQL migration foundation

- Draft/open
- branch `feature/azure-sql-cutover-foundation`
- HEAD `edb46dc734613ea35bb211d1c98dd21bce851e33`
- mergeable at last verification
- foundation for loaded SQL schema/import tooling
- PR prose may contain historical empty-database wording; do not treat that wording as current live state

### PR #4 — old SQL session-read candidate

- Draft/open
- HEAD `d9244f5b0a841470ebf1a67b043f59c4b83ad9c2`
- mergeable false at last verification
- **HOLD / DO NOT MERGE AS-IS**
- useful implementation reference only

### PR #5 — Faculty enrichment Phase A

- Draft/open
- HEAD `a940902018315ca983ec2d6d362a1c1231247e07`
- mergeable at last verification
- `FacultyDirectoryProfile` is designed/tested but not live at last accepted checkpoint
- live apply requires a separate reviewed operator step

### PR #6 — BETA-R1 Azure SQL timetable read

- Draft/open
- branch `task/beta-r1-connect-azure-sql`
- base `main` (`ea80eecc9fa2ac2b693c23979bad5c5809a26863`) — retargeted 2026-09-26 (BETA-R3A-2)
- **Runtime Commit A** `6eeb1a4ac8c9565a4afbf479277a7e2f543f9e26` merged current `main` INTO the
  PR branch (merge commit; parents `075852b…` + `ea80eecc…`; tree `543b00af…`)
- **Commit B (BETA-R3A-3)** — governance-only frozen-baseline promotion, parent = Commit A
- HEAD = Commit B (tip of `task/beta-r1-connect-azure-sql`)
- mergeable at last verification
- implementation complete; **NOT merged**; **NOT deployed**
- session read path: Firebase Auth → API → Azure SQL → existing timetable UI
- no Firestore fallback for the Azure session-read path
- session writes fail closed
- no DOE files changed
- the 4 BETA-R1 commits `c006c9a`, `b230718`, `4af5af8`, `075852b` are preserved unchanged

Frozen Beta runtime baseline (promoted by Commit B):

- `6eeb1a4ac8c9565a4afbf479277a7e2f543f9e26` — BETA-R1 SQL-backed read runtime candidate
- previous baseline `86bd5aa2c8a25259f3f708e49b322220ff43a147` is historical evidence only
- protected path set 44 → 45 (all 44 previous paths retained, plus `paws-data-client.js`)
- zero protected runtime drift is allowed on both `pull_request` and `push` to `main`
- **the promoted baseline is NOT YET DEPLOYED**; the live Azure beta site still predates BETA-R1

Current CI for PR #6 (fresh, `pull_request`, base `main` @ `ea80eecc…`):

- Approved Commit A: Azure SQL Migration Tests `36265424485` SUCCESS;
  Azure Beta Build `36265424535` SUCCESS (head `6eeb1a4…`)
- Commit B CI: recorded in the BETA-R3A-3 report (new run IDs only)
- retired evidence: runs `36249819711` / `36249819750` are pre-retarget historical
  (checkout `Merge 075852b… into edb46dc…`) — do not reuse

## 6. BETA-R1 remaining live blockers

The code path exists, but real browser E2E remains blocked by live activation work.

At last checkpoint:

1. `paws.UserProfile` has no live profiles.
2. reviewed Beta profiles need deterministic provisioning.
3. runtime SQL principal/permissions need live verification/application.
4. SWA backend configuration must be reviewed/configured.
5. deployment has not happened.

Reviewed account outcome:

- source Beta users: 7
- planned SQL profiles: 6
- HICC-2 excluded with `HUMAN_CONFIRMED_DELETE_ACCOUNT`
- HICC-1 requires the exact previously reviewed SQL Faculty link
- DVM viewer remains non-Faculty
- LAB viewer remains non-Faculty
- admin/global profiles have no FacultyId
- no fuzzy identity matching

## 7. Current breakpoint

The next safe work is **BETA-R2 activation preview**, not more feature development:

- generate/review the six-profile UserProfile apply plan;
- inspect whether `paws_swa_beta` exists and its effective permissions;
- inspect presence/absence of required SWA runtime setting names without exposing values;
- verify PR #6 deployment candidate;
- stop before every live mutation.

Only after an explicit owner-approved live activation step should profiles, principal/grants, settings or deployment be changed.


## Historical checkpoint — P3B4 approved AFC artifact specification (superseded 2026-10-04)

This planning-only checkpoint is superseded by the current Tasks 1–7 implementation status at the top of this file.

- P3B3 branch `feature/p3b3-afc-frontend-api` exact head tested: `1454934473d2e1431402f22c8b02d9584b8be4d0`.
- GitHub Actions `Azure Beta Build` run `37214972330` (run 170) completed SUCCESS for that exact head. It is not a merge or deployment.
- Existing P3B3 evidence remains: root 662 total / 633 passed / 29 skipped / 0 failed; server 224/224; focused 29/29; static freeze 49 and API freeze 27 paths, no drift.
- Review finding: P3B3 submit lacks a single-flight lock and assigns a new request ID per attempt, so rapid repeated submission may create duplicate requests. A separate narrow-fix approval question is still pending; do not implement until answered.
- P3B4 design approved by owner. Specification drafted at `docs/superpowers/specs/2026-10-04-p3b4-afc-approved-artifact.md` on branch `feature/p3b4-afc-approved-artifact`, based on P3B3 head above. No P3B4 code or live changes yet. Owner review of the saved specification is the next gate; a separately approved implementation plan is required before code.
- Cloudflare account is authenticated, but read-only inspection found no DNS zone/domain and no named tunnel. Stable hostname/tunnel work is blocked on an authorized domain/zone and later explicit setup.
- No live VetMed-Ops writes, migrations, grants, Firebase/Firestore changes, Azure/Cloudflare config, deployment, merge, or frontend cutover occurred.

**Current breakpoint:** Review the written P3B4 specification with the owner. If approved, prepare a specific implementation plan and wait for its separate approval. Keep both P3B3 and P3B4 candidates unmerged and undeployed.
## PAWS checkpoint — 2026-10-04 16:33 UTC
- P3B3 AFC duplicate-submit guard is implemented and pushed on `feature/p3b3-afc-frontend-api`.
- Product commit: `adb943ccadff8851ba9de47bfc6b1d226916b89b`; governance commit/current CI-validated HEAD: `c818f3937b4fca6372312c41a484ae541a7aa6ae`.
- Exact-head Azure Beta Build run `37216988289` completed SUCCESS.
- Verification: root 666 total / 637 pass / 29 skipped; server 224/224; focused P3B3/client/legacy 50/50; baseline/governance 27/27; static freeze 49 and API freeze 27 with no drift.
- No live SQL, Firebase, Cloudflare, firewall/IIS, deployment, merge, or frontend cutover mutation.
- Cloudflare account is authenticated, but prior dashboard inspection found no available DNS zone/domain or named tunnel; stable hostname remains blocked externally.
- P3B4 design spec is on separate branch `feature/p3b4-afc-approved-artifact` at `3a4bfb8566c4e904cf013c9f2c4fefb0dc953b95`; owner approved specification/planning only. No implementation/live SQL work.
- Pre-existing untracked P3B3 scratch folder remains uncommitted.



## 2026-10-08 — Manual DOE release complete
- Owner-confirmed signed additive DOE and editable Course / Subject / Scope published via PR76. Live source e1005a909eca0c18df19f3a8f23b722d01084896; runtime anchor33f1742a938702643cdec946352db05875641929.
- Exact-main build37874892141 and migration37874892158 SUCCESS; existing emulator799/799 and governance53/53. No new tests or local test execution.
- Migration029 applied; scoped procedure EXECUTE membership and CourseCode/CourseName reads. Pre-existing db_owner unchanged; broad DOE roles empty. Runtime60-file attestation and API/SQL health passed; existing gates unchanged, manual gate enabled.
- Hosting60 assets released, version c81a9c4ffcc263d5, release1791513302939000. CLI release succeeded before debug-log cleanup EBUSY/exit1; no repeated release. Public manual script equals source SHA256992ff87c3a9e13c455d0e2a2cd8a9e43dd4256de610f38d6cb8cee9cb9f992de.
- Live editor verified editable scope/174 suggestions, enabled Save assignment, signed DOE input without min/step any, existing source DOE visible. Read-only acceptance; no invented negotiated entries.
- Postflight manual records0, role records196, supervision snapshots116. Prior111 formal targets and five deferred targets preserved. Do not rerun imports.
- Screenshot: C:/Users/xinyu/Documents/Codex/2026-08-31/outputs/manual-doe-20261008/manual-doe-editor.png.
- Rollback: C:/PAWS/Runtime/Acceptance/WorksheetDOE-20261008/Start-WorksheetDOE-Live.ps1. New launcher: C:/PAWS/Runtime/Acceptance/ManualDOE-20261008/Start-ManualDOE-Live.ps1.
- Breakpoint: published. Administrators enter actual negotiated values case by case; helper positive credit remains separate; negative adjustment requires Notes. No automatic paired allocations.


## 2026-10-08 — Faculty reference parity request
Read-only comparison complete; manual versus automatic DOE interaction clarification pending. See updates/2026-10-08-faculty-reference-ui-review.md. No product/live changes.


## 2026-10-08 — Reference parity design review
Owner approved retaining manual signed DOE over the automatic policy baseline. Written specification: docs/superpowers/specs/2026-10-08-faculty-ui-doe-rulebook-parity-design.md. Current gate: written-spec review; implementation plan follows its approval. No product or live changes.

# Maintenance recovery in progress — 2026-10-23

Owner requests live Beta website restoration after School restart. Existing pinned Recovery restored API924cc67/SQL200/anonymous401 and matching27gates. New actual origin cultures-please-skirt-tba.trycloudflare.com requires Hosting pointer repair. Separate main-based branch contains one shipped origin change, reviewed product00ed3f0/separate governance87d5051, independent product+governance READY,85served baseline files matched oldmain, candidate repository/artifact freezes pass. No local tests/installs or CI pass claimed. Rollback version captured; next merge repair PR, rebuild exactmain, publish Hosting-only, verify served85/gates/CORS/browser, update Recovery PublishedOrigin with backup. See newest2026-10-23-maintenance-origin-recovery-ready.md. PR125 remains separate/incomplete; do not deploy its runtime.

