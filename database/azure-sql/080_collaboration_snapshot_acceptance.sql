:ON ERROR EXIT
-- Only the disposable CI fixture creates this marker. No live identities or writes.
SET NOCOUNT ON;
SET ANSI_NULLS, ANSI_PADDING, ANSI_WARNINGS, ARITHABORT, CONCAT_NULL_YIELDS_NULL, QUOTED_IDENTIFIER ON;
SET NUMERIC_ROUNDABORT OFF;
IF DB_NAME()<>N'VetMed-Ops' OR OBJECT_ID(N'dbo.Synthetic080Only',N'U') IS NULL
 THROW 58090,'Synthetic 080 database required.',1;
GO
PRINT '080: group identity and replay';
DECLARE @group nvarchar(max)=N'{"ownerUid":"Owner","name":"Sample","courseIds":["B","A"],"memberUids":["X","x","unresolved"]}';
EXEC paws_collab.StageSnapshot 'group','G',@group,'1700000000.000000001';
EXEC paws_collab.StageSnapshot 'group','G',@group,'1700000000.000000001';
EXEC paws_collab.StageSnapshot 'group','g',N'{"ownerUid":"owner","name":"Second","courseIds":[],"memberUids":[]}','1.000000002';
IF (SELECT COUNT(*) FROM paws_collab.Document WHERE OwnerUid=N'Owner')<>1
 OR NOT EXISTS(SELECT 1 FROM paws_collab.Document WHERE DocumentId='G' AND VersionToken='1700000000.000000001'
  AND JSON_VALUE(PayloadJson,'$.memberUids[2]')=N'unresolved' AND JSON_VALUE(PayloadJson,'$.courseIds[0]')=N'B')
 THROW 58091,'Identity, ordering or replay mismatch.',1;
PRINT '080: drift refusal and transaction cleanup';
BEGIN TRY
 EXEC paws_collab.StageSnapshot 'group','G',@group,'1700000000.000000002';
 THROW 58092,'Source drift accepted.',1;
END TRY BEGIN CATCH IF ERROR_NUMBER()<>58002 THROW; END CATCH;
IF @@TRANCOUNT<>0 OR XACT_STATE()<>0 THROW 58098,'Replay failure leaked an open transaction.',1;
BEGIN TRY
 EXEC paws_collab.StageSnapshot 'group','G',N'{"ownerUid":"owner","name":"Sample","courseIds":[],"memberUids":[]}','1700000000.000000001';
 THROW 58092,'Conflicting replay accepted.',1;
END TRY BEGIN CATCH IF ERROR_NUMBER()<>58002 THROW; END CATCH;
IF @@TRANCOUNT<>0 OR XACT_STATE()<>0 THROW 58098,'Replay failure leaked an open transaction.',1;
PRINT '080: announcement validation';
BEGIN TRY
 EXEC paws_collab.StageSnapshot 'center','information_center',N'{"messages":[]}','none';
 THROW 58092,'Absence sentinel persisted.',1;
END TRY BEGIN CATCH IF ERROR_NUMBER()<>58001 THROW; END CATCH;
BEGIN TRY
 EXEC paws_collab.StageSnapshot 'center','information_center',N'{"messages":[1,2,3,4,5,6,7,8,9,10,11]}','1.000000003';
 THROW 58092,'Oversized message list accepted.',1;
END TRY BEGIN CATCH IF ERROR_NUMBER()<>58001 THROW; END CATCH;
IF EXISTS(SELECT 1 FROM paws_collab.Document WHERE Kind='center') THROW 58093,'Failed stage left state.',1;
EXEC paws_collab.StageSnapshot 'center','information_center',N'{"messages":[]}','1.000000003';
PRINT '080: audit ordering and exclusive cursor';
EXEC paws_collab.StageSnapshot 'audit','A',N'{"action":"legacy"}',NULL,42,11;
EXEC paws_collab.StageSnapshot 'audit','a',N'{"changedBy":"Owner"}',NULL,42,11;
EXEC paws_collab.StageSnapshot 'audit','a',N'{"changedBy":"Owner"}',NULL,42,11;
EXEC paws_collab.StageSnapshot 'audit','B',N'{"changedBy":"owner"}',NULL,42,12;
IF (SELECT COUNT(*) FROM paws_collab.Audit WHERE ActorUid=N'Owner')<>1 THROW 58094,'Actor mismatch.',1;
DECLARE @ids varchar(max);
SELECT @ids=STRING_AGG(AuditId,',') WITHIN GROUP(ORDER BY ChangedSeconds DESC,ChangedNanos DESC,AuditId DESC) FROM paws_collab.Audit;
IF @ids IS NULL OR @ids COLLATE Latin1_General_100_BIN2<>'B,a,A' THROW 58094,'Timestamp or tie ordering lost.',1;
IF (SELECT COUNT(*) FROM paws_collab.Audit a JOIN paws_collab.Audit c ON c.AuditId='a'
 WHERE a.ChangedSeconds<c.ChangedSeconds OR (a.ChangedSeconds=c.ChangedSeconds AND
   (a.ChangedNanos<c.ChangedNanos OR (a.ChangedNanos=c.ChangedNanos AND a.AuditId<c.AuditId))))<>1
 THROW 58094,'Cursor is not exclusive.',1;
PRINT '080: immutable audit';
BEGIN TRY
 DELETE FROM paws_collab.Audit WHERE AuditId='A';
 THROW 58095,'Audit mutation allowed.',1;
END TRY BEGIN CATCH IF ERROR_NUMBER()<>58003 THROW; END CATCH;
PRINT '080: inherited permissions';
CREATE USER Synthetic080Runtime WITHOUT LOGIN;
ALTER ROLE db_datareader ADD MEMBER Synthetic080Runtime;
ALTER ROLE db_datawriter ADD MEMBER Synthetic080Runtime;
EXECUTE AS USER='Synthetic080Runtime';
IF COALESCE(HAS_PERMS_BY_NAME('paws_collab.Audit','OBJECT','SELECT'),0)=1
 OR COALESCE(HAS_PERMS_BY_NAME('paws_collab.Document','OBJECT','SELECT'),0)=1
 OR COALESCE(HAS_PERMS_BY_NAME('paws_collab.Document','OBJECT','UPDATE'),0)=1
 OR COALESCE(HAS_PERMS_BY_NAME('paws_collab.Audit','OBJECT','INSERT'),0)=1
 OR COALESCE(HAS_PERMS_BY_NAME('paws_collab.StageSnapshot','OBJECT','EXECUTE'),0)=1
 THROW 58096,'Unexpected runtime access.',1;
REVERT;
PRINT '080_SYNTHETIC_PASS';
