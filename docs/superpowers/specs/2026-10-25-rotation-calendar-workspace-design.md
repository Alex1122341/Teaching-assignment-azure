# Rotation Calendar and other work placement

> **Historical/task-scoped record (2026-12-11):** Past approvals, reviews, holds, no-deploy instructions and acceptance conditions below belong to the recorded task, not standing release gates. Current release policy: [AGENTS.md](../../../AGENTS.md). Preserve factual evidence and applicable product/security constraints.


User requests a separate Rotation choice alongside Year1–4, with Rotation exclusively showing rotation activities; remove duplicated CCC/Rotation rows from Work recorded beyond teaching sessions, place remaining unallocated work in an independent Faculty Dashboard tab, and use08:30–16:30 when no explicit time exists. Update the original progress workbook, then clarify custom-report tasks23–25 before building those reports.

Existing reuse: Calendar day/week/month/list, sanitized CalendarActivity API, identity/support/range/faculty cache, shared name formatter, Dashboard academic-year and self-mode access, activity date/evidence validation, selection/read-only guards, and existing static-only release process. No new database table, API, authorization or data import is required. MASTER Rotation role appointment eligibility is not an actual work schedule and is not expanded into daily sessions.

Recommended routing proposed to the user: CCC and dated rotation_participant rows are scheduled Calendar activities. Remaining Clinical day/PPVM,581/591/571 and teaching-excellence activities appear under Other working activities in the Dashboard, regardless of whether they already name a faculty member. A Locum CCC remains CCC. A clarification was presented asynchronously; the owner's standing preference selects recommended routine choices, so this interpretation is explicit and can be corrected. Custom reports are not authorized to be guessed: ask their uncertainties after this slice finishes.

Approaches considered: (1) adapt already-authorized activity rows into read-only Calendar projections (chosen); (2) reimport as teaching sessions (duplicates source/DOE/approvals); (3) keep a separate Rotation table (fails the requested Calendar placement). Use exact stored inclusive dates clipped to the visible range; do not infer weekdays or annual working dates. Calendar renders weekdays according to its existing view; original ranges remain available in details.

Year1–4 selects teaching curriculum years; Rotation selects only rotation, never teaching or CCC; All Years includes both teaching and scheduled activity projections. Existing keyword/type/course/My Timetable filters remain visible and consistent. A projection cannot be edited, swapped, or selected as an ordinary teaching session. Details show source range, category and time provenance.

Default display interval is08:30–16:30 on dates lacking complete valid evidence, with Default time shown. Valid evidence for a day wins. Source timeStatus/timeEvidence remain unchanged and unconfirmed activity remains Needs Review for authoritative SWAP availability; no new DOE credit or availability policy is inferred from a display default. Preserve raw identities, historical audits/PDFs and Last name, First name formatting.

Dashboard Other working activities is an independent read-only tab with academic year, keyword/category filters, counts, compact source-date/time table, empty/loading/error/Retry states. Admin uses authorized scoped responses; faculty receives only its server-authorized own records. Clear rows and invalidate inflights on identity/support/tab/year changes. Do not deliver administrator faculty mappings to ordinary faculty.

Validation: public pure projection tests (inclusive ranges, explicit/default times, malformed dates, stable activity IDs, bounds), actual timetable routing and read-only guards, Dashboard scope/stale/error tests, matched synthetic browser cases and real-role read-only smoke. Independently review product and separate immutable promotion; preserve all119 backend inputs, SQL/rules/gates. Full exact-head/main CI and official-artifact Hosting-only release remain required.

Existing ordinary CSV/ICS exports remain teaching-only; their copy identifies that domain. General work/report exports are deferred to the owner-defined report scope23–25. The new tab pages50 source ranges locally while preserving the full authorized result count.
