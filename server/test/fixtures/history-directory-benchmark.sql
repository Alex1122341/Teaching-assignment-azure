-- Disposable CI sample, comparing identical events and deterministic IDs.
:ON ERROR EXIT
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'VetMed-Ops' OR USER_ID(N'paws-calendar-test-runtime') IS NULL
 THROW 57502,'Synthetic history fixture prerequisite missing.',1;
BEGIN TRANSACTION;
DECLARE @batch uniqueidentifier=NEWID();
INSERT staging.ImportBatch(ImportBatchId,StartedAtUtc,Status,SourceManifestSha256,ImporterVersion,ValidationSummaryJson)
 VALUES(@batch,SYSUTCDATETIME(),N'completed',REPLICATE('A',64),N'history-075-synthetic',N'{}');
CREATE TABLE #fixture (n int PRIMARY KEY,faculty uniqueidentifier NOT NULL,candidate uniqueidentifier NOT NULL,eventId uniqueidentifier NOT NULL);
WITH seq AS(SELECT 1 n UNION ALL SELECT n+1 FROM seq WHERE n<512)
INSERT #fixture SELECT n,
 CONVERT(uniqueidentifier,CONCAT('a7500000-0000-4000-8000-',RIGHT('000000000000'+CONVERT(varchar(12),1+(n-1)%64),12))),
 CONVERT(uniqueidentifier,CONCAT('b7500000-0000-4000-8000-',RIGHT('000000000000'+CONVERT(varchar(12),1+(n-1)%64),12))),
 CONVERT(uniqueidentifier,CONCAT('c7500000-0000-4000-8000-',RIGHT('000000000000'+CONVERT(varchar(12),n),12)))
 FROM seq OPTION(MAXRECURSION 512);
INSERT paws.Faculty(FacultyId,RecordType,DisplayName,Active,SourceImportBatchId)
 SELECT DISTINCT faculty,N'faculty',N'Sample Faculty',1,@batch FROM #fixture;
INSERT paws.SwapCandidate(FacultyId,CandidateKey) SELECT DISTINCT faculty,candidate FROM #fixture;
INSERT paws.UserProfile(FirebaseUid,Email,DisplayName,BaseRole,Active,MustChangePassword)
 VALUES(N'history-075-fixture',N'history075@example.test',N'Sample',N'owner',1,0);
INSERT paws.AuditEvent(AuditEventId,EventType,EntityType,EntityId,OccurredAtUtc,AfterJson)
 SELECT f.eventId,N'afc_record_created',N'afc_record',CONVERT(nvarchar(36),eventId),'2030-05-06T12:00:00',
 (SELECT f.faculty facultyId,N'Fixture' purpose FOR JSON PATH,WITHOUT_ARRAY_WRAPPER) FROM #fixture f;
DECLARE @Rows table(source nvarchar(16),eventId nvarchar(80),eventType nvarchar(128),entityType nvarchar(128),entityId nvarchar(256),occurredAtUtc datetime2(7),beforeJson nvarchar(max),afterJson nvarchar(max),metadataJson nvarchar(max),contextJson nvarchar(max),actorName nvarchar(260),academicYear nvarchar(32),facultyId uniqueidentifier,directoryFacultyJson nvarchar(max));
DECLARE @step int=0,@start datetime2(7),@digest varchar(64),@summary nvarchar(max);
DECLARE @timing table(ms int);
WHILE @step<7
BEGIN
 DELETE @Rows;
 SET @start=SYSUTCDATETIME();
 INSERT @Rows EXEC paws_api.ListChangeHistoryEvents N'history-075-fixture',N'dashboard','2030-05-06','2030-05-07';
 INSERT @timing VALUES(DATEDIFF(millisecond,@start,SYSUTCDATETIME()));
 SET @step+=1;
END;
IF (SELECT COUNT(*) FROM @Rows)<>512 OR EXISTS(SELECT 1 FROM @Rows r JOIN #fixture f ON f.eventId=TRY_CONVERT(uniqueidentifier,r.eventId)
 WHERE ISNULL(TRY_CONVERT(uniqueidentifier,JSON_VALUE(r.directoryFacultyJson,'$[0].facultyKey')),'00000000-0000-0000-0000-000000000000')<>f.candidate
 OR JSON_VALUE(r.directoryFacultyJson,'$[1].facultyKey') IS NOT NULL) THROW 57503,'Historical directory keys differ.',1;
SET @summary=(SELECT * FROM @Rows ORDER BY eventId FOR JSON PATH,INCLUDE_NULL_VALUES);
SET @digest=CONVERT(varchar(64),HASHBYTES('SHA2_256',@summary),2);
PRINT CONCAT('HISTORY_RESULT 512 ',@digest);
DECLARE @p50 float,@p95 float;
SELECT TOP(1) @p50=PERCENTILE_CONT(.5) WITHIN GROUP(ORDER BY ms) OVER(),@p95=PERCENTILE_CONT(.95) WITHIN GROUP(ORDER BY ms) OVER() FROM @timing;
PRINT CONCAT('HISTORY_MS samples=7 p50=',@p50,' p95=',@p95);
ROLLBACK;
