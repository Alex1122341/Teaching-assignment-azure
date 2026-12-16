:ON ERROR EXIT
-- Disposable CI only. Denied procedures roll back their own transactions.
SET NOCOUNT ON;
IF DB_NAME()<>N'VetMed-Ops' OR OBJECT_ID(N'dbo.Synthetic083Only',N'U') IS NULL
 THROW 58301,'Requires the disposable 083 fixture.',1;
DECLARE @Batch uniqueidentifier=NEWID(),@AD uniqueidentifier=NEWID(),@Faculty uniqueidentifier=NEWID(),
 @Original uniqueidentifier=NEWID(),@Change uniqueidentifier=NEWID(),@Id uniqueidentifier=NEWID(),
 @Fp char(64)=REPLICATE('a',64),@Version varchar(16);
INSERT staging.ImportBatch(ImportBatchId,StartedAtUtc,Status,SourceManifestSha256,ImporterVersion,ValidationSummaryJson)
 VALUES(@Batch,SYSUTCDATETIME(),N'synthetic',REPLICATE('C',64),N'083-test',N'{}');
INSERT paws.Faculty(FacultyId,RecordType,DisplayName,Active,SourceImportBatchId)
 VALUES(@AD,N'faculty',N'AD 083',1,@Batch),(@Faculty,N'faculty',N'Faculty 083',1,@Batch);
INSERT paws.UserProfile(FirebaseUid,Email,DisplayName,BaseRole,Active,MustChangePassword,FacultyId)
 VALUES(N'ad083',N'ad083@example.invalid',N'AD',N'faculty',1,0,@AD),
 (N'f083',N'f083@example.invalid',N'Faculty',N'faculty',1,0,@Faculty),
 (N'g083',N'g083@example.invalid',N'General',N'adfa_general',1,0,NULL),
 (N'r083',N'r083@example.invalid',N'Regular',N'adfa_regular',1,0,NULL);
BEGIN TRY
 EXEC paws_api.SubmitAfcRequest @AfcRequestId=@Original,@StartDate='2099-12-01',@EndDate='2099-12-02',@WorkDays=2,@Reason=N'vacation',@PurposeDestination=NULL,@Coverage=N'Acceptance coverage',
  @ContactAddress=N'Acceptance',@ContactPhone=N'000',@TermsVersion=N'ucvm-afc-terms-page2-v1',@TermsSource=N'absence-from-campus-app.pdf#page=2',
  @SignatureMode=N'typed',@SignatureName=N'Acceptance',@SignatureSignedAt='2099-01-01',@SignatureFingerprint=@Fp,@SignatureImageDataUrl=NULL,@ActorFirebaseUid=N'f083';
 THROW 58302,'Unexpected AFC authorization.',1;
END TRY
BEGIN CATCH
 IF ERROR_NUMBER()<>51509 THROW;
END CATCH;
UPDATE paws.Faculty SET ReportsToFacultyId=@AD WHERE FacultyId=@Faculty;
EXEC paws_api.SubmitAfcRequest @AfcRequestId=@Original,@StartDate='2099-12-01',@EndDate='2099-12-02',@WorkDays=2,@Reason=N'vacation',@PurposeDestination=NULL,@Coverage=N'Acceptance coverage',
  @ContactAddress=N'Acceptance',@ContactPhone=N'000',@TermsVersion=N'ucvm-afc-terms-page2-v1',@TermsSource=N'absence-from-campus-app.pdf#page=2',
  @SignatureMode=N'typed',@SignatureName=N'Acceptance',@SignatureSignedAt='2099-01-01',@SignatureFingerprint=@Fp,@SignatureImageDataUrl=NULL,@ActorFirebaseUid=N'f083';
BEGIN TRY
 SET @Id=NEWID();
EXEC paws_api.RecommendAfcRequest @Original,@Id,N'typed',N'Fixture','2099-01-01',@Fp,NULL,N'g083';

 THROW 58302,'Unexpected AFC authorization.',1;
END TRY
BEGIN CATCH
 IF ERROR_NUMBER()<>51604 THROW;
END CATCH;
BEGIN TRY
 SET @Id=NEWID();
EXEC paws_api.RejectAfcRequest @Original,@Id,N'Test',N'typed',N'Fixture','2099-01-01',@Fp,NULL,N'g083';

 THROW 58302,'Unexpected AFC authorization.',1;
END TRY
BEGIN CATCH
 IF ERROR_NUMBER()<>51604 THROW;
END CATCH;
SET @Id=NEWID();
EXEC paws_api.RecommendAfcRequest @Original,@Id,N'typed',N'Fixture','2099-01-01',@Fp,NULL,N'ad083';
BEGIN TRY
 SET @Id=NEWID();
EXEC paws_api.ApproveAfcRequest @Original,@Id,N'typed',N'Fixture','2099-01-01',@Fp,NULL,N'r083';

 THROW 58302,'Unexpected AFC authorization.',1;
END TRY
BEGIN CATCH
 IF ERROR_NUMBER()<>51604 THROW;
END CATCH;
BEGIN TRY
 SET @Id=NEWID();
EXEC paws_api.RejectAfcRequest @Original,@Id,N'Test',N'typed',N'Fixture','2099-01-01',@Fp,NULL,N'r083';

 THROW 58302,'Unexpected AFC authorization.',1;
END TRY
BEGIN CATCH
 IF ERROR_NUMBER()<>51604 THROW;
END CATCH;
SET @Id=NEWID();
EXEC paws_api.ApproveAfcRequest @Original,@Id,N'typed',N'Fixture','2099-01-01',@Fp,NULL,N'g083';
SELECT @Version=CONVERT(varchar(16),CONVERT(binary(8),AfcVersion),2) FROM paws.AfcRequest WHERE AfcRequestId=@Original;
SET @Id=NEWID();
EXEC paws_api.UpdateAfcDates @Original,N'request',@Version,'2099-11-09','2099-11-10',2,N'g083',@Id;
BEGIN TRY
 EXEC paws_api.SubmitAfcDateChange @ReplacesAfcRequestId=@Original,@AfcRequestId=@Change,@StartDate='2099-12-03',@EndDate='2099-12-04',@WorkDays=2,@Reason=N'vacation',@PurposeDestination=NULL,@Coverage=N'Acceptance coverage',
  @ContactAddress=N'Acceptance',@ContactPhone=N'000',@TermsVersion=N'ucvm-afc-terms-page2-v1',@TermsSource=N'absence-from-campus-app.pdf#page=2',
  @SignatureMode=N'typed',@SignatureName=N'Acceptance',@SignatureSignedAt='2099-01-01',@SignatureFingerprint=@Fp,@SignatureImageDataUrl=NULL,@ActorFirebaseUid=N'ad083';
 THROW 58302,'Unexpected AFC authorization.',1;
END TRY
BEGIN CATCH
 IF ERROR_NUMBER()<>51507 THROW;
END CATCH;
EXEC paws_api.SubmitAfcDateChange @ReplacesAfcRequestId=@Original,@AfcRequestId=@Change,@StartDate='2099-12-03',@EndDate='2099-12-04',@WorkDays=2,@Reason=N'vacation',@PurposeDestination=NULL,@Coverage=N'Acceptance coverage',
  @ContactAddress=N'Acceptance',@ContactPhone=N'000',@TermsVersion=N'ucvm-afc-terms-page2-v1',@TermsSource=N'absence-from-campus-app.pdf#page=2',
  @SignatureMode=N'typed',@SignatureName=N'Acceptance',@SignatureSignedAt='2099-01-01',@SignatureFingerprint=@Fp,@SignatureImageDataUrl=NULL,@ActorFirebaseUid=N'f083';
BEGIN TRY
 SET @Id=NEWID();
EXEC paws_api.RecommendAfcRequest @Change,@Id,N'typed',N'Fixture','2099-01-01',@Fp,NULL,N'g083';

 THROW 58302,'Unexpected AFC authorization.',1;
END TRY
BEGIN CATCH
 IF ERROR_NUMBER()<>51604 THROW;
END CATCH;
BEGIN TRY
 SET @Id=NEWID();
EXEC paws_api.RejectAfcRequest @Change,@Id,N'Test',N'typed',N'Fixture','2099-01-01',@Fp,NULL,N'g083';

 THROW 58302,'Unexpected AFC authorization.',1;
END TRY
BEGIN CATCH
 IF ERROR_NUMBER()<>51604 THROW;
END CATCH;
SET @Id=NEWID();
EXEC paws_api.RecommendAfcRequest @Change,@Id,N'typed',N'Fixture','2099-01-01',@Fp,NULL,N'ad083';
BEGIN TRY
 SET @Id=NEWID();
EXEC paws_api.ApproveAfcRequest @Change,@Id,N'typed',N'Fixture','2099-01-01',@Fp,NULL,N'r083';

 THROW 58302,'Unexpected AFC authorization.',1;
END TRY
BEGIN CATCH
 IF ERROR_NUMBER()<>51604 THROW;
END CATCH;
BEGIN TRY
 SET @Id=NEWID();
EXEC paws_api.RejectAfcRequest @Change,@Id,N'Test',N'typed',N'Fixture','2099-01-01',@Fp,NULL,N'r083';

 THROW 58302,'Unexpected AFC authorization.',1;
END TRY
BEGIN CATCH
 IF ERROR_NUMBER()<>51604 THROW;
END CATCH;
IF NOT EXISTS(SELECT 1 FROM paws.AfcRequest WHERE AfcRequestId=@Original AND Status=N'approved' AND StartDate='2099-11-09')
 THROW 58303,'Original approval lost before final decision.',1;
SET @Id=NEWID();
EXEC paws_api.ApproveAfcRequest @Change,@Id,N'typed',N'Fixture','2099-01-01',@Fp,NULL,N'g083';
IF NOT EXISTS(SELECT 1 FROM paws.AfcRequest WHERE AfcRequestId=@Original AND Status=N'superseded' AND SupersededByAfcRequestId=@Change)
 OR NOT EXISTS(SELECT 1 FROM paws.AfcRequest WHERE AfcRequestId=@Change AND Status=N'approved')
 OR (SELECT COUNT(*) FROM paws.AfcApproval WHERE AfcRequestId IN (@Original,@Change) AND Status=N'approved' AND SignatureFingerprint=@Fp)<>4
 THROW 58304,'Expected both approval cycles with evidence.',1;
PRINT 'AFC_083_ACCEPTANCE_OK';
