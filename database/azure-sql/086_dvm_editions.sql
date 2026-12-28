-- Additive, Owner-managed snapshots. Never grant direct table access.
SET XACT_ABORT ON;
BEGIN TRANSACTION;
CREATE TABLE paws.DvmEdition(
 AcademicYear nvarchar(7) NOT NULL, Edition int NOT NULL CHECK(Edition>0),
 SnapshotJson nvarchar(max) NOT NULL CHECK(ISJSON(SnapshotJson)=1),
 PRIMARY KEY(AcademicYear,Edition)
);
-- Only IDs minted here may be retired. Keep the audit marker and its
-- immutable edition after the temporary timetable projection is removed.
CREATE TABLE paws.DvmEditionProjection(
 SessionId uniqueidentifier PRIMARY KEY, AcademicYear nvarchar(7) NOT NULL,
 OriginEdition int NOT NULL, CreatedUtc datetime2 NOT NULL DEFAULT SYSUTCDATETIME(),
 RetiredUtc datetime2 NULL,
 FOREIGN KEY(AcademicYear,OriginEdition) REFERENCES paws.DvmEdition(AcademicYear,Edition)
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
 @State nvarchar(max)=NULL, @Snapshot nvarchar(max)=NULL,
 @OwnerUid nvarchar(128)=NULL, @SessionId uniqueidentifier=NULL,
 @Retiring nvarchar(max)=N'[]'
AS
BEGIN
 SET NOCOUNT ON;
 SET XACT_ABORT ON;
 EXEC paws_api.AssertDvmWorkingActor @FirebaseUid;
 IF @Action='list'
 BEGIN
  SELECT Seq seq,ActiveEdition edition,ActionName action,RecordedUtc recorded,
    JSON_VALUE(StateJson,'$.published') published, JSON_VALUE(StateJson,'$.name') name,
    JSON_VALUE(StateJson,'$.size') size
   FROM paws.DvmEditionEvent WHERE AcademicYear=@Year ORDER BY Seq DESC;
  RETURN;
 END;
 IF @Action='courses'
 BEGIN
  SELECT c.CourseId id,c.CourseCode courseCode,c.CourseName courseName,
    CASE WHEN COUNT(DISTINCT s.CurriculumYear)=1 THEN MAX(s.CurriculumYear) ELSE NULL END curriculumYear
  FROM paws.Course c
  LEFT JOIN paws.Session s ON s.CourseId=c.CourseId AND s.AcademicYear=@Year
   AND NOT EXISTS(SELECT 1 FROM paws.DvmEditionProjection p WHERE p.SessionId=s.SessionId)
  GROUP BY c.CourseId,c.CourseCode,c.CourseName;
  RETURN;
 END;
 IF @Action='managed'
 BEGIN
  SELECT SessionId id FROM paws.DvmEditionProjection WHERE AcademicYear=@Year AND RetiredUtc IS NULL;
  RETURN;
 END;
 IF @Action IN ('switch','create','retire','swaps') AND
    (@OwnerUid IS NULL OR @FirebaseUid IS NULL OR @OwnerUid COLLATE Latin1_General_100_BIN2 <> @FirebaseUid COLLATE Latin1_General_100_BIN2)
  THROW 58605,'Direct Owner required.',1;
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
  IF @Snapshot IS NULL OR ISJSON(@Snapshot)<>1 OR LEFT(@Snapshot,1)<>N'[' THROW 58606,'Affected IDs required.',1;
  IF @Retiring IS NULL OR ISJSON(@Retiring)<>1 OR LEFT(@Retiring,1)<>N'[' THROW 58606,'Retiring IDs required.',1;
  -- An existing session can survive a closed request. A retiring projection
  -- must keep its history, even if all of those requests have been closed.
  SELECT COUNT_BIG(CASE WHEN r.Status IN ('pending','changes_requested','applied') THEN 1 END) pending,
         COUNT_BIG(DISTINCT CASE WHEN t.value IS NOT NULL THEN s.SessionId END) historyBlocked
    FROM paws.SwapRequest r WITH(UPDLOCK,HOLDLOCK)
   JOIN paws.Session s WITH(HOLDLOCK) ON s.SessionId=r.SessionId
   JOIN OPENJSON(@Snapshot) j ON TRY_CONVERT(uniqueidentifier,j.value)=s.SessionId
   LEFT JOIN OPENJSON(@Retiring) t ON TRY_CONVERT(uniqueidentifier,t.value)=s.SessionId
   WHERE s.AcademicYear=@Year;
  RETURN;
 END;
 IF @Action='create'
 BEGIN
  IF @Seq<>@current OR @Snapshot IS NULL OR NOT EXISTS(
    SELECT 1 FROM paws.DvmEdition d CROSS APPLY OPENJSON(d.SnapshotJson) j
    WHERE d.AcademicYear=@Year AND d.Edition=@Edition
      AND JSON_QUERY(j.value,'$.session') COLLATE Latin1_General_100_BIN2=@Snapshot COLLATE Latin1_General_100_BIN2
      AND JSON_VALUE(@Snapshot,'$.academicYear')=@Year)
   THROW 58607,'Only a published new calendar session may be created.',1;
  DECLARE @created uniqueidentifier;
  EXEC paws_api.CreateCalendarSession @SessionJson=@Snapshot,@ActorFirebaseUid=@FirebaseUid,
    @SessionId=@created OUTPUT,@ReturnSession=0;
  INSERT paws.DvmEditionProjection(SessionId,AcademicYear,OriginEdition) VALUES(@created,@Year,@Edition);
  SELECT @created id;
  RETURN;
 END;
 IF @Action='retire'
 BEGIN
  IF @Seq<>@current OR @SessionId IS NULL OR NOT EXISTS(
      SELECT 1 FROM OPENJSON(@previous,'$.created') WITH(id uniqueidentifier '$.id') c WHERE c.id=@SessionId)
     OR EXISTS(SELECT 1 FROM paws.SwapRequest WITH(UPDLOCK,HOLDLOCK) WHERE SessionId=@SessionId)
     OR EXISTS(SELECT 1 FROM paws.SessionAssignment WITH(UPDLOCK,HOLDLOCK) WHERE SessionId=@SessionId)
   THROW 58608,'Only an empty active edition projection may be retired.',1;
  DELETE s FROM paws.Session s
   JOIN paws.DvmEditionProjection d WITH(UPDLOCK,HOLDLOCK) ON s.SessionId=d.SessionId AND d.AcademicYear=s.AcademicYear
   WHERE s.SessionId=@SessionId AND s.AcademicYear=@Year AND d.RetiredUtc IS NULL;
  IF @@ROWCOUNT<>1 THROW 58608,'Edition projection changed.',1;
  UPDATE paws.DvmEditionProjection SET RetiredUtc=SYSUTCDATETIME() WHERE SessionId=@SessionId;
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
