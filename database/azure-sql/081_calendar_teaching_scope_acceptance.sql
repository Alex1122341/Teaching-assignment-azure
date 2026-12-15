:ON ERROR EXIT
/*
  081 synthetic acceptance. Runs only in the labeled disposable container
  prepared by tools/test-calendar-teaching-scope-sql.ps1 (never the school
  target). Synthetic people and courses only.
*/
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'VetMed-Ops' OR OBJECT_ID(N'dbo.PawsDisposableCalendar081',N'U') IS NULL
 THROW 58102,'Disposable 081 acceptance marker required; never run on the school target.',1;
IF OBJECT_DEFINITION(OBJECT_ID(N'paws_api.TeachingResponsibilityYear')) NOT LIKE N'%PAWS_CALENDAR_TEACHING_SCOPE_081%'
 THROW 58102,'081 function is missing.',1;

DECLARE @Batch uniqueidentifier=NEWID(),@Hicc uniqueidentifier=NEWID(),@Plain uniqueidentifier=NEWID(),
 @C1 uniqueidentifier=NEWID(),@C2 uniqueidentifier=NEWID(),@C3 uniqueidentifier=NEWID();
INSERT staging.ImportBatch(ImportBatchId,StartedAtUtc,Status,SourceManifestSha256,ImporterVersion,ValidationSummaryJson)
 VALUES(@Batch,SYSUTCDATETIME(),N'synthetic',REPLICATE('8',64),N'calendar081',N'{}');
INSERT paws.Faculty(FacultyId,RecordType,DisplayName,Active,SourceImportBatchId) VALUES
 (@Hicc,N'faculty',N'Casey Synthetic',1,@Batch),(@Plain,N'faculty',N'Jordan Synthetic',1,@Batch);
INSERT paws.Course(CourseId,CourseCode,CourseName,SourceImportBatchId) VALUES
 (@C1,N'081-ONE',N'Synthetic course one',@Batch),(@C2,N'081-TWO',N'Synthetic course two',@Batch),(@C3,N'081-OLD',N'Synthetic retired course',@Batch);
INSERT paws.UserProfile(FirebaseUid,Email,DisplayName,BaseRole,FacultyId,Active,MustChangePassword) VALUES
 (N'calendar081-hicc',N'hicc081@example.test',N'Casey Synthetic',N'hicc',@Hicc,1,0),
 (N'calendar081-faculty',N'faculty081@example.test',N'Jordan Synthetic',N'faculty',@Plain,1,0);
INSERT paws.TeachingResponsibility(ResponsibilityId,Kind,Label,Active) VALUES
 (N'calendar081one',N'hicc',N'Synthetic HICC one',1),(N'calendar081two',N'hicc',N'Synthetic HICC two',1),(N'calendar081old',N'hicc',N'Synthetic retired HICC',0);
INSERT paws.TeachingResponsibilityScope(ResponsibilityScopeId,HiccResponsibilityId,CourseId) VALUES
 (NEWID(),N'calendar081one',@C1),(NEWID(),N'calendar081two',@C2),(NEWID(),N'calendar081old',@C3);
-- Two periods in 2026-27 that never overlap today's date together, one in 2025-26,
-- one on an inactive responsibility, and an unapproved Faculty assignee.
INSERT paws.TeachingResponsibilityAssignee(ResponsibilityAssigneeId,ResponsibilityId,AcademicYear,FacultyId,ActiveDate,ExpirationDate,AssignmentMode) VALUES
 (NEWID(),N'calendar081one',N'2026-27',@Hicc,'20260501','20261201',N'concurrent'),
 (NEWID(),N'calendar081two',N'2026-27',@Hicc,'20270104','20270501',N'concurrent'),
 (NEWID(),N'calendar081one',N'2025-26',@Hicc,'20250501','20260501',N'concurrent'),
 (NEWID(),N'calendar081old',N'2026-27',@Hicc,'20260501','20270501',N'concurrent'),
 (NEWID(),N'calendar081one',N'2026-27',@Plain,'20260501','20270501',N'concurrent');

-- 1. Every period in the selected year, each with its own dates and courses.
IF (SELECT COUNT(*) FROM paws_api.TeachingResponsibilityYear(N'calendar081-hicc',N'2026-27'))<>2
 OR NOT EXISTS(SELECT 1 FROM paws_api.TeachingResponsibilityYear(N'calendar081-hicc',N'2026-27')
   WHERE kind=N'hicc' AND startDate='2026-05-01' AND endExclusive='2026-12-01' AND JSON_VALUE(coursesJson,'$[0].courseCode')=N'081-ONE')
 OR NOT EXISTS(SELECT 1 FROM paws_api.TeachingResponsibilityYear(N'calendar081-hicc',N'2026-27')
   WHERE kind=N'hicc' AND startDate='2027-01-04' AND endExclusive='2027-05-01' AND JSON_VALUE(coursesJson,'$[0].courseCode')=N'081-TWO')
 THROW 58102,'Selected-year HICC periods were not all returned with their own dates.',1;
-- The date reader alone sees only one of them on a given day.
IF (SELECT COUNT(*) FROM paws_api.EffectiveTeachingAssignments(N'calendar081-hicc',N'2026-27','20261027'))<>1
 THROW 58102,'Fixture assumption failed: 061 should return one period on 2026-10-27.',1;
PRINT 'CALENDAR_SCOPE_081_SELECTED_YEAR_PERIODS';

-- 2. Each year only its own responsibilities.
IF (SELECT COUNT(*) FROM paws_api.TeachingResponsibilityYear(N'calendar081-hicc',N'2025-26'))<>1
 OR EXISTS(SELECT 1 FROM paws_api.TeachingResponsibilityYear(N'calendar081-hicc',N'2027-28'))
 OR EXISTS(SELECT 1 FROM paws_api.TeachingResponsibilityYear(N'calendar081-hicc',N'not-a-year'))
 THROW 58102,'A responsibility leaked into another academic year.',1;
PRINT 'CALENDAR_SCOPE_081_YEAR_BOUNDARY';

-- 3. The 061 authorization is reused: an inactive responsibility and an
--    unapproved Faculty assignee give nothing; an inactive profile gives nothing.
IF EXISTS(SELECT 1 FROM paws_api.TeachingResponsibilityYear(N'calendar081-hicc',N'2026-27') WHERE responsibilityId=N'calendar081old')
 OR EXISTS(SELECT 1 FROM paws_api.TeachingResponsibilityYear(N'calendar081-faculty',N'2026-27'))
 THROW 58102,'081 returned a responsibility that 061 does not authorize.',1;
UPDATE paws.UserProfile SET Active=0 WHERE FirebaseUid=N'calendar081-hicc';
IF EXISTS(SELECT 1 FROM paws_api.TeachingResponsibilityYear(N'calendar081-hicc',N'2026-27'))
 THROW 58102,'An inactive profile kept Calendar HICC scope.',1;
UPDATE paws.UserProfile SET Active=1 WHERE FirebaseUid=N'calendar081-hicc';
PRINT 'CALENDAR_SCOPE_081_REUSES_061_AUTHORIZATION';

-- 4. Exactly one new permission: SELECT on the function for the 061 reader role.
IF (SELECT COUNT(*) FROM sys.database_permissions p WHERE p.major_id=OBJECT_ID(N'paws_api.TeachingResponsibilityYear'))<>1
 OR NOT EXISTS(SELECT 1 FROM sys.database_permissions p WHERE p.major_id=OBJECT_ID(N'paws_api.TeachingResponsibilityYear')
   AND p.grantee_principal_id=DATABASE_PRINCIPAL_ID(N'paws_runtime_account_access') AND p.permission_name=N'SELECT' AND p.state=N'G')
 OR EXISTS(SELECT 1 FROM sys.database_permissions WHERE grantee_principal_id=DATABASE_PRINCIPAL_ID(N'paws_runtime_account_access')
   AND class=1 AND major_id IN(OBJECT_ID(N'paws.TeachingResponsibilityAssignee'),OBJECT_ID(N'paws.TeachingResponsibility')))
 -- 060 grants this role SELECT on paws.UserProfile (AccessVersion) only; no table-wide grant is allowed.
 OR EXISTS(SELECT 1 FROM sys.database_permissions WHERE grantee_principal_id=DATABASE_PRINCIPAL_ID(N'paws_runtime_account_access')
   AND class=1 AND major_id=OBJECT_ID(N'paws.UserProfile') AND minor_id=0)
 THROW 58102,'081 permissions are wider than one read function.',1;
-- A member of the role can read through the function without raw table access.
IF DATABASE_PRINCIPAL_ID(N'calendar081-reader') IS NULL CREATE USER [calendar081-reader] WITHOUT LOGIN;
ALTER ROLE paws_runtime_account_access ADD MEMBER [calendar081-reader];
DECLARE @Seen int, @Denied int=0;
EXECUTE AS USER=N'calendar081-reader';
SELECT @Seen=COUNT(*) FROM paws_api.TeachingResponsibilityYear(N'calendar081-hicc',N'2026-27');
BEGIN TRY DECLARE @x int=(SELECT COUNT(*) FROM paws.TeachingResponsibilityAssignee); END TRY BEGIN CATCH SET @Denied=1; END CATCH;
REVERT;
ALTER ROLE paws_runtime_account_access DROP MEMBER [calendar081-reader];
DROP USER [calendar081-reader];
IF @Seen<>2 OR @Denied<>1 THROW 58102,'The runtime role could not read the scope, or could read raw authority rows.',1;
PRINT 'CALENDAR_SCOPE_081_GRANT_EXACT';
PRINT 'CALENDAR_SCOPE_081_ACCEPTANCE_OK';
