-- Bind @RosterJson (seven reviewed UUID strings), @LeadId (UUID) and @Apply (bit).
-- No membership is inferred from names. Operator attribution uses ORIGINAL_LOGIN().
SET XACT_ABORT ON;
BEGIN TRANSACTION;
DECLARE @members TABLE(FacultyId uniqueidentifier PRIMARY KEY);
IF ISNULL(ISJSON(@RosterJson),0)<>1 OR LEFT(LTRIM(@RosterJson),1)<>'['
 THROW 51004,'Expected a roster array',1;
IF EXISTS(SELECT 1 FROM OPENJSON(@RosterJson) WHERE type<>1 OR DATALENGTH(value)<>72
 OR TRY_CONVERT(uniqueidentifier,value) IS NULL)
 THROW 51005,'Invalid faculty ID',1;
INSERT @members SELECT CONVERT(uniqueidentifier,value) FROM OPENJSON(@RosterJson);
IF (SELECT COUNT(*) FROM @members m JOIN paws.Faculty f WITH(HOLDLOCK)
 ON m.FacultyId=f.FacultyId AND f.Active=1)<>7 OR (SELECT COUNT(*) FROM @members)<>7
 OR NOT EXISTS(SELECT 1 FROM @members WHERE FacultyId=@LeadId)
 THROW 51006,'Require seven distinct active faculty including the lead',1;
DECLARE @tag nvarchar(64),@today date=CONVERT(date,SYSUTCDATETIME() AT TIME ZONE 'UTC' AT TIME ZONE 'Mountain Standard Time');
SELECT @tag=ResponsibilityId FROM paws.TeachingResponsibility WITH(HOLDLOCK)
 WHERE Active=1 AND Kind='visc' AND Label=N'Bovine';
IF @@ROWCOUNT<>1 OR NOT EXISTS(
 SELECT 1 FROM paws.UserProfile u WITH(HOLDLOCK)
 CROSS APPLY paws_api.EffectiveTeachingAssignments(u.FirebaseUid,'2026-27',@today) a
 WHERE u.FacultyId=@LeadId AND a.kind='visc' AND a.active=1 AND a.responsibilityId=@tag)
 THROW 51007,'Bovine lead must be reverified',1;
IF EXISTS(SELECT 1 FROM paws.ViscFacultyTag WITH(UPDLOCK,HOLDLOCK) WHERE ResponsibilityId=@tag)
 THROW 51008,'Existing membership history; no seed applied',1;
IF @Apply=1
 INSERT paws.ViscFacultyTag(ResponsibilityId,FacultyId,Active)
 SELECT @tag,FacultyId,1 FROM @members;
SELECT COUNT(*) AS ActiveMembers FROM paws.ViscFacultyTag WHERE ResponsibilityId=@tag AND Active=1;
COMMIT;
