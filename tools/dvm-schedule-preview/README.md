# DVM Scheduling Calendar — PAWS integration pilot

## Verified source and remaining unknowns

The supplied read-only Firestore `sessions` REST list returned 300 records on each of its first two pages and a continuation token on page two. Both samples were from the 2026–27 cycle and carried Firestore document IDs and `updateTime`. More records exist; these two pages are not a complete count. Interactive browser read two pages; the PAWS Windows host returned HTTP 200 on a minimal versioned document request. Full-feed behavior and upstream propagation delay are still unverified. No external data was changed. No controlled source edit was observed, so the Lab/DVM edit-to-feed delay is not measured.

The one-shot REST list does not push. A fresh read sees committed Firestore data by default; it cannot force the upstream app to commit or publish. Plan for manual **Refresh now**, a bounded background refresh for the active academic year, one concurrent refresh per scope, and a visible **Last successful sync**. A failed or partial page load keeps the last complete calendar and does not remove anything. Use Firestore commit `updateTime` for version conflict checks, not a browser clock or the application's separate `updatedAt` field. Prefer a consistent read time across pages or a versioned source snapshot. Verify the producer's authorizations, quota, cancellation contract and exact date/time zone before enabling recurring reads. Cloud Firestore SDK listeners or a producer webhook may be considered later; neither is enabled or inferred from this URL.

Source fields observed include `academicCycle`, `date`, `startTime`, `endTime`, `course`, `type`, `topic`, `group`, `room`, `numInstructors`, `primaryInstructor`, `secondaryInstructor`, `instructorProposed`, and `finalizedInstructors`. The last four are **Suggested only**. Even "finalized" in the producer is not a PAWS assignment. Not all sessions have a defined instructor slot count. Do not derive required work from blank names, do not treat Events/Exams/other types as requiring PAWS staffing without an approved policy, and never spread source `notes` or raw documents to PAWS users.

## Intended PAWS behavior

1. Make **Scheduling Calendar** the default in Teaching Schedule for authorized assignment users after staging acceptance. Keep the current calendar one click away and preserve published views for Faculty/Other Office until their read-only merged view passes visibility checks. Use Week/Day date navigation and the existing jump-to-block pattern. The UI should distinguish **Suggested**, **PAWS Draft**, and **Published** Instructor clearly.
2. Use durable external provider + session ID and a separate PAWS mapping. A new session needing staffing creates one task. A relevant change reopens only that session's task (preserve the previous assignment as context and block publishing the affected row); note or suggestion changes do not reset work. Unknown slot count goes to **Check staffing requirement**, not **Assign**. Do not infer cancellation from a failed page or a missing row. After a confirmed upstream cancellation, remove the draft assignment and reverse Working DOE exactly once. Leave the last Published DOE unchanged until explicit correction release.
3. PAWS staff choose authorized Faculty records; keep source suggestions independent of those identities. Update Working DOE through the existing DOE engine; source names never earn DOE. Publish shows the batch diff, re-reads affected source versions, and leaves stale rows for review rather than overwriting another scheduler's change. No per-session write-through.
4. PAWS exposes a private, service-authenticated batch feed or delivers batches to the DVM approved receiving API. DVM consumes PAWS's confirmed display mapping for students and Faculty. A batch includes opaque batch ID, external session ID, verified source revision, PAWS Instructor IDs or the approved ID mapping and an explicit removal when applicable. No DOE, drafts or private notes leave PAWS. Publish succeeds only when the batch receipt is recorded; retry is idempotent. Staging must exercise initial assignment, replacement, cancellation, stale version, partial failure/retry, and every role with synthetic data before changing the default.

## What the DVM/Lab team must confirm before the live default

- The stable external session ID across edits/re-imports; how published-only rows and time zone are represented.
- Which source session types need instructors, the agreed slot count field, and how cancellations are sent.
- An approved read identity/route for production. A minimal read from the PAWS Windows host already returned HTTP 200. Do not ask the producer to edit external data just for this phase; observe normal updates in staging or simulate a version change in PAWS tests.
- Whether their app prefers to **pull** a private PAWS confirmed-Instructor batch or **receive** an authenticated batch at its API; agree the ID mapping, version check and acknowledgement. Firestore's read-only URL cannot be used for writeback.

This folder is an isolated prototype. The Working model allows PAWS-only edits and separately prepares one batch without transmitting it. It does not change the current PAWS default, deploy a feature, read on a timer, or enable writes. The tests use synthetic documents and Faculty IDs only:

```sh
node --test tools/dvm-schedule-preview/*.test.js
```

## Pre-merge calendar UI test

Build the self-contained synthetic test page with `node tools/dvm-schedule-preview/build-preview.cjs /tmp/paws-217-preview.html`. Open that HTML to exercise week navigation, independent Source Suggestions, PAWS drafts and Published fields, explicit batch preview, and a simulated source version conflict. The test has no network API, contains no real schedule or faculty data, and never sends assignments.
