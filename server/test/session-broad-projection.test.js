'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createSqlSessionRepository, sessionEditToken } = require('../src/data/sql-session-repository');

async function capture(options, fixture = []) {
  let sql, params;
  const repository = createSqlSessionRepository({
    async query(text, values) { sql = text; params = values; return fixture; }
  });
  const rows = await repository.list(options);
  assert.match(sql, /FROM paws\.vCalendarSession c/);
  assert.doesNotMatch(sql, /\bpaws\.Session\b|\bstaging\.|\b(?:INSERT|UPDATE|DELETE|EXEC|TOP|OFFSET)\b/i);
  assert.match(sql, /ORDER BY c\.SessionDate, c\.StartTime, c\.SessionId$/);
  assert.match(sql, /ORDER BY contributor\.ContributorName FOR JSON PATH/);
  return { sql, params, rows };
}

test('wide session lists group names once without multiplying matched sessional or unresolved assignments', async () => {
  for (const options of [{}, { academicYear: '2026-2027' }]) {
    const { sql, params } = await capture({ ...options, includeAssignmentTargets: true });
    assert.match(sql, /SELECT DISTINCT SessionId,SessionAssignmentId FROM paws\.SessionalAssignment/);
    assert.match(sql, /matched\.SessionId=sn\.SessionId AND matched\.SessionAssignmentId=sn\.SessionAssignmentId/);
    assert.match(sql, /STRING_AGG\(CASE WHEN matched\.SessionAssignmentId IS NULL/);
    assert.match(sql, /WITHIN GROUP \(ORDER BY sn\.SessionAssignmentId\) AS InstructorNames/);
    assert.match(sql, /COUNT_BIG\(CASE WHEN sn\.FacultyId IS NULL THEN 1 END\) AS UnresolvedCount/);
    assert.match(sql, /GROUP BY sn\.SessionId\s*\) projected ON projected\.SessionId=c\.SessionId/);
    assert.match(sql, /COALESCE\(projected\.UnresolvedCount,CONVERT\(bigint,0\)\) AS unresolvedAssignmentCount/);
    assert.match(sql, /sa\.FacultyId IS NOT NULL/);
    assert.doesNotMatch(sql, /SessionAssignment unresolved|AS sourceFacultyName/);
    assert.deepEqual(params, options.academicYear ? { academicYear: '2026-27' } : {});
    if (options.academicYear) assert.match(sql, /WHERE c\.AcademicYear = @academicYear/);
  }
  const basic = await capture({ includeBatchEditToken: true }, [{ instructorNames: '' }]);
  assert.match(basic.sql, /projected\.InstructorNames/);
  assert.match(basic.sql, /CAST\(0 AS bigint\) AS unresolvedAssignmentCount/);
  assert.doesNotMatch(basic.sql, /AS teachingRole/);
  assert.equal('batchEditToken' in basic.rows[0], false);
  const report = await capture({ includeAssignmentTargets: true, includeUnresolvedAssignmentLabels: true });
  assert.match(report.sql, /sa\.SourceFacultyName AS sourceFacultyName/);
  assert.doesNotMatch(report.sql, /sa\.FacultyId IS NOT NULL/);
});

test('date, faculty and single-session snapshots retain scoped correlated reads', async () => {
  for (const options of [{ start: '2026-05-01', end: '2026-05-02' }, { start: '2026-05-01' },
    { end: '2026-05-02' }, { facultyId: 'faculty' }, { sessionId: 'session' }]) {
    const { sql, params } = await capture({ ...options, includeAssignmentTargets: true });
    assert.doesNotMatch(sql, /projected\./);
    assert.match(sql, /SessionAssignment unresolved WHERE unresolved\.SessionId = c\.SessionId/);
    assert.match(sql, /sn\.SessionId=c\.SessionId AND NOT EXISTS/);
    if (options.facultyId) assert.match(sql, /sa\.FacultyId = @facultyId/);
    if (options.sessionId) assert.match(sql, /c\.SessionId = @sessionId/);
    if (options.start && options.end) assert.match(sql, /c\.SessionDate >= @start AND c\.SessionDate < @end/);
    assert.deepEqual(params, Boolean(options.start) !== Boolean(options.end) ? {} : options);
  }
});

test('broad and reviewed snapshot DTOs agree on tokens, names and read-only reasons', async () => {
  const person = { facultyId: 'f', active: true, teachingRole: 'Lab' };
  const contributors = ['Ada Sample','Em Test'].map(name => ({ assignmentId: 'same', name, label: 'Sessional' }));
  const fixture = [[[],0,[]], [[person,person],0,[]], [[person],1,[]], [[person],0,contributors]]
    .map(([people,count,labels],i) => ({ id: String(i), instructorNames: 'Alex Example',
      assignmentsJson: JSON.stringify(people), unresolvedAssignmentCount: count, sessionalContributorsJson: JSON.stringify(labels) }));
  const options = { includeAssignmentTargets: true, includeBatchEditToken: true };
  const { rows } = await capture(options, fixture);
  for (const [i,row] of rows.entries()) {
    const snapshot = await capture({ ...options, sessionId: row.id }, [fixture[i]]);
    assert.deepEqual(snapshot.rows[0], row);
    assert.equal(row.batchEditToken, sessionEditToken(fixture[i]));
    assert.equal(row.batchAssignmentReadOnly, i !== 0);
  }
  assert.equal(rows[3].instructorNames, 'Example, Alex; Sample, Ada (Sessional); Test, Em (Sessional)');
});
