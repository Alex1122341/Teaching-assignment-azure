/* Forward update of migration 072 after 066. Change only the reviewed
   coverage predicate and preserve the installed procedure and EXECUTE grants.
   Body hashes normalize line endings and terminal whitespace as in 075. */
:ON ERROR EXIT
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;

BEGIN TRANSACTION;
DECLARE @Definition nvarchar(max)=REPLACE(OBJECT_DEFINITION(OBJECT_ID(N'paws_api.ListFacultyAvailabilityBulk',N'P')),NCHAR(13),N'');
DECLARE @Start int=CHARINDEX(N'@ActorFirebaseUid',@Definition COLLATE Latin1_General_100_BIN2);
DECLARE @Body nvarchar(max)=TRIM(NCHAR(9)+NCHAR(10)+N' ' FROM SUBSTRING(@Definition,NULLIF(@Start,0),LEN(@Definition)));
IF DB_NAME()<>N'VetMed-Ops' OR @Body IS NULL
 OR OBJECT_ID(N'paws.SessionalAssignment',N'U') IS NULL
 OR COL_LENGTH(N'paws.SessionalAssignment',N'SessionId') IS NULL
 OR COL_LENGTH(N'paws.SessionalAssignment',N'SessionAssignmentId') IS NULL
 OR NOT EXISTS(SELECT 1 FROM sys.foreign_keys
   WHERE parent_object_id=OBJECT_ID(N'paws.SessionalAssignment')
     AND referenced_object_id=OBJECT_ID(N'paws.SessionAssignment')
     AND name=N'FK_SessionalAssignment_Assignment' AND is_disabled=0 AND is_not_trusted=0)
 OR EXISTS(SELECT 1 FROM sys.schemas WHERE name IN(N'paws',N'paws_api') AND principal_id<>DATABASE_PRINCIPAL_ID(N'dbo'))
 OR HASHBYTES('SHA2_256',@Body)<>0x4C5B296AE9C9319650AECC0085FBFDC17426629C07D26583DC6EC067556658A7
 THROW 57700,'Inspect the Bulk Faculty Availability definition and prerequisites before applying 077.',1;

SET @Body=REPLACE(@Body COLLATE Latin1_General_100_BIN2,
 N'      AND a.FacultyResolutionStatus IN(N''unresolved'',N''ambiguous''))',
 N'      AND a.FacultyResolutionStatus IN(N''unresolved'',N''ambiguous'')'+NCHAR(10)
 +N'      -- Session-level guest records cannot resolve a different assignment.'+NCHAR(10)
 +N'      AND NOT EXISTS(SELECT 1 FROM paws.SessionalAssignment sa'+NCHAR(10)
 +N'        WHERE sa.SessionId=a.SessionId AND sa.SessionAssignmentId=a.SessionAssignmentId))');
IF HASHBYTES('SHA2_256',@Body)<>0x1BE62D7F5D6A6A1B2F2ED7FB1A256493FA9B40338E4E3765CE781FE1027B2D57
 THROW 57701,'Unexpected Bulk Faculty Availability replacement definition.',1;

DECLARE @Alter nvarchar(max)=N'ALTER PROCEDURE paws_api.ListFacultyAvailabilityBulk'+NCHAR(10)+N' '+@Body;
EXEC sys.sp_executesql @Alter;
COMMIT TRANSACTION;
