SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF EXISTS(SELECT 1 FROM paws.ViscFacultyTag WITH(TABLOCKX,HOLDLOCK))
 THROW 51009,'Preserve membership history. Disable tag management instead.',1;
DROP PROCEDURE paws_api.ListViscFacultyTags;
DROP PROCEDURE paws_api.SetViscFacultyTag;
DROP TABLE paws.ViscFacultyTag;
COMMIT;
