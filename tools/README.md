# Firebase to Azure SQL mirror tools

> **Current release policy:** [AGENTS.md](../AGENTS.md) (2026-12-11) governs release authorization. This document supplies technical or product guidance, not additional standing approvals or release gates. Applicable actual controls and explicit product requirements remain in force; ordinary defects are follow-up work.


These scripts create a typed JSON export of the Firestore collections used by the site and load it into `dbo.FirestoreDocument`. The JSON retains document paths, IDs, Firestore REST field types, timestamps, and a collection count manifest.

The export contains private faculty and account data. Keep it outside the repository; this project ignores `firebase-export-private/` and `*.private.json`.

```powershell
python tools/export_firestore_rest.py `
  --project tester-teaching `
  --output ..\firebase-export-private\tester-teaching-firestore.json

powershell -ExecutionPolicy Bypass -File tools/import_firestore_azure_sql.ps1 `
  -ExportPath ..\firebase-export-private\tester-teaching-firestore.json `
  -Server ucvm-teaching-lab-xz-20260911.database.windows.net `
  -Database teaching-assignment-lab
```

The importer uses Microsoft Entra device authentication, opens a SQL transaction, bulk-copies the mirror, compares total and per-collection counts, records the export SHA-256 in `dbo.FirestoreImportRun`, and commits only after validation succeeds.

This raw mirror does not switch the live website to Azure. A production Azure version still needs a server-side API, Entra application registration, managed identity, and UofC network approval before the browser can safely read or write Azure SQL.

The old Azure Static Web Apps practice-host deploy has been retired. The current web target is **Firebase Hosting** at https://tester-teaching.web.app. Build its static assets from the allowlist without touching user data:

```powershell
node tools/build-static.js
```

See root `SETUP.md` for exact-main CI, frozen artifacts and authorized Hosting-only release. The Azure SQL import and Firestore optimization commands above/below are **historical data-migration tools**; they are not part of a static site deployment and must not be rerun against live data casually.

## Firestore performance cleanup

Create a fresh typed backup, then preview the exact aggregate changes without contacting Firestore:

```powershell
python tools/export_firestore_rest.py --project tester-teaching --output ..\firebase-export-private\tester-teaching-before-optimization.json
python tools/optimize_firestore_data.py --project tester-teaching --backup ..\firebase-export-private\tester-teaching-before-optimization.json --dry-run --report ..\firebase-export-private\tester-teaching-optimization-dry-run.json
```

Apply mode requires the audit actor. It rechecks the backup SHA-256, limits commits to 300 writes, records one aggregate `account_audit` entry, creates `settings/faculty_index` and `settings/schedule_stats`, backfills session `facultyIds`, and removes only the allowlisted duplicate metadata described in the dry-run report.

```powershell
python tools/optimize_firestore_data.py --project tester-teaching --backup ..\firebase-export-private\tester-teaching-before-optimization.json --apply --actor-uid FIREBASE_UID --actor-name "Administrator name" --report ..\firebase-export-private\tester-teaching-optimization-applied.json
```
