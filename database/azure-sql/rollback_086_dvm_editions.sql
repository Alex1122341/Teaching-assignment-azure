SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF EXISTS(SELECT 1 FROM paws.DvmEditionEvent WITH(TABLOCKX,HOLDLOCK)) OR EXISTS(SELECT 1 FROM paws.DvmEdition WITH(TABLOCKX,HOLDLOCK)) THROW 58604,'Retain edition history. Restore the active calendar first.',1;
DROP PROCEDURE paws_api.DvmEditionCommand;
IF EXISTS(SELECT 1 FROM paws.DvmEditionProjection WITH(TABLOCKX,HOLDLOCK)) THROW 58604,'Retain edition projection history.',1;
DROP TABLE paws.DvmEditionProjection,paws.DvmEditionEvent,paws.DvmEdition;
COMMIT;
