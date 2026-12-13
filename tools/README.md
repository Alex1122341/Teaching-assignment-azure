# PAWS Beta tools

The PAWS Beta frontend is served by [Firebase Hosting](https://tester-teaching.web.app). Prepare its static assets without touching application data:

```powershell
node tools/build-static.js
```

See [SETUP.md](../SETUP.md) for release artifacts and [the University API runbook](../docs/operations/PAWSApi-university-runtime-runbook.md) for the Windows API and SQL Server.

The old Azure Lab operator scripts and Firestore business-data maintenance scripts were retired. Do not use the historical copies against the current environment. Do not commit private exports or local reports.
