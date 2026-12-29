# PR-only rehearsal. No server, connection string or container parameters.
$ErrorActionPreference='Stop'
if($env:GITHUB_ACTIONS -ne 'true' -or $env:GITHUB_EVENT_NAME -ne 'pull_request' -or
   $env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $env:RUNNER_OS -ne 'Linux' -or
   $env:DOCKER_HOST -or $env:DOCKER_CONTEXT){throw 'Hosted Linux PR runner with local Docker required.'}
$context=& docker context inspect default | ConvertFrom-Json
if($LASTEXITCODE -ne 0 -or $context[0].Endpoints.docker.Host -ne 'unix:///var/run/docker.sock' -or
   (& docker context show) -ne 'default'){throw 'Default local Docker socket required.'}
$instance='paws-calendar-dvm-editions'
if(Test-Path Env:PAWS_SQL_CONNECTION_STRING){throw 'A production connection string must not be present.'}
if((& docker ps -a --format '{{.Names}}') -contains $instance){throw 'Named container already exists.'}
$env:PAWS_DVM_BUSINESS_MARKER=[guid]::NewGuid().ToString()
$env:PAWS_SQL_TEST_PASSWORD='Synthetic-'+[guid]::NewGuid().ToString()+'!Aa1'
Write-Output "::add-mask::$env:PAWS_SQL_TEST_PASSWORD"
$image='mcr.microsoft.com/mssql/server:2022-latest@sha256:cf8f0ab2ebe61feec2eed2629061a07d247f791c2a8ddda74a4ac9f06a291718'
$container=& docker run --name $instance --label paws.calendar-test=1 --label "paws.dvm.marker=$env:PAWS_DVM_BUSINESS_MARKER" -p 127.0.0.1:14340:1433 -e ACCEPT_EULA=Y -e "MSSQL_SA_PASSWORD=$env:PAWS_SQL_TEST_PASSWORD" -d $image
if($LASTEXITCODE -ne 0 -or $container -notmatch '^[0-9a-f]{64}$'){throw 'Could not create disposable SQL Server.'}
try {
 $metadata=(& docker inspect $container | ConvertFrom-Json)[0]
 $port=@($metadata.NetworkSettings.Ports.'1433/tcp')
 if($metadata.Name -ne "/$instance" -or $metadata.Config.Labels.'paws.dvm.marker' -ne $env:PAWS_DVM_BUSINESS_MARKER -or
    $metadata.Config.Labels.'paws.calendar-test' -ne '1' -or !$metadata.State.Running -or
    $port.Count -ne 1 -or $port[0].HostIp -ne '127.0.0.1' -or $port[0].HostPort -ne '14340'){
   throw 'Loopback disposable SQL identity mismatch.'
 }
 $ready=$false
 for($attempt=0;$attempt -lt 60;$attempt++){
   docker exec -e "SQLCMDPASSWORD=$env:PAWS_SQL_TEST_PASSWORD" $container /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -C -b -Q 'SELECT 1' 2>$null | Out-Null
   if($LASTEXITCODE -eq 0){$ready=$true;break}
   Start-Sleep -Seconds 2
 }
 if(!$ready){throw 'Disposable SQL did not start.'}
 $root=Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
 # The shared calendar helper rechecks the local Docker endpoint and test label.
 . (Join-Path $root 'tools/test-calendar-activity-sql.ps1') -ContainerName $instance -Through '041' -SkipAcceptance
 foreach($migration in @(
   '059_swap_approval_read','082_swap_queue_times','042_adfa_swap_preview','043_scheduling_tasks','045_calendar_away_classification',
   '046_calendar_commit_preflight','047_change_history','048_afc_form_upload','049_ccc_full_replacement',
   '050_afc_record_documents','051_record_document_history','052_master_source_refresh','053_ccc_master_slots',
   '054_trainee_source_evidence','055_trainee_empty_results','056_faculty_availability_read',
   '065_faculty_future_activation','064_afc_date_edit','066_sessional_and_doe_summary_source','067_faculty_teaching_doe_inputs',
   '068_afc_special_leave','072_faculty_availability_bulk_read','077_faculty_availability_sessional_coverage',
   '078_faculty_availability_professional_search','085_dvm_working_plan','086_dvm_editions','087_dvm_publication_preparation'
 )){
   Write-Output "DVM_BUSINESS_SCHEMA $migration"
   Invoke-TestSql (Get-Content -LiteralPath (Join-Path $root "database/azure-sql/$migration.sql") -Raw) 'VetMed-Ops'
 }
 Invoke-TestSql "CREATE TABLE dbo.DvmBusinessTest(Marker uniqueidentifier PRIMARY KEY); INSERT dbo.DvmBusinessTest VALUES('$env:PAWS_DVM_BUSINESS_MARKER');" 'VetMed-Ops'
 node --test (Join-Path $root 'server/test/dvm-working-business.integration.js')
 if($LASTEXITCODE -ne 0){throw 'Business schema acceptance failed.'}
} finally {
 $actual=& docker inspect -f '{{index .Config.Labels "paws.dvm.marker"}}' $container
 if($LASTEXITCODE -eq 0 -and $actual -eq $env:PAWS_DVM_BUSINESS_MARKER){
   docker rm -f $container | Out-Null
   if($LASTEXITCODE -ne 0){throw 'Disposable container cleanup failed.'}
   Write-Output 'DVM_BUSINESS_CONTAINER_REMOVED'
 } else {throw 'Refusing cleanup of an unidentified container.'}
}
