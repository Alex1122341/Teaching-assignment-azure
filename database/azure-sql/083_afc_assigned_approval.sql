:ON ERROR EXIT
-- Guard the evidence writes made inside 009/010/064, including replacement requests.
SET XACT_ABORT ON;
IF DB_NAME()<>N'VetMed-Ops' OR OBJECT_ID(N'paws_api.SubmitAfcDateChange',N'P') IS NULL
 OR OBJECT_ID(N'paws_api.RecommendAfcRequest',N'P') IS NULL OR OBJECT_ID(N'paws_api.ApproveAfcRequest',N'P') IS NULL
 OR OBJECT_ID(N'paws_api.RejectAfcRequest',N'P') IS NULL
 THROW 58300,'AFC 083 requires VetMed-Ops with AFC 009, 010 and 064.',1;
IF OBJECT_ID(N'paws.AfcRequireAssignedAD') IS NOT NULL OR OBJECT_ID(N'paws.AfcRequireDecisionSigner') IS NOT NULL
 THROW 58300,'Inspect the existing AFC guards before applying 083.',1;
BEGIN TRANSACTION;
-- Change only the request result projection in the exact 064 procedure.
-- SQL Server needs an explicit binary conversion before hex encoding rowversion.
DECLARE @definition nvarchar(max)=REPLACE(OBJECT_DEFINITION(OBJECT_ID(N'paws_api.UpdateAfcDates')),CHAR(13),N'');
DECLARE @start int=CHARINDEX(N'@AfcRecordId uniqueidentifier',@definition);
DECLARE @body nvarchar(max)=TRIM(CHAR(9)+CHAR(10)+N' ' FROM SUBSTRING(@definition,@start,LEN(@definition)));
IF @start IS NULL OR @start=0 OR HASHBYTES('SHA2_256',@body)<>0xc7d2e9eea1d8206940e3605b2995d6dd448b6517bf3ea9d33d90c4fbd5eba312
 THROW 58305,'Unexpected AFC date procedure. Review the installed definition.',1;
DECLARE @ddl nvarchar(max)=N'ALTER PROCEDURE paws_api.UpdateAfcDates '+REPLACE(@body,
 N'CONVERT(varchar(16),AfcVersion,2) AS versionToken,WorkDays AS workDays',
 N'CONVERT(varchar(16),CONVERT(binary(8),AfcVersion),2) AS versionToken,WorkDays AS workDays');
EXEC sys.sp_executesql @ddl;
GO
CREATE TRIGGER paws.AfcRequireAssignedAD ON paws.AfcRequest AFTER INSERT AS
BEGIN
 SET NOCOUNT ON;
 -- SubmitAfcRequest resolves the unique active AD. Never take its legacy no-AD shortcut.
 IF EXISTS (SELECT 1 FROM inserted
   WHERE Status<>N'pending_report_to' OR ReportsToFacultyId IS NULL OR ReportsToFacultyId=FacultyId
    OR NULLIF(TRIM(ReportToFirebaseUid),N'') IS NULL OR ReportToFirebaseUid=RequesterFirebaseUid)
  THROW 51509,'An assigned AD is required for an AFC request.',1;
END;
GO
CREATE TRIGGER paws.AfcRequireDecisionSigner ON paws.AfcApproval AFTER INSERT AS
BEGIN
 SET NOCOUNT ON;
 -- Each procedure inserts its evidence before changing the request status.
 IF EXISTS (
  SELECT 1 FROM inserted i WHERE NOT EXISTS (
   SELECT 1 FROM paws.AfcRequest r
   JOIN paws.Faculty f WITH (HOLDLOCK) ON f.FacultyId=r.FacultyId AND f.ReportsToFacultyId=r.ReportsToFacultyId
   JOIN paws.Faculty ad WITH (HOLDLOCK) ON ad.FacultyId=r.ReportsToFacultyId AND ad.Active=1
   JOIN paws.UserProfile signer WITH (HOLDLOCK) ON signer.FirebaseUid=i.ApproverFirebaseUid COLLATE Latin1_General_100_BIN2
    AND signer.Active=1 AND signer.MustChangePassword=0
   WHERE r.AfcRequestId=i.AfcRequestId AND r.ReportsToFacultyId<>r.FacultyId
    AND r.ReportToFirebaseUid<>r.RequesterFirebaseUid AND i.ApproverFirebaseUid<>r.RequesterFirebaseUid
    AND i.Status IN (N'approved',N'rejected')
    AND (
     (i.Stage=N'report_to' AND r.Status=N'pending_report_to'
      AND signer.FacultyId=ad.FacultyId AND signer.FirebaseUid=r.ReportToFirebaseUid COLLATE Latin1_General_100_BIN2
      AND LOWER(TRIM(signer.BaseRole)) IN (N'faculty',N'hicc',N'visc'))
     OR
     (i.Stage=N'admin' AND r.Status=N'pending_admin' AND i.ApproverFirebaseUid<>r.ReportToFirebaseUid
      AND LOWER(TRIM(signer.BaseRole)) IN (N'adfa_general',N'owner')
      AND EXISTS (SELECT 1 FROM paws.AfcApproval prior WHERE prior.AfcRequestId=r.AfcRequestId
       AND prior.Stage=N'report_to' AND prior.Status=N'approved'
       AND prior.ApproverFirebaseUid=r.ReportToFirebaseUid COLLATE Latin1_General_100_BIN2))
    )
  )
 ) THROW 51604,'The assigned AD and ADFA General must decide in order.',1;
END;
GO
COMMIT;
