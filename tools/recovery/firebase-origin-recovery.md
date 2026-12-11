# PAWS Beta Quick Tunnel origin recovery

Use this lane to recover the same deployed website after a temporary tunnel changes hostname. The regular Firebase Hosting release and its static-only protected API check still control every ordinary feature release. The recovery lane accepts the last-served website commit `bcaadc6e8b02d55dbf875db1553530f59dc51254` paired with API `281b421ade710e0824308aa986e6b2e7a0b31d93`. Another pair requires an explicitly reviewed product change.

## Review and prepare

1. Verify the actual old API startup, narrow approved Windows identity, 31 write-gate values, Strict TLS SQL connectivity, and recoverable rollback through the University process before scheduling a host restart. Verify the new Quick Tunnel from its approved connector process and its loopback origin `http://127.0.0.1:18787`. Save the host-side receipt privately. A public health response and a valid-looking hostname cannot establish control of the connector.
2. Independently review a PR adding `tools/recovery/approved-firebase-origin-recovery.json`. The reviewer must approve the actual PR head and independently read back the native Firebase version/release, confirm the serving build's provenance, and verify the host-side receipt. Commit the non-secret receipt values only. Preserve the private original receipts. The reviewed receipt shape is shown below. All Firebase/CI IDs are strings other than the PR number. SHA values are lowercase. Use UTC ISO times. The accepted maintenance window is at most four hours from the host observation.
3. Wait for a successful ordinary Beta push build from the exact resulting main commit. Supply that run as `control_ci_run_id` to **Firebase Hosting Origin Recovery**. Leave `publish` off to use the read-only plan. The workflow checks that build, the independent PR review of the exact receipt, the successful historical main push run, and the historical CI receipt artifact ID and digest. The retained build receipt includes the original archive digest and a complete file inventory. The lane does not depend on the shorter-lived original ZIP. If the retained receipt itself has expired, recover it through an approved attestation path before using the lane.
4. The runner reads the complete historical static inventory from Git and the retained SHA-256 manifest, confirms the effective protected API sources and build inputs match the pinned old API, and verifies the precise historical Firebase config. It checks all live website bytes against the historical CI inventory with exactly the independently reviewed `source.liveOrigin` literal overlaid on the CI `source.origin` literal. These may differ after a previous origin-only publication; no other byte drift is accepted. It verifies the new origin's TLS, runtime and Trust Anchor fingerprints, SQL, anonymous 401 and exact CORS, and emits an immutable runner artifact with only the one reviewed origin literal changed relative to Live. It stages Hosting files only.

```json
{
  "policyPr": 123,
  "expiresAt": "<UTC expiration>",
  "source": {
    "commit": "<last-served main commit>",
    "runId": "<last-served CI run ID>",
    "artifactId": "<original build artifact ID>",
    "artifactSha256": "<original build ZIP SHA256>",
    "buildReceiptId": "<retained CI receipt artifact ID>",
    "buildReceiptSha256": "<retained CI receipt ZIP SHA256>",
    "origin": "<bare HTTPS origin in the historical CI source>",
    "liveOrigin": "<bare HTTPS origin in the current native Live version>",
    "hostingVersion": "<actual native version ID>",
    "hostingRelease": "<actual native release ID>",
    "hostingConfigSha256": "<verified serving config blob SHA256>"
  },
  "runtime": {
    "release": "<running old API SHA>",
    "gate": "<approved old API write-gate fingerprint>"
  },
  "tunnel": {
    "origin": "<approved replacement bare HTTPS origin>",
    "loopback": "http://127.0.0.1:18787",
    "hostReceiptSha256": "<private approved connector receipt SHA256>",
    "observedAt": "<UTC observation>"
  }
}
```

## Recovery publication and paired rollback

Use `publish=true` only for a separately authorized Beta Live recovery. The repository's `paws-beta-origin-recovery-live` GitHub environment must already restrict protected branches, require independent review, and prevent operator self-review. The workflow verifies the settings before it can enter that environment and requires a recorded approval by a different user before it can authenticate to Firebase. A bypass with no affirmative review fails. Publication only pulls the same-run immutable bundle. It uses the existing Beta Hosting identity confined to Hosting for `tester-teaching`.

Keep the University approved tunnel and old API stable, and coordinate whole-site edits while the GitHub Firebase Hosting lock is held. The publish job reads native Firebase release and version IDs, then rechecks all current bytes and probes the new origin before the single publication command. The postflight retries readback only. A failure does not retry Firebase deployment or select the now-stale URL; inspect native state and follow the authorized maintenance path.

Retain the successful recovery's native Firebase version together with its new reachable origin and the old API. Use that paired version for any later release rollback. Verify the real browser login and authorized Owner/Faculty reads in the normal release acceptance. If the Quick Tunnel stops or is assigned another hostname, the previous native version no longer provides a usable recovery by itself; repeat the approved origin-recovery procedure. Host-wide maintenance permission, startup competition and real unattended old-API startup remain distinct prerequisites.
