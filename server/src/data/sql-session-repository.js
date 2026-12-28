'use strict';

const { facultyDisplayNameSql } = require('./faculty-display-name');
const { canonicalAcademicYear } = require('./academic-year');
const names = require('../domain/person-name');
const { createHash } = require('node:crypto');

// Shared name fallback; display formatting and edit tokens stay in the row mapper.
const assignmentNameSql = `COALESCE(NULLIF(${facultyDisplayNameSql()},N''),LTRIM(RTRIM(REPLACE(sn.SourceFacultyName,N',',N' '))))`;
const scopedInstructorNames = `(SELECT STRING_AGG(CONVERT(nvarchar(max),
              ${assignmentNameSql}), N'; ')
              WITHIN GROUP (ORDER BY sn.SessionAssignmentId) FROM paws.SessionAssignment sn
              LEFT JOIN paws.Faculty f ON f.FacultyId = sn.FacultyId
              WHERE sn.SessionId=c.SessionId AND NOT EXISTS(SELECT 1 FROM paws.SessionalAssignment matched WHERE matched.SessionId=sn.SessionId AND matched.SessionAssignmentId=sn.SessionAssignmentId))`;
const scopedUnresolvedCount = '(SELECT COUNT_BIG(*) FROM paws.SessionAssignment unresolved WHERE unresolved.SessionId = c.SessionId AND unresolved.FacultyId IS NULL)';

// Multiple contributors may point at one assignment. Deduplicate only their match
// keys, suppress only the matched name, and count every unresolved assignment.
const broadAssignmentJoin = `
 LEFT JOIN (
   SELECT sn.SessionId,
    STRING_AGG(CASE WHEN matched.SessionAssignmentId IS NULL THEN CONVERT(nvarchar(max),
     ${assignmentNameSql}) END,N'; ')
     WITHIN GROUP (ORDER BY sn.SessionAssignmentId) AS InstructorNames,
    COUNT_BIG(CASE WHEN sn.FacultyId IS NULL THEN 1 END) AS UnresolvedCount
   FROM paws.SessionAssignment sn
   LEFT JOIN paws.Faculty f ON f.FacultyId=sn.FacultyId
   LEFT JOIN (SELECT DISTINCT SessionId,SessionAssignmentId FROM paws.SessionalAssignment
              WHERE SessionAssignmentId IS NOT NULL) matched
     ON matched.SessionId=sn.SessionId AND matched.SessionAssignmentId=sn.SessionAssignmentId
   GROUP BY sn.SessionId
 ) projected ON projected.SessionId=c.SessionId`;

function snapshotArray(value) {
  let rows;
  try { rows=JSON.parse(value||'[]'); } catch (_) { throw Error('Invalid canonical assignment projection'); }
  if(!Array.isArray(rows))throw Error('Invalid canonical assignment projection');
  return rows;
}

function batchAssignmentReadOnly(row,contributors) {
  const assignments=snapshotArray(row.assignmentsJson);
  const ids=assignments.map(a=>String(a.facultyId||'').toLowerCase());
  return contributors.length>0||Number(row.unresolvedAssignmentCount||0)>0||
    new Set(ids).size!==ids.length||assignments.some(a=>!a.facultyId||(a.active!==true&&a.active!==1));
}

function sessionEditToken(row) {
  const assignments=snapshotArray(row.assignmentsJson);
  const contributors=snapshotArray(row.sessionalContributorsJson);
  const facts=['id','academicYear','curriculumYear','courseCode','courseName','topic','sessionType','date','startTime','endTime','room'].map(k=>row[k]==null?null:String(row[k]));
  const people=assignments.map(a=>[String(a.facultyId||'').toLowerCase(),String(a.teachingRole||''),a.active===true||a.active===1]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
  const sessional=contributors.map(a=>[String(a.assignmentId||'').toLowerCase(),String(a.name||''),String(a.label||'')]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
  return createHash('sha256').update(JSON.stringify([facts,people,Number(row.unresolvedAssignmentCount||0),sessional])).digest('hex').toUpperCase();
}

function createSqlSessionRepository(db) {
  const repository = {
    async list({ start = null, end = null, facultyId = null, academicYear = null, viewerFacultyId = null, viewerCurrentYear = null, includeAssignmentTargets = false, includeUnresolvedAssignmentLabels = false, sessionId = null, includeBatchEditToken = false, includeDvmHours = false } = {}) {
      const predicates = [];
      const params = {};

      if (academicYear !== null) {
        params.academicYear = canonicalAcademicYear(academicYear);
        predicates.push('c.AcademicYear = @academicYear');
      }

      if (start && end) {
        predicates.push('c.SessionDate >= @start', 'c.SessionDate < @end');
        params.start = start;
        params.end = end;
      }

      if (sessionId) { params.sessionId=sessionId; predicates.push('c.SessionId = @sessionId'); }

      if (facultyId) {
        predicates.push('EXISTS (SELECT 1 FROM paws.SessionAssignment sa WHERE sa.SessionId = c.SessionId AND sa.FacultyId = @facultyId)');
        params.facultyId = facultyId;
      }

      // Faculty-scoped viewers (Faculty, HICC, VISC) read the live timetable:
      // every session up to the current academic year, and a later year only
      // once its Teaching Assignments are published. Each row says whether the
      // viewer is personally assigned (canonical Faculty ID, never a name).
      const viewer = Boolean(viewerFacultyId);
      if (viewer) {
        if (!/^[1-9]\d{3}-\d{2}$/.test(String(viewerCurrentYear || ''))) throw new TypeError('The viewer academic year is required.');
        params.viewerFacultyId = viewerFacultyId;
        params.viewerCurrentYear = viewerCurrentYear;
        predicates.push(`(c.AcademicYear <= @viewerCurrentYear OR EXISTS (SELECT 1 FROM paws.TeachingAssignmentPublicationState published
          WHERE published.AcademicYear = c.AcademicYear AND published.CurrentReleaseId IS NOT NULL))`);
      }
      const viewerProjection = viewer
        ? `CAST(CASE WHEN EXISTS (SELECT 1 FROM paws.SessionAssignment mine WHERE mine.SessionId = c.SessionId AND mine.FacultyId = @viewerFacultyId) THEN 1 ELSE 0 END AS bit) AS isMyTeaching,`
        : '';

      const where = predicates.length ? ' WHERE ' + predicates.join(' AND ') : '';
      // Preserve selective reads, including the serializable batch snapshot path.
      const broad = !sessionId && !facultyId && !start && !end;
      // Only the internal DVM link and edition checks request existing workload.
      // Do not change public calendar payloads or the shared edit token.
      const dvmHours = includeDvmHours && includeBatchEditToken && !viewer
        ? 'sa.CreditedHours AS creditedHours, ' : '';
      const assignmentProjection = includeAssignmentTargets
        ? `COALESCE((SELECT sa.FacultyId AS facultyId, sa.TeachingRole AS teachingRole, ${dvmHours}${includeUnresolvedAssignmentLabels?'f.DisplayName AS displayName, sa.SourceFacultyName AS sourceFacultyName':facultyDisplayNameSql()+' AS displayName'}, f.Active AS active
                       FROM paws.SessionAssignment sa
                       LEFT JOIN paws.Faculty f ON f.FacultyId = sa.FacultyId
                      WHERE sa.SessionId = c.SessionId${includeUnresolvedAssignmentLabels?'':' AND sa.FacultyId IS NOT NULL'}
                      FOR JSON PATH, INCLUDE_NULL_VALUES), N'[]') AS assignmentsJson,
            ${broad ? 'COALESCE(projected.UnresolvedCount,CONVERT(bigint,0))' : scopedUnresolvedCount} AS unresolvedAssignmentCount`
        : `CAST(N'[]' AS nvarchar(max)) AS assignmentsJson, CAST(0 AS bigint) AS unresolvedAssignmentCount`;
      const rows = await db.query(
        `SELECT
            c.SessionId AS id,
            c.AcademicYear AS academicYear,
            c.CurriculumYear AS curriculumYear,
            c.CourseCode AS courseCode,
            c.CourseName AS courseName,
            c.Topic AS topic,
            c.SessionType AS sessionType,
            CONVERT(varchar(10), c.SessionDate, 23) AS date,
            CONVERT(varchar(8), c.StartTime, 108) AS startTime,
            CONVERT(varchar(8), c.EndTime, 108) AS endTime,
            c.Room AS room,
            ${viewerProjection}
            COALESCE(${broad ? 'projected.InstructorNames' : scopedInstructorNames},
              CASE WHEN EXISTS(SELECT 1 FROM paws.SessionalAssignment contributor WHERE contributor.SessionId=c.SessionId) THEN N'' ELSE REPLACE(c.InstructorNames,N',',N' ') END) AS instructorNames,
            (SELECT contributor.ContributorName AS name, contributor.ContributorLabel AS label, contributor.SessionAssignmentId AS assignmentId FROM paws.SessionalAssignment contributor WHERE contributor.SessionId=c.SessionId ORDER BY contributor.ContributorName FOR JSON PATH) AS sessionalContributorsJson,
            ${assignmentProjection}
         FROM paws.vCalendarSession c${broad ? broadAssignmentJoin : ''}${where}
         ORDER BY c.SessionDate, c.StartTime, c.SessionId`,
        params
      );
      return rows.map(({ sessionalContributorsJson, ...row }) => {
        const contributors = JSON.parse(sessionalContributorsJson || '[]');
        const labels = contributors.map(contributor => {
          const person = names.format(contributor.name);
          const label = String(contributor.label || 'Sessional').replace(/[;\r\n]+/g, ' · ');
          return `${person} (${label === 'Sessional' ? 'Sessional' : 'Sessional · ' + label})`;
        });
        if (viewer) row.isMyTeaching = row.isMyTeaching === true || row.isMyTeaching === 1;
        return { ...row, ...(includeAssignmentTargets&&includeBatchEditToken?{batchEditToken:sessionEditToken({...row,sessionalContributorsJson}),batchAssignmentReadOnly:batchAssignmentReadOnly(row,contributors)}:{}), instructorNames: [names.formatList(row.instructorNames), ...labels].filter(Boolean).join('; ') };
      });
    },

    async updateExisting({ sessionId, patch, actorFirebaseUid, actorName = null } = {}) {
      const rows = await db.query(
        `EXEC paws_api.UpdateCalendarSession
          @SessionId = @sessionId,
          @PatchJson = @patchJson,
          @ActorFirebaseUid = @actorFirebaseUid,
          @ActorName = @actorName`,
        { sessionId, patchJson: JSON.stringify(patch), actorFirebaseUid, actorName }
      );
      return rows[0] || null;
    },

    async updateBatch({edits,actorFirebaseUid,actorName=null}={}) {
      if(typeof db.transaction!=='function')throw Error('Transactional batch editing unavailable');
      const ordered=[...edits].sort((a,b)=>a.sessionId.localeCompare(b.sessionId));
      const fail=(code,row)=>Object.assign(Error(code),{batchCode:code,batchRow:row});
      return db.transaction(async()=>{
        // Read every reviewed snapshot within the same SERIALIZABLE transaction before any write.
        for(const edit of ordered){
          const row=(await repository.list({sessionId:edit.sessionId,includeAssignmentTargets:true,includeBatchEditToken:true}))[0];
          if(!row)throw fail('SESSION_NOT_FOUND',edits.indexOf(edit)+1);
          if(row.batchEditToken!==edit.expectedToken)throw fail('SESSION_BATCH_STALE',edits.indexOf(edit)+1);
          if(edit.assignments!==undefined&&row.batchAssignmentReadOnly!==false){
            throw fail('SESSION_ASSIGNMENTS_READ_ONLY',edits.indexOf(edit)+1);
          }
        }
        const saved=[];
        for(const edit of ordered){
          let row;
          try{
            if(edit.patch){row=await repository.updateExisting({sessionId:edit.sessionId,patch:edit.patch,actorFirebaseUid,actorName});if(!row)throw fail('SESSION_NOT_FOUND',edits.indexOf(edit)+1);}
            if(edit.assignments!==undefined)row=await repository.replaceAssignments({sessionId:edit.sessionId,assignments:edit.assignments,actorFirebaseUid,actorName});
            if(!row)throw fail('SESSION_NOT_FOUND',edits.indexOf(edit)+1);
            saved.push({id:edit.sessionId});
          }catch(error){error.batchRow=edits.indexOf(edit)+1;throw error;}
        }
        return saved;
      });
    },

    async createNew({ session, actorFirebaseUid, actorName = null } = {}) {
      const rows = await db.query(
        `EXEC paws_api.CreateCalendarSession
          @SessionJson = @sessionJson,
          @ActorFirebaseUid = @actorFirebaseUid,
          @ActorName = @actorName`,
        { sessionJson: JSON.stringify(session), actorFirebaseUid, actorName }
      );
      return rows[0] || null;
    },

    async createBatch({ requestId, sessions, actorFirebaseUid, actorName = null } = {}) {
      return db.query(
        `EXEC paws_api.CreateCalendarSessionBatch
          @RequestId = @requestId,
          @SessionsJson = @sessionsJson,
          @ActorFirebaseUid = @actorFirebaseUid,
          @ActorName = @actorName`,
        { requestId, sessionsJson: JSON.stringify(sessions), actorFirebaseUid, actorName }
      );
    },

    async replaceAssignments({ sessionId, assignments, actorFirebaseUid, actorName = null } = {}) {
      const rows = await db.query(
        `EXEC paws_api.ReplaceCalendarSessionAssignments
          @SessionId = @sessionId,
          @AssignmentsJson = @assignmentsJson,
          @ActorFirebaseUid = @actorFirebaseUid,
          @ActorName = @actorName`,
        { sessionId, assignmentsJson: JSON.stringify(assignments), actorFirebaseUid, actorName }
      );
      return rows[0] || null;
    }
  };
  return repository;
}

module.exports = { createSqlSessionRepository, sessionEditToken };
