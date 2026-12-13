'use strict';
const { repositoryPath } = require('../tools/build/frontend-paths');
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const src=fs.readFileSync(repositoryPath(process.cwd(), 'timetable.js'),'utf8');

test('account bootstrap drops prior session data before resetting its type catalog or exposing the new identity',()=>{
 const start=src.indexOf('async function bootstrapForUser'),identity=src.indexOf('currentUser = {',start);
 const before=src.slice(start,identity),reset=before.indexOf('resetCalendarActivityFilterForUser(profile)');
 assert.ok(reset>0,'bootstrap must invoke the shared identity reset before exposing the new identity');
 const sharedReset=require('../test-support/source-function')('timetable.js','resetCalendarActivityFilterForUser');
 assert.match(sharedReset,/activityTypeFilter\.resetForUser\(\{includeWork:!roleIsOtherOffice\(profile\)\}\)/);
 assert.ok(before.indexOf('sessions = []')>0&&before.indexOf('sessions = []')<reset);
 assert.ok(before.indexOf('invalidateAllSessions()')>0&&before.indexOf('invalidateAllSessions()')<reset);
});

test('working activity ranges use SQL outside the timed session grid and clear on logout',()=>{
  assert.doesNotMatch(src,/ccc_events|expandCccEvents|loadCccEvents|sessionsWithCcc/);
  const body=functionBody('async function renderWorkingActivities','function layoutDaySessions');
  assert.match(body,/loadRange/);assert.match(body,/renderRangeLane/);
  assert.match(body,/Working activities could not be loaded/);
  assert.match(src,/PAWS_CALENDAR_ACTIVITIES\?\.clear/);
  const html=fs.readFileSync(repositoryPath(process.cwd(), 'index.html'),'utf8');
  assert.match(html,/id="working-activities-lane"/);assert.match(html,/id="activity-type-filter"/);
  assert.doesNotMatch(html,/id="(?:show-working-activities|show-ccc|activity-category-filter|filter-type)"/);
  assert.ok(html.indexOf('calendar-activities.js')<html.indexOf('src="timetable.js"'));
});

test('independent other-work tab uses authenticated range scope and import remains admin only',()=>{
  const dashboard=fs.readFileSync(repositoryPath(process.cwd(), 'faculty-admin.js'),'utf8');
  assert.match(dashboard,/createOtherWorkTab/);
  const activities=fs.readFileSync(repositoryPath(process.cwd(), 'calendar-activities.js'),'utf8');
  assert.match(activities,/view\.loadRange\(range,\{onCancel:'throw'\}\)/);
  assert.doesNotMatch(activities.slice(activities.indexOf('function createOtherWorkTab')),/includeFacultyKeys/);
  assert.match(dashboard,/PAWS_ACTIVITY_IMPORT\?\.createAdminEntry/);
  assert.match(dashboard,/workImport\?\.clear/);
  assert.match(dashboard,/!selfMode && dashboardAdmin\(currentUser\)/);
});

function functionBody(name,nextName){
  const start=src.indexOf(name);
  assert.notEqual(start,-1,name);
  const end=nextName?src.indexOf(nextName,start+name.length):Math.min(src.length,start+2200);
  return src.slice(start,end<0?Math.min(src.length,start+2200):end);
}

test('login profile comes from /api/v1/me through the shared Azure data client',()=>{
  const body=functionBody('async function getRoleProfile','function isAdmin');
  assert.match(body,/UCVM_PAWS_DATA\.currentUser\(\)/);
  assert.doesNotMatch(body,/profileSnapshot|collection\(['"]users['"]\)/);
});

test('visible, range, date and all-session read helpers use Azure API only',()=>{
  const start=src.indexOf('function mapPawsSessionRow');
  const end=src.indexOf('function invalidateAllSessions',start);
  const body=src.slice(start,end);
  assert.match(body,/UCVM_PAWS_DATA\.listSessions/);
  assert.doesNotMatch(body,/collection\(SESSION_COLLECTION\).*\.(?:get|onSnapshot)/s);
  assert.doesNotMatch(body,/sessionQueryForRange/);
});

test('timetable subscription has no Firestore fallback',()=>{
  const body=functionBody('async function subscribeSessions','function refreshSessionScope');
  assert.match(body,/fetchPawsSessions/);
  assert.match(body,/scheduleSource = sessions\.length \? 'vetmed-ops' : 'vetmed-ops-empty'/);
  assert.doesNotMatch(body,/onSnapshot|collection\(SESSION_COLLECTION\)/);
});

test('legacy viewer accounts are not treated as Faculty identities',()=>{
  assert.match(src,/function roleIsFaculty\(profile\)\{ return \['faculty','hicc','visc'\]\.includes\(String\(profile\?\.role/);
});

test('timetable creation uses gated University API routes and legacy mutation paths stay closed',()=>{
  for(const name of ['openSwapModal','performFacultySwap','initializeLiveSchedule','startSessionSelection','saveSelectedChanges','deleteSession']){
    const marker=name==='openSessionForm'?`async function ${name}(existing = null) {`:`async function ${name}`;
    const start=src.indexOf(marker);
    assert.notEqual(start,-1,name);
    const first=src.slice(start,start+260);
    assert.ok(/requireSessionWrites\(\)|future PAWS University API|PAWS University API operation|PAWS University API supports|must be handled by the PAWS University API/.test(first),`${name} must fail closed or remain capability-gated`);
  }
  assert.match(src,/sessionCreateEnabled\?\.\(\)/);
  assert.match(functionBody('async function openSessionForm','function input'),/openSqlSessionCreateForm/);
  assert.match(functionBody('async function openBulkSessionForm','function switchCalendarView'),/sessionCreateEnabled/);
  assert.match(functionBody('async function saveBulkSessions','function switchCalendarView'),/UCVM_PAWS_DATA\.createSessionBatch/);
  assert.doesNotMatch(src,/firebase\.firestore\(\)[\s\S]{0,400}SESSION_COLLECTION/);
  assert.match(src,/sessionWritesEnabled\(\)/);
});

test('existing-session edits use the server API and keep legacy Firestore mutations disabled',()=>{
 const detail=functionBody('function openSessionDetail','function openSqlSessionEditForm');
 const edit=functionBody('function openSqlSessionEditForm','function detailField');
 assert.match(detail,/sessionEditEnabled/);
 assert.match(detail,/openSqlSessionEditForm\(s\)/);
 assert.match(edit,/UCVM_PAWS_DATA\.patchSession\(session\.id,patch\)/);
 assert.doesNotMatch(edit,/db\.batch|collection\(SESSION_COLLECTION\)|firebase\.firestore/);
 assert.match(functionBody('async function openSessionForm','function input'),/sessionCreateEnabled\?\.\(\)/);
 assert.match(functionBody('async function openSessionForm','function input'),/openSqlSessionCreateForm/);
});
