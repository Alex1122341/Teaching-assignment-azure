:ON ERROR EXIT
IF OBJECT_ID('dbo.PawsDisposableLeadership061','U') IS NULL THROW 51010,'Disposable fixture required',1;
DECLARE @id uniqueidentifier=(SELECT FacultyId FROM paws.UserProfile WHERE FirebaseUid='leadership062target');
DECLARE @v binary(8);
BEGIN TRY
 EXEC paws_api.SetViscFacultyTag 'leadership062owner','2026-27','leadership062visc',@id,1,NULL;
 THROW 51010,'Non-lead accepted',1;
END TRY BEGIN CATCH
 IF XACT_STATE()<>0 ROLLBACK;
 IF ERROR_NUMBER()<>51001 THROW;
END CATCH;
EXEC paws_api.SetViscFacultyTag 'leadership062target','2026-27','leadership062visc',@id,1,NULL;
EXEC paws_api.ListViscFacultyTags 'leadership062target','2026-27';
SELECT @v=Version FROM paws.ViscFacultyTag WHERE FacultyId=@id AND Active=1;
IF @v IS NULL THROW 51010,'Missing membership',1;
EXEC paws_api.SetViscFacultyTag 'leadership062target','2026-27','leadership062visc',@id,0,@v;
BEGIN TRY
 EXEC paws_api.SetViscFacultyTag 'leadership062target','2026-27','leadership062visc',@id,1,@v;
 THROW 51010,'Stale edit accepted',1;
END TRY BEGIN CATCH
 IF XACT_STATE()<>0 ROLLBACK;
 IF ERROR_NUMBER()<>51003 THROW;
END CATCH;
IF EXISTS(SELECT 1 FROM paws.ViscFacultyTag WHERE Active=1) THROW 51010,'Remove failed',1;
PRINT 'VISC_TAGS_084_PASS';
