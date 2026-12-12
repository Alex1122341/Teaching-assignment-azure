# PAWS Beta tools

> **Current release policy:** [AGENTS.md](../AGENTS.md) (2026-12-11) governs release authorization. This document supplies technical or product guidance, not additional standing approvals or release gates. Applicable actual controls and explicit product requirements remain in force; ordinary defects are follow-up work.


The Azure lab mirror loader and the Static Web Apps runtime preview are retired. Their source remains in Git history.

The old Azure Static Web Apps practice-host deploy has been retired. The current web target is **Firebase Hosting** at https://tester-teaching.web.app. Build its static assets from the allowlist without touching user data:

```powershell
node tools/build-static.js
```

See root `SETUP.md` for exact-main CI, frozen artifacts and authorized Hosting-only release. The Firestore maintenance commands below are separate from website deployment.

## Firestore performance cleanup

The export contains private faculty and account data. Keep it outside the repository. This project ignores `firebase-export-private/` and `*.private.json`.

Create a fresh typed backup, then preview the exact aggregate changes without contacting Firestore:

```powershell
python tools/export_firestore_rest.py --project tester-teaching --output ..\firebase-export-private\tester-teaching-before-optimization.json
python tools/optimize_firestore_data.py --project tester-teaching --backup ..\firebase-export-private\tester-teaching-before-optimization.json --dry-run --report ..\firebase-export-private\tester-teaching-optimization-dry-run.json
```

Apply mode requires the audit actor. It rechecks the backup SHA-256, limits commits to 300 writes, records one aggregate `account_audit` entry, creates `settings/faculty_index` and `settings/schedule_stats`, backfills session `facultyIds`, and removes only the allowlisted duplicate metadata described in the dry-run report.

```powershell
python tools/optimize_firestore_data.py --project tester-teaching --backup ..\firebase-export-private\tester-teaching-before-optimization.json --apply --actor-uid FIREBASE_UID --actor-name "Administrator name" --report ..\firebase-export-private\tester-teaching-optimization-applied.json
```
