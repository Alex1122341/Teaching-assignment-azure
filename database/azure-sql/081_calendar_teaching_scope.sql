:ON ERROR EXIT
/*
  081 Calendar teaching scope (PAWS_CALENDAR_TEACHING_SCOPE_081).

  The Calendar's HICC Teaching filter needs the signed-in person's HICC course
  responsibilities for a SELECTED academic year, with their effective periods.
  061 already defines who holds which responsibility on a given date
  (paws_api.EffectiveTeachingAssignments: base role, approved appointment
  links, active Faculty and profile). This function does not repeat those
  rules: it asks 061 once per assignee start date in the year (clamped to
  May 1), so every row it returns is a row 061 authorizes on at least one day
  of that year, with its own start and end.

  Read-only. No table, no data change, no new role, no raw table grant. The
  function is granted to the same runtime role as the 061 reader. It is a
  Calendar display scope only: HICC approval and editing authorization are
  unchanged. Not applied to any live database by this change.
*/
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'VetMed-Ops' THROW 58100,'Migration 081 must target the PAWS database.',1;
IF OBJECT_ID(N'paws_api.EffectiveTeachingAssignments',N'IF') IS NULL OR OBJECT_ID(N'paws.TeachingResponsibilityAssignee',N'U') IS NULL
 OR DATABASE_PRINCIPAL_ID(N'paws_runtime_account_access') IS NULL
 THROW 58100,'Migration 081 requires the 061 effective teaching access reader.',1;
IF OBJECT_ID(N'paws_api.TeachingResponsibilityYear') IS NOT NULL
 THROW 58100,'paws_api.TeachingResponsibilityYear already exists; reconcile before applying 081.',1;
GO
CREATE FUNCTION paws_api.TeachingResponsibilityYear(@FirebaseUid nvarchar(128), @AcademicYear nvarchar(32))
RETURNS TABLE
AS
RETURN(
 -- PAWS_CALENDAR_TEACHING_SCOPE_081
 SELECT ranked.assignmentId, ranked.responsibilityId, ranked.kind, ranked.academicYear,
        ranked.startDate, ranked.endExclusive, ranked.coursesJson
   FROM (
     SELECT e.assignmentId, e.responsibilityId, e.kind, e.academicYear, e.startDate, e.endExclusive, e.coursesJson,
            ROW_NUMBER() OVER (PARTITION BY e.assignmentId ORDER BY probe.ProbeDate) AS rn
       FROM (
         SELECT DISTINCT CASE WHEN a.ActiveDate<y.YearStart THEN y.YearStart ELSE a.ActiveDate END AS ProbeDate
           FROM paws.UserProfile u
           JOIN paws.TeachingResponsibilityAssignee a ON a.FacultyId=u.FacultyId AND a.AcademicYear=@AcademicYear
          CROSS APPLY (SELECT TRY_CONVERT(date,LEFT(@AcademicYear,4)+N'-05-01') AS YearStart) y
          WHERE u.FirebaseUid=@FirebaseUid AND y.YearStart IS NOT NULL
            AND a.ExpirationDate>y.YearStart AND a.ActiveDate<DATEADD(year,1,y.YearStart)
       ) probe
      CROSS APPLY paws_api.EffectiveTeachingAssignments(@FirebaseUid,@AcademicYear,probe.ProbeDate) e
   ) ranked
  WHERE ranked.rn=1
);
GO
GRANT SELECT ON OBJECT::paws_api.TeachingResponsibilityYear TO paws_runtime_account_access;
GO
