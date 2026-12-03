:ON ERROR EXIT
SET NOCOUNT ON;
IF DB_NAME()<>N'VetMed-Ops' OR OBJECT_ID(N'dbo.PawsDisposableSupport076',N'U') IS NULL
    THROW 53360,'A disposable support-session test database is required.',1;
DECLARE @faculty uniqueidentifier=NEWID(),@future uniqueidentifier=NEWID(),@batch uniqueidentifier=NEWID();
INSERT staging.ImportBatch(ImportBatchId,StartedAtUtc,Status,SourceManifestSha256,ImporterVersion,ActorUpn,ValidationSummaryJson)
VALUES(@batch,SYSUTCDATETIME(),N'complete',REPLICATE('0',64),N'fixture',NULL,N'{}');
INSERT paws.Faculty(FacultyId,RecordType,DisplayName,Active,SourceImportBatchId,ActivationDate)
VALUES(@faculty,N'Faculty',N'Faculty, Current',1,@batch,NULL),(@future,N'Faculty',N'Faculty, Future',1,@batch,'20991231');
INSERT paws.UserProfile(FirebaseUid,Email,DisplayName,BaseRole,FacultyId,Active,MustChangePassword) VALUES
(N'Owner076',N'owner076@example.test',N'Owner, Granted',N'adfa_general',NULL,1,0),
(N'Other076',N'other076@example.test',N'Owner, Ordinary',N'owner',NULL,1,0),
(N'Faculty076',N'faculty076@example.test',N'Faculty, Current',N'faculty',@faculty,1,0),
(N'Future076',N'future076@example.test',N'Faculty, Future',N'faculty',@future,1,0);
EXEC paws_api.SetOwnerDeveloperSupportGrant N'Owner076',N'owner076@example.test',1,N'Fixture';
CREATE USER Support076Runtime WITHOUT LOGIN;
ALTER ROLE paws_runtime_developer_support ADD MEMBER Support076Runtime;
ALTER ROLE paws_runtime_read ADD MEMBER Support076Runtime;
-- Model one ordinary business write which this isolated runtime is already allowed to make.
GRANT SELECT ON OBJECT::paws.Fixture076Note TO Support076Runtime;
GRANT UPDATE ON OBJECT::paws.Fixture076Note (Note) TO Support076Runtime;
INSERT paws.Fixture076Note(Id,Note) VALUES(1,N'original');
-- An old API can still insert and audit operations during SQL-first deployment.
INSERT paws.SupportContext(ContextId,ActorUid,TargetUid,Reason,ExpiresAtUtc)
VALUES('aeb50e15-cd52-4773-90ba-a56f54fd3000',N'Owner076',N'Faculty076',N'Legacy fixture',DATEADD(minute,30,SYSUTCDATETIME()));
INSERT paws.SupportOperation(OperationId,ContextId,ActorUid,TargetUid,Route)
VALUES('aeb50e15-cd52-4773-90ba-a56f54fd3001','aeb50e15-cd52-4773-90ba-a56f54fd3000',N'Owner076',N'Faculty076',N'PATCH /fixture');
INSERT paws.AuditEvent(AuditEventId,EventType,EntityType,EntityId,ActorFirebaseUid,OccurredAtUtc)
VALUES(NEWID(),N'developer_support_operation',N'support_operation',N'aeb50e15-cd52-4773-90ba-a56f54fd3001',N'Owner076',SYSUTCDATETIME());
GO
DECLARE @id uniqueidentifier=NEWID(),@op uniqueidentifier=NEWID(),@deniedId uniqueidentifier=NEWID();
EXECUTE AS USER=N'Support076Runtime';
DECLARE @legacy uniqueidentifier=N'aeb50e15-cd52-4773-90ba-a56f54fd3001';
BEGIN TRY
    BEGIN TRANSACTION;
    EXEC sys.sp_set_session_context @key=N'paws_support_operation',@value=@legacy;
    EXEC paws_api.CompleteDeveloperSupportOperation @legacy,N'Owner076';
    THROW 53361,'A legacy audit could be recorded again.',1;
END TRY BEGIN CATCH
    IF XACT_STATE()<>0 ROLLBACK;
    IF ERROR_NUMBER()<>53303 THROW;
END CATCH;
EXEC sys.sp_set_session_context @key=N'paws_support_operation',@value=NULL;
IF HAS_PERMS_BY_NAME(N'paws.AuditEvent',N'OBJECT',N'INSERT')<>0
 OR HAS_PERMS_BY_NAME(N'paws.SupportContext',N'OBJECT',N'INSERT')<>0
 OR HAS_PERMS_BY_NAME(N'paws.SupportContext',N'OBJECT',N'UPDATE',N'EndedAtUtc',N'COLUMN')<>0
 OR HAS_PERMS_BY_NAME(N'paws.SupportOperation',N'OBJECT',N'INSERT')<>0
 OR HAS_PERMS_BY_NAME(N'paws.SupportChange',N'OBJECT',N'SELECT',N'BeforeJson',N'COLUMN')<>0
 OR HAS_PERMS_BY_NAME(N'paws_api.SetOwnerDeveloperSupportGrant',N'OBJECT',N'EXECUTE')<>0
    THROW 53361,'The support role gained direct audit, context, payload or administrative authority.',1;
BEGIN TRY
    EXEC paws_api.StartDeveloperSupportContext @deniedId,N'Other076',N'Faculty076',N'Fixture';
    THROW 53361,'An ungranted Owner could start support.',1;
END TRY BEGIN CATCH IF ERROR_NUMBER()<>53303 THROW; END CATCH;
BEGIN TRY
    EXEC paws_api.StartDeveloperSupportContext @deniedId,N'owner076',N'Faculty076',N'Fixture';
    THROW 53361,'The case-exact actor check failed.',1;
END TRY BEGIN CATCH IF ERROR_NUMBER()<>53303 THROW; END CATCH;
BEGIN TRY
    EXEC paws_api.StartDeveloperSupportContext @deniedId,N'Owner076',N'Future076',N'Fixture';
    THROW 53361,'Support selected an inactive teaching identity.',1;
END TRY BEGIN CATCH IF ERROR_NUMBER()<>53303 THROW; END CATCH;
EXEC paws_api.StartDeveloperSupportContext @id,N'Owner076',N'Faculty076',N'Review a synthetic teaching record';
BEGIN TRANSACTION;
EXEC paws_api.BeginDeveloperSupportOperation @op,@id,N'Owner076',N'PATCH /fixture';
DECLARE @operationText nvarchar(36)=CONVERT(nvarchar(36),@op);
EXEC sys.sp_set_session_context @key=N'paws_support_operation',@value=@operationText;
UPDATE paws.Fixture076Note SET Note=N'updated' WHERE Id=1;
EXEC paws_api.CompleteDeveloperSupportOperation @op,N'Owner076';
IF SESSION_CONTEXT(N'paws_support_operation') IS NOT NULL THROW 53361,'The support journal remained active.',1;
COMMIT;
BEGIN TRY
    EXEC paws_api.CompleteDeveloperSupportOperation @op,N'Owner076';
    THROW 53361,'A finished operation could append another audit event.',1;
END TRY BEGIN CATCH IF ERROR_NUMBER()<>53343 THROW; END CATCH;
BEGIN TRY
    BEGIN TRANSACTION;
    EXEC sys.sp_set_session_context @key=N'paws_support_operation',@value=@operationText;
    EXEC paws_api.CompleteDeveloperSupportOperation @op,N'Owner076';
    THROW 53361,'A completed operation was reused in another transaction.',1;
END TRY BEGIN CATCH
    IF XACT_STATE()<>0 ROLLBACK;
    IF ERROR_NUMBER()<>53303 THROW;
END CATCH;
EXEC sys.sp_set_session_context @key=N'paws_support_operation',@value=NULL;
EXEC paws_api.UndoSupportOperation @op,N'Owner076';
EXEC paws_api.EndDeveloperSupportContext @id,N'Other076';
IF NOT EXISTS(SELECT 1 FROM paws.SupportContext WHERE ContextId=@id AND EndedAtUtc IS NULL)
    THROW 53361,'Another actor ended the context.',1;
EXEC paws_api.EndDeveloperSupportContext @id,N'Owner076';
REVERT;
IF EXISTS(SELECT 1 FROM paws.SupportContext WHERE ContextId=@deniedId)
 OR NOT EXISTS(SELECT 1 FROM paws.SupportContext WHERE ContextId=@id AND ActorUid=N'Owner076' AND TargetUid=N'Faculty076'
              AND Reason=N'Review a synthetic teaching record' AND ExpiresAtUtc=DATEADD(minute,30,CreatedAtUtc) AND EndedAtUtc IS NOT NULL)
 OR (SELECT COUNT(*) FROM paws.AuditEvent WHERE EventType=N'developer_support_start' AND ActorFirebaseUid=N'Owner076'
       AND EntityId=CONVERT(nvarchar(36),@id) AND JSON_VALUE(MetadataJson,'$.targetUid')=N'Faculty076')<>1
 OR (SELECT COUNT(*) FROM paws.AuditEvent WHERE EventType=N'developer_support_operation' AND ActorFirebaseUid=N'Owner076'
       AND EntityId=CONVERT(nvarchar(36),@op) AND TRY_CONVERT(uniqueidentifier,JSON_VALUE(MetadataJson,'$.contextId'))=@id
       AND JSON_VALUE(MetadataJson,'$.targetUid')=N'Faculty076')<>1
 OR NOT EXISTS(SELECT 1 FROM paws.SupportOperation WHERE OperationId=@op AND UndoneAtUtc IS NOT NULL)
 OR NOT EXISTS(SELECT 1 FROM paws.Fixture076Note WHERE Id=1 AND Note=N'original')
    THROW 53362,'Support expiry, actor binding, audit or Undo readback failed.',1;
GO
-- Force an audit failure on the fresh fixture and prove the companion session rolls back.
ALTER TABLE paws.AuditEvent ADD CONSTRAINT CK_Fixture076Audit CHECK
    (EntityId<>N'7df595df-bef8-4a11-95b0-0b24f8b2bdca');
DECLARE @blocked uniqueidentifier=N'7df595df-bef8-4a11-95b0-0b24f8b2bdca';
EXECUTE AS USER=N'Support076Runtime';
BEGIN TRY
    EXEC paws_api.StartDeveloperSupportContext @blocked,N'Owner076',N'Faculty076',N'Atomic audit fixture';
    THROW 53363,'Expected the audit constraint to reject the transaction.',1;
END TRY BEGIN CATCH IF ERROR_NUMBER()<>547 THROW; END CATCH;
REVERT;
IF EXISTS(SELECT 1 FROM paws.SupportContext WHERE ContextId=@blocked) THROW 53363,'A partial support session survived.',1;
GO
CREATE PROCEDURE paws_api.EditFixture076Note AS UPDATE paws.Fixture076Note SET Note=N'changed by business procedure' WHERE Id=1;
GO
GRANT EXECUTE ON OBJECT::paws_api.EditFixture076Note TO Support076Runtime;
DECLARE @id uniqueidentifier=NEWID(),@op uniqueidentifier=N'1cfbfcb4-5cff-4d44-b078-001ce87c2200';
ALTER TABLE paws.AuditEvent ADD CONSTRAINT CK_Fixture076OperationAudit CHECK
    (EntityId<>N'1cfbfcb4-5cff-4d44-b078-001ce87c2200');
EXECUTE AS USER=N'Support076Runtime';
EXEC paws_api.StartDeveloperSupportContext @id,N'Owner076',N'Faculty076',N'Operation rollback fixture';
BEGIN TRY
    BEGIN TRANSACTION;
    EXEC paws_api.BeginDeveloperSupportOperation @op,@id,N'Owner076',N'PATCH /fixture';
    EXEC paws_api.EditFixture076Note;
    EXEC paws_api.CompleteDeveloperSupportOperation @op,N'Owner076';
    THROW 53363,'Expected an operation audit failure.',1;
END TRY BEGIN CATCH
    IF XACT_STATE()<>0 ROLLBACK;
    IF ERROR_NUMBER()<>547 THROW;
END CATCH;
EXEC sys.sp_set_session_context @key=N'paws_support_operation',@value=NULL;
REVERT;
IF EXISTS(SELECT 1 FROM paws.SupportOperation WHERE OperationId=@op)
 OR NOT EXISTS(SELECT 1 FROM paws.Fixture076Note WHERE Id=1 AND Note=N'original')
    THROW 53363,'The operation audit failure left a business mutation.',1;

-- Ordinary procedure-only access must never commit a delegated edit that 074 cannot undo.
REVOKE UPDATE ON OBJECT::paws.Fixture076Note (Note) FROM Support076Runtime;
SET @op=NEWID();
EXECUTE AS USER=N'Support076Runtime';
IF HAS_PERMS_BY_NAME(N'paws.Fixture076Note',N'OBJECT',N'UPDATE',N'Note',N'COLUMN')<>0 THROW 53364,'Expected procedure-only access.',1;
BEGIN TRY
    BEGIN TRANSACTION;
    EXEC paws_api.BeginDeveloperSupportOperation @op,@id,N'Owner076',N'PATCH /fixture';
    EXEC paws_api.EditFixture076Note;
    EXEC paws_api.CompleteDeveloperSupportOperation @op,N'Owner076';
    THROW 53364,'A procedure-only edit with unavailable Undo could complete.',1;
END TRY BEGIN CATCH
    IF XACT_STATE()<>0 ROLLBACK;
    IF ERROR_NUMBER()<>53302 THROW;
END CATCH;
EXEC sys.sp_set_session_context @key=N'paws_support_operation',@value=NULL;
REVERT;
IF EXISTS(SELECT 1 FROM paws.SupportOperation WHERE OperationId=@op)
 OR EXISTS(SELECT 1 FROM paws.AuditEvent WHERE EntityId=CONVERT(nvarchar(36),@op))
 OR NOT EXISTS(SELECT 1 FROM paws.Fixture076Note WHERE Id=1 AND Note=N'original')
    THROW 53364,'The unsupported delegated write left data or audit records.',1;
GO
CREATE PROCEDURE paws_api.Fixture076MixedWrite
AS
BEGIN
    UPDATE paws.Fixture076Note SET Note=N'mixed write' WHERE Id=1;
    INSERT paws.Fixture076Late(Id,Value) VALUES(2,2);
END;
GO
GRANT EXECUTE ON OBJECT::paws_api.Fixture076MixedWrite TO Support076Runtime;
INSERT paws.Fixture076Late(Id,Value) VALUES(1,1);
INSERT paws.Fixture076Drift(Id,ExistingValue,LaterValue) VALUES(1,1,1);
GRANT UPDATE ON OBJECT::paws.Fixture076Drift (LaterValue) TO Support076Runtime;
GRANT SELECT ON OBJECT::paws.Fixture076Drift (Id) TO Support076Runtime;
DECLARE @id uniqueidentifier=NEWID(),@op uniqueidentifier=NEWID();
EXECUTE AS USER=N'Support076Runtime';
EXEC paws_api.StartDeveloperSupportContext @id,N'Owner076',N'Faculty076',N'Mixed footprint';
BEGIN TRY
    BEGIN TRANSACTION;
    EXEC paws_api.BeginDeveloperSupportOperation @op,@id,N'Owner076',N'PATCH /fixture';
    EXEC paws_api.Fixture076MixedWrite;
    THROW 53366,'Mixed changes touched a table outside the journal.',1;
END TRY BEGIN CATCH
    IF XACT_STATE()<>0 ROLLBACK;
    IF ERROR_NUMBER()<>53302 THROW;
END CATCH;
EXEC sys.sp_set_session_context @key=N'paws_support_operation',@value=NULL;
BEGIN TRY
    BEGIN TRANSACTION;
    EXEC paws_api.BeginDeveloperSupportOperation @op,@id,N'Owner076',N'PATCH /fixture';
    UPDATE paws.Fixture076Drift SET LaterValue=2 WHERE Id=1;
    THROW 53366,'A later-added column escaped the journal.',1;
END TRY BEGIN CATCH
    IF XACT_STATE()<>0 ROLLBACK;
    IF ERROR_NUMBER()<>53302 THROW;
END CATCH;
EXEC sys.sp_set_session_context @key=N'paws_support_operation',@value=NULL;
REVERT;
IF (SELECT COUNT(*) FROM paws.Fixture076Late)<>1
 OR NOT EXISTS(SELECT 1 FROM paws.Fixture076Note WHERE Id=1 AND Note=N'original')
 OR NOT EXISTS(SELECT 1 FROM paws.Fixture076Drift WHERE Id=1 AND LaterValue=1)
 OR EXISTS(SELECT 1 FROM paws.SupportOperation WHERE OperationId=@op)
 OR EXISTS(SELECT 1 FROM paws.SupportChange WHERE OperationId=@op)
    THROW 53366,'A partial mixed operation persisted.',1;
PRINT 'DEVELOPER_SUPPORT_076_OK';
