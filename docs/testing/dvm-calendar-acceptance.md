# Lab/DVM Calendar acceptance suite (Playwright)

Test-only. Baseline: `main` @ `6104a1c` (PR #218, Owner DVM calendar switch). No business logic, server, SQL or frontend runtime file is changed by this suite.

## What runs

`tests/dvm-calendar-acceptance-browser.test.js` opens the real PAWS page (`frontend/pages/index.html` with its real scripts and styles) in Chromium, on **desktop (1440×1000)** and **mobile (390×844, touch)**. Every request is intercepted:

- `/api/v1/me` and `/api/v1/sessions` are answered by the real `createDataApi` with synthetic profiles and sessions.
- `/api/v1/dvm-calendar` is answered by the real `createDvmCalendar` route, reading through the real `createFirestoreSnapshot`, whose `fetch` is a synthetic Firestore page sequence (complete, two-page, failing, or failing on the continuation page).
- Firebase Auth is a local stub. No backend credentials, database, production account or Lab/DVM system is used, and no request leaves the machine.

Fixtures: `tests/fixtures/dvm-calendar/synthetic-schedule.json`. Original PAWS sessions and Lab/DVM source documents share course codes, dates and times in academic year 2026-27 (two VTMD 306 lab groups, one VTMD 410 lab with two suggested instructors, one VTMD 410 exam), so a future Post/link step has deterministic matches.

**Limits of the evidence.** These are frontend and route-module tests against synthetic profiles. They do not prove SQL transactions, real Firebase/SQL permissions, the production Owner UID configuration or the live Firestore feed.

## Run commands

```sh
# Playwright is not a repository dependency; install it outside the repo (as CI does)
npm install --prefix "$RUNNER_TEMP/paws-browser-tools" --no-save --package-lock=false playwright@1.56.1
PAWS_UI_PLAYWRIGHT_MODULE="$RUNNER_TEMP/paws-browser-tools/node_modules/playwright" \
  node --test --test-concurrency=1 tests/dvm-calendar-acceptance-browser.test.js

# Optional: a specific Chromium binary and screenshots
PAWS_UI_BROWSER_PATH=/path/to/chrome PAWS_UI_SCREENSHOT_DIR=/tmp/shots ...
```

Without `PAWS_UI_PLAYWRIGHT_MODULE` the browser tests are skipped (as with the repository's other browser tests). The suite is also listed in the `browser_regression` job of `.github/workflows/azure-beta-build.yml`.

## Results on `6104a1c` (Chromium 1243, headless)

| # | Scenario | Desktop | Mobile |
|---|---|---|---|
| 1a | Owner sees the Lab/DVM entry after a successful read; Original PAWS stays the default; switching shows the read-only schedule with Suggested instructors | Pass | Pass |
| 1b | Switching back to Original PAWS preserves its filters (search text) and restores the calendar; Lab/DVM rows are unmounted | Pass | Pass |
| 1c | Faculty, Developer and a non-owner ADFA General never see the entry (Faculty/Developer filtered in the browser; non-owner ADFA General refused 403 by the route) | Pass | Pass |
| 1d | Developer Support impersonating the Owner: no entry, and no Lab/DVM request is sent | Pass | Pass |
| 1e | Route module: support header → 403, other account → 403 without reading the source, disabled feature → 404, Owner → 200 (synthetic, not a real permission proof) | Pass | Pass |
| 1f | Owner sees the entry even when the **first** read fails, and can retry | **Not implemented** (todo; fails as expected) | **Not implemented** (todo) |
| 4a | An incomplete refresh (continuation page fails, or the source is offline) keeps the last complete schedule; a complete two-page read replaces it | Pass | Pass |
| 5a | Browsing (switch, weeks, academic year, refresh, switch back) sends nothing to Lab/DVM from the browser, makes no write request, and the server reader only issues GET with a field mask that excludes notes | Pass | Pass |

Totals: **14 pass, 0 fail, 10 todo** (2 device runs of 1f plus 8 declared scenarios below).

Observation (not a failure): on mobile the Lab/DVM table scrolls horizontally, so "Suggested instructors" starts off-screen.

## Not implemented on `main`: expected results and missing integration point

The PAWS frontend on `main` has only the read-only Owner view. Post, To Do, Assign, Working DOE and Source Review exist only in the isolated prototype under `tools/dvm-schedule-preview/` (in-memory models and contract helpers, not wired to PAWS UI, API or SQL), so they cannot be exercised through the PAWS frontend.

| # | Expected result | Missing integration point |
|---|---|---|
| 1f | A directly authorized Owner whose first Lab/DVM read fails still sees the Calendar selector (or a clear unavailable state) and can retry; Original PAWS remains the default. | `dvm-calendar.js` shows the selector only after a first successful read (`bar.hidden=!uid\|\|!snap`) and has no retry before that. `LIVE-PILOT.md` currently documents this as intended, so this is a product decision. |
| 2 | Posting the Lab/DVM plan creates exactly one To Do per eligible session (matching course, date, time, group; Events/Exams excluded unless policy says otherwise), keeps source instructors as **Suggested**, starts **Assigned** empty, adds **zero** Working DOE, and leaves Original PAWS sessions unchanged. | A Post/link action in the PAWS UI; a persisted Firestore↔PAWS session crosswalk (`link-review.cjs` is review-only); a To Do task source for these sessions; an API returning tasks with Suggested/Assigned/Working DOE. |
| 3a | After a successful Assign/Save, the UI shows the assigned Faculty, the recalculated Working DOE and the task as Done. | Assign/Save UI and a PAWS API that saves Working assignments and returns DOE from the existing engine (`assign-doe.cjs` is a contract helper only). |
| 3b | If the DOE calculation fails, the task is not shown as Done (pending/failed state, publish blocked). | An API response that distinguishes a committed save with failed or pending DOE. |
| 3c | Retrying after a lost response returns the original receipt: one assignment, Working DOE counted once. | Command ID with an actor-scoped receipt, serialized with the Working write and DOE mutation. |
| 4b | An incomplete refresh clears no assignment and creates no duplicate task. | Persisted tasks/assignments (4a already proves the displayed schedule survives). |
| 4c | A staffing-relevant source change (date, time, course, group, slot count) reopens only that session's task; note or suggestion changes do not. | Source version reconciliation against the crosswalk, and task reopen. |
| 4d | A source row that disappears goes to **Source Review**, never to automatic cancellation; an explicit authoritative cancellation reverses Working DOE once. | Source Review queue and a cancellation signal from the producer. |
| 5b | Importing and assigning send nothing to Lab/DVM; only an explicit Publish (out of scope until the receiving interface exists) stages a batch. | Import and Assign actions to exercise. Outbound Publish is intentionally untested. |

## Handoff for the backend agent

1. **Decide 1f.** Either keep the pilot behaviour (entry hidden until a first successful read) and record it as accepted, or expose an Owner-visible unavailable state with Retry. The todo test describes the second option.
2. **Crosswalk API.** Persisted, versioned Firestore session ID ↔ PAWS session ID links, with exact-match suggestions for review only, plus duplicate, missing-group and missing-value review cases.
3. **Post → To Do.** One task per eligible linked session; Suggested kept separate from PAWS identities; Assigned empty; zero Working DOE; Original PAWS untouched.
4. **Assign/Save API.** Validate actor, linked session, source revision, active Faculty and teaching role; atomic Working save with DOE results or an explicit pending state; command ID with an actor-scoped receipt; reject a reused ID with different intent.
5. **Source reconciliation.** Version comparison on refresh; reopen only affected tasks; Source Review for missing rows; reverse Working DOE once on an authoritative cancellation; never treat failed or partial pages as cancellation.
6. **SQL/API tests.** The transactional and permission guarantees above need their own server/SQL tests (disposable SQL, as with migrations 081–083). This browser suite cannot prove them.
7. **Then** replace each `test.todo` in `tests/dvm-calendar-acceptance-browser.test.js` with a browser test against the new endpoints, reusing `openPaws()` and the shared fixture.
8. **Publish** stays untested until the receiving interface is agreed.
