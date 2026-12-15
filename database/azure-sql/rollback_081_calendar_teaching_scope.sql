:ON ERROR EXIT
/*
  Rollback for 081 (PAWS_CALENDAR_TEACHING_SCOPE_081): drops the read-only
  function and its grant. No data is stored by 081. Roll back the API that
  reads it first; without it the Calendar reports HICC Teaching as
  unavailable and All Teaching / My Teaching keep working.
*/
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'VetMed-Ops' THROW 58101,'081 rollback must target the PAWS database.',1;
IF OBJECT_ID(N'paws_api.TeachingResponsibilityYear') IS NULL THROW 58101,'081 rollback found no 081 function.',1;
IF OBJECT_DEFINITION(OBJECT_ID(N'paws_api.TeachingResponsibilityYear')) NOT LIKE N'%PAWS_CALENDAR_TEACHING_SCOPE_081%'
 THROW 58101,'081 rollback refuses an unknown function definition.',1;
GO
REVOKE SELECT ON OBJECT::paws_api.TeachingResponsibilityYear FROM paws_runtime_account_access;
DROP FUNCTION paws_api.TeachingResponsibilityYear;
GO
