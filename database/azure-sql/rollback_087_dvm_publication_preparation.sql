SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF EXISTS(SELECT 1 FROM paws.DvmPublicationPreparation WITH(TABLOCKX,HOLDLOCK))
 THROW 58704,'Retain publication preparation history.',1;
DROP PROCEDURE paws_api.DvmPreparationCommand;
DROP TABLE paws.DvmPublicationPreparation;
COMMIT;
