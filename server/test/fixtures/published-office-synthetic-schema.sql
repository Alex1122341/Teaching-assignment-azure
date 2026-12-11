:ON ERROR EXIT
SET NOCOUNT ON;
CREATE TABLE dbo.PawsPublishedOfficeSynthetic079 (Marker nvarchar(60) NOT NULL PRIMARY KEY);
INSERT dbo.PawsPublishedOfficeSynthetic079 VALUES(N'DISPOSABLE-PUBLISHED-OFFICE-079');
GO
CREATE SCHEMA paws AUTHORIZATION dbo;
GO
CREATE SCHEMA paws_api AUTHORIZATION dbo;
GO
CREATE TABLE paws.UserProfile(FirebaseUid nvarchar(128) PRIMARY KEY,BaseRole nvarchar(40) NOT NULL,Active bit NOT NULL,MustChangePassword bit NOT NULL,FacultyId uniqueidentifier NULL,AccessVersion rowversion);
CREATE TABLE paws.TeachingAssignmentPublicationRelease(ReleaseId uniqueidentifier PRIMARY KEY,AcademicYear nvarchar(7) NOT NULL,VersionNumber int NOT NULL,PublicationNote nvarchar(200) NULL);
CREATE TABLE paws.TeachingAssignmentPublicationState(AcademicYear nvarchar(7) PRIMARY KEY,CurrentReleaseId uniqueidentifier NOT NULL REFERENCES paws.TeachingAssignmentPublicationRelease(ReleaseId));
CREATE TABLE paws.TeachingAssignmentPublishedSession(PublishedSessionId uniqueidentifier PRIMARY KEY,ReleaseId uniqueidentifier NOT NULL REFERENCES paws.TeachingAssignmentPublicationRelease(ReleaseId),SessionId uniqueidentifier NOT NULL,CourseCode nvarchar(100),CourseName nvarchar(300),Topic nvarchar(1000),SessionType nvarchar(100),SessionDate date,StartTime time,EndTime time,Room nvarchar(300),SourcePackageId uniqueidentifier);
CREATE TABLE paws.TeachingAssignmentPublishedInstructor(PublishedSessionId uniqueidentifier NOT NULL REFERENCES paws.TeachingAssignmentPublishedSession(PublishedSessionId),FacultyId uniqueidentifier NOT NULL,FacultyDisplayName nvarchar(260) NOT NULL,TeachingRole nvarchar(100) NOT NULL);
CREATE TABLE paws.Session(AcademicYear nvarchar(7),Topic nvarchar(200));
CREATE TABLE paws.RoleAssignment(AcademicYear nvarchar(7),RoleType nvarchar(100),FacultyName nvarchar(200));
INSERT paws.UserProfile(FirebaseUid,BaseRole,Active,MustChangePassword,FacultyId) VALUES
 (N'office-a',N'published_office_reader',1,0,NULL),
 (N'old-other-office',N'other_office',1,0,NULL),
 (N'admin-fixture',N'adfa_general',1,0,NULL),
 (N'linked-fixture',N'published_office_reader',1,0,NEWID()),
 (N'inactive-fixture',N'published_office_reader',0,0,NULL),
 (N'password-fixture',N'published_office_reader',1,1,NULL);
INSERT paws.Session VALUES(N'2026-27',N'WORKING-PRIVATE-A'),(N'2027-28',N'WORKING-PRIVATE-B'),(N'2029-30',N'WORKING-ONLY-YEAR');
INSERT paws.RoleAssignment VALUES(N'2026-27',N'HICC',N'WORKING-PRIVATE-HICC'),(N'2027-28',N'VISC',N'WORKING-PRIVATE-VISC');
INSERT paws.TeachingAssignmentPublicationRelease VALUES
 ('00000000-0000-4000-8000-000000000001',N'2026-27',1,N'PRIVATE-OLD-NOTE'),
 ('00000000-0000-4000-8000-000000000002',N'2026-27',2,N'PRIVATE-NOTE'),
 ('00000000-0000-4000-8000-000000000003',N'2027-28',1,N'PRIVATE-NOTE'),
 ('00000000-0000-4000-8000-000000000004',N'2028-29',1,N'PRIVATE-NOTE');
INSERT paws.TeachingAssignmentPublicationState VALUES
 (N'2026-27','00000000-0000-4000-8000-000000000002'),
 (N'2027-28','00000000-0000-4000-8000-000000000003'),
 (N'2028-29','00000000-0000-4000-8000-000000000004');
INSERT paws.TeachingAssignmentPublishedSession VALUES
 ('10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001',NEWID(),N'OLD',N'Old course',N'SUPERSEDED-PRIVATE',N'LAB','2026-09-01','09:00','10:00',N'Old room',NEWID()),
 ('10000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000002',NEWID(),N'A',N'Course A',N'PUBLISHED-A',N'LAB','2026-09-01','09:00','10:00',N'Room A',NEWID()),
 ('10000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000003',NEWID(),N'B',N'Course B',N'PUBLISHED-B',N'LEC','2027-09-01','09:00','10:00',N'Room B',NEWID()),
 ('10000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000003',NEWID(),N'B2',N'Course B2',N'PUBLISHED-NO-INSTRUCTOR',N'LEC','2027-09-02',NULL,NULL,NULL,NEWID()),
 ('10000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000004',NEWID(),N'C',N'Course C',N'PUBLISHED-MISSING-SIDEBAR',N'LEC','2028-09-01','09:00','10:00',NULL,NEWID());
INSERT paws.TeachingAssignmentPublishedInstructor VALUES
 ('10000000-0000-4000-8000-000000000002',NEWID(),N'Sample, Alpha',N'Instructor'),
 ('10000000-0000-4000-8000-000000000003',NEWID(),N'Sample, Beta',N'Instructor');
GO
