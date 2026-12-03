/* Extend the 077 roster predicate using the two canonical Faculty Lookup fields.
   Keep the existing administrator scope, result fields and procedure grants. */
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
 OR OBJECT_ID(N'paws.FacultyProfessionalProfile',N'U') IS NULL
 OR COL_LENGTH(N'paws.FacultyProfessionalProfile',N'TeachingArea') IS NULL
 OR COL_LENGTH(N'paws.FacultyProfessionalProfile',N'ProfessionalCategory') IS NULL
 OR EXISTS(SELECT 1 FROM sys.schemas WHERE name IN(N'paws',N'paws_api') AND principal_id<>DATABASE_PRINCIPAL_ID(N'dbo'))
 OR HASHBYTES('SHA2_256',@Body)<>0x1BE62D7F5D6A6A1B2F2ED7FB1A256493FA9B40338E4E3765CE781FE1027B2D57
 THROW 57800,'Inspect the Bulk Faculty Availability definition and prerequisites before applying 078.',1;

SET @Body=REPLACE(@Body COLLATE Latin1_General_100_BIN2,
 N'  WHERE (@IncludeInactive=1 OR f.Active=1) AND NOT EXISTS('+NCHAR(10)
 +N'   SELECT 1 FROM STRING_SPLIT(@RosterSearch,N'' '') token WHERE token.value<>N'''''+NCHAR(10)
 +N'    AND CHARINDEX(token.value COLLATE Latin1_General_100_CI_AI,'+NCHAR(10)
 +N'      CONCAT(f.PreferredLastName,N'' '',f.PreferredFirstName,N'' '',f.DisplayName) COLLATE Latin1_General_100_CI_AI)=0);',
 N'  WHERE (@IncludeInactive=1 OR f.Active=1) AND ('+NCHAR(10)
 +N'   NOT EXISTS('+NCHAR(10)
 +N'    SELECT 1 FROM STRING_SPLIT(@RosterSearch,N'' '') token WHERE token.value<>N'''''+NCHAR(10)
 +N'     AND CHARINDEX(token.value COLLATE Latin1_General_100_CI_AI,'+NCHAR(10)
 +N'       CONCAT(f.PreferredLastName,N'' '',f.PreferredFirstName,N'' '',f.DisplayName) COLLATE Latin1_General_100_CI_AI)=0)'+NCHAR(10)
 +N'   OR (@Admin=1 AND @RosterSearch IS NOT NULL AND EXISTS('+NCHAR(10)
 +N'    SELECT 1 FROM paws.FacultyProfessionalProfile p'+NCHAR(10)
 +N'    WHERE p.FacultyId=f.FacultyId'+NCHAR(10)
 +N'     AND (CHARINDEX(@RosterSearch COLLATE Latin1_General_100_CI_AI,p.TeachingArea COLLATE Latin1_General_100_CI_AI)>0'+NCHAR(10)
 +N'       OR CHARINDEX(@RosterSearch COLLATE Latin1_General_100_CI_AI,p.ProfessionalCategory COLLATE Latin1_General_100_CI_AI)>0))));');
IF HASHBYTES('SHA2_256',@Body)<>0x048A61349933EF7C15485317F5F01F23A2411C588BEFAE2AD3D639A3D61530E4
 THROW 57801,'Unexpected Bulk Faculty Availability replacement definition.',1;

DECLARE @Alter nvarchar(max)=N'ALTER PROCEDURE paws_api.ListFacultyAvailabilityBulk'+NCHAR(10)+N' '+@Body;
EXEC sys.sp_executesql @Alter;
COMMIT TRANSACTION;
