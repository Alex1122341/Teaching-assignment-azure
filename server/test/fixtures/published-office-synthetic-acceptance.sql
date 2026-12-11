:ON ERROR EXIT
SET NOCOUNT ON;
SET XACT_ABORT OFF;
IF OBJECT_ID(N'dbo.PawsPublishedOfficeSynthetic079',N'U') IS NULL THROW 57990,'Disposable synthetic fixture required.',1;
IF NOT EXISTS(SELECT 1 FROM dbo.PawsPublishedOfficeSynthetic079 WHERE Marker=N'DISPOSABLE-PUBLISHED-OFFICE-079') THROW 57990,'Disposable fixture marker missing.',1;
IF EXISTS(SELECT 1 FROM paws.PublishedTimetableDirectorySnapshot) THROW 57990,'Migration unexpectedly seeded a snapshot.',1;
IF EXISTS(SELECT 1 FROM sys.database_role_members WHERE role_principal_id=DATABASE_PRINCIPAL_ID(N'paws_runtime_published_office_read')) THROW 57990,'Migration unexpectedly assigned a role.',1;
INSERT paws.PublishedTimetableDirectorySnapshot(ReleaseId,SourceReceiptSha256,HiccCcCount,ViscCount,HiccCcJson,ViscJson) VALUES
 ('00000000-0000-4000-8000-000000000001',REPLICATE('a',64),1,0,N'[{"roleType":"HICC","scope":"OLD","facultyName":"Old, Private","status":"active"}]',N'[]'),
 ('00000000-0000-4000-8000-000000000002',REPLICATE('b',64),2,1,N'[{"roleType":"HICC","scope":"A-HICC","facultyName":"Sample, Hicc","status":"active"},{"roleType":"Course Coordinator","scope":"A-CC","facultyName":"Sample, Coordinator","status":"active"}]',N'[{"roleType":"VISC","scope":"A-VISC","facultyName":"Sample, Visc","status":"active"}]'),
 ('00000000-0000-4000-8000-000000000003',REPLICATE('c',64),2,1,N'[{"roleType":"HICC","scope":"B-HICC","facultyName":"Sample, Hicc","status":"active"},{"roleType":"Course Coordinator","scope":"B-CC","facultyName":"Sample, Coordinator","status":"active"}]',N'[{"roleType":"VISC","scope":"B-VISC","facultyName":"Sample, Visc","status":"active"}]');
DECLARE @sealed bit=0;
BEGIN TRY UPDATE paws.PublishedTimetableDirectorySnapshot SET HiccCcCount=0 WHERE ReleaseId='00000000-0000-4000-8000-000000000002'; END TRY
BEGIN CATCH IF ERROR_NUMBER()=57902 SET @sealed=1; ELSE THROW; END CATCH;
IF @sealed<>1 THROW 57990,'Published snapshot mutation was accepted.',1;
CREATE USER published_office_test_runtime WITHOUT LOGIN;
ALTER ROLE paws_runtime_published_office_read ADD MEMBER published_office_test_runtime;
DECLARE @version varchar(16)=(SELECT LOWER(CONVERT(varchar(16),CONVERT(binary(8),AccessVersion),2)) FROM paws.UserProfile WHERE FirebaseUid=N'office-a');
DECLARE @legacy varchar(16)=(SELECT LOWER(CONVERT(varchar(16),CONVERT(binary(8),AccessVersion),2)) FROM paws.UserProfile WHERE FirebaseUid=N'old-other-office');
DECLARE @linked varchar(16)=(SELECT LOWER(CONVERT(varchar(16),CONVERT(binary(8),AccessVersion),2)) FROM paws.UserProfile WHERE FirebaseUid=N'linked-fixture');
DECLARE @inactive varchar(16)=(SELECT LOWER(CONVERT(varchar(16),CONVERT(binary(8),AccessVersion),2)) FROM paws.UserProfile WHERE FirebaseUid=N'inactive-fixture');
DECLARE @password varchar(16)=(SELECT LOWER(CONVERT(varchar(16),CONVERT(binary(8),AccessVersion),2)) FROM paws.UserProfile WHERE FirebaseUid=N'password-fixture');
DECLARE @admin varchar(16)=(SELECT LOWER(CONVERT(varchar(16),CONVERT(binary(8),AccessVersion),2)) FROM paws.UserProfile WHERE FirebaseUid=N'admin-fixture');
CREATE TABLE #years(academicYear nvarchar(7),releaseVersion int,directoryAvailable bit);
CREATE TABLE #release(releaseId varchar(36),academicYear nvarchar(7),releaseVersion int,sessionsJson nvarchar(max),directoryReleaseId varchar(36),sourceReceiptSha256 char(64),hiccCcCount int,viscCount int,hiccCcJson nvarchar(max),viscJson nvarchar(max));
EXECUTE AS USER=N'published_office_test_runtime';
IF COALESCE(HAS_PERMS_BY_NAME(N'paws.Session',N'OBJECT',N'SELECT'),0)<>0
 OR COALESCE(HAS_PERMS_BY_NAME(N'paws.RoleAssignment',N'OBJECT',N'SELECT'),0)<>0
 OR COALESCE(HAS_PERMS_BY_NAME(N'paws.PublishedTimetableDirectorySnapshot',N'OBJECT',N'INSERT'),0)<>0
 OR COALESCE(HAS_PERMS_BY_NAME(N'paws.PublishedTimetableDirectorySnapshot',N'OBJECT',N'UPDATE'),0)<>0
 OR COALESCE(HAS_PERMS_BY_NAME(N'paws.PublishedTimetableDirectorySnapshot',N'OBJECT',N'DELETE'),0)<>0
 OR COALESCE(HAS_PERMS_BY_NAME(N'paws.UserProfile',N'OBJECT',N'UPDATE'),0)<>0
 THROW 57990,'Reader principal has direct working or write grants.',1;
INSERT #years EXEC paws_api.ListPublishedOfficeYears N'office-a',@version;
IF (SELECT COUNT(*) FROM #years)<>3 OR EXISTS(SELECT 1 FROM #years WHERE academicYear=N'2029-30') OR (SELECT COUNT(*) FROM #years WHERE directoryAvailable=1)<>2 THROW 57990,'Published year inventory incorrect.',1;
INSERT #release EXEC paws_api.GetPublishedOfficeTimetable N'office-a',@version,N'2026-27';
IF (SELECT COUNT(*) FROM #release)<>1 OR NOT EXISTS(SELECT 1 FROM #release WHERE releaseVersion=2 AND releaseId=directoryReleaseId AND sessionsJson LIKE N'%PUBLISHED-A%' AND sessionsJson NOT LIKE N'%WORKING%' AND sessionsJson NOT LIKE N'%SUPERSEDED%' AND hiccCcJson LIKE N'%A-CC%' AND viscJson LIKE N'%A-VISC%' AND hiccCcJson NOT LIKE N'%WORKING%') THROW 57990,'First year release binding failed.',1;
IF EXISTS(SELECT 1 FROM #release WHERE sessionsJson LIKE N'%FacultyId%' OR sessionsJson LIKE N'%SessionId%' OR sessionsJson LIKE N'%SourcePackageId%' OR sessionsJson LIKE N'%PRIVATE-NOTE%') THROW 57990,'Unapproved fields escaped SQL projection.',1;
DELETE #release;
INSERT #release EXEC paws_api.GetPublishedOfficeTimetable N'office-a',@version,N'2027-28';
IF NOT EXISTS(SELECT 1 FROM #release WHERE releaseId=directoryReleaseId AND sessionsJson LIKE N'%PUBLISHED-B%' AND sessionsJson LIKE N'%PUBLISHED-NO-INSTRUCTOR%' AND hiccCcJson LIKE N'%B-HICC%' AND viscJson LIKE N'%B-VISC%' AND sessionsJson NOT LIKE N'%PUBLISHED-A%') THROW 57990,'Second year release binding failed.',1;
DELETE #release;
INSERT #release EXEC paws_api.GetPublishedOfficeTimetable N'office-a',@version,N'2028-29';
IF NOT EXISTS(SELECT 1 FROM #release WHERE directoryReleaseId IS NULL AND hiccCcJson IS NULL AND viscJson IS NULL) THROW 57990,'Missing directory was not represented as missing.',1;
DELETE #release;
INSERT #release EXEC paws_api.GetPublishedOfficeTimetable N'office-a',@version,N'2029-30';
IF EXISTS(SELECT 1 FROM #release) THROW 57990,'Working-only year returned rows.',1;
DECLARE @denied int=0;
BEGIN TRY EXEC paws_api.ListPublishedOfficeYears N'old-other-office',@legacy; END TRY BEGIN CATCH IF ERROR_NUMBER()=57901 SET @denied+=1;ELSE THROW; END CATCH;
BEGIN TRY EXEC paws_api.ListPublishedOfficeYears N'linked-fixture',@linked; END TRY BEGIN CATCH IF ERROR_NUMBER()=57901 SET @denied+=1;ELSE THROW; END CATCH;
BEGIN TRY EXEC paws_api.ListPublishedOfficeYears N'inactive-fixture',@inactive; END TRY BEGIN CATCH IF ERROR_NUMBER()=57901 SET @denied+=1;ELSE THROW; END CATCH;
BEGIN TRY EXEC paws_api.ListPublishedOfficeYears N'password-fixture',@password; END TRY BEGIN CATCH IF ERROR_NUMBER()=57901 SET @denied+=1;ELSE THROW; END CATCH;
BEGIN TRY EXEC paws_api.ListPublishedOfficeYears N'admin-fixture',@admin; END TRY BEGIN CATCH IF ERROR_NUMBER()=57901 SET @denied+=1;ELSE THROW; END CATCH;
BEGIN TRY EXEC paws_api.ListPublishedOfficeYears N'office-a','0000000000000000'; END TRY BEGIN CATCH IF ERROR_NUMBER()=57901 SET @denied+=1;ELSE THROW; END CATCH;
IF @denied<>6 THROW 57990,'Identity or stale version denial failed.',1;
REVERT;
PRINT 'PUBLISHED_OFFICE_SQL_079_TWO_YEARS_BOUND_NO_WORKING_NO_WRITES';
GO
