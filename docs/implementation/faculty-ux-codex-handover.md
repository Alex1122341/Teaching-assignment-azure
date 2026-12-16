# Faculty UX Programme — Codex Deployment and Live Acceptance Handover

Repository: `Alex1122341/Teaching-assignment-azure`. Target: Beta (VetMed-Ops on ITAPPVETOPSDB01). Master checklist: [faculty-ux-improvements.md](faculty-ux-improvements.md).

This handover lists what each PR needs on the server. It deliberately contains no server paths, credentials or shell commands: use the existing Beta release procedure (`AGENTS.md`, `agent.Ai/TEST_RELEASE.md`) for applying migrations, restarting the API and releasing Hosting. The Owner restarts the API and enters its password; that step is not automated.

## PR1 — Calendar P0, Teaching Filter, Developer UI protection

**Branch:** `feat/faculty-ux-pr1-calendar` · **Deployment type:** SQL + API + Frontend

### Order

1. **SQL — migration 081** (`database/azure-sql/081_calendar_teaching_scope.sql`)
   - Creates the read-only inline function `paws_api.TeachingResponsibilityYear(@FirebaseUid, @AcademicYear)` and grants `SELECT` on it to `paws_runtime_account_access` only.
   - Requires migration 061 (`paws_api.EffectiveTeachingAssignments`) to be present; it refuses to run otherwise (error 58100) and refuses to re-apply.
   - No tables, columns or data are changed.
   - Rollback: `database/azure-sql/rollback_081_calendar_teaching_scope.sql` (revokes the grant and drops the function; refuses an unexpected definition, error 58101).
   - Evidence before applying: the `calendar-teaching-scope-sql` GitHub workflow run on the PR must be green with all eight `CALENDAR_SCOPE_081_` markers. That workflow runs against a disposable SQL Server only; nothing in this PR runs against production.
2. **API** — release the server files from the merged commit and have the Owner restart the API. Changed: `server/src/data/data-api.js`, `server/src/data/sql-session-repository.js`, `server/src/data/sql-teaching-access-repository.js`, `server/src/runtime/swa-sql-runtime.js`.
3. **Hosting** — release the static frontend. New protected assets: `paws-presentation.js`, `paws-presentation.css` (protected static count 87 → 89; freeze promotion is in the PR).

If 081 is not yet applied when the new API starts, `/api/v1/sessions` still returns the full timetable; HICC Teaching shows "HICC Teaching is unavailable right now. All Teaching is still available." Apply 081 first anyway.

### Live acceptance (Emma Vaasjo)

Signed in as the Developer:

1. The Calendar looks exactly as before the release: no Teaching Filter, same buttons and labels.
2. Start Developer Support for **Emma Vaasjo**. The Calendar now shows the whole timetable (previously empty). The filter bar shows Teaching Filter: All Teaching (selected), My Teaching, HICC Teaching.
3. **My Teaching** shows only sessions where Emma is an assigned instructor (compare with Teaching Assignments). If she has none, the view is empty and All Teaching restores everything.
4. **HICC Teaching**: if Emma holds an HICC responsibility for the selected year, all sessions of those courses appear regardless of instructor; otherwise the button is disabled with "No HICC courses assigned for this academic year."
5. Switch Day, Week, Month and List: the chosen mode is kept. **Reset** returns to All Teaching.
6. Change academic year in List view: the previous year is visible; a future year appears only if it is published.
7. Export the visible schedule: the export follows the visible filtered sessions.
8. Return from Developer Support: the original Developer Calendar is back, with no Teaching Filter.
9. Session details for Emma show course, topic, type, date, times, room and instructors, and no editing, DOE or administrative fields.

Record pass/fail per step in the PR.

### Data check for PR5 (Q4) — run read-only and attach the result

```sql
SELECT Stream, Rank, COUNT(*) AS FacultyCount FROM paws.Faculty GROUP BY Stream, Rank ORDER BY Stream, Rank;
```

PR5 recognizes Teaching-Focused, teaching_focused, Teaching Focused and the legacy Stream "Teaching" (case-insensitive, whitespace/hyphen/underscore normalized). Any other stored spelling should be reported before PR5 is accepted.

## PR2 — Swap Requests (S01–S19)

**Branch:** `feat/faculty-ux-pr2-swap-requests` · **Deployment type:** SQL + API + Frontend

### Order

1. **SQL — migration 082** (`database/azure-sql/082_swap_queue_times.sql`)
   - Changes only the read procedure `paws_api.GetSessionSwapQueue`: each row gains `startTime` and `endTime` from the request's stored original snapshot. Row scope, ordering, `canDecide`, `requiresOverride` and notifications are byte-identical to 059.
   - It refuses to run unless the current procedure is exactly the 059 (or already the 082) definition, using the same normalized definition hash 059 uses. No table, data or permission change.
   - Rollback: `database/azure-sql/rollback_082_swap_queue_times.sql` restores the exact 059 definition.
   - Evidence before applying: the `swap-queue-times-sql` workflow on the PR must be green with all eight `SWAP_QUEUE_082_` markers (disposable SQL Server only).
2. **API** — changed: `server/src/swap/swap-view.js` (passes the two fields through). Owner restarts the API.
3. **Hosting** — release `swap-workflow-sql.js`, `swap-workflow-sql.css` and `calendar-tested-features.js` together. The standard Calendar reminder and Pending My Approval count only designated decisions.

If the API or Hosting is released before 082, the list shows "Time not available" instead of times; nothing else is affected. Apply 082 first anyway.

### Live acceptance

Use a Faculty account that has swap requests (Emma Vaasjo via Developer Support if she has any) and an ADFAD account:

1. Developer (not in support): the Workflows entry still reads "SWAP & Approvals", and the list and details look exactly as before.
2. Faculty / ADFAD: the entry reads "Swap Requests"; the dialog title, introduction, "Find a Swap Request" field and "Filter by Status" selector (seven options) appear.
3. The list opens on the current academic year; earlier-year requests are under **Archive**, except those awaiting this account's decision.
4. Each row shows course, topic, the original session date and start–end time, one status badge, requester, submission date and **View Full Details**; the count reads "N results".
5. ADFAD account: **Pending My Approval** lists only requests at the stage this account normally approves; an Owner's override-only requests are not listed there but remain under All Requests.
6. Details: title "Swap Request Details", Approval Progress in route order with approver and date, comments beneath their stage, Requester Notes, Requested changes, and the account's usual Approve / Reject / Push back / Revise / Withdraw actions.
7. **Back to All Swap Requests** restores filters and the number of loaded rows. **Close** returns to the Calendar. Reopening from Workflows starts on the current All Requests view.
8. On a narrow screen, confirm the details button is visible without horizontal scrolling. For an Owner with override-only access, confirm the reason is marked required and the confirmation step is retained. Cancel without submitting a live decision.


## PR4 — My Change History (H01–H11)

**Branch:** `feat/faculty-ux-pr4-change-history` · **Deployment type:** API + Frontend · **SQL:** none

### Order

1. **API** — release the server files from the merged commit; the Owner restarts the API. New: `server/src/history/change-history-personal.js`. Changed: `server/src/history/change-history-api.js`, `server/src/history/change-history-export.js`, `server/src/runtime/swa-change-history-functions.js`.
2. **Hosting** — changed: `change-history.js`, `change-history.css`, `paws-data-client.js`.

Release the API first: the new page asks for the `personal` history scope, which an older API rejects as an invalid query.

### What the server now does

- `GET /api/v1/change-history?scope=personal` (standard presentation only) reads the existing personal and Dashboard history procedures, keeps only events whose recorded audit proves they affected the signed-in account's own faculty record (administrators included), and returns faculty-safe summaries in five categories.
- AFC: dates, status and a neutral reason label only. DOE: numeric values; Office override reasons and notes are replaced by "Office Teaching target adjusted."
- CSV/Excel exports of that view contain the same rows (`paws-my-change-history.csv/.xlsx`).
- The Developer's My Change History (`scope=mine`), Calendar Changes and Dashboard History are unchanged.

### Live acceptance

With a Faculty account that has recorded changes (Emma Vaasjo via Developer Support where her history allows):

1. Developer (not in support): My Change History looks exactly as before.
2. Faculty: one "My Change History" heading and the approved explanation; four columns; newest first; the current academic year by default.
3. Filter by each category, Changed By, Start/End Date (Calgary dates, end date included) and keyword; **Archive** shows earlier years.
4. A prior-year record corrected after May 1 (if one exists) appears in its own year under Archive with the actual correction date.
5. AFC rows show dates, status and a general reason only; no purpose, notes or document names. Workload rows show numbers; no override reason text.
6. **Load More** appears only when more rows exist; CSV and Excel downloads contain the same rows as the page.
7. Changed By shows names ("Last, First") or "Not recorded", never an email or identifier.

Known limits (by decision, no migration): HICC/VISC role grants, faculty record creation/activation and Special Leave deduction confirmations are not shown. An administrator account with a faculty link reads every Dashboard event before ownership filtering, so very large ranges can return the existing "narrow the history" limit.

Each section is added when the PR is prepared, with the same fields: Branch, Commit, Task IDs, Frontend, API, SQL, Tests, CI, Deployment Type, Server Action, Developer Regression, Live Acceptance, Limitations.

| PR | Scope | Expected server action |
|---|---|---|
| PR2 | S01–S19 Swap Requests | SQL 082 + API + Hosting (section below) |
| PR3 | A01–A15 AFC Requests | Hosting (frontend-only expected) |
| PR4 | H01–H11 My Change History | API + Hosting, no SQL (section above) |
| PR5 | F, P, D Faculty Dashboard, Profile, DOE | Hosting (reuses existing APIs) |
| PR6 | R01–R18 Availability, Roles, Teaching relocation | Hosting; API only if a read endpoint is extended |

### Independent PR #203 acceptance corrections (2026-12-15)

Correction product `2e94827ccab79be9d30c30f9e2f1b6752c4d7119`; immutable freeze promotion `a5190528ab71ebeaa9c2e51dc08708be8a9a4e25`. The existing migration 081 and rollback are unchanged. The deployment order remains SQL 081 -> University API -> Owner restart -> Hosting.

The fixes preserve the Faculty self-service Working Activities path in all Teaching Filter modes, refresh HICC availability on cached year switches, retain per-response scope across concurrent reads, and remove the six-year global HICC cutoff. Six Calendar Playwright cases passed locally on VET-C31293; the test file now runs in the dedicated browser CI job. Focused tests and repository freezes passed. See the implementation checklist and exact-head CI for detailed results.

Read-only server preflight confirmed Migration 061 present, runtime role present, Migration 081 not installed; current API and SQL health OK. No migration, service restart, live deployment or production data changes were performed.

Add to live acceptance: confirm personal working activities (e.g. CCC) remain visible for an authorized Faculty account across All/My/HICC Teaching modes, with no 403; select a year with no HICC responsibility and return to the year with a responsibility; confirm accurate filter status. Live Developer Support exit and actual future-year publication visibility remain live checks.
