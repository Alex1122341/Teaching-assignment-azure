param([Parameter(Mandatory=$true)][string]$ContainerName)
$ErrorActionPreference='Stop'
# 082 Swap Requests queue times, in the labeled disposable SQL container only.
# The inherited launcher refuses remote Docker, unlabeled containers and any Server parameter.
. (Join-Path $PSScriptRoot 'test-calendar-activity-sql.ps1') -ContainerName $ContainerName -Through '041' -SkipAcceptance
Invoke-TestSql (Get-Content -LiteralPath (Join-Path $repoPath 'database/azure-sql/059_swap_approval_read.sql') -Raw) 'VetMed-Ops'
Invoke-TestSql @'
CREATE TABLE dbo.PawsDisposableSwap082(Marker bit NOT NULL); INSERT dbo.PawsDisposableSwap082 VALUES(1);
SELECT o.name,HASHBYTES('SHA2_256',CONVERT(varbinary(max),m.definition)) digest INTO dbo.SwapQueue082Baseline
FROM sys.objects o JOIN sys.sql_modules m ON m.object_id=o.object_id
WHERE o.schema_id=SCHEMA_ID(N'paws_api') AND o.name<>N'GetSessionSwapQueue';
SELECT p.* INTO dbo.SwapQueue082PermissionBaseline FROM sys.database_permissions p;
'@ 'VetMed-Ops'
$migration=Get-Content -LiteralPath (Join-Path $repoPath 'database/azure-sql/082_swap_queue_times.sql') -Raw
$acceptance=Get-Content -LiteralPath (Join-Path $repoPath 'database/azure-sql/082_swap_queue_times_acceptance.sql') -Raw
$rollback=Get-Content -LiteralPath (Join-Path $repoPath 'database/azure-sql/rollback_082_swap_queue_times.sql') -Raw
Invoke-TestSql $migration 'VetMed-Ops'
# Re-applying the identical 082 definition is accepted and changes nothing.
Invoke-TestSql $migration 'VetMed-Ops'
Write-Output 'SWAP_QUEUE_082_REAPPLY_OK'
Invoke-TestSql $acceptance 'VetMed-Ops'
Invoke-TestSql @'
IF EXISTS(SELECT b.name FROM dbo.SwapQueue082Baseline b LEFT JOIN sys.objects o ON o.name=b.name AND o.schema_id=SCHEMA_ID(N'paws_api') LEFT JOIN sys.sql_modules m ON m.object_id=o.object_id WHERE m.definition IS NULL OR b.digest<>HASHBYTES('SHA2_256',CONVERT(varbinary(max),m.definition)))
 THROW 53082,'082 changed another paws_api module.',1;
IF EXISTS(SELECT * FROM dbo.SwapQueue082PermissionBaseline EXCEPT SELECT * FROM sys.database_permissions) OR EXISTS(SELECT * FROM sys.database_permissions EXCEPT SELECT * FROM dbo.SwapQueue082PermissionBaseline)
 THROW 53082,'082 changed SQL permissions.',1;
PRINT 'SWAP_QUEUE_082_OTHER_MODULES_AND_GRANTS_UNCHANGED';
'@ 'VetMed-Ops'
Invoke-TestSql $rollback 'VetMed-Ops'
Invoke-TestSql @'
IF OBJECT_DEFINITION(OBJECT_ID(N'paws_api.GetSessionSwapQueue')) LIKE N'%PAWS_SWAP_QUEUE_TIMES_082%'
 OR OBJECT_DEFINITION(OBJECT_ID(N'paws_api.GetSessionSwapQueue')) NOT LIKE N'%PAWS_SWAP_APPROVAL_READ_059%'
 THROW 53083,'082 rollback did not restore the 059 queue.',1;
PRINT 'SWAP_QUEUE_082_ROLLBACK_OK';
'@ 'VetMed-Ops'
Invoke-TestSql $migration 'VetMed-Ops'
Write-Output 'SWAP_QUEUE_082_REAPPLY_AFTER_ROLLBACK_OK'
