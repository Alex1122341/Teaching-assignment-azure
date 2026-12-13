# PAWS Beta decision history

These are dated decisions, not an approval checklist. [Current release policy](../AGENTS.md) supersedes historical task holds and freeze pins. For previous task authorizations and interim baselines see the [Historical DECISIONS snapshot](https://github.com/Alex1122341/Teaching-assignment-azure/blob/4cff1327224dadc4fa8787fbc9dea0644f45d9a8/agent.Ai/DECISIONS.md).

The September DOE and write restrictions applied to initial connection only. Later approved operations retain their own product permissions and SQL controls. Beta uses University SQL Server; Azure lab identifiers in older records do not describe the current host.

## Owner-approved current MASTER DOE alignment — 2026-10-30

Use the owner-confirmed current MASTER copy read-only (SHA256 `92d32ddbf38d78511f7cbf6ce4a8b65d8612c0dd0198740aea916cc06f3948f3`). Verified teaching/appointment details and stable UCID identity take precedence over erroneous Excel aggregate lookups; report source issues separately. Owner explicitly approves a new 2026–27 annual reserve mode using contract Teaching DOE to establish the initial supervision cap, applying min(raw supervision, initial cap), then signed adjustments. Preserve other years/default flexible mode and unknown contract inputs. Auditable source-based PAWS corrections and required private exports are authorized; SharePoint stays read-only. This does not bypass immutable freeze, genuine source ambiguity, publication impact or release checks. See `docs/superpowers/specs/2026-10-30-master-doe-reconciliation.md`.

## Explicit concurrent teaching roles in PR148 — 2026-10-27

Owner directs Tim's existing account for Faculty/HICC/VISC acceptance and explicitly approves extending this PR: retain Faculty, HICC/Course Coordinator only VTMD505, VISC only Bovine, by academic year/effective dates. Reuse canonical SQL responsibility/assignee/course/group mappings; business appointment/DOE labels and collaboration membership never silently grant access. Scope grant preview/audit uses the prior explicit AY2026–27 default dates where source dates are absent, without rewriting appointment/DOE values. Preserve global Owner/Administrator/Developer checks, group ownership, revisions and source privacy. Follow new spec/plan sequentially under standing recommended-choice authority with independent final product/governance review; no repeated grilling or execution-method approval. The scope is approved; genuine source/scope mismatches must still be held rather than invented.

## Owner autonomy and current UI release boundary — 2026-10-24

Choose recommended routine options and continue to merge/release readiness with minimal human participation; do not trigger grilling or repeated design/plan approval. Preserve existing Beta scope and independent final review. External/human-only blockers are recorded and independent preparation continues. Current PR140 code and checks are verified, but temporary API DNS/RDC are unavailable: do not silently claim current live readiness, weaken CORS/rules/gates, guess source identity or publish an expired-origin candidate. Latest UI brief still requires separate actual merge/publication direction. Review limits, test execution rulings and rollback are explicit in the final office release receipt.

## Owner direction: incremental Demo-guided UI and permanent Calendar home — 2026-10-23

The latest supplied continuous-evolution directive supersedes the earlier design-only pause: implement safe focused UI slices with actual existing features, retain PAWS/UCalgary light/dark branding and Last name, First name, and keep Calendar the universal normal landing page for all supported roles. Preserve explicit authorized routes and password handling. Demo layout/interaction patterns are references; mock data, localStorage business state, approvals, DOE formulas and Overview default are not production contracts. No new permission, backend rewrite, SQL migration or confidential preload for visual work. Latest directive requires separate later authorization to merge/deploy. Current Schedule slice remains an isolated draft stack on PR136; main's independent PR137/138 repairs must be preserved with fresh integrated governance before release.

## Owner extends PR #133 to organize source and simplify code - 2026-10-22

Keep the same PR. Organize browser files into clear folders, consolidate duplicated build logic and preserve public application behavior. This is not authorization to remove security/compatibility guards, rewrite SQL or merge/deploy. The runtime byte baseline remains unchanged; preserve historical provenance and prove source relocation separately.

## Owner direction: retire non-database Azure dependencies — 2026-10-22

The owner clarified that Microsoft Azure is retired for PAWS frontend and API deployment; Microsoft SQL Server / Azure-related **database** support may remain. The supported browser path is Firebase Hosting + Firebase Authentication, with the University-hosted Node API and \`VetMed-Ops\` SQL database. Do not design new ACA/ACR dependencies or provision paid Azure Testing infrastructure from the unmerged PR #125. The separate PR #133 removes legacy Azure browser naming only; it does not retire historical SQL migrations, the protected University API or its approved frozen artifact contract. Non-DB Azure workflow/container retirement requires a separate, verified API/build deployment migration with no Production interruption.

## Owner decision — restore historical grouped Dashboard History (supersedes 2026-10-20 display reset)

Restore current Dashboard History visibility for all records in the protected October 5 onward SQL audit archive, grouped by recorded user operation instead of raw field row. Old 6,000+ visual entries and 9,175 derived field differences are not new SQL audit events; the originals remain 1,792 events at archive capture. Preserve all SQL source audits, business tables and authorization, existing 27 gates and no import/replay. Dashboard alone defaults to all academic years and reads from server-enforced SQL date bounds. My History and Calendar Changes are unchanged. The earlier reset floor 2026-10-20T21:13:42.660Z was owner-reversed only as a Dashboard presentation rule, not as a data-deletion instruction. See `docs/dashboard-history-archive-restoration-20261020.md`.

## Owner-approved Dashboard History one-time presentation reset — 2026-10-20

Owner explicitly selected hiding all old Dashboard History entries, establishing one fixed current-state display baseline `2026-10-20T21:13:42.660Z`, showing only later changes and preserving all original SQL audits. This decision changes **presentation scope only**, not business data or immutable audit sources. My Change History and Calendar Changes remain unchanged. A client cannot override the server's UTC reset boundary. Real-data rollout requires exact reviewed freeze/CI and coordinated University API / Firebase Hosting acceptance. See `docs/dashboard-history-reset-baseline-20261020.md`.



## Owner-approved retirement of unused Azure Static Web Apps frontend hosting — 2026-10-19

Owner directed the removal of Azure static-host deployment code in Beta to simplify the repository. The only supported browser hosting path is Firebase Hosting (`tester-teaching.web.app`). Retire the two SWA static deployment workflows, standalone Azure SWA PowerShell deployer and SWA-only route configuration, and update the shared build/test/docs to stop requiring SWA artifacts. This decision covered static hosting only, not the API, database or cloud resource deletion.


## Selected export, scheduling and preview decisions — 2026-10-14 to 2026-10-15

- Export: read-only multi-course/session selection in the existing modal, exact public-field preview, chronological CSV and “Not provided” for unavailable VISC. Preserve API-resolved scope, privacy, formula safety and edit restrictions.
- Scheduling: a transaction-bound SessionAssignment trigger maintains only retained assignment-version metadata, including empty → assigned → empty, unresolved changes and supported Undo. It does not modify business fields, DOE, grants or the support-capture registry.
- ADFA preview: authenticated read-only server DOE projection and SQL availability. No browser workload calculation, invented specialty data or extra apply authority.
- Calendar migration: before permanent deletion, revalidate the complete current AFC target set under locks and show category context. Preserve least privilege, restricted recovery storage, a fresh live preview and specific source-operation authorization. No db_owner exception.


## Approved Calendar working-activity design and sequential plan — 2026-10-14

Owner approved PR97 design and the seven-task plan, choosing root sequential execution with one final independent whole-branch review. Preserve actual inclusive dates, no guessed course/year/clock/weekdays. OPA/leave/travel remain AFC; exact known work counterparts move atomically with receipt and restricted recovery. Missing per-day work timing yields Needs Review and blocks automatic SWAP apply even for Owner/Developer, including combined known conflicts. Departed-source exclusions remain hash/row-bound; no new identity is fabricated. Source deletion, live permission/gate activation and coordinated release require fresh concrete acceptance/approval after implementation. Current source of work remains Teaching-assignment-azure / Beta.

## Owner-approved AFC cancellation and LAB layout — 2026-10-13

Within controlled Beta, administrator AFC Delete cancels active availability while retaining records and audit snapshots. It requires a separate default-off server gate, exact manual/import key, SQL administrator authorization and optimistic rowversion. No hard deletion or faculty reason disclosure. Owner approved grouped same-course/date/year LAB tables with true source intervals, explicit missing rotation groups, and original per-row Edit/Manage Instructors/SWAP flows. User explicitly selected Teaching-assignment-azure over the Experimental repository. Candidate PR and directed release acceptance remain required.

## Owner-authorized Developer support — 2026-10-09

Real active SQL Developer accounts may delegate into existing active accounts for 30-minute testing/support contexts. Real Firebase identity is always verified; SQL target role/scope remains authoritative. Captured business writes are atomic and audited with real actor and effective account. Undo restores only unchanged afterimages, refuses conflicts atomically, and retains original audit history. Credential/account operations and unsupported artifact writes are excluded. No manufactured accounts or privilege promotion. User authorized publication and delegated later implementation decisions. Released7256220; see developer-support release update for exact evidence and live acceptance limits.


## P1 controlled Beta writes — 2026-10-06

**LOCKED FOR THIS BETA MILESTONE BY ARCHITECT #6:** P0's authenticated read-only platform remains accepted, but P1 is authorized to enable individually gated, audited Beta writes for existing-session scalar edits, session create/batch, safe canonical Faculty assignment replacement, AFC administrator single/batch entry, and Faculty/HICC/VISC self-service AFC submit/withdraw after each domain passes acceptance. This is a temporary Beta testing exception, not production authorization.

- Keep DOE/target/override/rule editing, Faculty master changes, RoleAssignment changes, destructive session deletion, AFC decision writes, AFC approved-artifact creation, generic SQL, and browser Firestore timetable writes disabled.
- Each business write must use server Firebase authentication + SQL `UserProfile` authorization, validation, a narrow reviewed stored procedure, a transaction, durable audit, and a deterministic response.
- `UC\sa-xinyu.zhu1` is accepted only as `TEMPORARY_BETA_OVERPRIVILEGED_RUNTIME` for this Beta task. Dedicated least-privilege identity remains mandatory before production, wider audience, broad write expansion, or removal of the Beta designation.
- Exact final gate states are recorded with the P1 acceptance report and runtime attestation; gates default to false and remain independent.

## P0 W1E identity authority — 2026-10-05

**LOCKED for the University SQL API:** Firebase Authentication is authoritative for sign-in identity, verified Firebase UID, and token validity/revocation. SQL `paws.UserProfile` is authoritative for API `BaseRole`, active/password-change state, faculty scope, and SQL business authorization. Firestore `users.role` / `facultyRoles` may govern separate Firestore-backed UI/account features only; they cannot grant or reduce University SQL API authority. Do not add browser-side synchronization between Firestore roles and SQL `BaseRole`; a future role-management API must be a trusted server-side task.

**Runtime least privilege:** the University API must use a dedicated nonpersonal identity with only its separately reviewed read permission set and any explicitly activated domain stored-procedure roles. `db_owner`, `CONTROL DATABASE`, `sysadmin`, broad DML/DDL, and schema-wide EXECUTE are not runtime requirements. W1E's SQL role artifact is local-only and unexecuted; no identity binding or write activation is approved here.

## Owner-approved post-P3 Beta stabilization scope — 2026-10-04

**LOCKED FOR THIS MILESTONE**

- Keep Firebase Authentication as identity only; `VetMed-Ops` is the business-data authority through the University API.
- Use only deterministic, source-backed normalization. Unknown identity, FTE, rank, stream, contract DOE, role DOE, date, and time remain unset and reported for review.
- Do not import the provided DOE workbook while its conflict gate reports mismatches or no-match rows.
- Permit only authenticated, server-authorized scalar updates to existing SQL sessions. Faculty assignments and their DOE fields remain unchanged until a separate SQL write path exists.
- Preserve the one-hour timeout and do not restore Firestore timetable writes.

---

Only change this file when the owner/architect explicitly changes a decision.

## Repository roles

**LOCKED**

- `Teaching-assignment` = Experimental / feature-forward / Firebase demo track.
- `Teaching-assignment-azure` = University SQL Beta track.
- no automatic repository synchronization.
- mature behavior is deliberately ported.

## Authentication

Current Beta direction:

- Firebase Authentication may remain for login.
- Firestore business persistence and Firebase Authentication are separate decisions.
- do not remove Firebase Auth merely because the Beta starts reading Azure SQL.

## Initial SQL baseline

**LOCKED**

- preserve the accepted loaded SQL baseline.
- reset/load already completed.
- do not rerun the reset.
- do not rerun the empty-database initial loader.
- SQL baseline is not overwritten from Firestore merely because counts differ.

## Session count mismatch

**LOCKED INTERPRETATION**

Firestore 1,861 vs SQL 1,937 is a net count difference.

Do not call it “76 missing Firestore sessions” without reconciliation.

## Identity

**LOCKED**

- no fuzzy identity matching.
- exact deterministic crosswalks only.
- HICC-2 excluded from SQL UserProfile under `HUMAN_CONFIRMED_DELETE_ACCOUNT`.
- HICC-1 uses exact reviewed Faculty mapping.
- DVM/LAB Beta viewer accounts remain non-Faculty.
- admin/global Beta accounts do not require FacultyId.

## BETA-R1 runtime behavior

**LOCKED FOR CURRENT CANDIDATE**

- session reads use Azure SQL through backend API.
- no direct browser SQL.
- no Firestore fallback for Azure session reads.
- session writes are disabled/fail-closed.
- timetable UI is not being redesigned.
- this is data-source substitution.

## ADFAD / assignment truth

**LOCKED ARCHITECTURE**

`SessionAssignment` is the authoritative final assignment result.

Do not create a rival authoritative FinalAssignment table.

## Responsibility architecture

**LOCKED FOR P3.1/FUTURE PORT**

- Person != Responsibility.
- responsibility != role label.
- stable responsibility + temporal assignee.
- HICC exact Course/Subject scope.
- VISC authority from Teaching Assignment Group leadership.
- TeachingAssignmentGroup != `faculty_groups`.
- package identity uses AcademicYear + Group + stable HICC responsibility.

## Workflow boundaries

**LOCKED**

- Working != Published.
- Contribution != final assignment.
- HICC/VISC review != Change Request/SWAP.
- Topic != Subject.
- ADFAD finalization != Publish.
- LAB roster completion does not block HICC/VISC/ADFAD readiness.
- missing referenced LAB group fails closed.

## Published timetable

Future architecture retained:

- versioned sealed release;
- active pointer;
- no Working fallback for Faculty;
- Publish does not mutate assignments and does not itself trigger DOE.

Not part of immediate Beta connection work.

## AFC

Retain historical imported AFC separate from live AFC workflow.

Future approved document should be immutable; SQL binary storage is preferred at the observed artifact size unless later evidence requires another mechanism.

Not part of BETA-R1.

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

## 2026-10-09 — owner-directed Faculty / annual DOE administration
Owner approved reference Faculty Lookup/Edit and full annual Rule Book lifecycle, retaining negotiated signed manual DOE separately, and instructed publication. This supersedes earlier P1 exclusions for the specifically accepted Faculty/DOE admin, policy publication and recalculation operations. Existing API role checks, audit, draft validation/impact revisions and explicit action confirmations remain. Deployment itself does not activate annual policies or recalculate allocations. Deferred Master targets remain blank. SQL writes use valid nvarchar(max); clone version+contents+audits are atomic. Immutable freeze promotion902a6cc is separately reviewed.

## Owner source and departed faculty decisions — 2026-10-14

- Continue Teaching-assignment-azure / Beta under the full development directive.
- Actual working activities in the supplied AFC tracker move to Calendar, with exact matched AFC permanently removed in an atomic reviewed operation. OPA remains AFC with travel/vacation/RSL/leave.
- Course Calendar full replacement capability is requested; current Course Calendar data must not be replaced yet.
- Four rows belonging to the departed unmatched source person are excluded; do not create an active identity. Archive existing departed Faculty using Inactive Faculty/Restore, preserving history and accounts. One requested existing archive completed and verified; no authorization for unrelated accounts or people follows from it.
- New module migration/release remains separately reviewable; prior PR94 approval is not blanket authorization.

## Owner approves range-activity written design — 2026-10-14

The owner approved the written CalendarActivity design in PR97 and directed implementation planning. The first module uses SQL date ranges integrated into Calendar and faculty schedules with unknown time marked Needs Review before exact AFC cleanup. This approves design and plan preparation; implementation-plan review/execution selection and later live release/migration authorizations remain separate.

## 2026-10-26 — latest user-supplied Desktop target and completed Beta release

Custom Reports23–25 completed under the earlier explicit Beta/SQL choice and published via PR146/147. The newly supplied Desktop/Teaching-assignment-main AGENTS now names Alex1122341/Teaching-assignment/main, GitHub Pages and vista-teaching-lab for active development/test. The requested local note was aligned exactly. This changes the target instruction for future work, not the already released Beta architecture: inspect the intended checkout before starting another feature, preserve both lines, and never synchronize business backends or release targets implicitly. No additional deployment or data migration follows from this documentation update.

## 2026-10-26 — explicit26/27 Beta target and effective-access decisions

Owner subsequently selected “继续台账原任务：Teaching-assignment-azure／Beta／SQL” for26/27. This direct task choice overrides the Desktop Pages note for this implementation. Grilling recommendations Q1–Q5 all accepted; user then explicitly stopped grilling. Implement real SQL-persisted account access with Owner-only changes and last-ready-Owner protection; groups remain collaboration, not course grants; revoke on next request and clear obsolete client state; reason, before/after preview, immutable actor/time audit and persisted readback required. Keep real production account/group permissions unchanged during acceptance. Sequential implementation and standing recommended technical choices apply without another questions loop; dedicated staged proof is required before claiming SEC-01 complete.
