# Lab/DVM publication preparation and cancellation readiness

This candidate does not implement a Lab/DVM receiver protocol or send any
data. Preserve the existing workflow: explicit **Publish version** saves a
named internal edition; only the Owner can switch/activate it. Direct ADFA
General planning users who already have the working planning and publish
gates may prepare a local publication on behalf of the office. No role is
added. No support impersonation is permitted.

## Local publication intent

After reviewing a named published version, click **Prepare Lab/DVM publication**
only when the preparation feature is enabled. Confirm once for the whole
edition, not each session. The API obtains a fresh source read, checks every
source ID and revision in the edition's selected courses (including new or
missing sessions), checks the current edition and plan revision key, and
saves one immutable preparation receipt. It does not touch the calendar,
draft, assignments, official DOE or other office.

SQL 087 records the edition pointer, actor-scoped command, projection digest,
count of sessions/assignments, and successful source-read timestamp. The
digest covers only the selected edition, external source session IDs and
revisions, and its confirmed PAWS Faculty IDs and teaching roles, with
deterministic order. The existing immutable edition remains the internal
source; this table does not copy personal data, DOE, private notes or raw
source records. The response exposes only a receipt summary and digest,
never an external payload. A replay with the same authenticated actor and
command returns the original receipt before another source read. Reusing
a command for another intent, changing the selection during preparation,
or preparing the same edition twice cannot alter the receipt.

The status is always **Prepared locally · Not sent** / blocked by the missing
receiver and ID mapping. There is no dispatcher, no delivery queue, no
partner credential, and no automatic backlog delivery. Local Publish,
Activate, Assign, refresh and browsing never prepare a batch. Future
external delivery needs an approved contract, approved external-person
crosswalk, a deliberate publication action with fresh source/receiver version
checks, and verified receiving idempotency/acknowledgement.

Install 087 only after review on the intended database, following 085/086.
It adds exactly one object-level EXECUTE grant to the existing working role;
no direct table access or production principal assignment. Set
`PAWS_DVM_PUBLICATION_PREPARATION_ENABLED=true` only after the migration and
explicit rollout decision. The new flag defaults off independently of
`PAWS_DVM_EDITIONS_ENABLED`; with it off, existing editions do not query the
new table and no preparation can be created. The rollback refuses to erase
any preparation history. Production API replacement is a separate
controlled release.

## Cancellation

The existing read-only Firestore reader has no confirmed cancellation field.
It never supplies authoritative cancellation evidence. Missing, partial or
failed reads still preserve confirmed Working assignments/DOE and go to
Source Review. An internal server-only injection seam is exercised with
synthetic evidence containing exact academic year, course, source identity,
previous version and distinct cancellation version. It accepts only one
unambiguous event for an absent identity; a present identity elsewhere in
the complete feed, an old version, duplicate/conflicting evidence or a
previously consumed cancellation is not actionable.

The transaction archives the prior per-person Working amounts and clears the
affected task's assignments and Working DOE once. The command receipt and
plan update are atomic; repeat and rollback tests include real SQL on the
disposable full-schema workflow. The task is marked Cancelled, removed from
the open queue, and retained in Assignments; a returned row reopens for review
without automatically restoring the old instructors. Only the projected
Working workload changes; the last Published edition and current official
ledger remain untouched. Edition publication deliberately remains blocked
for a plan containing an authoritative cancellation until the agreed
producer/receiver semantics and internal correction pathway can safely
release cancellations (including removal-only editions and swaps).
The internal seam is not permission to infer a cancellation or enable an
unverified live adapter.

## Acceptance

- Backend edition/working/permission/workload regression: local fixture
  request, stale source/new session, immutable command replay, injected save
  failure, missing/contradictory cancellation evidence, restored row,
  consumed cancellation version, untouched sibling, and unmodified official
  amounts.
- Desktop/mobile synthetic page verifies a local edition publish never creates
  preparation; separate explicit user action produces “Prepared locally · Not
  sent”, and ADFA General cannot activate. Browser requests are intercepted
  locally.
- Full business-schema PR workflow installs 087 against disposable SQL only;
  verifies the actual restricted procedure, unauthorized access, immutable
  replay, history-preserving rollback refusal, and a real transaction
  rollback on synthetic cancellation. Local unit/browser success alone is
  not proof of the hosted SQL workflow or two-office acceptance.
- The third party must confirm stable IDs, required staffing semantics,
  authoritative cancellation and replacement ordering, authorized read
  cadence, a write/pull protocol with receiver-side revision checks and
  all-or-nothing or reconciled receipts. No live sender or producer automation
  is included.
