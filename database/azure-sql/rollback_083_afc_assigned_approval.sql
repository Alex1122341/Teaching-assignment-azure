:ON ERROR EXIT
-- Only with authorization to restore the previous, broader signing policy.
SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF DB_NAME()<>N'VetMed-Ops' OR
 (SELECT COUNT(*) FROM sys.triggers WHERE
  (object_id=OBJECT_ID(N'paws.AfcRequireAssignedAD') AND parent_id=OBJECT_ID(N'paws.AfcRequest')) OR
  (object_id=OBJECT_ID(N'paws.AfcRequireDecisionSigner') AND parent_id=OBJECT_ID(N'paws.AfcApproval')))<>2
 THROW 58300,'Expected both AFC 083 guards on their original tables.',1;
DROP TRIGGER paws.AfcRequireDecisionSigner, paws.AfcRequireAssignedAD;
COMMIT;
