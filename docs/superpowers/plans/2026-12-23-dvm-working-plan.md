# Lab/DVM working plan integration

**Goal:** let the direct Owner post one source course, manually confirm staffing, assign active PAWS Faculty, and see transactionally persisted Working DOE and To Dos without touching Original PAWS or DVM.

**Architecture:** keep one independent Lab/DVM plan for each academic year and exact normalized source course. Store versioned source rows, reviewed links, assignment results and task state together, with actor-scoped immutable receipts. Use the annual DOE calculation service within the SQL transaction. No upstream write or Publish endpoint. Strict direct-Owner and separate default-off write gate. Missing source is Source Review, not cancellation.

## Work
- [ ] Red/green domain tests for explicit Post, source version/cross-course isolation, assignment/DOE/task atomicity, stale command intent, missing/replaced and same-time rows, active-Faculty and slot count.
- [ ] SQL migration 085 and execute-only repository, locking and optimistic revisions; add disposable SQL CI acceptance. Do not apply to production.
- [ ] API route secured by existing configured Owner and direct identity, source reader GET only; separate gate.
- [ ] Teaching Assignments UI: independent Lab/DVM tab, source course selection/post, explicit reviewed link and staffing count, one To Do per source row, manual assignments, Working DOE and Source Review; preserve original workspace. Desktop/mobile tests using synthetic data.
- [ ] Run focused/regression/build checks, record exact SHA and unverified live/SQL results. Use standard freeze promotion only as authorized; no production data or DVM writes, no Publish until receiver contract.
