-- Refuse to erase any completed or draft work. Export and approved migration required if populated.
SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF EXISTS(SELECT 1 FROM paws.DvmWorkingReceipt) OR EXISTS(SELECT 1 FROM paws.DvmWorkingPlan)
 THROW 58506,'Working plans exist; do not discard them.',1;
DROP PROCEDURE paws_api.GetDvmWorkingCourse;
DROP PROCEDURE paws_api.ListDvmWorkingCourses;
DROP PROCEDURE paws_api.SaveDvmWorkingPlan;
DROP PROCEDURE paws_api.LockDvmWorkingReceipt;
DROP PROCEDURE paws_api.LockDvmWorkingPlan;
DROP PROCEDURE paws_api.ListDvmWorkingPlans;
DROP PROCEDURE paws_api.AssertDvmWorkingActor;
DROP TABLE paws.DvmWorkingReceipt;
DROP TABLE paws.DvmWorkingPlan;
DROP ROLE paws_runtime_dvm_working;
COMMIT;
