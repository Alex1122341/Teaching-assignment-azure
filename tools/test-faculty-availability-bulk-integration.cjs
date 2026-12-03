'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const { performance } = require('node:perf_hooks');
const sql = require('../server/node_modules/mssql');
const ExcelJS = require('../server/node_modules/exceljs');
const { createSqlFacultyAvailabilityRepository } = require('../server/src/data/sql-faculty-availability-repository');
const { createFacultyAvailabilityApi } = require('../server/src/availability/faculty-availability-api');

if (!process.env.PAWS_SQL_TEST_PASSWORD) throw Error('Disposable SQL password required.');
const facultyId = '11111111-1111-4111-8111-111111111111';
const inactiveId = '22222222-2222-4222-8222-222222222222';
const active = { baseRole: 'faculty', facultyId, active: true };
const range = { startDate: '2027-01-01', endDate: '2027-01-31', mode: 'range' };

async function assertSessionalCoverage(repository, api) {
  const actor = 'availability-admin';
  const [clear, busy, away] = ['1', '2', '3'].map(suffix => '44444444-4444-4444-8444-44444444444' + suffix);
  const facultyIds = [clear, busy, away];
  const april5 = '2027-04-05', april6 = '2027-04-06';
  const aprRange = { mode: 'range', startDate: april5, endDate: '2027-04-08', selection: 'selected', facultyIds };
  const input = { actorFirebaseUid: actor, action: 'query', ...aprRange };
  const coverage = await repository.bulk(input);
  assert.deepEqual(coverage.unlinkedTeaching, [
    { date: april6, startTime: '09:00:00', endTime: '10:00:00' },
    { date: '2027-04-07', startTime: '10:00:00', endTime: '11:00:00' }
  ], 'A confirmed Sessional covers only its linked assignment. Same-session unresolved and unbound ambiguous assignments remain gaps.');
  const self = await repository.bulk({ ...input, actorFirebaseUid: 'availability-self', facultyIds: [facultyId] });
  assert.deepEqual(self.unlinkedTeaching, ['2027-04-06', '2027-04-07'].map(date => ({
    date, startTime: null, endTime: null
  })), 'Self-service retains date-only coverage for the remaining gaps');

  const hours = { startTime: '10:00', endTime: '11:00' };
  const oneDay = await api.query(actor, { ...aprRange, ...hours, endDate: april5 });
  assert.equal(oneDay.status, 200);
  const { body } = oneDay;
  assert.equal(body.complete, true);
  assert.deepEqual(Object.fromEntries(body.summaries.map(row => [row.facultyId, row.status])),
    { [clear]: 'clear', [busy]: 'busy', [away]: 'unavailable' });
  assert.deepEqual(body.summaries.find(row => row.facultyId === clear).days, ['clear']);
  assert.deepEqual(body.unresolvedTeaching, { undated: false, days: [] });
  assert.deepEqual(body.items.map(row => row.kind).sort(), ['afc', 'teaching']);
  assert.ok(body.items.some(row => row.courseCode === 'AVBUSY' && row.facultyId === busy));
  assert.doesNotMatch(JSON.stringify(body), /Synthetic External|Synthetic Guest Pool|PRIVATE SYNTHETIC APRIL LEAVE/);

  const common = await api.common(actor, { snapshot: body.snapshot, duration: 60, step: 30, minCount: 1, requiredIds: [clear] });
  assert.equal(common.status, 200);
  assert.deepEqual(common.body.matches.map(({ date, count }) => ({ date, count })), [{ date: april5, count: 1 }]);
  const exported = await api.export(actor, { snapshot: body.snapshot, format: 'csv', filter: 'clear', sort: 'name' });
  assert.equal(exported.status, 200);
  assert.equal(exported.body.rowCount, 1);
  assert.match(Buffer.from(exported.body.fileBase64, 'base64').toString('utf8'), /No PAWS Conflict Found/);

  const mixedDay = { ...aprRange, startDate: april6, endDate: april6, startTime: '09:00', endTime: '11:00' };
  const mixed = await api.query(actor, mixedDay);
  assert.equal(mixed.status, 200);
  assert.equal(mixed.body.summaries.find(row => row.facultyId === clear).status, 'unknown');
  const mixedCommon = await api.common(actor, {
    snapshot: mixed.body.snapshot, duration: 60, step: 30, minCount: 1, requiredIds: [clear]
  });
  assert.equal(mixedCommon.status, 200);
  assert.deepEqual(mixedCommon.body.matches.map(({ date, start, end }) => ({ date, start, end })), [
    { date: april6, start: 36000, end: 39600 }
  ], 'The 09:00–10:00 mixed-assignment gap blocks overlapping common time and leaves 10:00–11:00 clear');

  const scoped = await api.query('availability-self', { ...mixedDay, facultyIds: [facultyId] });
  assert.equal(scoped.status, 200);
  assert.deepEqual(scoped.body.unresolvedTeaching, {
    undated: false, days: [{ date: april6, intervals: [{ start: 32400, end: 39600 }] }]
  }, 'Self-service marks the entire requested window unknown on the affected date');
  assert.doesNotMatch(JSON.stringify(scoped.body), /AVMIXED|Synthetic Mixed|Synthetic Unresolved/);

  const multipleDays = await api.query(actor, { ...aprRange, ...hours });
  assert.equal(multipleDays.status, 200);
  assert.deepEqual(multipleDays.body.summaries.find(row => row.facultyId === clear).days,
    ['clear', 'clear', 'unknown', 'unknown'], 'Adjacent time stays clear and unbound and missing-clock scenarios retain Unknown');
  const restrictedCommon = await api.common(actor, {
    snapshot: multipleDays.body.snapshot, duration: 60, step: 30, minCount: 1, requiredIds: [clear]
  });
  assert.equal(restrictedCommon.status, 200);
  assert.deepEqual(restrictedCommon.body.matches.map(row => row.date).sort(), [april5, april6]);
  console.log('AVAILABILITY_SESSIONAL_COVERAGE_SQL_OK');
}

async function run() {
  const pool = await new sql.ConnectionPool({
    server: '127.0.0.1', port: 14331, database: 'VetMed-Ops', user: 'sa',
    password: process.env.PAWS_SQL_TEST_PASSWORD, options: { encrypt: true, trustServerCertificate: true }
  }).connect();
  try {
    const query = async (statement, args = {}) => {
      const request = pool.request();
      for (const [key, value] of Object.entries(args)) request.input(key, value);
      return (await request.query(statement)).recordset || [];
    };
    const runtime = (statement, args) => query(
      'EXECUTE AS USER=N\'paws-calendar-test-runtime\';BEGIN TRY ' + statement +
        ';REVERT;END TRY BEGIN CATCH REVERT;THROW;END CATCH', args);
    const repository = createSqlFacultyAvailabilityRepository({ query: runtime });
    await assertSessionalCoverage(repository, createFacultyAvailabilityApi({
      verifyToken: async uid => ({ uid }),
      findUser: async uid => uid === 'availability-admin' ? { ...active, baseRole: 'owner' } : active,
      repository
    }));
    const [installed] = await query(`
      DECLARE @Definition nvarchar(max)=REPLACE(OBJECT_DEFINITION(OBJECT_ID(N'paws_api.ListFacultyAvailabilityBulk',N'P')),NCHAR(13),N'');
      DECLARE @Start int=CHARINDEX(N'@ActorFirebaseUid',@Definition COLLATE Latin1_General_100_BIN2);
      SELECT CONVERT(varchar(64),HASHBYTES('SHA2_256',TRIM(NCHAR(9)+NCHAR(10)+N' ' FROM
        SUBSTRING(@Definition,NULLIF(@Start,0),LEN(@Definition)))),2) AS DefinitionHash;
    `);
    assert.equal(installed.DefinitionHash, '1BE62D7F5D6A6A1B2F2ED7FB1A256493FA9B40338E4E3765CE781FE1027B2D57',
      'The disposable database must have the reviewed 077 Bulk Availability definition');
    console.log('AVAILABILITY_077_CANDIDATE_DEFINITION_SQL_OK');
    const request = { actorFirebaseUid: 'availability-admin', action: 'query', selection: 'allActive', ...range };
    const rosterInput = { actorFirebaseUid: request.actorFirebaseUid, action: 'roster', includeInactive: true };
    const firstPage = await repository.bulk(rosterInput);
    assert.ok(firstPage.total > 500);
    assert.equal(firstPage.faculty.length, 500);
    const secondPage = await repository.bulk({ ...rosterInput, rosterOffset: Number(firstPage.nextCursor) });
    assert.equal(new Set([...firstPage.faculty, ...secondPage.faculty].map(row => row.facultyId)).size, firstPage.total);
    const adminRoster = await repository.bulk({ ...rosterInput, rosterSearch: 'Alex Different' });
    assert.equal(adminRoster.faculty.find(row => row.facultyId.toLowerCase() === inactiveId).active, false);
    const selfRoster = await repository.bulk({ actorFirebaseUid: 'availability-hicc', action: 'roster' });
    assert.deepEqual(selfRoster.faculty.map(row => row.facultyId.toLowerCase()), [facultyId]);
    for (const scoped of ['availability-self', 'availability-hicc', 'availability-inactive', 'availability-unsupported', 'Availability-admin']) {
      await assert.rejects(repository.bulk({ ...request, actorFirebaseUid: scoped }), error => error.number === 55603);
    }
    await assert.rejects(repository.bulk({ ...request, actorFirebaseUid: 'availability-hicc', selection: 'selected',
      facultyIds: [facultyId, inactiveId] }), error => error.number === 55603);
    await assert.rejects(repository.bulk({ ...request, selection: 'selected', facultyIds: [inactiveId] }), error => error.number === 55604);
    await assert.rejects(repository.bulk({ ...request, selection: 'selected', facultyIds: [facultyId, facultyId] }), error => error.number === 55601);
    assert.equal((await repository.bulk({ ...request, selection: 'selected', facultyIds: [inactiveId], includeInactive: true })).faculty.length, 1);
    const clockChange = await repository.bulk({ ...request, startDate: '2026-03-08', endDate: '2026-03-08',
      selection: 'selected', facultyIds: [facultyId] });
    assert.deepEqual(clockChange.clockChanges, [{ date: '2026-03-08', start: 7200, end: 10800 }]);
    const fallClock = await repository.bulk({ ...request, startDate: '2026-11-01', endDate: '2026-11-01',
      selection: 'selected', facultyIds: [facultyId] });
    assert.deepEqual(fallClock.clockChanges, [{ date: '2026-11-01', start: 3600, end: 7200 }]);
    const openClock = await repository.bulk({ ...request, mode: 'from', startDate: '2026-03-08', endDate: null,
      selection: 'selected', facultyIds: [facultyId] });
    assert.ok(openClock.clockChanges.some(row => row.date === '2026-03-08' && row.start === 7200 && row.end === 10800));

    const sqlTimings = [];
    let loaded;
    for (let repetition = 0; repetition < 3; repetition++) {
      const started = performance.now();
      loaded = await repository.bulk(request);
      sqlTimings.push(Math.round(performance.now() - started));
    }
    const scale = loaded.events.filter(row => row.courseCode === 'AVSCALE');
    assert.ok(loaded.faculty.length >= 150);
    assert.equal(scale.length, 150 * 31);
    assert.ok(loaded.complete);
    assert.doesNotMatch(JSON.stringify(loaded), /PRIVATE|email|ucid|medical|ReasonCode|DeductionJson/i);
    assert.deepEqual(loaded.unlinkedTeaching, [{ date: '2027-01-04', startTime: '12:00:00', endTime: '13:00:00' }]);
    const self = await repository.bulk({ ...request, actorFirebaseUid: 'availability-self',
      selection: 'selected', facultyIds: [facultyId] });
    assert.deepEqual(self.unlinkedTeaching, [{ date: '2027-01-04', startTime: null, endTime: null }]);
    assert.equal(new Set(loaded.events.map(row => row.facultyId + ':' + row.eventKey)).size, loaded.events.length);

    let sqlReads = 0;
    const api = createFacultyAvailabilityApi({
      verifyToken: async uid => ({ uid }),
      findUser: async uid => uid === 'availability-admin' ? { ...active, baseRole: 'owner' } : active,
      repository: { ...repository, bulk: input => { if (input.action === 'query') sqlReads++; return repository.bulk(input); } }
    });
    const started = performance.now();
    const { status, body } = await api.query('availability-admin', { ...range, selection: 'allActive', facultyIds: [],
      startTime: '08:30', endTime: '16:30' });
    const queryMs = Math.round(performance.now() - started);
    assert.equal(status, 200);
    assert.equal(body.dates.length, 31);
    const events = [...body.items];
    for (let offset = body.nextCursor; offset !== null;) {
      const page = await api.page('availability-admin', { snapshot: body.snapshot, offset });
      assert.equal(page.status, 200);
      events.push(...page.body.items);
      offset = page.body.nextCursor;
    }
    const pagesMs = Math.round(performance.now() - started - queryMs);
    assert.equal(sqlReads, 1, 'All pages reuse the set-based SQL snapshot');
    assert.equal(events.length, body.total);
    assert.equal(events.filter(row => row.courseCode === 'AVSCALE').length, 150 * 31);
    assert.equal(body.faculty.filter(row => row.name.startsWith('Coordination ')).length, 150);
    assert.doesNotMatch(JSON.stringify(events), /PRIVATE|email|medical|ReasonCode|DeductionJson/i);
    const ccc = events.find(row => row.type === 'CCC' && row.startDate === '2027-01-05');
    assert.equal(ccc.label, 'CCC');
    assert.deepEqual(ccc.segments.map(row => row.status), ['busy', 'unknown']);
    assert.equal(events.find(row => row.type === 'Rotation').segments[0].status, 'busy');
    assert.ok(!events.some(row => row.kind === 'afc' && row.startDate === '2027-01-08'), 'Available Special Leave must not block');
    assert.ok(events.some(row => row.kind === 'afc' && row.startDate === '2027-01-09'), 'Unavailable Special Leave still blocks');
    assert.equal(body.faculty.find(row => row.facultyId === facultyId).undatedRoles, 2);
    const old = await repository.list({ actorFirebaseUid: 'availability-admin', facultyId, ...range, kind: 'afc', cursor: 0, limit: 100 });
    assert.deepEqual(events.filter(row => row.facultyId === facultyId && row.kind === 'afc').map(row => row.eventKey).sort(),
      old.items.map(row => row.eventKey).sort());
    assert.equal((await api.page('availability-self', { snapshot: body.snapshot, offset: '0' })).status, 403);

    const commonStart = performance.now();
    const common = await api.common('availability-admin', { snapshot: body.snapshot, duration: 60, step: 30, minCount: 150, requiredIds: [] });
    const commonMs = Math.round(performance.now() - commonStart);
    assert.equal(common.status, 200);
    assert.ok(common.body.matches.some(row => row.count >= 150));
    const slot = common.body.matches[0];
    const detail = await api.commonDetail('availability-admin', { snapshot: body.snapshot, date: slot.date, start: String(slot.start), end: String(slot.end) });
    assert.equal(detail.body.faculty.filter(row => row.status === 'clear').length, slot.count);
    const exported = await api.export('availability-admin', { snapshot: body.snapshot, format: 'xlsx', filter: 'all', sort: 'name' });
    assert.equal(exported.status, 200);
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(Buffer.from(exported.body.fileBase64, 'base64'));
    assert.equal(book.worksheets[0].rowCount, body.faculty.length + 1);
    assert.equal(book.worksheets[0].getCell('A1').value, 'Faculty');
    assert.equal(book.worksheets[0].getCell('K1').value, 'Faculty reference');
    assert.match(book.worksheets[0].getCell('K2').value, /^[A-F0-9]{10}$/);
    console.log(JSON.stringify({ acceptance: 'AVAILABILITY_BULK_SQL_OK', scaleFaculty: 150, dates: 31,
      scopeFaculty: body.faculty.length, sourceEvents: loaded.events.length, filteredEvents: events.length,
      sqlReadSamplesMs: sqlTimings, firstPageWithModelMs: queryMs, remainingPagesMs: pagesMs,
      commonSearchMs: commonMs, sqlFullQueries: sqlReads }));

    const [definition] = await query("SELECT CONVERT(varchar(64),HASHBYTES('SHA2_256',OBJECT_DEFINITION(OBJECT_ID(N'paws_api.ListFacultyAvailabilityBulk'))),2) AS DefinitionHash");
    const rollback = fs.readFileSync(require.resolve('../database/azure-sql/rollback_072_faculty_availability_bulk_read.sql'), 'utf8')
      .replace(/^:ON ERROR EXIT\r?\n/m, '');
    await assert.rejects(query(rollback.replace('$(PAWS_AVAILABILITY_BULK_SHA256)', '0'.repeat(64))), error => error.number === 57208);
    await query(rollback.replace('$(PAWS_AVAILABILITY_BULK_SHA256)', definition.DefinitionHash));
    const [after] = await query("SELECT OBJECT_ID(N'paws_api.ListFacultyAvailability') AS LegacyObjectId,OBJECT_ID(N'paws_api.ListFacultyAvailabilityBulk') AS BulkObjectId,(SELECT COUNT(*) FROM paws.Session WHERE CourseCode=N'AVSCALE') AS SessionCount");
    assert.ok(after.LegacyObjectId);
    assert.equal(after.BulkObjectId, null);
    assert.equal(after.SessionCount, 4650);
    console.log('AVAILABILITY_BULK_ROLLBACK_PRESERVED_DATA');
  } finally { await pool.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
