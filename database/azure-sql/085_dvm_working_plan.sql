-- PAWS-local working calendar only; no Original PAWS or upstream mutation.
SET XACT_ABORT ON;
BEGIN TRANSACTION;
CREATE TABLE paws.DvmWorkingPlan (
 AcademicYear nvarchar(7) NOT NULL, Course nvarchar(128) NOT NULL, Revision int NOT NULL CHECK(Revision>0),
 StateJson nvarchar(max) NOT NULL CHECK(ISJSON(StateJson)=1),
 UpdatedBy nvarchar(128) NOT NULL, UpdatedAtUtc datetime2(7) NOT NULL DEFAULT SYSUTCDATETIME(),
 CONSTRAINT PK_DvmWorkingPlan PRIMARY KEY(AcademicYear,Course)
);
CREATE TABLE paws.DvmWorkingReceipt (
 FirebaseUid nvarchar(128) NOT NULL, CommandId nvarchar(128) NOT NULL, IntentHash char(64) NOT NULL,
 AcademicYear nvarchar(7) NOT NULL, Course nvarchar(128) NOT NULL, Revision int NOT NULL,
 ResultJson nvarchar(max) NOT NULL CHECK(ISJSON(ResultJson)=1), CreatedAtUtc datetime2(7) NOT NULL DEFAULT SYSUTCDATETIME(),
 CONSTRAINT PK_DvmWorkingReceipt PRIMARY KEY(FirebaseUid,CommandId),
 CONSTRAINT FK_DvmWorkingReceipt_Plan FOREIGN KEY(AcademicYear,Course) REFERENCES paws.DvmWorkingPlan(AcademicYear,Course)
);
CREATE ROLE paws_runtime_dvm_working AUTHORIZATION dbo;
GO
CREATE PROCEDURE paws_api.AssertDvmWorkingActor @FirebaseUid nvarchar(128)
AS
BEGIN
 SET NOCOUNT ON;
 IF NOT EXISTS(SELECT 1 FROM paws.UserProfile WITH(HOLDLOCK) WHERE FirebaseUid=@FirebaseUid AND Active=1 AND MustChangePassword=0 AND LOWER(BaseRole) IN(N'owner',N'adfa_general'))
  THROW 58501,'DVM working actor not authorized.',1;
END;
GO
CREATE PROCEDURE paws_api.ListDvmWorkingPlans @FirebaseUid nvarchar(128),@AcademicYear nvarchar(7)
AS
BEGIN
 SET NOCOUNT ON;
 EXEC paws_api.AssertDvmWorkingActor @FirebaseUid;
 SELECT StateJson stateJson FROM paws.DvmWorkingPlan WHERE AcademicYear=@AcademicYear ORDER BY Course;
END;
GO
CREATE PROCEDURE paws_api.LockDvmWorkingReceipt @FirebaseUid nvarchar(128),@CommandId nvarchar(128)
AS
BEGIN
 SET NOCOUNT ON;
 IF @@TRANCOUNT=0 THROW 58502,'Working transaction required.',1;
 EXEC paws_api.AssertDvmWorkingActor @FirebaseUid;
 SELECT IntentHash intent,ResultJson resultJson FROM paws.DvmWorkingReceipt WITH(UPDLOCK,HOLDLOCK) WHERE FirebaseUid=@FirebaseUid AND CommandId=@CommandId;
END;
GO
CREATE PROCEDURE paws_api.LockDvmWorkingPlan @FirebaseUid nvarchar(128),@AcademicYear nvarchar(7),@Course nvarchar(128)
AS
BEGIN
 SET NOCOUNT ON;
 IF @@TRANCOUNT=0 THROW 58502,'Working transaction required.',1;
 EXEC paws_api.AssertDvmWorkingActor @FirebaseUid;
 SELECT StateJson stateJson FROM paws.DvmWorkingPlan WITH(UPDLOCK,HOLDLOCK) WHERE AcademicYear=@AcademicYear AND Course=@Course;
END;
GO
CREATE PROCEDURE paws_api.SaveDvmWorkingPlan
 @FirebaseUid nvarchar(128),@AcademicYear nvarchar(7),@Course nvarchar(128),@ExpectedRevision int,
 @CommandId nvarchar(128),@IntentHash char(64),@StateJson nvarchar(max),@ResultJson nvarchar(max)
AS
BEGIN
 SET NOCOUNT ON; SET XACT_ABORT ON;
 IF @@TRANCOUNT=0 THROW 58502,'Working transaction required.',1;
 EXEC paws_api.AssertDvmWorkingActor @FirebaseUid;
 IF @ExpectedRevision IS NULL OR @ExpectedRevision<0 OR @ExpectedRevision>=2147483647 OR @IntentHash IS NULL OR @CommandId IS NULL OR @AcademicYear IS NULL OR @Course IS NULL
  THROW 58503,'Invalid working plan metadata.',1;
 IF ISJSON(@StateJson)<>1 OR ISJSON(@ResultJson)<>1 OR @StateJson IS NULL OR @ResultJson IS NULL OR @StateJson<>@ResultJson
  THROW 58503,'Invalid working plan JSON.',1;
 IF COALESCE(JSON_VALUE(@StateJson,'$.year'),N'')<>@AcademicYear OR COALESCE(JSON_VALUE(@StateJson,'$.course'),N'')<>@Course OR COALESCE(TRY_CONVERT(int,JSON_VALUE(@StateJson,'$.revision')),-1)<>@ExpectedRevision+1 OR JSON_QUERY(@StateJson,'$.tasks') IS NULL
  THROW 58503,'Working plan metadata mismatch.',1;
 IF EXISTS(SELECT 1 FROM paws.DvmWorkingReceipt WITH(UPDLOCK,HOLDLOCK) WHERE FirebaseUid=@FirebaseUid AND CommandId=@CommandId)
  THROW 58504,'Working command already committed.',1;
 DECLARE @Current int;
 SELECT @Current=Revision FROM paws.DvmWorkingPlan WITH(UPDLOCK,HOLDLOCK) WHERE AcademicYear=@AcademicYear AND Course=@Course;
 IF COALESCE(@Current,0)<>@ExpectedRevision THROW 58505,'Working plan changed.',1;
 IF @Current IS NULL
  INSERT paws.DvmWorkingPlan(AcademicYear,Course,Revision,StateJson,UpdatedBy) VALUES(@AcademicYear,@Course,@ExpectedRevision+1,@StateJson,@FirebaseUid);
 ELSE
  UPDATE paws.DvmWorkingPlan SET Revision=@ExpectedRevision+1,StateJson=@StateJson,UpdatedBy=@FirebaseUid,UpdatedAtUtc=SYSUTCDATETIME() WHERE AcademicYear=@AcademicYear AND Course=@Course;
 INSERT paws.DvmWorkingReceipt(FirebaseUid,CommandId,IntentHash,AcademicYear,Course,Revision,ResultJson)
 VALUES(@FirebaseUid,@CommandId,@IntentHash,@AcademicYear,@Course,@ExpectedRevision+1,@ResultJson);
END;
GO
CREATE PROCEDURE paws_api.ListDvmWorkingCourses @FirebaseUid nvarchar(128),@Full nvarchar(32),@Short nvarchar(32),@Prefixed nvarchar(32)
AS
BEGIN
 SET NOCOUNT ON;
 EXEC paws_api.AssertDvmWorkingActor @FirebaseUid;
 SELECT CourseId id FROM paws.Course WHERE UPPER(CourseCode) IN (@Full,@Short,@Prefixed);
END;
GO
CREATE PROCEDURE paws_api.GetDvmWorkingCourse @FirebaseUid nvarchar(128),@AcademicYear nvarchar(7),@CourseId uniqueidentifier
AS
BEGIN
 SET NOCOUNT ON;
 EXEC paws_api.AssertDvmWorkingActor @FirebaseUid;
 SELECT c.CourseId id,c.CourseCode courseCode,c.CourseName courseName,
 (SELECT CASE WHEN COUNT(DISTINCT s.CurriculumYear)=1 THEN MAX(s.CurriculumYear) ELSE NULL END
 FROM paws.Session s WHERE s.CourseId=c.CourseId AND s.AcademicYear=@AcademicYear) curriculumYear
 FROM paws.Course c WHERE c.CourseId=@CourseId;
END;
GO
GRANT EXECUTE ON OBJECT::paws_api.ListDvmWorkingCourses TO paws_runtime_dvm_working;
GRANT EXECUTE ON OBJECT::paws_api.GetDvmWorkingCourse TO paws_runtime_dvm_working;
GRANT EXECUTE ON OBJECT::paws_api.ListDvmWorkingPlans TO paws_runtime_dvm_working;
GRANT EXECUTE ON OBJECT::paws_api.LockDvmWorkingPlan TO paws_runtime_dvm_working;
GRANT EXECUTE ON OBJECT::paws_api.LockDvmWorkingReceipt TO paws_runtime_dvm_working;
GRANT EXECUTE ON OBJECT::paws_api.SaveDvmWorkingPlan TO paws_runtime_dvm_working;
COMMIT;
