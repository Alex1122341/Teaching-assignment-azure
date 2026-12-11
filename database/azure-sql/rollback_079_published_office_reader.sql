:ON ERROR EXIT
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'VetMed-Ops' THROW 57900,'Wrong rollback database.',1;
IF EXISTS(SELECT 1 FROM paws.PublishedTimetableDirectorySnapshot) OR EXISTS(SELECT 1 FROM paws.UserProfile WHERE BaseRole=N'published_office_reader')
 OR EXISTS(SELECT 1 FROM sys.database_role_members WHERE role_principal_id=DATABASE_PRINCIPAL_ID(N'paws_runtime_published_office_read'))
 THROW 57903,'Rollback refused: preserve published snapshots, accounts and role bindings.',1;
BEGIN TRANSACTION;
DROP PROCEDURE paws_api.RecordPublishedOfficeDirectory;
DROP PROCEDURE paws_api.ListPublishedOfficeYears;
DROP PROCEDURE paws_api.GetPublishedOfficeTimetable;
DROP TABLE paws.PublishedTimetableDirectorySnapshot;
DROP ROLE paws_runtime_published_office_read;
COMMIT TRANSACTION;
GO
