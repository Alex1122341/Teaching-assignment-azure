# PAWS Beta source checkpoint · 2026-12-12

[PR #195](https://github.com/Alex1122341/Teaching-assignment-azure/pull/195) merged as `4cff1327`. Product `c9e77c1` shares AFC and Dashboard HTTP response helpers. This is a repository checkpoint, not confirmation of what is deployed. [PR #196](https://github.com/Alex1122341/Teaching-assignment-azure/pull/196) holds the separately verified native Node package. Legacy cloud cleanup builds on that candidate. Firebase Auth, Hosting, and the currently served Firestore collaboration and maintenance paths are separate concerns.

- Keep DOE workflow preview, Calendar import detail, Calendar time-evidence and the SWAP preview service until external and infrequent consumers have been checked.
- For AFC PDF sanitization, release an API supporting `stripHyperlinks` before its Hosting client. Old clients omitting the flag retain their prior behavior. Reload mixed browser assets before uploading. If reverting to an incompatible API, close AFC writes until compatibility is restored and pending idempotency keys are reconciled.
- The Owner initiates restarts and enters the API password manually. Do not automate credential entry or restart on their behalf.

See [release policy](../AGENTS.md) and [technical checks](TEST_RELEASE.md). [Historical CURRENT snapshot](https://github.com/Alex1122341/Teaching-assignment-azure/blob/4cff1327224dadc4fa8787fbc9dea0644f45d9a8/agent.Ai/CURRENT.md) retains previous release-specific instructions and evidence.
