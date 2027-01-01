# PAWS Beta source checkpoint · 2027-01-01

The [Lab/DVM staffing draft](../docs/testing/dvm-draft-staffing.md) candidate on #229 pins product `7214f2317d5275f4ac9fcca6878fbd81d010ebe0`. The static inventory stays at 90 files. The API inventory grows from 149 to 150 with the new draft review module. Both native build inputs remain protected.

Load and Resume show projected credit and schedule conflicts per person. Draft edits leave confirmed assignments and Working DOE unchanged until explicit confirmation. Coordinate a separate API and web release after review. No SQL migration or new grant is required.

# PAWS Beta source checkpoint · 2026-12-29

Lab/DVM review and assignment safeguards are pinned to product `2e55b5396a021499ce9e5bd4069638ef8f0f6f92`. Its source tree is identical to the independently replayed candidate `37a4b3b5`. An ambiguous source label or a conflicting manual confirmation requires individual review. A name in a different role does not confirm the original role. When the timetable is cooling down, keep the preview open and confirm again after the indicated wait; an already committed retry does not create another assignment or DOE credit.

The promotion covers one frontend file and four API files. Existing assignments, DOE rules, production SQL permissions and DVM writeback are unchanged. This is a source checkpoint, not a statement that CI, Stage or Live has passed.

# PAWS Beta source checkpoint · 2026-12-16

[Swap Requests PR #205](https://github.com/Alex1122341/Teaching-assignment-azure/pull/205) builds on Calendar #203 and Hosting #204. Reviewed product `32be2566fb6562f762c4b16a1677e340b728767a` keeps the original Developer dialogs and aligns the standard reminder, queue and Owner override behavior. The 59 focused checks include Faculty, Owner and Developer Chrome scenarios using synthetic requests. See the [release handover](../docs/implementation/faculty-ux-codex-handover.md) for SQL 082, the API and Hosting. Verify the merged SHA and live receipts separately.

## PAWS Beta source checkpoint · 2026-12-12

[PR #195](https://github.com/Alex1122341/Teaching-assignment-azure/pull/195) merged as `4cff1327`. Product `c9e77c1` shares AFC and Dashboard HTTP response helpers. This is a repository checkpoint, not confirmation of what is deployed. [PR #196](https://github.com/Alex1122341/Teaching-assignment-azure/pull/196) holds the separately verified native Node package. Legacy cloud cleanup builds on that candidate. Firebase Auth, Hosting, and the currently served Firestore collaboration and maintenance paths are separate concerns.

- Keep DOE workflow preview, Calendar import detail, Calendar time-evidence and the SWAP preview service until external and infrequent consumers have been checked.
- For AFC PDF sanitization, release an API supporting `stripHyperlinks` before its Hosting client. Old clients omitting the flag retain their prior behavior. Reload mixed browser assets before uploading. If reverting to an incompatible API, close AFC writes until compatibility is restored and pending idempotency keys are reconciled.
- The Owner initiates restarts and enters the API password manually. Do not automate credential entry or restart on their behalf.

See [release policy](../AGENTS.md) and [technical checks](TEST_RELEASE.md). [Historical CURRENT snapshot](https://github.com/Alex1122341/Teaching-assignment-azure/blob/4cff1327224dadc4fa8787fbc9dea0644f45d9a8/agent.Ai/CURRENT.md) retains previous release-specific instructions and evidence.

## P0 teaching DOE candidate (not a release)

Branch product `034ab0a41c4abda3c0bfa29d07aa3eaffe1348f0` is based on deployed #225. Eight University API files
changed; no SQL migration, grant, frontend, Rule Book, deployment, or partner
write. The current assignment selects one annual calculation or legacy source;
all Working and annual session credits use per-row ledger precision. See
[acceptance scope](../docs/testing/p0-teaching-doe-authority.md). Require a
verified release bundle and notify Alex before any school API replacement.

## P1 Lab/DVM local publication preparation candidate (not a release)

Product `a307618308fb795dfd1d729dc57624321c52f704` is stacked on the final P0 candidate.
One static runtime file and six API files are changed. SQL 087 is additive
and not installed in production. Explicit local preparation is gated and
does not deliver any data; the existing Firestore reader supplies no
authoritative cancellations, and the conditional cancellation seam is
synthetic only. See [testing and contract boundary](../docs/testing/p1-dvm-publication-preparation.md).
No runtime replacement, external write, grant or live database change is
authorized by this source checkpoint.


## P2: reviewed identity, per-person roles and source freshness (stacked draft)

Product `a35210fd3de06f726d4acf55327f10f937ae2329` builds on P1 freeze and SQL correction `731044b9b14162d8b842f254e2e557865edd8b58`.
Two static and five API module changes are pinned; historical receipts, native inputs, SQL privileges and DOE rules are unchanged.
See [P2 workflow and isolated tests](../docs/testing/p2-dvm-identity-and-source-check.md). No unattended production observer, partner mapping, external delivery or default calendar activation.
This candidate does not authorize or attest a production API switch.

## Faculty identity review · 2026-12-30

Product `051baa5d943f99373d95bbe7dcad8f9eb865f5c3` uses the original verified tree `1fdaf39cd06a364d7c1f3666c9223a2c4cd0d002` on #228. The [review guide](../docs/testing/dvm-faculty-identity.md) covers ranked clues and individual session selection in Teaching Assignments. Only the Teaching Assignments script and stylesheet, planner and existing Faculty read changed in the protected package. Previous freeze evidence, SQL privileges, staffing, DOE rules and calendar activation remain intact. This source checkpoint does not attest a deployment.
