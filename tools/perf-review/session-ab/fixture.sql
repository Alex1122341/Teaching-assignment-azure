-- Synthetic identities and names only. One populated year plus boundary sentinels.
SET NOCOUNT ON;
DECLARE @zero uniqueidentifier='00000000-0000-0000-0000-000000000000';
SELECT TOP(1960) CONVERT(int,ROW_NUMBER() OVER(ORDER BY a.object_id,b.object_id)) n
INTO #numbers FROM sys.all_objects a CROSS JOIN sys.all_objects b;
INSERT paws.Faculty(FacultyId,RecordType,PreferredFirstName,PreferredLastName,DisplayName,Active,SourceImportBatchId)
SELECT CONVERT(uniqueidentifier,CONVERT(binary(16),n)),N'Test',CASE WHEN n%3=0 THEN CONCAT(N'First',n) END,
 CASE WHEN n%5=0 THEN N' Test ' END,CONCAT(N'Synthetic, Person',n),IIF(n%13=0,0,1),@zero
FROM #numbers WHERE n<=120;
INSERT paws.Session(SessionId,AcademicYear,CurriculumYear,CourseCode,CourseName,Topic,SessionType,SessionDate,StartTime,EndTime,Room,SourceImportBatchId)
SELECT CONVERT(uniqueidentifier,CONVERT(binary(16),10000+n)),IIF(n<=1951,N'2026-27',N'2027-28'),N'1',N'TEST',N'Test',
 CASE WHEN n%9<>0 THEN CONCAT(N'Fixture ',n) END,N'LAB',DATEADD(day,(n-1)%130,IIF(n<=1951,CONVERT(date,'20260501'),CONVERT(date,'20270501'))),
 '09:00','10:00',N'Synthetic',@zero FROM #numbers;
-- No assignments, duplicate resolved faculty, inactive members, unresolved names and null names.
INSERT paws.SessionAssignment(SessionAssignmentId,SessionId,FacultyId,SourceFacultyName,FacultyResolutionStatus,TeachingRole,SourceImportBatchId,SourceRow)
SELECT CONVERT(uniqueidentifier,CONVERT(binary(16),n*10+k)),CONVERT(uniqueidentifier,CONVERT(binary(16),10000+n)),
 CASE WHEN (n+k)%7<>0 THEN CONVERT(uniqueidentifier,CONVERT(binary(16),1+(n+IIF(n%11=0,0,k))%120)) END,
 CASE WHEN n%17<>0 THEN CONCAT(N'Origin, Test',n,N'/',k) END,N'Test',IIF(k=1,N'Lead',N'Other'),@zero,n*10+k
FROM #numbers CROSS JOIN (VALUES(1),(2),(3),(4),(5)) v(k) WHERE k<=n%6;
-- Two differently named contributors can match the SAME assignment; some have no match.
INSERT paws.SessionalAssignment(SessionId,SessionAssignmentId,ContributorName,ContributorLabel,SourceSha256,SourceSheet,SourceRow)
SELECT CONVERT(uniqueidentifier,CONVERT(binary(16),10000+n)),
 CASE WHEN k<>3 AND n%6<>0 THEN CONVERT(uniqueidentifier,CONVERT(binary(16),n*10+1)) END,
 CONCAT(N'Synthetic, Contributor',k),IIF(k=1,N'Sessional',N'Lab; support'),REPLICATE('a',64),N'Test',n
FROM #numbers CROSS JOIN (VALUES(1),(2),(3)) v(k) WHERE n%13=0 AND (k=1 OR n%2=1);
CREATE USER FixtureReader WITHOUT LOGIN;
GRANT SELECT ON OBJECT::paws.vCalendarSession TO FixtureReader;
GRANT SELECT ON OBJECT::paws.SessionAssignment(SessionAssignmentId,SessionId,FacultyId,TeachingRole,SourceFacultyName) TO FixtureReader;
GRANT SELECT ON OBJECT::paws.SessionalAssignment(SessionId,SessionAssignmentId,ContributorName,ContributorLabel) TO FixtureReader;
GRANT SELECT ON OBJECT::paws.Faculty(FacultyId,DisplayName,Active,PreferredFirstName,PreferredLastName) TO FixtureReader;
