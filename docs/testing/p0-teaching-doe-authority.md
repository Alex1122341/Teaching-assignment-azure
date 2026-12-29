# Scheduled teaching DOE: read authority

This change is limited to scheduled teaching in PAWS Beta. It does not replace
the DOE Rule Book, change school permissions, start a sync, publish an edition,
or change historical version exports. No data migration is needed.

* Each current session assignment contributes at most one amount. The active
  annual assignment fact and the immutable calculation it currently names win.
  Faculty, academic year, session, source assignment ID and teaching role must
  agree. Role, type and course comparisons tolerate surrounding spaces and the
  annual writer's null-to-empty convention. A missing, inconsistent or Needs Review annual result is unknown, not
  stored legacy credit or zero. Explicit calculated zero is recorded.
* In the absence of an active annual fact, historical recorded credit remains
  authoritative, including an explicitly recorded legacy assessment credit.
  An unrated assessment with no stored result remains not applicable. The legacy 2026–27 calculator fills only applicable missing
  2026–27 rows from recorded quantities. It is not a future year's rule.
* Worksheet resolves both representations in one assignment-led SQL read using
  serializable table reads. Summary and Overview read their aggregates and
  legacy gaps within one serializable transaction. Live assignments cancelled
  or replaced are no longer in the scheduled teaching subtotal. The annual
  session recalculator retires orphaned facts; immutable history stays intact.
  Independent non-session annual facts, role, manual and supervision sources
  are still loaded separately in the worksheet.
* Round each annual teaching result to SQL decimal(12,6) before combining
  assignments. Working, a newly published edition, switch checks and persisted
  annual DOE use the same per-person value. Existing saved Working plans are normalized on read without rewriting the plan,
  immutable command receipts or editions. Existing edition snapshots are
  not modified. For older snapshots compare their per-person ledger amounts
  alongside the exact policy revision, rule, and role. No source data leaves PAWS.
* Compare like with like: the Scheduled Teaching worksheet subtotal vs. the
  Overview teaching amount (not total roles + teaching). Overview shows partial
  coverage explicitly; a worksheet can withhold a subtotal with unresolved
  evidence. Contract reserve, trainee and role policy validation are separate.

Verification: server/test/teaching-doe-authority.test.js, dvm-working-doe.test.js,
dvm-working-business.integration.js (the PR-only disposable SQL Server workflow).
The latter tests concurrent legacy promotion and readback after real synthetic
edition activation and restoration on the production-shaped schema. No live
Owner action or new comparison with the University's current business data is implied.
