'use strict';

// PR 1 (Calendar P0, B01/B02): Faculty-scoped roles read the whole live
// timetable, the API marks their own sessions by canonical FacultyId and the
// sessions of courses they hold as HICC in that session's academic year and
// effective period. Display scope only: no write authority changes.

const test = require('node:test');
const assert = require('node:assert/strict');
const { createDataApi } = require('../src/data/data-api');
const { createSqlSessionRepository } = require('../src/data/sql-session-repository');
const { createSqlTeachingAccessRepository } = require('../src/data/sql-teaching-access-repository');

const FACULTY = '11111111-1111-4111-8111-111111111111';
const CLOCK = () => Date.parse('2026-12-09T19:00:00Z'); // Calgary 2026-12-09 -> 2026-27
const row = (id, courseCode, date, academicYear, extra = {}) => ({ id, courseCode, date, academicYear, ...extra });

function api({ role = 'faculty', sessions, responsibilities = {}, failHicc = false, uid = 'faculty-uid' } = {}) {
  const calls = { list: [], hicc: [] };
  const instance = createDataApi({
    verifyToken: async () => ({ uid }),
    findUser: async () => ({ active: true, mustChangePassword: false, baseRole: role, facultyId: ['faculty', 'hicc', 'visc'].includes(role) ? FACULTY : null }),
    listSessions: async args => { calls.list.push(args); return sessions.map(s => ({ ...s })); },
    listTeachingResponsibilities: async (who, year) => { calls.hicc.push([who, year]); if (failHicc) throw Error('unavailable'); return responsibilities[year] || []; },
    clock: CLOCK
  });
  return { instance, calls };
}

test('Faculty, HICC and VISC read the whole timetable with the viewer identified by the SQL-linked FacultyId', async () => {
  for (const role of ['faculty', 'hicc', 'visc']) {
    const { instance, calls } = api({ role, sessions: [row('a', 'VTMD 306', '2026-12-08', '2026-27')] });
    const out = await instance.sessions('t', {});
    assert.equal(out.status, 200);
    assert.equal(calls.list[0].facultyId, undefined, role + ': no personal restriction');
    assert.equal(calls.list[0].viewerFacultyId, FACULTY);
    assert.equal(calls.list[0].viewerCurrentYear, '2026-27');
    assert.equal(calls.list[0].includeAssignmentTargets, false, 'no administrative assignment projection');
  }
});

test('administrators and the Developer keep their unchanged session read (no viewer scope, no teaching scope)', async () => {
  for (const role of ['developer', 'adfa_general', 'adfa_regular', 'adc', 'lab']) {
    const { instance, calls } = api({ role, sessions: [row('a', 'VTMD 306', '2026-12-08', '2026-27')] });
    const out = await instance.sessions('t', {});
    assert.equal(out.status, 200, role);
    assert.equal(calls.list[0].viewerFacultyId, undefined, role);
    assert.equal(out.body.teachingScope, undefined, role);
    assert.equal(calls.hicc.length, 0, role);
  }
});

test('HICC Teaching marks every session of the HICC course in its year and period, regardless of instructor', async () => {
  const responsibilities = {
    '2026-27': [
      { kind: 'hicc', startDate: '2026-05-01', endExclusive: '2026-12-01', courses: [{ courseId: 'c1', courseCode: 'VTMD 306' }] },
      { kind: 'hicc', startDate: '2027-01-04', endExclusive: '2027-05-01', courses: [{ courseId: 'c2', courseCode: 'vtmd  410 ' }, { courseId: 'c1', courseCode: 'VTMD 306' }] },
      { kind: 'visc', startDate: '2026-05-01', endExclusive: '2027-05-01', courses: [] }
    ],
    '2025-26': []
  };
  const sessions = [
    row('in-period', 'VTMD 306', '2026-11-30', '2026-27', { isMyTeaching: false }),
    row('gap', 'VTMD 306', '2026-12-15', '2026-27'),
    row('second-period', 'VTMD 306', '2027-01-04', '2026-27'),
    row('normalized-code', 'VTMD 410', '2027-02-01', '2026-27'),
    row('partial-text', 'VTMD 3060', '2026-11-30', '2026-27'),
    row('other-year', 'VTMD 306', '2025-11-30', '2025-26'),
    row('end-exclusive', 'VTMD 306', '2026-12-01', '2026-27')
  ];
  const { instance, calls } = api({ sessions, responsibilities });
  const out = await instance.sessions('t', {});
  const flag = Object.fromEntries(out.body.sessions.map(s => [s.id, s.isHiccTeaching]));
  assert.deepEqual(flag, { 'in-period': true, gap: false, 'second-period': true, 'normalized-code': true, 'partial-text': false, 'other-year': false, 'end-exclusive': false });
  assert.equal(out.body.teachingScope.hicc.available, true);
  assert.deepEqual(out.body.teachingScope.hicc.periodsByYear['2026-27'].map(p => p.courseCodes), [['VTMD 306'], ['VTMD 306', 'VTMD 410']], 'VISC rows are not HICC scope');
  assert.deepEqual(out.body.teachingScope.hicc.periodsByYear['2025-26'], [], 'no HICC courses that year');
  assert.deepEqual(calls.hicc.map(c => c[1]).sort(), ['2025-26', '2026-27'], 'one read per academic year shown, including the current year');
  assert.ok(calls.hicc.every(c => c[0] === 'faculty-uid'), 'scope follows the effective (support) identity');
});

test('a broad timetable spanning more than six academic years still marks current and historical HICC sessions', async () => {
  const years=Array.from({length:8},(_,i)=>{const n=2019+i;return n+'-'+String((n+1)%100).padStart(2,'0');});
  const sessions=years.map((year,i)=>row('year-'+i,'VTMD 306',year.slice(0,4)+'-11-30',year));
  const responsibilities=Object.fromEntries(years.map(year=>[year,[{kind:'hicc',startDate:year.slice(0,4)+'-05-01',endExclusive:String(Number(year.slice(0,4))+1)+'-05-01',courses:[{courseCode:'VTMD 306'}]}]]));
  const {instance,calls}=api({sessions,responsibilities});
  const out=await instance.sessions('t',{});
  assert.equal(out.status,200);
  assert.equal(out.body.teachingScope.hicc.available,true);
  assert.ok(out.body.sessions.every(s=>s.isHiccTeaching===true));
  assert.deepEqual(calls.hicc.map(c=>c[1]).sort(),years);
});

test('an unavailable HICC read keeps the timetable and reports HICC Teaching as unavailable', async () => {
  const { instance } = api({ sessions: [row('a', 'VTMD 306', '2026-12-08', '2026-27')], failHicc: true });
  const out = await instance.sessions('t', {});
  assert.equal(out.status, 200);
  assert.equal(out.body.sessions.length, 1);
  assert.equal(out.body.sessions[0].isHiccTeaching, undefined);
  assert.deepEqual(out.body.teachingScope.hicc, { available: false, periodsByYear: {} });
});

test('the SQL read adds the canonical own-teaching flag and the future-year publication rule only for a viewer', async () => {
  const queries = [];
  const db = { async query(sql, params) { queries.push({ sql, params }); return [{ id: 's1', academicYear: '2026-27', instructorNames: 'Example, Pat', sessionalContributorsJson: null, assignmentsJson: '[]', isMyTeaching: 1 }]; } };
  const repo = createSqlSessionRepository(db);
  const [viewer] = await repo.list({ viewerFacultyId: FACULTY, viewerCurrentYear: '2026-27' });
  assert.equal(viewer.isMyTeaching, true);
  assert.match(queries[0].sql, /mine\.FacultyId = @viewerFacultyId/);
  assert.match(queries[0].sql, /c\.AcademicYear <= @viewerCurrentYear OR EXISTS \(SELECT 1 FROM paws\.TeachingAssignmentPublicationState published/);
  assert.match(queries[0].sql, /published\.CurrentReleaseId IS NOT NULL/);
  assert.doesNotMatch(queries[0].sql, /sa\.FacultyId = @facultyId/, 'no personal restriction');
  assert.equal(queries[0].params.viewerFacultyId, FACULTY);
  await repo.list({});
  assert.doesNotMatch(queries[1].sql, /isMyTeaching|viewerFacultyId|TeachingAssignmentPublicationState/, 'the administrator projection is unchanged');
  await assert.rejects(repo.list({ viewerFacultyId: FACULTY }), /viewer academic year/);
});

test('the selected-year responsibility read uses the 081 function with a canonical year', async () => {
  const queries = [];
  const repo = createSqlTeachingAccessRepository({ async query(sql, params) { queries.push({ sql, params }); return [{ assignmentId: 'a', responsibilityId: 'r', kind: 'hicc', academicYear: '2026-27', startDate: '2026-05-01', endExclusive: '2026-12-01', coursesJson: '[{"courseId":"c1","courseCode":"VTMD 306"}]' }]; } });
  const rows = await repo.listYearResponsibilities('uid-1', '2026-27');
  assert.match(queries[0].sql, /FROM paws_api\.TeachingResponsibilityYear\(@uid,@academicYear\)/);
  assert.deepEqual(queries[0].params, { uid: 'uid-1', academicYear: '2026-27' });
  assert.deepEqual(rows[0].courses, [{ courseId: 'c1', courseCode: 'VTMD 306' }]);
  await assert.rejects(repo.listYearResponsibilities('uid-1', '2026-28'), /Canonical academic year/);
});
