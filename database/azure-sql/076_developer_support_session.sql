:ON ERROR EXIT
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET LOCK_TIMEOUT 5000;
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
-- Only metadata is evaluated in the owner's context so a runtime with no visibility of
-- a newly added business table can still fail closed. No business rows are returned.
CREATE OR ALTER FUNCTION paws_api.DeveloperSupportCaptureCoverage()
RETURNS @state TABLE (tableId int PRIMARY KEY, tableName sysname, needsGuard bit, guardEnabled bit)
WITH EXECUTE AS OWNER
AS
BEGIN
    INSERT @state
    SELECT t.object_id,t.name,
        CASE WHEN cap.object_id IS NOT NULL AND cap.is_disabled=0 AND cap.is_instead_of_trigger=0
              AND reg.ColumnsSql=shape.columnsSql AND reg.TypedSql=shape.typedSql
              AND reg.UpdateSql=shape.updateSql AND reg.HasIdentity=shape.hasIdentity THEN 0 ELSE 1 END,
        CASE WHEN g.object_id IS NOT NULL AND g.is_disabled=0 AND g.is_instead_of_trigger=0 THEN 1 ELSE 0 END
    FROM sys.tables AS t
    LEFT JOIN sys.triggers AS cap ON cap.parent_id=t.object_id AND cap.name=CONCAT(N'SupportCapture_',t.object_id)
    LEFT JOIN sys.triggers AS g ON g.parent_id=t.object_id AND g.name=CONCAT(N'SupportGuard076_',t.object_id)
    LEFT JOIN paws.SupportTable AS reg ON reg.TableName=QUOTENAME(N'paws')+N'.'+QUOTENAME(t.name)
    OUTER APPLY (
        SELECT STRING_AGG(CONVERT(nvarchar(max),QUOTENAME(c.name)),N',') WITHIN GROUP(ORDER BY c.column_id) AS columnsSql,
            STRING_AGG(CONVERT(nvarchar(max),QUOTENAME(c.name)+N' '+CASE
                WHEN ty.name=N'binary' THEN N'varchar(max)'
                WHEN ty.name IN(N'nvarchar',N'nchar',N'varchar',N'char') THEN ty.name+N'('+CASE WHEN c.max_length=-1 THEN N'max'
                    ELSE CONVERT(nvarchar(10),IIF(ty.name IN(N'nvarchar',N'nchar'),c.max_length/2,c.max_length)) END+N')'
                WHEN ty.name IN(N'decimal',N'numeric') THEN ty.name+N'('+CONVERT(nvarchar(10),c.precision)+N','+CONVERT(nvarchar(10),c.scale)+N')'
                WHEN ty.name IN(N'datetime2',N'datetimeoffset',N'time') THEN ty.name+N'('+CONVERT(nvarchar(10),c.scale)+N')'
                ELSE ty.name END+N' ''$."'+REPLACE(c.name,N'''',N'''''')+N'"'''),N',') WITHIN GROUP(ORDER BY c.column_id) AS typedSql,
            STRING_AGG(CONVERT(nvarchar(max),CASE WHEN c.is_identity=0 AND pk.column_id IS NULL THEN QUOTENAME(c.name)+N'='+
                CASE WHEN ty.name=N'binary' THEN N'CONVERT(binary('+CONVERT(nvarchar(10),c.max_length)+N'),r.'+QUOTENAME(c.name)+N',1)'
                ELSE N'r.'+QUOTENAME(c.name) END END),N',') WITHIN GROUP(ORDER BY c.column_id) AS updateSql,
            MAX(CONVERT(int,c.is_identity)) AS hasIdentity
        FROM sys.columns AS c JOIN sys.types AS ty ON ty.user_type_id=c.user_type_id
        LEFT JOIN (SELECT ic.object_id,ic.column_id FROM sys.indexes AS ix JOIN sys.index_columns AS ic
                   ON ic.object_id=ix.object_id AND ic.index_id=ix.index_id WHERE ix.is_primary_key=1) AS pk
          ON pk.object_id=c.object_id AND pk.column_id=c.column_id
        WHERE c.object_id=t.object_id AND c.is_computed=0 AND c.system_type_id<>189
    ) AS shape
    WHERE t.schema_id=SCHEMA_ID(N'paws') AND t.name NOT IN(N'AuditEvent',N'SupportContext',N'SupportOperation',N'SupportChange');
    RETURN;
END;
GO
-- 034 captured the tables and columns present when it ran. A support transaction
-- touching a later or changed table must roll back even if it also changed a captured table.
DECLARE @tableId int,@table sysname,@needs bit,@guard sysname,@statement nvarchar(max);
DECLARE guard_tables CURSOR LOCAL FAST_FORWARD FOR
    SELECT tableId,tableName,needsGuard FROM paws_api.DeveloperSupportCaptureCoverage();
OPEN guard_tables;
FETCH NEXT FROM guard_tables INTO @tableId,@table,@needs;
WHILE @@FETCH_STATUS=0
BEGIN
    SET @guard=QUOTENAME(N'paws')+N'.'+QUOTENAME(CONCAT(N'SupportGuard076_',@tableId));
    IF OBJECT_ID(@guard) IS NOT NULL AND NOT EXISTS
       (SELECT 1 FROM sys.triggers WHERE object_id=OBJECT_ID(@guard) AND parent_id=@tableId
        AND CHARINDEX(N'PAWS_076_CAPTURE_GUARD',OBJECT_DEFINITION(object_id))>0)
        THROW 53344,'Unexpected support guard object.',1;
    IF @needs=1
    BEGIN
        SET @statement=N'CREATE OR ALTER TRIGGER '+@guard+N' ON paws.'+QUOTENAME(@table)+N' AFTER INSERT,UPDATE,DELETE AS
          BEGIN /* PAWS_076_CAPTURE_GUARD */
            IF SESSION_CONTEXT(N''paws_support_operation'') IS NULL RETURN;
            IF EXISTS(SELECT 1 FROM inserted) OR EXISTS(SELECT 1 FROM deleted)
              THROW 53302,''This business table has no current support recovery projection.'',1;
          END;';
        EXEC sys.sp_executesql @statement;
        SET @statement=N'ENABLE TRIGGER '+@guard+N' ON paws.'+QUOTENAME(@table)+N';';
        EXEC sys.sp_executesql @statement;
    END
    ELSE IF OBJECT_ID(@guard,N'TR') IS NOT NULL
    BEGIN
        SET @statement=N'DROP TRIGGER '+@guard+N';';
        EXEC sys.sp_executesql @statement;
    END;
    FETCH NEXT FROM guard_tables INTO @tableId,@table,@needs;
END;
CLOSE guard_tables;
DEALLOCATE guard_tables;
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
            SELECT 1 FROM paws.UserProfile AS actor WITH (UPDLOCK,HOLDLOCK)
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
CREATE OR ALTER PROCEDURE paws_api.EndDeveloperSupportContext
    @ContextId uniqueidentifier, @ActorUid nvarchar(256)
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE paws.SupportContext SET EndedAtUtc=SYSUTCDATETIME()
    WHERE ContextId=@ContextId AND ActorUid COLLATE Latin1_General_100_BIN2=@ActorUid
      AND DATALENGTH(ActorUid)=DATALENGTH(@ActorUid) AND EndedAtUtc IS NULL;
END;
GO
IF COL_LENGTH(N'paws.SupportOperation',N'CompletionPending') IS NULL
    ALTER TABLE paws.SupportOperation ADD CompletionPending bit NOT NULL
        CONSTRAINT DF_SupportOperation_CompletionPending DEFAULT (0) WITH VALUES;
GO
CREATE OR ALTER PROCEDURE paws_api.BeginDeveloperSupportOperation
    @OperationId uniqueidentifier, @ContextId uniqueidentifier, @ActorUid nvarchar(256), @Route nvarchar(512)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    IF @@TRANCOUNT=0 OR @OperationId IS NULL THROW 53343,'A support mutation transaction is required.',1;
    IF EXISTS (SELECT 1 FROM paws_api.DeveloperSupportCaptureCoverage() WHERE needsGuard=1 AND guardEnabled=0)
        THROW 53302,'Support capture coverage changed. Reconcile the University support migration.',1;
    IF NOT EXISTS (SELECT 1 FROM paws.UserProfile WITH (UPDLOCK,HOLDLOCK)
                   WHERE FirebaseUid COLLATE Latin1_General_100_BIN2=@ActorUid AND DATALENGTH(FirebaseUid)=DATALENGTH(@ActorUid)
                     AND Active=1 AND MustChangePassword=0 AND (BaseRole=N'developer' OR paws_api.HasOwnerDeveloperSupport(FirebaseUid)=1))
        THROW 53303,'Developer Support access is required.',1;
    INSERT paws.SupportOperation(OperationId,ContextId,ActorUid,TargetUid,Route,CompletionPending)
    SELECT @OperationId,c.ContextId,c.ActorUid,c.TargetUid,@Route,1 FROM paws.SupportContext AS c WITH (UPDLOCK,HOLDLOCK)
    WHERE c.ContextId=@ContextId AND c.ActorUid COLLATE Latin1_General_100_BIN2=@ActorUid
      AND DATALENGTH(c.ActorUid)=DATALENGTH(@ActorUid) AND c.EndedAtUtc IS NULL AND c.ExpiresAtUtc>SYSUTCDATETIME();
    IF @@ROWCOUNT<>1 THROW 53303,'The support context is no longer active.',1;
    EXEC sys.sp_set_session_context @key=N'paws_support_operation',@value=@OperationId;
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
    UPDATE o SET CompletionPending=0,@target=o.TargetUid,@context=o.ContextId
    FROM paws.SupportOperation AS o JOIN paws.SupportContext AS c ON c.ContextId=o.ContextId
    JOIN paws.UserProfile AS actor WITH (UPDLOCK,HOLDLOCK) ON actor.FirebaseUid=o.ActorUid
    WHERE o.OperationId=@OperationId AND o.UndoneAtUtc IS NULL AND o.CompletionPending=1
      AND actor.Active=1 AND actor.MustChangePassword=0 AND (actor.BaseRole=N'developer' OR paws_api.HasOwnerDeveloperSupport(actor.FirebaseUid)=1)
      AND c.EndedAtUtc IS NULL AND c.ExpiresAtUtc>SYSUTCDATETIME()
      AND o.ActorUid COLLATE Latin1_General_100_BIN2=@ActorUid AND DATALENGTH(o.ActorUid)=DATALENGTH(@ActorUid)
      AND c.ActorUid COLLATE Latin1_General_100_BIN2=o.ActorUid AND c.TargetUid COLLATE Latin1_General_100_BIN2=o.TargetUid;
    IF @context IS NULL THROW 53303,'Support operation or actor changed.',1;

    -- Undo 074 issues its guarded restoration under the caller. An ordinary domain
    -- procedure can succeed through ownership chaining even when its inverse cannot.
    -- Check the captured tables before the surrounding business transaction commits.
    DECLARE @affected TABLE (tableName nvarchar(260) PRIMARY KEY, needsDelete bit, needsUpdate bit, needsInsert bit);
    INSERT @affected
    SELECT TableName, MAX(IIF(BeforeJson IS NULL,1,0)),
           MAX(IIF(BeforeJson IS NOT NULL AND AfterJson IS NOT NULL,1,0)), MAX(IIF(AfterJson IS NULL,1,0))
    FROM paws.SupportChange WHERE OperationId=@OperationId GROUP BY TableName;
    IF EXISTS (
        SELECT 1 FROM @affected AS a
        LEFT JOIN paws.SupportTable AS enrolled ON enrolled.TableName=a.tableName
        WHERE enrolled.TableName IS NULL OR OBJECT_ID(a.tableName,N'U') IS NULL
           OR (a.needsDelete=1 AND ISNULL(HAS_PERMS_BY_NAME(a.tableName,N'OBJECT',N'DELETE'),0)<>1)
           OR (a.needsInsert=1 AND (ISNULL(HAS_PERMS_BY_NAME(a.tableName,N'OBJECT',N'INSERT'),0)<>1
               OR (enrolled.HasIdentity=1 AND ISNULL(HAS_PERMS_BY_NAME(a.tableName,N'OBJECT',N'ALTER'),0)<>1)))
           OR EXISTS (
               SELECT 1 FROM sys.columns AS col
               WHERE col.object_id=OBJECT_ID(a.tableName) AND col.is_computed=0 AND col.system_type_id<>189
                 AND (ISNULL(HAS_PERMS_BY_NAME(a.tableName,N'OBJECT',N'SELECT',col.name,N'COLUMN'),0)<>1
                      OR (a.needsUpdate=1 AND col.is_identity=0
                          AND ISNULL(HAS_PERMS_BY_NAME(a.tableName,N'OBJECT',N'UPDATE',col.name,N'COLUMN'),0)<>1
                          AND NOT EXISTS (SELECT 1 FROM sys.indexes AS ix
                                          JOIN sys.index_columns AS ic ON ic.object_id=ix.object_id AND ic.index_id=ix.index_id
                                          WHERE ix.object_id=col.object_id AND ix.is_primary_key=1 AND ic.column_id=col.column_id)))
           )
    ) THROW 53302,'The runtime cannot safely restore this support operation.',1;

    EXEC sys.sp_set_session_context @key=N'paws_support_operation',@value=NULL;
    INSERT paws.AuditEvent(AuditEventId,EventType,EntityType,EntityId,ActorFirebaseUid,OccurredAtUtc,MetadataJson)
    VALUES(NEWID(),N'developer_support_operation',N'support_operation',CONVERT(nvarchar(36),@OperationId),
           @ActorUid,SYSUTCDATETIME(),(SELECT @target AS targetUid,@context AS contextId FOR JSON PATH,WITHOUT_ARRAY_WRAPPER));
END;
GO
-- Membership is assigned separately to the approved service database user.
GRANT EXECUTE ON OBJECT::paws_api.StartDeveloperSupportContext TO paws_runtime_developer_support;
GRANT EXECUTE ON OBJECT::paws_api.EndDeveloperSupportContext TO paws_runtime_developer_support;
GRANT EXECUTE ON OBJECT::paws_api.BeginDeveloperSupportOperation TO paws_runtime_developer_support;
GRANT EXECUTE ON OBJECT::paws_api.CompleteDeveloperSupportOperation TO paws_runtime_developer_support;
GRANT EXECUTE ON OBJECT::paws_api.UndoSupportOperation TO paws_runtime_developer_support;
GRANT SELECT ON OBJECT::paws.SupportContext (ContextId,ActorUid,TargetUid,Reason,ExpiresAtUtc,EndedAtUtc) TO paws_runtime_developer_support;
GRANT SELECT ON OBJECT::paws.SupportOperation (OperationId,ContextId,ActorUid,TargetUid,Route,CreatedAtUtc,UndoneAtUtc) TO paws_runtime_developer_support;
GRANT SELECT ON OBJECT::paws.SupportChange (OperationId) TO paws_runtime_developer_support;
COMMIT;
