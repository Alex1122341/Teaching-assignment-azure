:ON ERROR EXIT
/* 082 synthetic acceptance. Runs only in the labeled disposable container prepared by
   tools/test-swap-queue-times-sql.ps1, after 059 and 082. Synthetic people only. */
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'VetMed-Ops' OR OBJECT_ID(N'dbo.PawsDisposableSwap082',N'U') IS NULL
 OR OBJECT_DEFINITION(OBJECT_ID(N'paws_api.GetSessionSwapQueue')) NOT LIKE N'%PAWS_SWAP_QUEUE_TIMES_082%'
 THROW 53082,'082 synthetic acceptance requires its prepared disposable target.',1;
BEGIN TRANSACTION;
DECLARE @Source uniqueidentifier=NEWID(),@Faculty uniqueidentifier=NEWID(),@Session uniqueidentifier=NEWID(),@Assignment uniqueidentifier=NEWID(),@Request uniqueidentifier=NEWID(),
 @Hash varchar(64),@Snapshot nvarchar(max),@Reply nvarchar(max),@Row nvarchar(max);
INSERT staging.ImportBatch(ImportBatchId,StartedAtUtc,Status,SourceManifestSha256,ImporterVersion,ValidationSummaryJson) VALUES(@Source,SYSUTCDATETIME(),N'synthetic',REPLICATE('B',64),N'swap-queue082',N'{}');
INSERT paws.Faculty(FacultyId,RecordType,DisplayName,PreferredFirstName,PreferredLastName,Active,SourceImportBatchId) VALUES(@Faculty,N'faculty',N'Robin Synthetic',N'Robin',N'Synthetic',1,@Source);
INSERT paws.UserProfile(FirebaseUid,Email,DisplayName,BaseRole,FacultyId,Active,MustChangePassword) VALUES
 (N'queue082-self',N'self082@example.test',N'Robin Synthetic',N'faculty',@Faculty,1,0),
 (N'queue082-other',N'other082@example.test',N'Synthetic Other',N'faculty',NULL,1,0);
INSERT paws.Session(SessionId,AcademicYear,CourseCode,Topic,SessionType,SessionDate,StartTime,EndTime,SourceImportBatchId) VALUES(@Session,N'2026-27',N'QUEUE082',N'Original topic',N'LEC','2026-11-05','09:00','10:50',@Source);
INSERT paws.SessionAssignment(SessionAssignmentId,SessionId,FacultyId,SourceFacultyName,FacultyResolutionStatus,TeachingRole,DoeCredit,SourceImportBatchId,SourceRow) VALUES(@Assignment,@Session,@Faculty,N'Robin Synthetic',N'resolved',N'Lecturer',0.5,@Source,1);
SET @Snapshot=paws_api.SessionSwapSnapshot(@Session);SET @Hash=CONVERT(varchar(64),HASHBYTES('SHA2_256',CONVERT(varbinary(max),@Snapshot)),2);
INSERT paws.SwapRequest(RequestId,SessionId,AssignmentId,CreatorUid,CreatorRole,Revision,Status,NextStage,SnapshotJson,SnapshotToken,ChangesJson,TargetFacultyId,NotifyReplacement,Note,NeedsAdc,NeedsLab,NeedsVisc)
VALUES(@Request,@Session,@Assignment,N'queue082-self',N'faculty',1,N'pending',N'adc',@Snapshot,@Hash,N'{"startTime":"13:00","endTime":"14:50"}',NULL,0,N'Synthetic note',1,0,0);
-- The live session changes after the request; the queue must keep the original times.
UPDATE paws.Session SET StartTime='15:00',EndTime='16:00' WHERE SessionId=@Session;
DECLARE @Result TABLE(responseJson nvarchar(max));
INSERT @Result EXEC paws_api.GetSessionSwapQueue N'queue082-self';SELECT @Reply=responseJson FROM @Result;
SELECT @Row=value FROM OPENJSON(@Reply,'$.requests') WHERE JSON_VALUE(value,'$.requestId')=CONVERT(nvarchar(36),@Request);
IF @Row IS NULL OR COALESCE(LEFT(JSON_VALUE(@Row,'$.startTime'),5),N'')<>N'09:00'
 OR COALESCE(LEFT(JSON_VALUE(@Row,'$.endTime'),5),N'')<>N'10:50'
 THROW 53082,'082 queue did not return the original snapshot start/end time.',1;
PRINT 'SWAP_QUEUE_082_ORIGINAL_TIMES';
-- Exactly the 059 fields plus startTime and endTime; nothing else is exposed.
IF EXISTS(SELECT [key] FROM OPENJSON(@Row) EXCEPT SELECT k FROM (VALUES(N'requestId'),(N'sessionId'),(N'courseCode'),(N'date'),(N'academicYear'),(N'topic'),(N'startTime'),(N'endTime'),(N'revision'),(N'status'),(N'nextStage'),(N'changes'),(N'notifyReplacement'),(N'note'),(N'createdAtUtc'),(N'updatedAtUtc'),(N'requester'),(N'isMine'),(N'canDecide'),(N'requiresOverride')) v(k))
 OR (SELECT COUNT(*) FROM OPENJSON(@Row))<>20
 OR @Reply LIKE N'%example.test%' OR @Reply LIKE N'%"SnapshotJson"%' OR @Reply LIKE N'%"DoeCredit"%'
 THROW 53082,'082 changed the queue projection beyond the two time fields.',1;
PRINT 'SWAP_QUEUE_082_PROJECTION_EXACT';
-- Scope is unchanged: an unrelated Faculty account still sees nothing.
DELETE @Result;INSERT @Result EXEC paws_api.GetSessionSwapQueue N'queue082-other';SELECT @Reply=responseJson FROM @Result;
IF EXISTS(SELECT 1 FROM OPENJSON(@Reply,'$.requests') WITH(requestId uniqueidentifier) WHERE requestId=@Request)
 THROW 53082,'082 leaked a queue row to an unrelated account.',1;
PRINT 'SWAP_QUEUE_082_SCOPE_UNCHANGED';
ROLLBACK;
PRINT 'SWAP_QUEUE_082_ACCEPTANCE_OK';
