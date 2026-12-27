SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF EXISTS(SELECT 1 FROM paws.DvmEditionEvent WITH(TABLOCKX,HOLDLOCK)) OR EXISTS(SELECT 1 FROM paws.DvmEdition WITH(TABLOCKX,HOLDLOCK)) THROW 58604,'Retain edition history. Restore the active calendar first.',1;
DROP PROCEDURE paws_api.DvmEditionCommand;
DROP TABLE paws.DvmEditionEvent,paws.DvmEdition;
COMMIT;
