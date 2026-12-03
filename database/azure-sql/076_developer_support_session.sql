:ON ERROR EXIT
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'VetMed-Ops'
    OR OBJECT_ID(N'paws_api.HasOwnerDeveloperSupport',N'FN') IS NULL
    OR OBJECT_ID(N'paws_api.UndoSupportOperation',N'P') IS NULL
    OR COL_LENGTH(N'paws.Faculty',N'ActivationDate') IS NULL
    OR (SELECT COUNT(*) FROM sys.schemas WHERE name IN(N'paws',N'paws_api') AND principal_id=DATABASE_PRINCIPAL_ID(N'dbo'))<>2
    THROW 53340,'Verify the University database, schema owners and migration 074.',1;

BEGIN TRANSACTION;
IF DATABASE_PRINCIPAL_ID(N'paws_runtime_developer_support') IS NULL
    CREATE ROLE paws_runtime_developer_support AUTHORIZATION dbo;
IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name=N'paws_runtime_developer_support'
               AND type='R' AND owning_principal_id=DATABASE_PRINCIPAL_ID(N'dbo'))
    THROW 53340,'Unexpected principal for the Developer Support runtime role.',1;
GO
CREATE OR ALTER PROCEDURE paws_api.StartDeveloperSupportContext
    @ContextId uniqueidentifier,
    @ActorUid nvarchar(256),
    @TargetUid nvarchar(256),
    @Reason nvarchar(max)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    IF @ContextId IS NULL OR @Reason IS NULL OR DATALENGTH(@Reason)>2000
       OR NULLIF(LTRIM(RTRIM(REPLACE(REPLACE(REPLACE(@Reason,NCHAR(9),N' '),NCHAR(10),N' '),NCHAR(13),N' '))),N'') IS NULL
        THROW 53341,'A context identifier and a support reason of up to 1000 characters are required.',1;

    BEGIN TRY
        BEGIN TRANSACTION;
        IF NOT EXISTS (
            SELECT 1 FROM paws.UserProfile AS actor WITH (HOLDLOCK)
            WHERE actor.FirebaseUid=@ActorUid AND actor.FirebaseUid COLLATE Latin1_General_100_BIN2=@ActorUid
              AND DATALENGTH(actor.FirebaseUid)=DATALENGTH(@ActorUid)
              AND actor.Active=1 AND actor.MustChangePassword=0
              AND (actor.BaseRole=N'developer' OR paws_api.HasOwnerDeveloperSupport(actor.FirebaseUid)=1)
        ) THROW 53303,'Developer Support access is required.',1;

        IF NOT EXISTS (
            SELECT 1 FROM paws.UserProfile AS target WITH (HOLDLOCK)
            LEFT JOIN paws.Faculty AS faculty WITH (HOLDLOCK) ON faculty.FacultyId=target.FacultyId
            WHERE target.FirebaseUid=@TargetUid AND target.FirebaseUid COLLATE Latin1_General_100_BIN2=@TargetUid
              AND DATALENGTH(target.FirebaseUid)=DATALENGTH(@TargetUid)
              AND target.Active=1 AND target.MustChangePassword=0
              AND (LOWER(LTRIM(RTRIM(target.BaseRole))) IN
                    (N'owner',N'adfa_general',N'administrator',N'admin',N'adfa_regular',N'developer',N'adc',N'lab')
                OR (LOWER(LTRIM(RTRIM(target.BaseRole))) IN (N'faculty',N'hicc',N'visc')
                    AND faculty.Active=1 AND (faculty.ActivationDate IS NULL OR
                        faculty.ActivationDate<=CONVERT(date,SYSDATETIMEOFFSET() AT TIME ZONE 'Mountain Standard Time'))))
        ) THROW 53303,'Target account unavailable.',1;

        DECLARE @now datetime2=SYSUTCDATETIME();
        INSERT paws.SupportContext(ContextId,ActorUid,TargetUid,Reason,CreatedAtUtc,ExpiresAtUtc)
        VALUES(@ContextId,@ActorUid,@TargetUid,@Reason,@now,DATEADD(minute,30,@now));
        INSERT paws.AuditEvent(AuditEventId,EventType,EntityType,EntityId,ActorFirebaseUid,OccurredAtUtc,MetadataJson)
        VALUES(NEWID(),N'developer_support_start',N'support_context',CONVERT(nvarchar(36),@ContextId),@ActorUid,@now,
               (SELECT @TargetUid AS targetUid FOR JSON PATH,WITHOUT_ARRAY_WRAPPER));
        COMMIT;
    END TRY
    BEGIN CATCH
        IF XACT_STATE()<>0 ROLLBACK;
        THROW;
    END CATCH;
END;
GO
CREATE OR ALTER PROCEDURE paws_api.CompleteDeveloperSupportOperation
    @OperationId uniqueidentifier,
    @ActorUid nvarchar(256)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @current uniqueidentifier=TRY_CONVERT(uniqueidentifier,SESSION_CONTEXT(N'paws_support_operation'));
    IF @@TRANCOUNT=0 OR @OperationId IS NULL OR @current IS NULL OR @current<>@OperationId
        THROW 53343,'Support completion requires its active operation transaction.',1;

    DECLARE @target nvarchar(128),@context uniqueidentifier;
    SELECT @target=o.TargetUid,@context=o.ContextId
    FROM paws.SupportOperation AS o JOIN paws.SupportContext AS c ON c.ContextId=o.ContextId
    WHERE o.OperationId=@OperationId AND o.UndoneAtUtc IS NULL
      AND o.ActorUid COLLATE Latin1_General_100_BIN2=@ActorUid AND DATALENGTH(o.ActorUid)=DATALENGTH(@ActorUid)
      AND c.ActorUid COLLATE Latin1_General_100_BIN2=o.ActorUid AND c.TargetUid COLLATE Latin1_General_100_BIN2=o.TargetUid;
    IF @context IS NULL THROW 53303,'Support operation or actor changed.',1;

    EXEC sys.sp_set_session_context @key=N'paws_support_operation',@value=NULL;
    INSERT paws.AuditEvent(AuditEventId,EventType,EntityType,EntityId,ActorFirebaseUid,OccurredAtUtc,MetadataJson)
    VALUES(NEWID(),N'developer_support_operation',N'support_operation',CONVERT(nvarchar(36),@OperationId),
           @ActorUid,SYSUTCDATETIME(),(SELECT @target AS targetUid,@context AS contextId FOR JSON PATH,WITHOUT_ARRAY_WRAPPER));
END;
GO
-- Membership is assigned separately to the approved service database user.
GRANT EXECUTE ON OBJECT::paws_api.StartDeveloperSupportContext TO paws_runtime_developer_support;
GRANT EXECUTE ON OBJECT::paws_api.CompleteDeveloperSupportOperation TO paws_runtime_developer_support;
GRANT EXECUTE ON OBJECT::paws_api.UndoSupportOperation TO paws_runtime_developer_support;
GRANT SELECT ON OBJECT::paws.SupportContext (ContextId,ActorUid,TargetUid,Reason,ExpiresAtUtc,EndedAtUtc) TO paws_runtime_developer_support;
GRANT UPDATE ON OBJECT::paws.SupportContext (EndedAtUtc) TO paws_runtime_developer_support;
GRANT SELECT ON OBJECT::paws.SupportOperation (OperationId,ContextId,ActorUid,TargetUid,Route,CreatedAtUtc,UndoneAtUtc) TO paws_runtime_developer_support;
GRANT INSERT ON OBJECT::paws.SupportOperation TO paws_runtime_developer_support;
GRANT SELECT ON OBJECT::paws.SupportChange (OperationId) TO paws_runtime_developer_support;
COMMIT;
