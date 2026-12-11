:ON ERROR EXIT
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'VetMed-Ops' THROW 57900, 'Migration 079 must target the PAWS database.', 1;
IF OBJECT_ID(N'paws.TeachingAssignmentPublicationState',N'U') IS NULL OR OBJECT_ID(N'paws.TeachingAssignmentPublicationRelease',N'U') IS NULL
 OR OBJECT_ID(N'paws.TeachingAssignmentPublishedSession',N'U') IS NULL OR OBJECT_ID(N'paws.TeachingAssignmentPublishedInstructor',N'U') IS NULL
 OR COL_LENGTH(N'paws.UserProfile',N'AccessVersion') IS NULL
 THROW 57900,'Publication and account access prerequisites required.',1;
IF OBJECT_ID(N'paws.PublishedTimetableDirectorySnapshot') IS NOT NULL
 OR OBJECT_ID(N'paws_api.ListPublishedOfficeYears') IS NOT NULL OR OBJECT_ID(N'paws_api.GetPublishedOfficeTimetable') IS NOT NULL
 OR DATABASE_PRINCIPAL_ID(N'paws_runtime_published_office_read') IS NOT NULL
 THROW 57900,'Existing Published Office objects require explicit reconciliation.',1;
BEGIN TRANSACTION;
-- This table is populated only by a separately approved publication receipt.
-- No backfill from RoleAssignment, Faculty, working timetable or legacy accounts.
CREATE TABLE paws.PublishedTimetableDirectorySnapshot(
 ReleaseId uniqueidentifier NOT NULL CONSTRAINT PK_PublishedTimetableDirectorySnapshot PRIMARY KEY,
 SourceReceiptSha256 char(64) COLLATE Latin1_General_100_BIN2 NOT NULL,
 RecordedAtUtc datetime2(3) NOT NULL CONSTRAINT DF_PublishedTimetableDirectorySnapshot_Recorded DEFAULT SYSUTCDATETIME(),
 HiccCcCount int NOT NULL, ViscCount int NOT NULL,
 HiccCcJson nvarchar(max) NOT NULL, ViscJson nvarchar(max) NOT NULL,
 CONSTRAINT FK_PublishedTimetableDirectorySnapshot_Release FOREIGN KEY(ReleaseId) REFERENCES paws.TeachingAssignmentPublicationRelease(ReleaseId),
 CONSTRAINT CK_PublishedTimetableDirectorySnapshot_Receipt CHECK(SourceReceiptSha256 NOT LIKE '%[^0-9a-f]%' AND LEN(SourceReceiptSha256)=64),
 CONSTRAINT CK_PublishedTimetableDirectorySnapshot_HiccCc CHECK(HiccCcCount BETWEEN 0 AND 1000 AND ISJSON(HiccCcJson)=1 AND LEFT(LTRIM(HiccCcJson),1)=N'[' AND DATALENGTH(HiccCcJson)<=2000000),
 CONSTRAINT CK_PublishedTimetableDirectorySnapshot_Visc CHECK(ViscCount BETWEEN 0 AND 1000 AND ISJSON(ViscJson)=1 AND LEFT(LTRIM(ViscJson),1)=N'[' AND DATALENGTH(ViscJson)<=2000000)
);
CREATE ROLE paws_runtime_published_office_read AUTHORIZATION dbo;
GO
CREATE TRIGGER paws.trg_PublishedTimetableDirectorySnapshot_Immutable ON paws.PublishedTimetableDirectorySnapshot INSTEAD OF UPDATE,DELETE
AS BEGIN SET NOCOUNT ON; SET XACT_ABORT OFF; IF EXISTS(SELECT 1 FROM deleted) THROW 57902,'Published directory snapshots are immutable; publish a new release instead.',1; END;
GO
CREATE PROCEDURE paws_api.ListPublishedOfficeYears
 @ActorUid nvarchar(128), @AccessVersion varchar(16)
AS
BEGIN
 SET NOCOUNT ON;
 IF NOT EXISTS(SELECT 1 FROM paws.UserProfile u WHERE u.FirebaseUid COLLATE Latin1_General_100_BIN2=@ActorUid COLLATE Latin1_General_100_BIN2
  AND u.BaseRole COLLATE Latin1_General_100_BIN2=N'published_office_reader' AND u.Active=1 AND u.MustChangePassword=0 AND u.FacultyId IS NULL
  AND LOWER(CONVERT(varchar(16),CONVERT(binary(8),u.AccessVersion),2))=@AccessVersion COLLATE Latin1_General_100_BIN2)
  THROW 57901,'Published Office access denied.',1;
 SELECT st.AcademicYear AS academicYear,r.VersionNumber AS releaseVersion,
  CAST(CASE WHEN d.ReleaseId IS NULL THEN 0 ELSE 1 END AS bit) AS directoryAvailable
 FROM paws.TeachingAssignmentPublicationState st
 JOIN paws.TeachingAssignmentPublicationRelease r ON r.ReleaseId=st.CurrentReleaseId AND r.AcademicYear=st.AcademicYear
 LEFT JOIN paws.PublishedTimetableDirectorySnapshot d ON d.ReleaseId=r.ReleaseId
 ORDER BY st.AcademicYear DESC;
END;
GO
CREATE PROCEDURE paws_api.GetPublishedOfficeTimetable
 @ActorUid nvarchar(128), @AccessVersion varchar(16), @AcademicYear nvarchar(7)
AS
BEGIN
 SET NOCOUNT ON;
 IF NOT EXISTS(SELECT 1 FROM paws.UserProfile u WHERE u.FirebaseUid COLLATE Latin1_General_100_BIN2=@ActorUid COLLATE Latin1_General_100_BIN2
  AND u.BaseRole COLLATE Latin1_General_100_BIN2=N'published_office_reader' AND u.Active=1 AND u.MustChangePassword=0 AND u.FacultyId IS NULL
  AND LOWER(CONVERT(varchar(16),CONVERT(binary(8),u.AccessVersion),2))=@AccessVersion COLLATE Latin1_General_100_BIN2)
  THROW 57901,'Published Office access denied.',1;
 SELECT CONVERT(varchar(36),r.ReleaseId) AS releaseId,r.AcademicYear AS academicYear,r.VersionNumber AS releaseVersion,
   (SELECT ps.CourseCode AS courseCode,ps.CourseName AS courseName,ps.Topic AS topic,ps.SessionType AS sessionType,
    CONVERT(varchar(10),ps.SessionDate,23) AS sessionDate,CONVERT(varchar(8),ps.StartTime,108) AS startTime,
    CONVERT(varchar(8),ps.EndTime,108) AS endTime,ps.Room AS room,
    JSON_QUERY((SELECT pi.FacultyDisplayName AS facultyName,pi.TeachingRole AS teachingRole
      FROM paws.TeachingAssignmentPublishedInstructor pi WHERE pi.PublishedSessionId=ps.PublishedSessionId
      ORDER BY pi.FacultyDisplayName,pi.TeachingRole FOR JSON PATH,INCLUDE_NULL_VALUES)) AS instructors
    FROM paws.TeachingAssignmentPublishedSession ps WHERE ps.ReleaseId=r.ReleaseId
    ORDER BY ps.SessionDate,ps.StartTime,ps.PublishedSessionId FOR JSON PATH,INCLUDE_NULL_VALUES) AS sessionsJson,
   CONVERT(varchar(36),d.ReleaseId) AS directoryReleaseId,d.SourceReceiptSha256 AS sourceReceiptSha256,
   d.HiccCcCount AS hiccCcCount,d.ViscCount AS viscCount,
   CASE WHEN d.ReleaseId IS NULL THEN NULL ELSE
    (SELECT e.roleType,e.scope,e.facultyName,e.status,e.startDate,e.endDate,e.nextStartDate
     FROM OPENJSON(d.HiccCcJson) WITH(roleType nvarchar(24),scope nvarchar(200),facultyName nvarchar(260),status nvarchar(20),startDate nvarchar(10),endDate nvarchar(10),nextStartDate nvarchar(10)) e
     FOR JSON PATH,INCLUDE_NULL_VALUES) END AS hiccCcJson,
   CASE WHEN d.ReleaseId IS NULL THEN NULL ELSE
    (SELECT e.roleType,e.scope,e.facultyName,e.status,e.startDate,e.endDate,e.nextStartDate
     FROM OPENJSON(d.ViscJson) WITH(roleType nvarchar(24),scope nvarchar(200),facultyName nvarchar(260),status nvarchar(20),startDate nvarchar(10),endDate nvarchar(10),nextStartDate nvarchar(10)) e
     FOR JSON PATH,INCLUDE_NULL_VALUES) END AS viscJson
 FROM paws.TeachingAssignmentPublicationState st
 JOIN paws.TeachingAssignmentPublicationRelease r ON r.ReleaseId=st.CurrentReleaseId AND r.AcademicYear=st.AcademicYear
 LEFT JOIN paws.PublishedTimetableDirectorySnapshot d ON d.ReleaseId=r.ReleaseId
 WHERE st.AcademicYear=@AcademicYear;
END;
GO
GRANT EXECUTE ON OBJECT::paws_api.ListPublishedOfficeYears TO paws_runtime_published_office_read;
GRANT EXECUTE ON OBJECT::paws_api.GetPublishedOfficeTimetable TO paws_runtime_published_office_read;
-- No member is added. Bind an authorized runtime identity only after acceptance.
COMMIT TRANSACTION;
GO
