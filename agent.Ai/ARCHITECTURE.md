# PAWS Beta architecture

> **Current release policy:** [AGENTS.md](../AGENTS.md) (2026-12-11) governs release authorization. This document supplies technical or product guidance, not additional standing approvals or release gates. Applicable actual controls and explicit product requirements remain in force; ordinary defects are follow-up work.


Domain review baseline: 2026-10-15. For current repository status see [CURRENT.md](CURRENT.md); verify deployed versions separately.

## 1. Two repositories, no implicit synchronization

- **Beta / controlled real-user track:** Alex1122341/Teaching-assignment-azure (this repository). Prioritize safety, exact releases, stable data, SQL authority.
- **Experimental / feature-forward track:** Alex1122341/Teaching-assignment. Investigate reusable code, but port through separately scoped, reviewed work. Never automatically merge its main or PRs into Beta.
- The old BETA-R1 / Azure Static Web Apps / Firestore runtime descriptions in historical updates record previous phases, **not today's active deployment**.

## 2. Active Beta deployment and data flow

~~~mermaid
flowchart TD
  U[Developer / ADFAD / Faculty / HICC / VISC / ADC / LAB]
  F[Firebase Hosting: tester-teaching.web.app]
  UI[Vanilla HTML / CSS / JavaScript]
  AUTH[Firebase Authentication: ID token]
  T[Temporary Cloudflare HTTPS Quick Tunnel]
  NODE[University PAWS Node.js API: Windows loopback host]
  RBAC[Firebase token verification + paws.UserProfile role and scope]
  BIZ[Modules: Sessions / Faculty / AFC / SWAP / Teaching Assignments / DOE / Support]
  DB[SQL Server ITAPPVETOPSDB01 / VetMed-Ops: paws and paws_api]
  OLD[Limited legacy Firebase / Firestore account and group tooling]
  U --> F --> UI
  UI <--> AUTH
  UI --> T --> NODE --> RBAC --> BIZ --> DB
  UI -. legacy account/group use only .-> OLD
~~~

- Browser never connects directly to SQL and never receives database credentials. All activated SQL-backed business domains fail closed rather than falling back to Firestore.
- Main user-facing Beta: https://tester-teaching.web.app. Historic Azure SWA static workflows, standalone deploy script and routing config were retired from the current tree as obsolete; only their dated Git history remains. The current static release target is Firebase Hosting; Azure API/SQL tooling remains in use or available independently.
- Frontend: index.html/timetable.js, faculty-admin.html/js, teaching-assignments.html/js, user-management.html/js, password.html/js, paws-data-client.js and supporting modules.
- Backend composition: server/src/runtime/university-api.js, university-http-server.js, swa-sql-runtime.js. The API uses authenticated scoped commands and SQL views/stored procedures; it is a modular monolith.
- The documented Beta API origin is a temporary Cloudflare Quick Tunnel; verify the actual current origin. A university-owned hostname, managed ingress and certificate are institutional hardening objectives, not prerequisites for an unrelated authorized Beta release using the existing authorized ingress.
- SQL Server is the **university-hosted VetMed-Ops SQL Server**, not automatically an Azure SQL Database merely because the repository is named Teaching-assignment-azure.
- Runtime Windows identity remains a hardening issue: recorded pre-cutover principal was broad/db_owner. Require dedicated institution-managed least-privilege identity and exact grants before production and before expanding high-risk operations. Do not remove legitimate DBA access.

## 3. Trust and role boundaries

1. Firebase Auth authenticates a user; Firebase UID is matched exactly to SQL paws.UserProfile.
2. SQL UserProfile.BaseRole, Active, MustChangePassword and FacultyId establish SQL API authorization; UI controls, Firebase claims and Firestore user roles cannot grant SQL business access.
3. Role-policy aliases: owner to adfa_general; administrator/admin to adfa_regular. Supported roles: developer, adfa_general, adfa_regular, faculty, hicc, visc, adc, lab. Retired other_office and viewer do not authorize SQL business access.
4. Faculty/HICC/VISC read their own Faculty-linked SQL data; special HICC/VISC actions additionally require scoped current TeachingResponsibility/Group assignee. ADC/LAB are office contribution roles, not final assignment authority.
5. SQL stored procedures, scoped views, transactions, expected revisions, immutable audit and exact-true domain write gates enforce write authority; hiding UI is not a security boundary.
6. Developer support is available only to actual developer SQL roles; delegated contexts are time-bound and audited and keep effective target permissions/gates. Do not treat Developer as an automatic substitute for business approval.

## 4. Primary domain boundaries

- **Session** is a canonical working teaching activity; SessionAssignment is the authoritative final Faculty assignment, including changes applied by ADFAD/SWAP. A Session may involve multiple Faculty.
- **TeachingResponsibility** is stable and distinct from person, role label, and temporal assignee. Assignment is based on academic year, course/subject, group and effective assignee.
- **TeachingAssignmentGroup** is distinct from legacy Firestore faculty_groups (old swap/member structure).
- **Contribution != final assignment.** ADC/LAB/HICC suggestions are not authoritative. VISC reviews HICC packages; ADFAD finalizes. **Finalization != explicit publication.**
- Published teaching assignments are an immutable year/release snapshot. Faculty must not silently see unapproved working proposal data in place of published data.
- **AFC** historical/manual records, self-service request, approval, approved artifact and availability are distinct. Other faculty only receive Available/Unavailable, not AFC reasons.
- **SWAP/change request** is independent of the HICC/VISC Teaching Assignment lifecycle and must revalidate time, source, authorization, revision and availability at apply.
- **DOE** is an independent policy/calculation domain. Targets, source worksheet lines, signed manual adjustments, reserve application, annual policy lifecycle and recorded values have separate authority/provenance.

## 5. Source and deployment

SQL scripts 038–043 cover Calendar activity, ADFA SWAP preview and scheduling Tasks. Their presence does not establish applied SQL state or live write access. CSV/ICS export does not imply automatic Outlook or Brightspace writes.

## 6. Controlled release architecture

- Work on feature branches/worktrees and reviewed PRs, not on Beta main.
- Immutable freeze: tools/beta-freeze.js and tools/static-assets.json protect shipped static and API modules against the pinned product/trust anchor; intended protected-byte changes require explicit, verified promotion within current release scope. No bypass/whitelist.
- Release workflow: implementation -> applicable technical and integrity checks -> authorized merge -> supported API/SQL/Hosting release -> verification and known-issue follow-up. No duplicate internal signoff.
- Preserve approved DOE settings when validating Hosting.
- Institutional hardening objectives for a future non-Beta production cutover: nonpersonal service identity/least privilege, stable university ingress and host, secure secrets, monitored recovery/backup and applicable IT/privacy/security review. Do not convert these into a blanket gate for an unrelated release on the existing authorized Beta path.
- Keep previous version/rollback evidence. Never rerun completed SQL migrations/source imports simply to resume a conversation.

## 7. Evidence links

Root AGENTS.md; agent.Ai/PROJECT_STATE.md and TASK_CHAIN.md; agent.Ai/updates/2026-10-14-afc-lab-release.md; docs/afc-record-management-lab-release-20261013.md; docs/doe-source-rationalization-20261011.md; docs/current-doe-rulebook-import-20261011.md; server/src/auth/role-policy.js; server/src/data/write-gates.js. Mutable facts must be reverified against live GitHub/runtime/SQL.
