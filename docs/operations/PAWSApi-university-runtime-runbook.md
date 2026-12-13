# PAWS University API — future service identity and cutover runbook

> **Current release policy:** [AGENTS.md](../../AGENTS.md) (2026-12-11) governs release authorization. This document supplies technical or product guidance, not additional standing approvals or release gates. Applicable actual controls and explicit product requirements remain in force; ordinary defects are follow-up work.


**Status:** preparation only; W1E/W1M changed repository code and release governance only. No service, SQL principal, permission, Firebase, or host configuration was changed.
**Target:** `ITAPPVETOPSDB01`; database `VetMed-Ops`.

## Required identity decision

Ask University IT to confirm/provision an organization-managed gMSA for the API service, if available and supported by the host/domain. Prefer this passwordless Windows-integrated model. Confirm service-logon eligibility, SQL SPN/Kerberos behavior for the FQDN TCP connection, and any Firebase Admin network dependency. Do not assume availability. If gMSA is not viable, evaluate the existing `NT SERVICE\PAWSApi` virtual service account on this same host and prove it can authenticate to the SQL listener before considering the IT-managed dedicated domain-account fallback. Do not use a personal SA/DBA identity as the application identity.

## Configuration contract

Before provisioning or changing a service, capture the reviewed release SHA and artifact hash, then install into a versioned, immutable directory such as `C:\PAWS\Runtime\Versions\<verified-release>`. Configure the `PAWSApi` service to run the approved Node executable with entry point `src/runtime/university-api.js`, that directory as its working directory, and loopback binding only. Require automatic startup, bounded restart-on-failure recovery, a documented reset interval, structured sanitized logs with rotation, and least-privilege ACLs for the selected service identity and administrators. No interactive session, developer checkout, secret-bearing command line, plaintext credential file, or bearer-token logging.

Provide nonsecret environment settings through approved machine/service configuration. Current source can use Firebase Admin default credentials or `FIREBASE_SERVICE_ACCOUNT_JSON`; select an IT/security-approved managed or federated credential method before activation, and never commit its value. Keep SQL TLS encryption and certificate validation enabled. `PAWS_RELEASE_SHA` must be the exact lowercase 40-character Git SHA of the installed product, and `PAWS_RUNTIME_TRUST_ANCHOR` must be the exact lowercase 40-character frozen baseline commit. The University HTTP adapter validates both at startup and refuses to construct the service if either value is absent or malformed. The original seven P1 gates default false: `PAWS_AFC_SINGLE_WRITE_ENABLED`, `PAWS_AFC_BATCH_WRITE_ENABLED`, `PAWS_SESSION_EDIT_WRITE_ENABLED`, `PAWS_SESSION_CREATE_WRITE_ENABLED`, `PAWS_AFC_REQUEST_WRITE_ENABLED`, `PAWS_AFC_DECISION_WRITE_ENABLED`, and `PAWS_AFC_ARTIFACT_WRITE_ENABLED`. The temporary P1 Beta exception and its per-domain acceptance requirements are documented in `paws-p1-temporary-beta-writes.md`; it does not authorize production or replace the future least-privilege cutover requirements in this runbook.

### Candidate session batch-edit configuration (PR #171)

The new `PAWS_SESSION_BATCH_EDIT_ENABLED` gate defaults to false. Both this gate and `PAWS_SESSION_EDIT_WRITE_ENABLED` must be the exact string `true` for batch edits. The API uses existing `paws_api.UpdateCalendarSession` and `paws_api.ReplaceCalendarSessionAssignments` procedures inside one SERIALIZABLE transaction; it adds no schema or direct table DML permissions. Verify the existing read and execute-only grants under the approved runtime identity. Do not introduce broader grants to make the candidate work.

In isolated staging, use synthetic session records and the candidate API/static pair. Configure the batch gate only in that isolated environment after authorization; confirm the actual route is reachable and that denied requests fail closed. Task Review has its own existing `PAWS_SCHEDULING_TASK_REVIEW_ENABLED` gate and separate SQL role. Do not couple it to batch editing. For rollback, close the candidate gate(s), restore the previous reviewed API/static pair, and retain business and audit records. Do not change production gate values or promote the immutable anchor without separate acceptance.

### Owner directory prerequisite (PR #171)

After separate DBA approval, apply migration 073 before switching the API. Verify the procedure definition, the object-level `EXECUTE` grant to `paws_runtime_account_access`, and effective denial of direct `paws.UserProfile.Email` reads under the actual API identity. Verify an authorized Owner directory read and a non-Owner denial before switching Hosting. If rolling back 073, restore the previous API first and use the hash-guarded rollback.

## Developer Support for a specific Owner

Apply `074_owner_developer_support.sql` before starting the runtime that reads the new grant. The migration installs the authorization check and leaves Owner grants empty. Before switching Hosting, verify that the deployed API can serve `/api/v1/me` for an ordinary Owner and a Faculty account using its actual SQL identity. The profile query uses `paws_api.HasOwnerDeveloperSupport`, which the migration grants through `paws_runtime_read`.

A database Owner may use `paws_api.SetOwnerDeveloperSupportGrant` with the exact Firebase UID and email of the approved active Owner, `@Enabled=1`, and the approval reason. Confirm the Firebase record and SQL profile refer to the same account. The operation is audited and the base role stays Owner. Verify both the Developer Support selector and Manage Users with the approved account after deployment.

Revoke the grant through the same procedure with `@Enabled=0` and a reason. A change to the SQL account profile also invalidates its grant because the grant is tied to the profile's access version. Both session operations and Undo recheck the grant. Revocation or issuing a new grant ends prior support sessions. An application rollback can keep the additive SQL schema in place with the grant revoked.

### Restricted support sessions

Apply `076_developer_support_session.sql` after 074 and before installing an API that calls `StartDeveloperSupportContext`. The DBA can add the approved service database user to `paws_runtime_developer_support`. Its named procedures create the 30-minute session and append the two fixed support events. The role includes access to the session and operation fields used by the API. Preserve the existing denial of direct audit inserts, context inserts and access to raw change snapshots.

Migration 076 installs support-only guards on business tables with a missing or outdated capture projection. Normal writes continue without a support operation marker. A delegated write touching an untracked table or column rolls back together with its other changes. Reconcile 076 after later changes to the `paws` schema if the support preflight reports stale coverage. DBAs can inspect `paws_api.DeveloperSupportCaptureCoverage()` for affected tables.

Verify session start, end, audit atomicity and Undo in disposable SQL with a restricted user. Undo 074 performs guarded restoration under that user's existing business permissions. If an ordinary business procedure can write but its recorded change cannot be restored, the API rolls back the delegated mutation with `SUPPORT_WRITE_UNSUPPORTED`. During cutover verify the real service login and authenticated read-only views before allowing traffic. For rollback, restore the previous API and its reviewed identity configuration. Membership can be withdrawn separately without deleting support sessions or audit records.

## Runtime attestation contract

`GET /api/health/runtime` is served directly by the loopback University HTTP adapter. It does not invoke the generic runtime, Firebase, or SQL. The no-store JSON response identifies the service and business authority. It exposes SHA-256 fingerprints for the configured release, its immutable trust anchor and its complete ordered Boolean gate set. Use the approved private service configuration to check individual gates. The Hosting verifier derives the expected trust anchor from the exact API release's immutable Git object and compares both identities before and after release. Recovery also compares the gate fingerprint to the locally approved configuration. The route is GET-only (other methods receive 405), uses the adapter's existing exact-origin CORS policy, and sends `X-Content-Type-Options: nosniff`.

This endpoint is an operational self-report from the process. The two SHA values are configuration claims; they are not signed, independently measured, or cryptographic proof that deployed files match a Git object. Static release governance additionally verifies immutable repository/artifact freezes, source run identity, SQL health, anonymous authorization, CORS, and public static-byte convergence before recording acceptance. The static workflow derives the API origin from the checked-out `paws-api-origin.js`; it does not alter the API origin or deploy/restart the API.

## Ordered cutover evidence

1. University IT provisions or confirms the nonpersonal identity and returns the supported service-logon and SQL-authentication model; DBA separately reviews the local-only SQL artifact.
2. In a controlled change, install the immutable release and configure service identity, working directory, environment, ACLs, recovery, logging, and health monitoring. Keep all write gates disabled.
3. Map the dedicated identity to the database using only the separately reviewed least-privilege read role. Do not grant `db_owner`, `CONTROL DATABASE`, `sysadmin`, broad schema control, broad DML, or schema-wide `EXECUTE`.
4. Verify the running process owner, service state, release SHA/hash, host/port, working directory, and Windows-integrated authentication without displaying secrets.
5. Under the actual runtime identity, verify `SUSER_SNAME()`, database user, role membership, explicit grants, and `fn_my_permissions`; prove no broad authority. Capture authenticated read-only `/api/v1/me`, timetable, and dashboard smoke tests using an approved test account.
6. Prove service restart/recovery and rollback using the previous immutable release and its separately documented identity/SQL mapping. Do not use production business writes as smoke tests.
7. Only after read acceptance and a separately approved future write activation plan may W1C gates or domain write grants be considered. W1E provides no activation approval.
8. Once cutover and rollback are proven, remove only the application runtime's dependence on the personal SA under a separately approved DBA change. Preserve the owner's legitimate DBA access; do not lock out administrative access.

## Rollback boundary

If service startup, authentication, health, or read checks fail, stop the new service, restore the recorded prior release/configuration through the change owner, and re-verify the previous read-only behavior. Remove a newly mapped application principal/role membership only through a reviewed, reversible DBA rollback. Never remove the owner's DBA login or alter the six default-off gates as an emergency shortcut.

## Current pre-cutover blockers

- The live API was a loopback Node process launched interactively under a personal SA identity, not the disabled `PAWSApi` placeholder service.
- The matched SQL identity has `db_owner`; it is unsafe for write activation and violates least privilege.
- The process's exact source commit and working directory were not attested because the server source directory is not a Git worktree.
- University IT must confirm the supported nonpersonal service identity and Firebase Admin credential model. The organization's account inventory was not inspected, so W1E does not assert that a gMSA or other account is absent.
- `database/azure-sql/017_w1e_runtime_least_privilege.sql` is a local-only proposal and has not been executed or SQL-Server-parsed.

### Native release package

The combined Beta CI artifact still has an `app/` and an `api/` directory, with the same download naming. The API's Windows workspace is `api/server/`: install the reviewed lockfile there with `npm ci --omit=dev`, then start `npm run start:university` from that directory. Its direct Node entry is `src/runtime/university-api.js`. Keep archived SWA-format artifacts matched to their original Git SHA and recovery procedure; never retrofit them or change the current live service to validate a candidate. Current releases require the complete source and artifact freeze.
