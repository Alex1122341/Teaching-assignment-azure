# Other Office: shared index and live read-only calendar

Owner-directed scope revision, 2026-12-11: supersedes the historical published-only design below. Other Office uses the normal index.html, timetable renderer, canonical live sessions repository and current HICC/CC/VISC leadership directory. The historical role key published_office_reader is retained for the existing account; it does not imply a separate publication snapshot. Only four GET routes are authorized: /api/v1/me, /api/v1/access/self, /api/v1/sessions, and /api/v1/dashboard/leadership-directory. No Faculty link, private work activities, Teaching Assignment packages, DOE, availability, Tasks, approvals, management or mutations. The old page is removed and its URL redirects to index.html. Existing SQL publication snapshots and account provisioning remain untouched. Test the actual shared index and exact API allowlist before release.

---

## Historical design (superseded scope; retained for migration evidence)

This candidate implements an isolated role, `published_office_reader`, labeled Other Office. It is not an alias of `other_office`, Faculty, HICC, VISC, ADC/LAB or an administrative role. A Firebase UID must match a SQL profile exactly; active, no Faculty link, no forced credential change, and exact access version are required. The central API boundary permits only GET /api/v1/me, /api/v1/access/self, /api/v1/published-office/years and /api/v1/published-office/timetable?academicYear=YYYY-YY. Everything else is denied before legacy dispatch, including support mode. Existing roles retain their existing route authorities.

## Data authority

The only timetable source is the current release for each academic year in TeachingAssignmentPublicationState joined to TeachingAssignmentPublicationRelease, TeachingAssignmentPublishedSession and TeachingAssignmentPublishedInstructor. No working Session, assignment, DOE, draft, Faculty Directory or historical superseded release is used. Returned fields are a narrow display projection without IDs, notes, email or DOE.

Leadership lists must come from an independently established, explicitly approved publication receipt for the exact release. Migration 079 defines an empty release-bound snapshot table and two restricted read procedures. It does not populate the table, change any existing role/profile, grant runtime membership or modify the publication operation. A missing snapshot is represented explicitly as unavailable; the ordinary leadership-directory route reads mutable RoleAssignment and must never be used for this role. The operational-only `paws_api.RecordPublishedOfficeDirectory` command records a sealed snapshot for the exact current release after an authorized Owner has verified a private, already-approved publication receipt. It checks the current release ID/year/version, current Owner AccessVersion, exact SHA-256 of the directory bytes, bounded allowed fields, source receipt digest and immutable uniqueness; the read role receives no EXECUTE grant and there is no HTTP write route. The digest binds the supplied bytes; it is not evidence by itself that an external source was approved. Retain the approved artifact privately and verify its provenance before invoking this command. No historical snapshot is inferred.

## Verified source inventory (2026-12-11)

The production SQL catalog contains a current publication state for 2026-27, one publication release and one published session/instructor; the working Session table contains 1,951 sessions for 2026-27. No published HICC/CC or VISC snapshot table was present. Do not republish, reclassify or backfill those working rows for this feature. The requested real account is intentionally absent and not part of this public repository.

## Required release checks

- Synthetic two-year API and SQL fixtures, then browser acceptance with signed-in synthetic identity and route/method denial matrix.
- Verify the receipt writer in disposable SQL and retain a real approved source artifact for the actual release before recording a snapshot. Never copy current working rows into old snapshots. The SQL byte digest is lowercase SHA-256 of UTF-16LE HICC/CC JSON bytes, followed by U+001E encoded as UTF-16LE, then UTF-16LE VISC JSON bytes. Receipt hash is the verified private source artifact SHA-256; do not store the artifact in this public repository.
- Verify actual Firebase deployed rules deny all business reads/writes to the new account without a compatibility profile. Verify secure provisioning and revocation, including no legacy-account reactivation.
- Verify exact product/base runtime compatibility, immutable freeze promotion, SQL rollback and authorized runtime identity binding; then PR CI, exact-main CI, controlled SQL/API/Hosting release, real permitted read and denied operations. Existing Live and main must be reconciled without silently shipping unrelated changes.
- Only after release and acceptance, recheck the requested email in Firebase and SQL. Provision a single non-Faculty profile and secure password setup (no password in chat, Git, logs or command history). Never overwrite existing accounts. Initial credential workflow must be verified in private; do not bypass an enforced password-change gate.

This record described a draft at its original checkpoint; verify current implementation and release state. The current Owner instruction controls release authorization under root AGENTS.md. Account provisioning, published-only scope, receipt provenance and all actual role/privacy constraints remain governed by the explicitly requested account scope and applicable system controls.
