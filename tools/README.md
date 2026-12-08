# PAWS maintenance tools

Build the current Beta static assets for Firebase Hosting:

```powershell
node tools/build-static.js
```

See [the release guide](../SETUP.md#safe-release) for the exact main build, frozen artifacts and authorized Hosting release.

## Historical Firestore performance cleanup

For this historical maintenance procedure, create a fresh typed backup, then preview the exact aggregate changes without contacting Firestore:

```powershell
python tools/export_firestore_rest.py --project tester-teaching --output ..\firebase-export-private\tester-teaching-before-optimization.json
python tools/optimize_firestore_data.py --project tester-teaching --backup ..\firebase-export-private\tester-teaching-before-optimization.json --dry-run --report ..\firebase-export-private\tester-teaching-optimization-dry-run.json
```

Apply mode requires the audit actor. It rechecks the backup SHA-256, limits commits to 300 writes, records one aggregate `account_audit` entry, creates `settings/faculty_index` and `settings/schedule_stats`, backfills session `facultyIds`, and removes only the allowlisted duplicate metadata described in the dry-run report.

```powershell
python tools/optimize_firestore_data.py --project tester-teaching --backup ..\firebase-export-private\tester-teaching-before-optimization.json --apply --actor-uid FIREBASE_UID --actor-name "Administrator name" --report ..\firebase-export-private\tester-teaching-optimization-applied.json
```
