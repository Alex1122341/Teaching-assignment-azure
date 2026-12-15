param([Parameter(Mandatory=$true)][string]$ContainerName)
$ErrorActionPreference='Stop'
# 081 Calendar teaching scope, in the labeled disposable SQL container only.
# Inherits the local-Docker, explicit-label, running-container and synthetic-password guards.
# There is deliberately no Server/connection-string argument or production fallback.
# Dot-sourced at script scope so Invoke-TestSql and $repoPath stay available.
 . (Join-Path $PSScriptRoot 'test-calendar-activity-sql.ps1') -ContainerName $ContainerName -Through '041' -SkipAcceptance
 Invoke-TestSql (Get-Content -LiteralPath (Join-Path $repoPath 'database/azure-sql/060_account_access.sql') -Raw) 'VetMed-Ops'
 foreach($masterFile in @('045_calendar_away_classification.sql','046_calendar_commit_preflight.sql','047_change_history.sql','048_afc_form_upload.sql','049_ccc_full_replacement.sql','050_afc_record_documents.sql','051_record_document_history.sql','052_master_source_refresh.sql','053_ccc_master_slots.sql','054_trainee_source_evidence.sql','055_trainee_empty_results.sql')){
  Invoke-TestSql (Get-Content -LiteralPath (Join-Path $repoPath ('database/azure-sql/'+$masterFile)) -Raw) 'VetMed-Ops'
 }
 Invoke-TestSql (Get-Content -LiteralPath (Join-Path $repoPath 'database/azure-sql/061_effective_teaching_access.sql') -Raw) 'VetMed-Ops'
 Invoke-TestSql 'CREATE TABLE dbo.PawsDisposableCalendar081(Marker bit NOT NULL); INSERT dbo.PawsDisposableCalendar081 VALUES(1);' 'VetMed-Ops'
$migration=Get-Content -LiteralPath (Join-Path $repoPath 'database/azure-sql/081_calendar_teaching_scope.sql') -Raw
$acceptance=Get-Content -LiteralPath (Join-Path $repoPath 'database/azure-sql/081_calendar_teaching_scope_acceptance.sql') -Raw
$rollback=Get-Content -LiteralPath (Join-Path $repoPath 'database/azure-sql/rollback_081_calendar_teaching_scope.sql') -Raw

Invoke-TestSql $migration 'VetMed-Ops'
# Re-applying is refused instead of silently replacing the function.
$refused=$false
try { Invoke-TestSql $migration 'VetMed-Ops' } catch { $refused=$true }
if(-not $refused){ throw 'CALENDAR_SCOPE_081_REAPPLY_NOT_REFUSED' }
Write-Output 'CALENDAR_SCOPE_081_REAPPLY_REFUSED'
Invoke-TestSql $acceptance 'VetMed-Ops'
# Rollback leaves 061 intact; 081 can be applied again afterwards.
Invoke-TestSql $rollback 'VetMed-Ops'
Invoke-TestSql @'
IF OBJECT_ID(N'paws_api.TeachingResponsibilityYear') IS NOT NULL OR OBJECT_ID(N'paws_api.EffectiveTeachingAssignments',N'IF') IS NULL
 THROW 58103,'081 rollback removed the wrong object.',1;
PRINT 'CALENDAR_SCOPE_081_ROLLBACK_OK';
'@ 'VetMed-Ops'
Invoke-TestSql $migration 'VetMed-Ops'
Write-Output 'CALENDAR_SCOPE_081_REAPPLY_AFTER_ROLLBACK_OK'
