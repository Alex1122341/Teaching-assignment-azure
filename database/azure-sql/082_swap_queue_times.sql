/* 082 Swap Requests queue times (PAWS_SWAP_QUEUE_TIMES_082).
   Faculty UX PR 2 (S08–S10): the Swap Requests list shows each request's session
   start and end time from the ORIGINAL snapshot taken when the request was made,
   never the live session. GetSessionSwapQueue gains two read-only fields,
   startTime and endTime, read from SwapRequest.SnapshotJson.
   Everything else in the 059 procedure is byte-identical: row scope, ordering,
   canDecide/requiresOverride, notifications. No table, column, data or permission
   change. Rollback: rollback_082_swap_queue_times.sql restores the exact 059 body. */
:ON ERROR EXIT
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'VetMed-Ops' THROW 53082,'082 requires VetMed-Ops.',1;
IF OBJECT_ID(N'paws_api.GetSessionSwapQueue',N'P') IS NULL OR OBJECT_ID(N'paws.SwapRequest',N'U') IS NULL THROW 53082,'082 requires the accepted SWAP foundation and 059.',1;
-- Exact known definitions only: 059 (before) or 082 (after). Any other version is refused.
IF NOT EXISTS(SELECT 1 FROM sys.procedures p JOIN sys.sql_modules m ON m.object_id=p.object_id
 WHERE p.schema_id=SCHEMA_ID(N'paws_api') AND p.name=N'GetSessionSwapQueue' AND CHARINDEX(N'PROCEDURE',m.definition)>0
   AND CONVERT(varchar(64),HASHBYTES('SHA2_256',CONVERT(varbinary(max),TRIM(CHAR(9)+CHAR(10)+CHAR(13)+CHAR(32) FROM STUFF(REPLACE(m.definition,CHAR(13)+CHAR(10),CHAR(10)),1,CHARINDEX(N'PROCEDURE',m.definition)-1,N'CREATE ')))),2) IN('4973E39E9FFF274E5C7B454EF1AD9C646996C80F0010078CF137C38395281F03','32E70AF52BBB2CED8C0AB6D06231AD97BC0AA665047D506803DE9784844C905A'))
 THROW 53082,'082 refuses an unknown GetSessionSwapQueue definition (expected 059 or 082).',1;
BEGIN TRANSACTION;
GO
CREATE OR ALTER PROCEDURE paws_api.GetSessionSwapQueue @ActorFirebaseUid nvarchar(128) AS
BEGIN
 -- PAWS_SWAP_APPROVAL_READ_059: scope remains in SQL, never a browser role claim.
 -- PAWS_SWAP_QUEUE_TIMES_082: adds the original snapshot start/end time to each row; scope and capabilities unchanged.
 SET NOCOUNT ON;
 IF NOT EXISTS(SELECT 1 FROM paws.UserProfile WHERE FirebaseUid=@ActorFirebaseUid AND Active=1 AND MustChangePassword=0) THROW 53003,'Active SQL profile required.',1;
 SELECT (SELECT JSON_QUERY((SELECT r.RequestId requestId,r.SessionId sessionId,JSON_VALUE(r.SnapshotJson,'$.CourseCode') courseCode,JSON_VALUE(r.SnapshotJson,'$.SessionDate') date,JSON_VALUE(r.SnapshotJson,'$.AcademicYear') academicYear,JSON_VALUE(r.SnapshotJson,'$.Topic') topic,JSON_VALUE(r.SnapshotJson,'$.StartTime') startTime,JSON_VALUE(r.SnapshotJson,'$.EndTime') endTime,r.Revision revision,r.Status status,r.NextStage nextStage,JSON_QUERY(r.ChangesJson) changes,r.NotifyReplacement notifyReplacement,r.Note note,r.CreatedAtUtc createdAtUtc,r.UpdatedAtUtc updatedAtUtc,
 JSON_QUERY((SELECT u.DisplayName displayName,f.PreferredFirstName firstName,f.PreferredLastName lastName FOR JSON PATH,WITHOUT_ARRAY_WRAPPER,INCLUDE_NULL_VALUES)) requester,CAST(IIF(r.CreatorUid=@ActorFirebaseUid,1,0) AS bit) isMine,
 CAST(IIF(r.Status=N'pending' AND ((r.NextStage<>N'target' AND (paws_api.CanActOnSessionSwap(r.SessionId,@ActorFirebaseUid,r.NextStage)=1 OR paws_api.CanActOnSessionSwap(r.SessionId,@ActorFirebaseUid,N'override')=1)) OR (r.NextStage=N'target' AND EXISTS(SELECT 1 FROM paws.SwapNotification n JOIN paws.UserProfile targetUser ON targetUser.FirebaseUid=n.TargetUid AND targetUser.FacultyId=r.TargetFacultyId AND targetUser.Active=1 AND targetUser.MustChangePassword=0 WHERE n.RequestId=r.RequestId AND n.Revision=r.Revision AND n.TargetUid=@ActorFirebaseUid AND n.Status=N'pending'))),1,0) AS bit) canDecide,
 CAST(IIF(r.Status=N'pending' AND r.NextStage<>N'target' AND paws_api.CanActOnSessionSwap(r.SessionId,@ActorFirebaseUid,r.NextStage)=0 AND paws_api.CanActOnSessionSwap(r.SessionId,@ActorFirebaseUid,N'override')=1,1,0) AS bit) requiresOverride
 FROM paws.SwapRequest r LEFT JOIN paws.UserProfile u ON u.FirebaseUid=r.CreatorUid LEFT JOIN paws.Faculty f ON f.FacultyId=u.FacultyId
 WHERE r.CreatorUid=@ActorFirebaseUid OR paws_api.CanActOnSessionSwap(r.SessionId,@ActorFirebaseUid,N'adfa')=1 OR paws_api.CanActOnSessionSwap(r.SessionId,@ActorFirebaseUid,N'visc')=1 OR paws_api.CanActOnSessionSwap(r.SessionId,@ActorFirebaseUid,N'adc')=1 OR paws_api.CanActOnSessionSwap(r.SessionId,@ActorFirebaseUid,N'lab')=1 OR EXISTS(SELECT 1 FROM paws.SwapNotification n WHERE n.RequestId=r.RequestId AND n.Revision=r.Revision AND n.TargetUid=@ActorFirebaseUid)
 ORDER BY r.UpdatedAtUtc DESC,r.RequestId FOR JSON PATH,INCLUDE_NULL_VALUES)) requests,
 JSON_QUERY((SELECT n.RequestId requestId,n.Revision revision,n.Status status FROM paws.SwapNotification n JOIN paws.SwapRequest r ON r.RequestId=n.RequestId AND r.Revision=n.Revision WHERE n.TargetUid=@ActorFirebaseUid AND n.Status=N'pending' AND r.Status=N'pending' FOR JSON PATH)) notifications FOR JSON PATH,WITHOUT_ARRAY_WRAPPER) responseJson;
END;
GO
COMMIT;
GO
