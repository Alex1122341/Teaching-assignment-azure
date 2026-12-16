# PAWS Beta source checkpoint · 2026-12-16

[Swap Requests PR #205](https://github.com/Alex1122341/Teaching-assignment-azure/pull/205) builds on Calendar #203 and Hosting #204. Reviewed product `32be2566fb6562f762c4b16a1677e340b728767a` keeps the original Developer dialogs and aligns the standard reminder, queue and Owner override behavior. The 59 focused checks include Faculty, Owner and Developer Chrome scenarios using synthetic requests. See the [release handover](../docs/implementation/faculty-ux-codex-handover.md) for SQL 082, the API and Hosting. Verify the merged SHA and live receipts separately.

## PAWS Beta source checkpoint · 2026-12-12

[PR #195](https://github.com/Alex1122341/Teaching-assignment-azure/pull/195) merged as `4cff1327`. Product `c9e77c1` shares AFC and Dashboard HTTP response helpers. This is a repository checkpoint, not confirmation of what is deployed. [PR #196](https://github.com/Alex1122341/Teaching-assignment-azure/pull/196) holds the separately verified native Node package. Legacy cloud cleanup builds on that candidate. Firebase Auth, Hosting, and the currently served Firestore collaboration and maintenance paths are separate concerns.

- Keep DOE workflow preview, Calendar import detail, Calendar time-evidence and the SWAP preview service until external and infrequent consumers have been checked.
- For AFC PDF sanitization, release an API supporting `stripHyperlinks` before its Hosting client. Old clients omitting the flag retain their prior behavior. Reload mixed browser assets before uploading. If reverting to an incompatible API, close AFC writes until compatibility is restored and pending idempotency keys are reconciled.
- The Owner initiates restarts and enters the API password manually. Do not automate credential entry or restart on their behalf.

See [release policy](../AGENTS.md) and [technical checks](TEST_RELEASE.md). [Historical CURRENT snapshot](https://github.com/Alex1122341/Teaching-assignment-azure/blob/4cff1327224dadc4fa8787fbc9dea0644f45d9a8/agent.Ai/CURRENT.md) retains previous release-specific instructions and evidence.
