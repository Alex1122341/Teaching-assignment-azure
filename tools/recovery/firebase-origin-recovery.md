# Beta Hosting origin recovery

Use **Actions → Firebase Hosting Origin Recovery → Run workflow** on main.
Supply the successful Beta Build run ID for that exact main push. Leave both
switches off to check the public files, API identity, gate fingerprint, SQL
health, anonymous denial and CORS. This mode has no Firebase credentials or
deployment step. Verify the native live channel separately before a rotation.

The pinned source is the last served #202 frontend with the #201 API. The
pair, CI digests and native release IDs live in `firebase-origin-recovery.js`.
After a new site release, reconcile those values and the live origin file
SHA-256 against the operator's native release record. Verify the retained CI
receipt is available. Never substitute an unrelated build or an expired receipt.

## Only when a Quick Tunnel URL changes

1. Follow [current Beta policy](../../AGENTS.md) and the [runtime runbook](../../docs/operations/PAWSApi-university-runtime-runbook.md).
   Confirm the approved connector targets only the pinned API at
   `http://127.0.0.1:18787`. Keep the private host proof outside Git.
2. For this protected workflow, review a fresh
   `tools/recovery/approved-firebase-origin-recovery.json` in its own PR.
   Include `policyPr`, UTC `expiresAt`, the exact pinned `source` plus
   `origin` (build) and `liveOrigin` (served), pinned `runtime`, and
   `tunnel` with `origin`, `loopback`, `hostReceiptSha256` and UTC
   `observedAt`. Validity is at most four hours. Never commit credentials.
3. After exact-head independent review, merge and successful main CI,
   enable only `prepare_rotation` to verify and stage the origin-only change.
   Inspect the hashes. Publication requires both switches, protected main,
   the restricted `paws-beta-origin-recovery-live` environment and independent
   deployment approval. Missing controls stop this lane. Do not relax them.
4. After any uncertain write, read the native channel and public bytes before
   another attempt. Verify an authorized sign-in and read after a normal reload.
   Retain the verified version paired with the reachable origin and API for
   rollback. A readback receipt alone does not demonstrate a rollback. Never
   revert to an unreachable hostname. Refresh the recovery inventory and retire
   the one-time receipt before the next incident.

The [December 11 incident](https://github.com/Alex1122341/Teaching-assignment-azure/pull/187#issuecomment-7626211662) was resolved separately. Its receipt expired.
