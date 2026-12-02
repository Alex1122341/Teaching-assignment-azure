-- An operator may grant Developer Support to a specific active Owner profile.
-- The grant is bound to the current access version and does not change the base role.
:ON ERROR EXIT
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'VetMed-Ops' THROW 53310, 'Developer Support requires the reviewed VetMed-Ops target.', 1;
IF COL_LENGTH(N'paws.UserProfile', N'AccessVersion') IS NULL
   OR OBJECT_ID(N'paws_api.UndoSupportOperation', N'P') IS NULL
   OR DATABASE_PRINCIPAL_ID(N'paws_runtime_read') IS NULL
    THROW 53310, 'Developer Support requires migrations 022, 034 and 060.', 1;

BEGIN TRANSACTION;
IF OBJECT_ID(N'paws.OwnerDeveloperSupportGrant', N'U') IS NULL
BEGIN
    CREATE TABLE paws.OwnerDeveloperSupportGrant (
        FirebaseUid nvarchar(128) NOT NULL CONSTRAINT PK_OwnerDeveloperSupportGrant PRIMARY KEY,
        ProfileAccessVersion binary(8) NOT NULL,
        CONSTRAINT FK_OwnerDeveloperSupportGrant_Profile
            FOREIGN KEY (FirebaseUid) REFERENCES paws.UserProfile(FirebaseUid)
    );
END;
GO
CREATE OR ALTER FUNCTION paws_api.HasOwnerDeveloperSupport (@ActorUid nvarchar(128))
RETURNS bit
AS
BEGIN
    RETURN CONVERT(bit, CASE WHEN EXISTS (
        SELECT 1
        FROM paws.UserProfile AS profile
        JOIN paws.OwnerDeveloperSupportGrant AS grantRecord
          ON grantRecord.FirebaseUid=profile.FirebaseUid
         AND grantRecord.ProfileAccessVersion=profile.AccessVersion
        WHERE profile.FirebaseUid COLLATE Latin1_General_100_BIN2=@ActorUid
          AND profile.Active=1 AND profile.MustChangePassword=0
          AND LOWER(LTRIM(RTRIM(profile.BaseRole))) IN (N'owner',N'adfa_general')
    ) THEN 1 ELSE 0 END);
END;
GO
CREATE OR ALTER PROCEDURE paws_api.SetOwnerDeveloperSupportGrant
    @OwnerUid nvarchar(128),
    @ExpectedEmail nvarchar(256),
    @Enabled bit,
    @Reason nvarchar(1000)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF ISNULL(IS_ROLEMEMBER(N'db_owner'),0)<>1
        THROW 53311, 'Only a database Owner may change this grant.', 1;
    IF @Enabled IS NULL OR NULLIF(LTRIM(RTRIM(@ExpectedEmail)),N'') IS NULL
       OR NULLIF(LTRIM(RTRIM(@Reason)),N'') IS NULL
        THROW 53312, 'Provide the verified identity, requested state and reason.', 1;

    BEGIN TRY
        BEGIN TRANSACTION;
        DECLARE @ProfileVersion binary(8), @BaseRole nvarchar(128), @Active bit, @MustChangePassword bit;
        SELECT @ProfileVersion=AccessVersion, @BaseRole=BaseRole,
               @Active=Active, @MustChangePassword=MustChangePassword
        FROM paws.UserProfile WITH (UPDLOCK,HOLDLOCK)
        WHERE FirebaseUid COLLATE Latin1_General_100_BIN2=@OwnerUid
          AND LOWER(LTRIM(RTRIM(Email)))=LOWER(LTRIM(RTRIM(@ExpectedEmail)));

        IF @ProfileVersion IS NULL
            THROW 53313, 'The reviewed account identifier and email no longer match.', 1;
        IF @Enabled=1 AND (@Active<>1 OR @MustChangePassword<>0
           OR LOWER(LTRIM(RTRIM(@BaseRole))) NOT IN (N'owner',N'adfa_general'))
            THROW 53314, 'Developer Support requires an active Owner without a pending password change.', 1;

        DECLARE @StoredVersion binary(8);
        SELECT @StoredVersion=ProfileAccessVersion
        FROM paws.OwnerDeveloperSupportGrant WITH (UPDLOCK,HOLDLOCK)
        WHERE FirebaseUid COLLATE Latin1_General_100_BIN2=@OwnerUid;

        IF (@Enabled=1 AND @StoredVersion=@ProfileVersion) OR (@Enabled=0 AND @StoredVersion IS NULL)
        BEGIN
            COMMIT;
            SELECT @Enabled AS developerSupportEnabled;
            RETURN;
        END;

        DECLARE @PreviouslyEnabled bit=paws_api.HasOwnerDeveloperSupport(@OwnerUid);
        IF @Enabled=0
            DELETE FROM paws.OwnerDeveloperSupportGrant WHERE FirebaseUid COLLATE Latin1_General_100_BIN2=@OwnerUid;
        ELSE IF @StoredVersion IS NULL
            INSERT paws.OwnerDeveloperSupportGrant (FirebaseUid, ProfileAccessVersion) VALUES (@OwnerUid, @ProfileVersion);
        ELSE
            UPDATE paws.OwnerDeveloperSupportGrant SET ProfileAccessVersion=@ProfileVersion
            WHERE FirebaseUid COLLATE Latin1_General_100_BIN2=@OwnerUid;

        UPDATE paws.SupportContext
        SET EndedAtUtc=SYSUTCDATETIME()
        WHERE ActorUid COLLATE Latin1_General_100_BIN2=@OwnerUid AND EndedAtUtc IS NULL;

        INSERT paws.AuditEvent
            (AuditEventId, EventType, EntityType, EntityId, ActorName, OccurredAtUtc, BeforeJson, AfterJson, MetadataJson)
        VALUES
            (NEWID(), N'owner_developer_support_grant', N'user_profile', @OwnerUid, ORIGINAL_LOGIN(), SYSUTCDATETIME(),
             (SELECT @PreviouslyEnabled AS developerSupportEnabled FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
             (SELECT @Enabled AS developerSupportEnabled FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
             (SELECT @BaseRole AS baseRole, @Reason AS reason FOR JSON PATH, WITHOUT_ARRAY_WRAPPER));

        COMMIT;
        SELECT @Enabled AS developerSupportEnabled;
    END TRY
    BEGIN CATCH
        IF XACT_STATE()<>0 ROLLBACK;
        THROW;
    END CATCH;
END;
GO
CREATE OR ALTER PROCEDURE paws_api.UndoSupportOperation @OperationId uniqueidentifier,@ActorUid nvarchar(128)
AS
BEGIN
 SET NOCOUNT ON; SET XACT_ABORT ON;
 BEGIN TRY
 BEGIN TRANSACTION;
 IF NOT EXISTS (
   SELECT 1 FROM paws.UserProfile WITH (UPDLOCK,HOLDLOCK)
   WHERE FirebaseUid COLLATE Latin1_General_100_BIN2=@ActorUid AND Active=1 AND MustChangePassword=0
     AND (BaseRole=N'developer' OR paws_api.HasOwnerDeveloperSupport(FirebaseUid)=1)
 ) THROW 53303,'Developer Support access is required.',1;
 IF NOT EXISTS(SELECT 1 FROM paws.SupportOperation WITH(UPDLOCK,HOLDLOCK) WHERE OperationId=@OperationId AND ActorUid=@ActorUid AND UndoneAtUtc IS NULL) THROW 53304,'Operation is absent, already undone or belongs to another developer.',1;
 DECLARE @table nvarchar(260),@key nvarchar(max),@before nvarchar(max),@after nvarchar(max),@current nvarchar(max),@cols nvarchar(max),@typed nvarchar(max),@pk nvarchar(max),@set nvarchar(max),@identity bit,@sql nvarchar(max),@read nvarchar(max),@insert nvarchar(max);
 DECLARE changes_cursor CURSOR LOCAL FAST_FORWARD FOR SELECT TableName,KeyJson,BeforeJson,AfterJson FROM paws.SupportChange WHERE OperationId=@OperationId ORDER BY ChangeId DESC;
 OPEN changes_cursor; FETCH NEXT FROM changes_cursor INTO @table,@key,@before,@after;
 WHILE @@FETCH_STATUS=0
 BEGIN
  SELECT @cols=ColumnsSql,@typed=TypedSql,@pk=PredicateSql,@set=UpdateSql,@identity=HasIdentity,@read=ReadSql,@insert=InsertSql FROM paws.SupportTable WHERE TableName=@table;
  IF @cols IS NULL THROW 53302,'Recovery schema is unavailable.',1;
  SET @current=NULL;
  SET @sql=N'SELECT @current=(SELECT '+@read+N' FROM '+@table+N' t WITH(UPDLOCK,HOLDLOCK) CROSS JOIN OPENJSON(@key) WITH('+@typed+N') k WHERE '+@pk+N' FOR JSON PATH,WITHOUT_ARRAY_WRAPPER,INCLUDE_NULL_VALUES);';
  EXEC sys.sp_executesql @sql,N'@key nvarchar(max),@current nvarchar(max) OUTPUT',@key,@current OUTPUT;
  SET @current=NULLIF(@current,N'');
  IF (@current IS NULL AND @after IS NOT NULL) OR (@current IS NOT NULL AND @after IS NULL) OR @current COLLATE Latin1_General_100_BIN2 <> @after COLLATE Latin1_General_100_BIN2 THROW 53305,'Records changed after this operation. Undo refused; no changes restored.',1;
  IF @before IS NULL SET @sql=N'DELETE t FROM '+@table+N' t CROSS JOIN OPENJSON(@key) WITH('+@typed+N') k WHERE '+@pk+N';';
  ELSE IF @after IS NOT NULL SET @sql=N'UPDATE t SET '+@set+N' FROM '+@table+N' t CROSS JOIN OPENJSON(@key) WITH('+@typed+N') k CROSS JOIN OPENJSON(@row) WITH('+@typed+N') r WHERE '+@pk+N';';
  ELSE SET @sql=CASE WHEN @identity=1 THEN N'SET IDENTITY_INSERT '+@table+N' ON;' ELSE N'' END+N'INSERT '+@table+N' ('+@cols+N') SELECT '+@insert+N' FROM OPENJSON(@row) WITH('+@typed+N');'+CASE WHEN @identity=1 THEN N'SET IDENTITY_INSERT '+@table+N' OFF;' ELSE N'' END;
  EXEC sys.sp_executesql @sql,N'@key nvarchar(max),@row nvarchar(max)',@key,@before;
  SET @cols=NULL;
  FETCH NEXT FROM changes_cursor INTO @table,@key,@before,@after;
 END;
 CLOSE changes_cursor; DEALLOCATE changes_cursor;
 UPDATE paws.SupportOperation SET UndoneAtUtc=SYSUTCDATETIME(),UndoActorUid=@ActorUid WHERE OperationId=@OperationId;
 INSERT paws.AuditEvent(AuditEventId,EventType,EntityType,EntityId,ActorFirebaseUid,OccurredAtUtc,MetadataJson) VALUES(NEWID(),N'developer_support_undo',N'support_operation',CONVERT(nvarchar(36),@OperationId),@ActorUid,SYSUTCDATETIME(),N'{"guarded":true}');
 COMMIT;
 END TRY BEGIN CATCH IF XACT_STATE()<>0 ROLLBACK; THROW; END CATCH;
END;
GO
GRANT EXECUTE ON OBJECT::paws_api.HasOwnerDeveloperSupport TO paws_runtime_read;
COMMIT;
