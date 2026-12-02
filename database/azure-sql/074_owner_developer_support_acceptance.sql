:ON ERROR EXIT
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'VetMed-Ops' OR OBJECT_ID(N'dbo.PawsDisposableOwnerSupport074',N'U') IS NULL
    THROW 53320, 'The isolated Developer Support test database is required.', 1;

INSERT paws.UserProfile (FirebaseUid, Email, DisplayName, BaseRole, Active, MustChangePassword)
VALUES (N'support-owner-a',N'owner-a@example.test',N'Owner, A',N'adfa_general',1,0),
       (N'support-owner-b',N'owner-b@example.test',N'Owner, B',N'adfa_general',1,0),
       (N'support-developer',N'developer@example.test',N'Developer, Test',N'developer',1,0);

IF paws_api.HasOwnerDeveloperSupport(N'support-owner-a')<>0
    THROW 53321, 'An Owner started with a grant.', 1;

DECLARE @WrongEmailRejected bit=0;
BEGIN TRY
    EXEC paws_api.SetOwnerDeveloperSupportGrant
        @OwnerUid=N'support-owner-a', @ExpectedEmail=N'other@example.test', @Enabled=1, @Reason=N'Isolated test';
END TRY
BEGIN CATCH
    IF ERROR_NUMBER()<>53313 THROW;
    SET @WrongEmailRejected=1;
END CATCH;
IF @WrongEmailRejected<>1 THROW 53322, 'The grant accepted an unrelated email.', 1;

EXEC paws_api.SetOwnerDeveloperSupportGrant
    @OwnerUid=N'support-owner-a', @ExpectedEmail=N'owner-a@example.test', @Enabled=1, @Reason=N'Isolated approval';
EXEC paws_api.SetOwnerDeveloperSupportGrant
    @OwnerUid=N'support-owner-a', @ExpectedEmail=N'owner-a@example.test', @Enabled=1, @Reason=N'Isolated approval retry';
IF paws_api.HasOwnerDeveloperSupport(N'support-owner-a')<>1
   OR paws_api.HasOwnerDeveloperSupport(N'support-owner-b')<>0
   OR paws_api.HasOwnerDeveloperSupport(N'SUPPORT-OWNER-A')<>0
   OR EXISTS(SELECT 1 FROM paws.UserProfile WHERE FirebaseUid=N'support-owner-a' AND BaseRole<>N'adfa_general')
   OR (SELECT COUNT(*) FROM paws.AuditEvent WHERE EventType=N'owner_developer_support_grant')<>1
    THROW 53323, 'Grant scope, role preservation or idempotency failed.', 1;

CREATE USER owner_support_runtime_fixture WITHOUT LOGIN;
ALTER ROLE paws_runtime_read ADD MEMBER owner_support_runtime_fixture;
DECLARE @RuntimeReadsGrant bit, @RuntimeCanSetGrant int;
EXECUTE AS USER=N'owner_support_runtime_fixture';
SELECT @RuntimeReadsGrant=paws_api.HasOwnerDeveloperSupport(N'support-owner-a'),
       @RuntimeCanSetGrant=HAS_PERMS_BY_NAME(N'paws_api.SetOwnerDeveloperSupportGrant',N'OBJECT',N'EXECUTE');
REVERT;
IF @RuntimeReadsGrant<>1 OR ISNULL(@RuntimeCanSetGrant,0)<>0
    THROW 53324, 'Runtime grant visibility or mutation boundary failed.', 1;

DECLARE @Context uniqueidentifier=NEWID(), @Operation uniqueidentifier=NEWID();
INSERT paws.SupportContext (ContextId,ActorUid,TargetUid,Reason,ExpiresAtUtc)
VALUES(@Context,N'support-owner-a',N'support-owner-b',N'Isolated support',DATEADD(minute,30,SYSUTCDATETIME()));
INSERT paws.SupportOperation (OperationId,ContextId,ActorUid,TargetUid,Route)
VALUES(@Operation,@Context,N'support-owner-a',N'support-owner-b',N'PATCH /api/v1/sessions/synthetic');
EXEC paws_api.UndoSupportOperation @OperationId=@Operation, @ActorUid=N'support-owner-a';
IF NOT EXISTS (SELECT 1 FROM paws.SupportOperation WHERE OperationId=@Operation AND UndoActorUid=N'support-owner-a')
    THROW 53325, 'The granted Owner could not undo its own operation.', 1;

EXEC paws_api.SetOwnerDeveloperSupportGrant
    @OwnerUid=N'support-owner-a', @ExpectedEmail=N'owner-a@example.test', @Enabled=0, @Reason=N'Isolated revoke';
DECLARE @RevokedUndoDenied bit=0;
BEGIN TRY
    EXEC paws_api.UndoSupportOperation @OperationId=@Operation, @ActorUid=N'support-owner-a';
END TRY
BEGIN CATCH
    IF ERROR_NUMBER()<>53303 THROW;
    SET @RevokedUndoDenied=1;
END CATCH;
IF @RevokedUndoDenied<>1 OR paws_api.HasOwnerDeveloperSupport(N'support-owner-a')<>0
   OR EXISTS (SELECT 1 FROM paws.SupportContext WHERE ContextId=@Context AND EndedAtUtc IS NULL)
    THROW 53326, 'A revoked actor still has support privileges.', 1;

EXEC paws_api.SetOwnerDeveloperSupportGrant
    @OwnerUid=N'support-owner-a', @ExpectedEmail=N'owner-a@example.test', @Enabled=1, @Reason=N'Isolated regrant';
UPDATE paws.UserProfile SET BaseRole=N'adfa_regular' WHERE FirebaseUid=N'support-owner-a';
UPDATE paws.UserProfile SET BaseRole=N'adfa_general' WHERE FirebaseUid=N'support-owner-a';
IF paws_api.HasOwnerDeveloperSupport(N'support-owner-a')<>0
    THROW 53327, 'Restoring an edited profile revived the old grant.', 1;

SET @Context=NEWID();
INSERT paws.SupportContext (ContextId,ActorUid,TargetUid,Reason,ExpiresAtUtc)
VALUES(@Context,N'support-owner-a',N'support-owner-b',N'Prior active support',DATEADD(minute,30,SYSUTCDATETIME()));
EXEC paws_api.SetOwnerDeveloperSupportGrant
    @OwnerUid=N'support-owner-a', @ExpectedEmail=N'owner-a@example.test', @Enabled=1, @Reason=N'Isolated stale grant replacement';
IF paws_api.HasOwnerDeveloperSupport(N'support-owner-a')<>1
   OR EXISTS (SELECT 1 FROM paws.SupportContext WHERE ContextId=@Context AND EndedAtUtc IS NULL)
    THROW 53328, 'Grant replacement revived an old context.', 1;

PRINT 'OWNER_DEVELOPER_SUPPORT_SQL_OK';
