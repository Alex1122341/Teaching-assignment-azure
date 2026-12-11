# Agent Update — PR148 retained MASTER recovery and merge Graphify gate

> **Historical/task-scoped record (2026-12-11):** Past approvals, reviews, holds, no-deploy instructions and acceptance conditions below belong to the recorded task, not standing release gates. Current release policy: [AGENTS.md](../../AGENTS.md). Preserve factual evidence and applicable product/security constraints.


**Date:** 2026-10-28  
**Repository:** Alex1122341/Teaching-assignment-azure  
**Task status:** PARTIAL

Continue existing worktree/branch feat/effective-access-20261026, PR148. Current accepted product2974df368d61ab8f71ea04a3b21074fb2aafe54b; main42622acf42558e4478a3ce3018f5357b6effdedc. Do not switch to the separate Desktop Pages/Firestore checkout. Latest user explicitly authorizes review/fix/merge/release and requires fresh Graphify after every merge.

## Work and rulings

- Independent review found MASTER receipts hash SELECT r.*. Actual RED b692867 run40692696941 proved adding RoleAssignment.AuthorityVersion invalidated a retained snapshot. Ruling: preserve the existing appointment table shape and use the already-triggered global authority epoch for source versions; keep semantic source/scope/window stamps and schedule versions — safe conservative invalidation, at the cost of refreshing a preview after unrelated authority edits.
- Actual e8d0efc run40694374422/job122837112569 proved a normal grant caused MASTER Undo FK547. Ruling: SQL063 journals a fourth existing module, **RecoverMasterAppointments** (054's actual implementation, not its dispatcher), adds actionable54304 before recovery writes, and requires explicit versioned Owner revoke. Never cascade grants or rewrite old receipts. Exact unused rollback restores all four module bodies/object identities; used audits remain.
- Exact2974df3 Account40694847142/job122838749541 passes37 markers, including pre061 receipt recovery and grant/refused Undo/real revoke/Undo recovery. All six isolated SQL workflows succeed. Targeted local32/32 passed. Two fresh independent whole-branch standards/spec reviewers found no further actionable product issue.
- Full local server concurrent with Graphify extraction had8 parser/PDF timeout failures (996pass/7skip); resource contention must be resolved with a controlled fresh run, without relaxing production parser deadlines. Full Build40694847138 root1270pass/46 governance fail/55skip, downstream steps skipped. No official new release artifact yet.
- AGENTS, Graphify guide and release checklist now require extraction plus both views from exact merged main after **every** merge; record SHA/source status/counts/warnings/hash and a source-verified relation before release signoff. Premerge regeneration at2974df3 found848 code files,6448nodes/14353edges,102 symbol-free files. It does not satisfy the later postmerge gate.

## Current live reads, no writes

School RDC is online. Tim retains ready active Faculty,804587FA-5927-573C-9D31-E2249A9C5141, UID HsicIcgtOShvFJwm5Onk4yEQ3jk1. Source CC569B1244-8276-57C2-B706-F060D46612E8 binds canonical505 course1800C388-F3C5-511D-8215-6D0D4A48356C; undated. VISCA7C1048C-F72F-5750-AF16-CE6F601B0818 has recorded2026-05-01..2027-04-30 Bovine appointment. No real current definitions exist; historical P2 definitions are preserved. Read-only checks show no collision for proposed course505hicc/bovinevisc responsibilities or bovine group. Owner UID5c0Y5q1KwjME7tVuyS7QBXivzzL2 is ready adfa_general. SQL060 exists,061–063 absent. Do not replay060.

Tim proposed canonical configuration creates two responsibilities, one exact505 scope and one Bovine area group. **Do not link505 to Bovine through GroupHicc without source evidence**, create real packages, infer session ownership or transfer legacy Firestore group ownership. The two user-approved dated assignees follow through normal Owner preview/commit after accepted schema; keep BaseRole/DOE/source appointments unchanged.

## Remaining

1. Separate immutable promotion working changes require independent governance review, then commit. Preserve d76aa7e Calendar and c17f351 effective-access historical receipts; no drift exceptions. Static96/API133+3=136.
2. Final full root/server/emulator/SQL/build/four freezes and digest-verified official artifact. Normal authenticated role acceptance, exact Tim preview/recovery, coordinated migration/API/gates/Hosting/restrictive rules remain. Production API/Hosting/config/recovery must be backed up and reverified.
3. Merge only after gates; exact-main checks/package and mandatory regenerated Graphify; publish and verify actual hashes/roles/denies/gates/recovery. Update original progress Excel preserving human signoffs.

No school061–063, Tim grant, new Auth account, production restart, new gate activation, rules/Hosting release or merge occurred here.
