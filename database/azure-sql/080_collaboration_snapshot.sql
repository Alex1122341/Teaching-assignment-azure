:ON ERROR EXIT
-- Offline snapshot foundation only. No runtime grants, service binding, or backfill.
-- Stage one consistent source snapshot; canonical JSON excludes document metadata
-- (id, version and audit changedAt). Preserve array order, unresolved UIDs and
-- timestamp precision. Missing center = no row, projected as 'none' by the reader.
-- Reconcile source counts, ordered IDs, versions and payload hashes before cutover.
-- This is NOT a live write path. Future commands must recheck trusted SQL actor,
-- access/scope and expected version on EVERY retry inside the same transaction as
-- state change and audit append. Never return raw staged payloads to callers.
SET NOCOUNT ON;
SET ANSI_NULLS, ANSI_PADDING, ANSI_WARNINGS, ARITHABORT, CONCAT_NULL_YIELDS_NULL, QUOTED_IDENTIFIER ON;
SET NUMERIC_ROUNDABORT OFF;
SET XACT_ABORT ON;
IF DB_NAME()<>N'VetMed-Ops' OR @@TRANCOUNT<>0 OR SCHEMA_ID(N'paws_collab') IS NOT NULL
 THROW 58000,'080 requires a clean PAWS target and its own transaction.',1;
BEGIN TRANSACTION;
EXEC(N'CREATE SCHEMA paws_collab AUTHORIZATION dbo;');
-- Prevent inherited database reader/writer permissions reaching raw history.
-- The database owner runs the offline import; there is no runtime principal.
DENY SELECT, INSERT, UPDATE, DELETE, EXECUTE ON SCHEMA::paws_collab TO public;
CREATE TABLE paws_collab.Document(
 Kind varchar(6) COLLATE Latin1_General_100_BIN2 NOT NULL,
 DocumentId varchar(128) COLLATE Latin1_General_100_BIN2 NOT NULL,
 VersionToken varchar(22) COLLATE Latin1_General_100_BIN2 NOT NULL,
 PayloadJson nvarchar(max) NOT NULL CHECK(ISJSON(PayloadJson)=1),
 OwnerUid AS CONVERT(nvarchar(128),JSON_VALUE(PayloadJson,'$.ownerUid')) COLLATE Latin1_General_100_BIN2 PERSISTED,
 PRIMARY KEY(Kind,DocumentId),
 CHECK(Kind='group' OR (Kind='center' AND DocumentId='information_center'))
);
CREATE INDEX IX_Document_Owner ON paws_collab.Document(OwnerUid,Kind,DocumentId);
CREATE TABLE paws_collab.Audit(
 AuditId varchar(128) COLLATE Latin1_General_100_BIN2 NOT NULL PRIMARY KEY,
 ChangedSeconds bigint NOT NULL CHECK(ChangedSeconds BETWEEN -62135596800 AND 253402300799),
 ChangedNanos int NOT NULL CHECK(ChangedNanos BETWEEN 0 AND 999999999),
 PayloadJson nvarchar(max) NOT NULL CHECK(ISJSON(PayloadJson)=1),
 ActorUid AS CONVERT(nvarchar(128),JSON_VALUE(PayloadJson,'$.changedBy')) COLLATE Latin1_General_100_BIN2 PERSISTED
);
CREATE INDEX IX_Audit_Cursor ON paws_collab.Audit(ChangedSeconds DESC,ChangedNanos DESC,AuditId DESC);
GO
CREATE TRIGGER paws_collab.ImmutableAudit ON paws_collab.Audit INSTEAD OF UPDATE,DELETE
AS
BEGIN
 SET NOCOUNT ON;
 SET XACT_ABORT OFF;
 THROW 58003,'Snapshot history is append-only.',1;
END;
GO
CREATE PROCEDURE paws_collab.StageSnapshot
 @Kind nvarchar(max), @Id nvarchar(max), @Json nvarchar(max),
 @Version nvarchar(max)=NULL,@Seconds bigint=NULL,@Nanos int=NULL
AS
BEGIN
 SET NOCOUNT ON;
 SET XACT_ABORT ON;
 -- Check transaction ownership separately from payload validation. The caller
 -- must never mistake an ambient transaction for malformed snapshot data.
 IF @@TRANCOUNT<>0 THROW 58006,'Snapshot staging requires its own transaction.',1;
 IF @Kind IS NULL OR @Kind COLLATE Latin1_General_100_BIN2 NOT IN(N'group',N'center',N'audit')
  OR DATALENGTH(@Kind)<>2*LEN(@Kind)
  THROW 58001,'Invalid snapshot kind.',1;
 IF @Id IS NULL OR DATALENGTH(@Id) NOT BETWEEN 2 AND 256
  OR DATALENGTH(@Id)<>2*LEN(@Id)
  -- Validate a copy only: avoid LIKE bracket semantics for literal '_' and '-'.
  OR REPLACE(REPLACE(@Id COLLATE Latin1_General_100_BIN2,N'_',N'0'),N'-',N'0') LIKE N'%[^A-Za-z0-9]%'
  THROW 58001,'Invalid snapshot identifier.',2;
 IF @Json IS NULL OR ISJSON(@Json)<>1 OR LEFT(LTRIM(@Json),1)<>N'{'
  THROW 58001,'Invalid snapshot JSON object.',3;
 DECLARE @key varchar(128)=CONVERT(varchar(128),@Id),@type varchar(6)=CONVERT(varchar(6),@Kind);
 IF EXISTS(SELECT 1 FROM OPENJSON(@Json) WHERE [key] IN ('id','version') OR (@type='audit' AND [key]='changedAt'))
  THROW 58001,'Document metadata must not shadow snapshot keys.',1;
 IF @type='audit'
 BEGIN
  IF @Version IS NOT NULL OR @Seconds IS NULL OR @Nanos IS NULL
   OR EXISTS(SELECT 1 FROM OPENJSON(@Json) WHERE [key]='changedBy' AND ([type] NOT IN(0,1) OR DATALENGTH(value) NOT BETWEEN 2 AND 256 OR DATALENGTH(value)<>DATALENGTH(RTRIM(value))))
   THROW 58001,'Invalid audit metadata.',1;
 END
 ELSE
 BEGIN
  IF @Seconds IS NOT NULL OR @Nanos IS NOT NULL OR @Version IS NULL OR DATALENGTH(@Version) NOT BETWEEN 22 AND 44
   OR @Version COLLATE Latin1_General_100_BIN2 LIKE N'%[^0-9.]%' OR LEN(@Version)-LEN(REPLACE(@Version,'.',''))<>1
   OR CHARINDEX('.',@Version)<>LEN(@Version)-9 OR DATALENGTH(@Version)<>2*LEN(@Version)
   THROW 58001,'Invalid source version.',1;
  IF @type='group' AND (
   NOT EXISTS(SELECT 1 FROM OPENJSON(@Json) WHERE [key]='ownerUid' AND [type]=1 AND DATALENGTH(value) BETWEEN 2 AND 256 AND DATALENGTH(value)=DATALENGTH(RTRIM(value)))
   OR NOT EXISTS(SELECT 1 FROM OPENJSON(@Json) WHERE [key]='name' AND [type]=1)
   OR NOT EXISTS(SELECT 1 FROM OPENJSON(@Json) WHERE [key]='courseIds' AND [type]=4)
   OR NOT EXISTS(SELECT 1 FROM OPENJSON(@Json) WHERE [key]='memberUids' AND [type]=4)
   OR (SELECT COUNT(*) FROM OPENJSON(@Json,'$.memberUids'))>1000
   OR EXISTS(SELECT 1 FROM OPENJSON(@Json,'$.memberUids') WHERE [type]<>1 OR DATALENGTH(value) NOT BETWEEN 2 AND 256 OR DATALENGTH(value)<>DATALENGTH(RTRIM(value))))
   THROW 58001,'Invalid group snapshot.',1;
  IF @type='center' AND (@key COLLATE Latin1_General_100_BIN2<>'information_center'
   OR NOT EXISTS(SELECT 1 FROM OPENJSON(@Json) WHERE [key]='messages' AND [type]=4)
   OR (SELECT COUNT(*) FROM OPENJSON(@Json,'$.messages'))>10)
   THROW 58001,'Invalid center snapshot.',1;
 END;
 IF EXISTS(SELECT 1 FROM OPENJSON(@Json) GROUP BY [key] HAVING COUNT(*)>1)
  THROW 58001,'Ambiguous snapshot keys.',1;
 DECLARE @prior nvarchar(max),@priorVersion varchar(22),@priorSeconds bigint,@priorNanos int;
 -- The caller may catch a replay conflict and continue in this session.
 -- Roll back our own transaction before returning any error to that caller.
 BEGIN TRY
  BEGIN TRANSACTION;
  IF @type='audit'
  BEGIN
   SELECT @prior=PayloadJson,@priorSeconds=ChangedSeconds,@priorNanos=ChangedNanos
    FROM paws_collab.Audit WITH(UPDLOCK,HOLDLOCK) WHERE AuditId=@key;
   IF @prior IS NULL INSERT paws_collab.Audit(AuditId,ChangedSeconds,ChangedNanos,PayloadJson) VALUES(@key,@Seconds,@Nanos,@Json);
  END
  ELSE
  BEGIN
   SELECT @prior=PayloadJson,@priorVersion=VersionToken
    FROM paws_collab.Document WITH(UPDLOCK,HOLDLOCK) WHERE Kind=@type AND DocumentId=@key;
   IF @prior IS NULL INSERT paws_collab.Document(Kind,DocumentId,VersionToken,PayloadJson) VALUES(@type,@key,@Version,@Json);
  END;
  IF @prior IS NOT NULL AND (DATALENGTH(@prior)<>DATALENGTH(@Json) OR CONVERT(varbinary(max),@prior)<>CONVERT(varbinary(max),@Json)
   OR @priorVersion<>@Version OR @priorSeconds<>@Seconds OR @priorNanos<>@Nanos)
   THROW 58002,'Snapshot changed; reconcile source before continuing.',1;
  COMMIT TRANSACTION;
 END TRY
 BEGIN CATCH
  IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
  THROW;
 END CATCH;
END;
GO
COMMIT TRANSACTION;
