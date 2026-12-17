-- Membership is descriptive only. Never use it to grant teaching or approval rights.
SET XACT_ABORT ON;
BEGIN TRANSACTION;
CREATE TABLE paws.ViscFacultyTag (
 ResponsibilityId nvarchar(64) NOT NULL REFERENCES paws.TeachingResponsibility(ResponsibilityId),
 FacultyId uniqueidentifier NOT NULL REFERENCES paws.Faculty(FacultyId),
 Active bit NOT NULL,
 ChangedAtUtc datetime2(7) NOT NULL DEFAULT SYSUTCDATETIME(),
 ChangedBy uniqueidentifier NULL REFERENCES paws.Faculty(FacultyId),
 ChangedByLogin sysname NOT NULL DEFAULT ORIGINAL_LOGIN(),
 Version rowversion,
 PRIMARY KEY (ResponsibilityId,FacultyId)
);
GO
CREATE PROCEDURE paws_api.SetViscFacultyTag
 @FirebaseUid nvarchar(128), @AcademicYear nvarchar(32),
 @ResponsibilityId nvarchar(64), @FacultyId uniqueidentifier,
 @Active bit, @ExpectedVersion binary(8)
AS
BEGIN
 SET NOCOUNT ON;
 SET XACT_ABORT ON;
 DECLARE @today date=CONVERT(date,SYSUTCDATETIME() AT TIME ZONE 'UTC' AT TIME ZONE 'Mountain Standard Time');
 DECLARE @actor uniqueidentifier, @current binary(8);
 BEGIN TRANSACTION;
 SELECT @actor=facultyId FROM paws_api.EffectiveTeachingAssignments(@FirebaseUid,@AcademicYear,@today)
 WHERE responsibilityId=@ResponsibilityId AND kind=N'visc' AND active=1;
 IF @actor IS NULL OR @Active IS NULL THROW 51001,'Invalid VISC scope',1;
 IF @Active=1 AND NOT EXISTS(SELECT 1 FROM paws.Faculty WITH(HOLDLOCK) WHERE FacultyId=@FacultyId AND Active=1)
  THROW 51002,'Invalid member',1;
 SELECT @current=Version FROM paws.ViscFacultyTag WITH(UPDLOCK,HOLDLOCK)
 WHERE ResponsibilityId=@ResponsibilityId AND FacultyId=@FacultyId;
 IF @current IS NULL AND @ExpectedVersion IS NULL AND @Active=1
  INSERT paws.ViscFacultyTag(ResponsibilityId,FacultyId,Active,ChangedBy)
  VALUES(@ResponsibilityId,@FacultyId,1,@actor);
 ELSE IF @current=@ExpectedVersion
  UPDATE paws.ViscFacultyTag SET Active=@Active,ChangedBy=@actor,ChangedByLogin=ORIGINAL_LOGIN(),ChangedAtUtc=SYSUTCDATETIME()
  WHERE ResponsibilityId=@ResponsibilityId AND FacultyId=@FacultyId;
 ELSE THROW 51003,'Refresh membership',1;
 COMMIT;
END;
GO
GO
CREATE PROCEDURE paws_api.ListViscFacultyTags
 @FirebaseUid nvarchar(128), @AcademicYear nvarchar(32)
AS
BEGIN
 SET NOCOUNT ON;
 DECLARE @today date=CONVERT(date,SYSUTCDATETIME() AT TIME ZONE 'UTC' AT TIME ZONE 'Mountain Standard Time');
 SELECT DISTINCT r.ResponsibilityId tag,r.Label label,CONVERT(varchar(36),f.FacultyId) facultyId,
 f.PreferredFirstName firstName,f.PreferredLastName lastName,f.DisplayName displayName,
 t.Active member,CONVERT(varchar(16),t.Version,2) version
 FROM paws_api.EffectiveTeachingAssignments(@FirebaseUid,@AcademicYear,@today) a
 JOIN paws.TeachingResponsibility r ON r.ResponsibilityId=a.responsibilityId
 CROSS JOIN paws.Faculty f
 LEFT JOIN paws.ViscFacultyTag t ON t.ResponsibilityId=r.ResponsibilityId AND t.FacultyId=f.FacultyId
 WHERE a.kind=N'visc' AND a.active=1 AND (f.Active=1 OR t.Active=1)
 ORDER BY label,lastName,firstName,facultyId;
END;
GO
GRANT EXECUTE ON OBJECT::paws_api.ListViscFacultyTags TO paws_runtime_account_access;
GRANT EXECUTE ON OBJECT::paws_api.SetViscFacultyTag TO paws_runtime_account_access;
COMMIT;
