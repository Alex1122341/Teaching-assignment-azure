# Calendar versions in Teaching Assignments

This draft builds on #222. There is no deployment, credential, or upstream change.
Editing a Lab/DVM task saves a partial draft after 650 ms of inactivity. Only explicit assignment confirmation awards Working DOE. Stale drafts block publication. If a draft fails, the editor warns before leaving and allows discard and reload.

The configured direct Owner publishes the reviewed linked assignment set for one academic year. Publishing does not switch the timetable. Publication obtains a fresh complete source snapshot and rejects the source cooldown instead of reusing a hot read. Missing, extra, changed, unstaffed and course-only tasks require review. Version numbers are immutable event sequence numbers and may have gaps.

Activation uses the existing PAWS session assignments as the shared projection, so all timetable consumers retain their existing role filters. No separate edition selector is exposed outside Teaching Assignments. Original assignments are captured on first activation. A return to Original restores staffing through the normal guarded replacement procedure, not historical row IDs. Session dates, rooms and course metadata are not replaced. Unlinked source rows need separate scheduling work. New sessions are not created.

Within a serializable transaction, check pending academic-year swaps before and after changes, reject changed assignment tokens, revalidate eligibility, replace only changed staffing, recalculate session DOE (including orphan cleanup), verify assignment readback, and record activation. A pending swap blocks the change until resolved. Never auto-approve, withdraw or rewrite requests. Old open tabs require a fresh read. The PAWS session change protections can reject historical workload-bearing rows. No external Publish.

## Review before enablement

086 follows 085. No runtime role membership is granted here. Use the existing direct Owner and working flags plus PAWS_DVM_EDITIONS_ENABLED, default off. Publish also requires taPublish. Switching requires sessionEdit, sessionBatchEdit and doeRecalculate. Never enable a gate as part of tests. Rollback SQL refuses to destroy edition history.
Run the Lab-DVM disposable SQL workflow and the Beta browser suite. SQL checks use the real transaction, 085/086 procedures and DOE services with synthetic session and calculation persistence adapters. Browser tests use synthetic identities and stub version commands. Before release test production-shaped session procedures, restoration, dashboards, swap decisions and role-visible reads in an isolated full schema. Do not deploy this draft.
