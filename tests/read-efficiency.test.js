const {historicalClient}=require('./helpers/historical-firestore-client');
const { repositoryPath } = require('../tools/build/frontend-paths');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = repositoryPath(__dirname, '..');
const read = name => fs.readFileSync(repositoryPath(root, name), 'utf8');

test('Firestore persistence is enabled through the shared initializer', () => {
  const source = read('faculty-access.js');
  assert.match(source, /enablePersistence\(\{\s*synchronizeTabs:\s*true\s*\}\)/);
});

test('the main timetable shares visible snapshots and the profile read with the approval workflow', () => {
  const page = read('timetable.js');
  const workflow = historicalClient('approval-workflow.js');
  assert.match(page, /UCVM_PAGE_DATA/);
  assert.match(page, /ucvm:sessions-updated/);
  assert.match(page, /ucvm:faculty-updated/);
  assert.match(page, /profileSnapshot/);
  assert.match(workflow, /UCVM_PAGE_DATA/);
  assert.match(workflow, /UCVM_PAGE_DATA\?\.profileSnapshot/);
  assert.doesNotMatch(workflow, /async function loadPeopleOnce/);
});

test('User Management uses effective SQL status instead of a second compatibility profile read or watcher', () => {
  const source=read('user-management.js');
  assert.match(source,/api\.effectiveAccess\(\)/);
  assert.doesNotMatch(source,/db\.doc|onSnapshot|UCVM\.watch/);
});

test('the Dashboard no longer loads the legacy auxiliary settings document', () => {
  const source = read('faculty-admin.js');
  assert.equal(source.includes('loadAuxOnce'), false);
  assert.equal(source.includes('faculty_summary_2026_27'), false);
  assert.equal(source.includes('AUX_DOC'), false);
});

test('the timetable requests only the visible date range from the Azure API', () => {
  const source = read('timetable.js');
  assert.match(source, /function fetchPawsSessions\(range=\{\}\)/);
  assert.match(source, /UCVM_PAWS_DATA\.listSessions\(range\)/);
  assert.match(source, /start:range\.start,end:ymd\(addDays\(parseYmd\(range\.end\),1\)\)/);
  const start=source.indexOf('async function subscribeSessions');
  const end=source.indexOf('function refreshSessionScope',start);
  const body=source.slice(start,end);
  assert.match(body,/fetchPawsSessions/);
  assert.doesNotMatch(body,/onSnapshot|db\.collection\(SESSION_COLLECTION\)/);
});

test('administrator landing no longer aborts timetable readers with a forced redirect', () => {
  const source = read('faculty-access.js');
  assert.doesNotMatch(source, /if\(scheduleAdminLanding\(user,p\)\)return false/);
  assert.doesNotMatch(source, /location\.replace\('faculty-admin\.html'\)/);
  assert.match(source, /clearLegacyAdminLanding\(\);return true\}/);
});

test('the timetable loads the faculty directory only when an admin tool needs it', () => {
  const source = read('timetable.js');
  assert.match(source, /function ensureFacultyDirectory/);
  assert.doesNotMatch(source, /if \(UCVM\.admin\(profile\)\) subscribeFacultyDirectory\(\)/);
});

test('legacy faculty admin enhancement contains no local DOE calculation or persistence', () => {
  const source = read('faculty-admin-enhancements.js');
  assert.match(source, /mountDoeEditor/);
  assert.match(source, /UCVM_FACULTY_DOE_EDIT/);
  assert.doesNotMatch(source, /UCVM_ADMIN_DATA|onSnapshot|firestore|collection\(|doeCredit|doeRate\s*\*/i);
});

test('the shared identity helper no longer queries audit logs or writes history',()=>{
 const access=read('faculty-access.js'),timetable=read('timetable.js'),admin=read('faculty-admin.js');
 assert.doesNotMatch(access,/patchRecent|waitClosed|new MutationObserver\(inspect\)/);
 assert.doesNotMatch(timetable,/UCVM_AUDIT_DETAILS\.diff/);
 assert.doesNotMatch(access,/async function logs\(|db\.collection\(/);
 assert.equal(admin.includes('UCVM_AUDIT_DETAILS'),false,'the read-only Dashboard has no audit-write path');
});
