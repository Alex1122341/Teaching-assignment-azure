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

## PR2–PR6

Each section is added when the PR is prepared, with the same fields: Branch, Commit, Task IDs, Frontend, API, SQL, Tests, CI, Deployment Type, Server Action, Developer Regression, Live Acceptance, Limitations.

| PR | Scope | Expected server action |
|---|---|---|
| PR2 | S01–S19 Swap Requests | Hosting; API only if snapshot fields are added |
| PR3 | A01–A15 AFC Requests | Hosting (frontend-only expected) |
| PR4 | H01–H11 My Change History | API (personal history projection) + Hosting |
| PR5 | F, P, D Faculty Dashboard, Profile, DOE | Hosting (reuses existing APIs) |
| PR6 | R01–R18 Availability, Roles, Teaching relocation | Hosting; API only if a read endpoint is extended |

### Independent PR #203 acceptance corrections (2026-12-15)

Correction product `2e94827ccab79be9d30c30f9e2f1b6752c4d7119`; immutable freeze promotion `a5190528ab71ebeaa9c2e51dc08708be8a9a4e25`. The existing migration 081 and rollback are unchanged. The deployment order remains SQL 081 -> University API -> Owner restart -> Hosting.

The fixes preserve the Faculty self-service Working Activities path in all Teaching Filter modes, refresh HICC availability on cached year switches, retain per-response scope across concurrent reads, and remove the six-year global HICC cutoff. Six Calendar Playwright cases passed locally on VET-C31293; the test file now runs in the dedicated browser CI job. Focused tests and repository freezes passed. See the implementation checklist and exact-head CI for detailed results.

Read-only server preflight confirmed Migration 061 present, runtime role present, Migration 081 not installed; current API and SQL health OK. No migration, service restart, live deployment or production data changes were performed.

Add to live acceptance: confirm personal working activities (e.g. CCC) remain visible for an authorized Faculty account across All/My/HICC Teaching modes, with no 403; select a year with no HICC responsibility and return to the year with a responsibility; confirm accurate filter status. Live Developer Support exit and actual future-year publication visibility remain live checks.
