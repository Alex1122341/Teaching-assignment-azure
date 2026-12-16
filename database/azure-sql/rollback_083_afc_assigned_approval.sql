:ON ERROR EXIT
-- Only with authorization to restore the previous, broader signing policy.
SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF DB_NAME()<>N'VetMed-Ops' OR
 (SELECT COUNT(*) FROM sys.triggers WHERE
  (object_id=OBJECT_ID(N'paws.AfcRequireAssignedAD') AND parent_id=OBJECT_ID(N'paws.AfcRequest')) OR
  (object_id=OBJECT_ID(N'paws.AfcRequireDecisionSigner') AND parent_id=OBJECT_ID(N'paws.AfcApproval')))<>2
 THROW 58300,'Expected both AFC 083 guards on their original tables.',1;
-- Change only the request result projection in the exact 064 procedure.
-- SQL Server needs an explicit binary conversion before hex encoding rowversion.
DECLARE @definition nvarchar(max)=REPLACE(OBJECT_DEFINITION(OBJECT_ID(N'paws_api.UpdateAfcDates')),CHAR(13),N'');
DECLARE @start int=CHARINDEX(N'@AfcRecordId uniqueidentifier',@definition);
DECLARE @body nvarchar(max)=TRIM(CHAR(9)+CHAR(10)+N' ' FROM SUBSTRING(@definition,@start,LEN(@definition)));
IF @start IS NULL OR @start=0 OR HASHBYTES('SHA2_256',@body)<>0xadb6adecb3f1a4ddf3a6cb7c72981fdf3d873cf5932ec72cedc6b5d3cef34cfa
 THROW 58305,'Unexpected AFC date procedure. Review the installed definition.',1;
DECLARE @ddl nvarchar(max)=N'ALTER PROCEDURE paws_api.UpdateAfcDates '+REPLACE(@body,
 N'CONVERT(varchar(16),CONVERT(binary(8),AfcVersion),2) AS versionToken,WorkDays AS workDays',
 N'CONVERT(varchar(16),AfcVersion,2) AS versionToken,WorkDays AS workDays');
EXEC sys.sp_executesql @ddl;
DROP TRIGGER paws.AfcRequireDecisionSigner, paws.AfcRequireAssignedAD;
COMMIT;
