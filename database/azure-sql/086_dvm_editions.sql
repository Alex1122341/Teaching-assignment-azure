-- Additive, Owner-managed snapshots. Never grant direct table access.
SET XACT_ABORT ON;
BEGIN TRANSACTION;
CREATE TABLE paws.DvmEdition(
 AcademicYear nvarchar(7) NOT NULL, Edition int NOT NULL CHECK(Edition>0),
 SnapshotJson nvarchar(max) NOT NULL CHECK(ISJSON(SnapshotJson)=1),
 PRIMARY KEY(AcademicYear,Edition)
);
CREATE TABLE paws.DvmEditionEvent(
 AcademicYear nvarchar(7) NOT NULL, Seq int NOT NULL, ActiveEdition int NOT NULL,
 ActionName varchar(10) NOT NULL, Actor nvarchar(128) NOT NULL, CommandId uniqueidentifier NOT NULL,
 Intent char(64) NOT NULL, StateJson nvarchar(max) NOT NULL CHECK(ISJSON(StateJson)=1),
 RecordedUtc datetime2 NOT NULL DEFAULT SYSUTCDATETIME(),
 PRIMARY KEY(AcademicYear,Seq), UNIQUE(Actor,CommandId)
);
GO
CREATE PROCEDURE paws_api.DvmEditionCommand
 @FirebaseUid nvarchar(128), @Year nvarchar(7), @Action varchar(10),
 @Edition int=0, @Seq int=0, @CommandId uniqueidentifier=NULL, @Intent char(64)=NULL,
 @State nvarchar(max)=NULL, @Snapshot nvarchar(max)=NULL
AS
BEGIN
 SET NOCOUNT ON;
 SET XACT_ABORT ON;
 EXEC paws_api.AssertDvmWorkingActor @FirebaseUid;
 IF @Action='list'
 BEGIN
  SELECT Seq seq,ActiveEdition edition,ActionName action,RecordedUtc recorded,
    JSON_VALUE(StateJson,'$.published') published
   FROM paws.DvmEditionEvent WHERE AcademicYear=@Year ORDER BY Seq DESC;
  RETURN;
 END;
 IF @@TRANCOUNT=0 THROW 58600,'Transaction required',1;
 DECLARE @current int=0,@previous nvarchar(max);
 SELECT TOP(1) @current=Seq,@previous=StateJson FROM paws.DvmEditionEvent WITH(UPDLOCK,HOLDLOCK)
 WHERE AcademicYear=@Year ORDER BY Seq DESC;
 IF @Action='lock'
 BEGIN
  SELECT @current seq,@previous previousState,
   (SELECT SnapshotJson FROM paws.DvmEdition WHERE AcademicYear=@Year AND Edition=@Edition) snapshotJson;
  RETURN;
 END;
 IF @Action='receipt'
 BEGIN
  SELECT Intent intent,Seq seq,ActiveEdition active FROM paws.DvmEditionEvent WITH(UPDLOCK,HOLDLOCK)
   WHERE Actor=@FirebaseUid AND CommandId=@CommandId;
  RETURN;
 END;
 IF @Action='swaps'
 BEGIN
  SELECT COUNT_BIG(*) pending FROM paws.SwapRequest r WITH(UPDLOCK,HOLDLOCK)
   JOIN paws.Session s WITH(HOLDLOCK) ON s.SessionId=r.SessionId
   WHERE s.AcademicYear=@Year AND r.Status='pending';
  RETURN;
 END;
 IF @current<>@Seq OR @Action NOT IN ('publish','switch') OR @CommandId IS NULL OR @Intent IS NULL
  THROW 58601,'Invalid version command',1;
 IF @Action='publish'
 BEGIN
  IF @Edition<>COALESCE(CONVERT(int,JSON_VALUE(@previous,'$.active')),0) THROW 58602,'Publish cannot activate',1;
  INSERT paws.DvmEdition VALUES(@Year,@current+1,@Snapshot);
 END
 ELSE IF @Edition<>0 AND NOT EXISTS(SELECT 1 FROM paws.DvmEdition WHERE AcademicYear=@Year AND Edition=@Edition)
  THROW 58603,'Unknown edition',1;
 INSERT paws.DvmEditionEvent(AcademicYear,Seq,ActiveEdition,ActionName,Actor,CommandId,Intent,StateJson)
 VALUES(@Year,@current+1,@Edition,@Action,@FirebaseUid,@CommandId,@Intent,@State);
END;
GO
GRANT EXECUTE ON OBJECT::paws_api.DvmEditionCommand TO paws_runtime_dvm_working;
COMMIT;
