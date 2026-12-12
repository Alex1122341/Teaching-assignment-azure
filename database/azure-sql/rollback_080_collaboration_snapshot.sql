:ON ERROR EXIT
SET XACT_ABORT ON;
IF DB_NAME()<>N'VetMed-Ops' OR @@TRANCOUNT<>0 OR OBJECT_ID(N'paws_collab.ImmutableAudit',N'TR') IS NULL
 OR OBJECT_ID(N'paws_collab.StageSnapshot',N'P') IS NULL
 THROW 58004,'Expected 080 foundation required.',1;
BEGIN TRANSACTION;
IF EXISTS(SELECT 1 FROM paws_collab.Document WITH(TABLOCKX,HOLDLOCK))
 OR EXISTS(SELECT 1 FROM paws_collab.Audit WITH(TABLOCKX,HOLDLOCK))
 THROW 58005,'080 rollback refuses populated snapshots.',1;
DROP PROCEDURE paws_collab.StageSnapshot;
DROP TABLE paws_collab.Audit;
DROP TABLE paws_collab.Document;
DROP SCHEMA paws_collab;
COMMIT TRANSACTION;
