'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {ROLE,createPublishedOfficeGuard}=require('../src/published-office/published-office-api');
const {createSqlPublishedOfficeRepository}=require('../src/data/sql-published-office-repository');
const {normalizeBaseRole}=require('../src/auth/role-policy');
const VERSION='0000000000000001',actor={firebaseUid:'office-reader-fixture',baseRole:ROLE,active:true,mustChangePassword:false,facultyId:null,version:VERSION};
const rows=['2026-27','2027-28'].map((academicYear,i)=>({id:'fixture-'+i,academicYear,curriculumYear:2,courseCode:'306',courseName:'Fixture course',topic:'LIVE-CALENDAR-'+academicYear,sessionType:'LAB',date:academicYear.slice(0,4)+'-09-01',startTime:'09:00',endTime:'10:00',room:'Room A',instructorNames:'Fixture, Instructor',assignmentsJson:'PRIVATE-ID',batchEditToken:'PRIVATE-TOKEN',doe:999,email:'private@example.test'}));
const directory=academicYear=>['HICC','Course Coordinator','VISC','Other'].map((roleType,i)=>({roleType,recordedScope:academicYear+'-'+i,facultyName:'Fixture, Person',effectiveDate:academicYear.slice(0,4)+'-05-01',expirationDate:null,facultyKey:'PRIVATE-KEY-'+i,appointmentKey:'PRIVATE-APPOINTMENT',email:'private@example.test',doe:99}));
function fixture({profile=actor,readProfile=async()=>profile}={}){
 const calls=[];let legacy=0;
 const guard=createPublishedOfficeGuard({verifyToken:async token=>{if(token!=='fixture-token')throw Error('invalid');return {uid:actor.firebaseUid};},findProfile:readProfile,listSessions:async range=>{calls.push(['sessions',range]);return rows.filter(r=>!range.start||r.date>=range.start&&r.date<range.end);},listDirectory:async ({academicYear})=>{calls.push(['directory',academicYear]);return directory(academicYear);},today:()=> '2026-12-11'});
 const call=(path,method='GET',headers={})=>guard(new Request('http://127.0.0.1'+path,{method,headers:{authorization:'Bearer fixture-token',...headers}}),async()=>{legacy++;return {status:299,jsonBody:{delegated:true}};});
 return {call,calls,get legacy(){return legacy;}};
}
test('Other Office remains a dedicated role, never Faculty, Admin or legacy other_office',()=>{assert.equal(normalizeBaseRole(ROLE),null);assert.equal(normalizeBaseRole('other_office'),null);});
test('canonical calendar reads all source rows and preserves the normal date-range contract',async()=>{
 const f=fixture(),all=await f.call('/api/v1/sessions');
 assert.equal(all.status,200);assert.equal(all.headers['Cache-Control'],'private, no-store');assert.equal(all.jsonBody.sessions.length,2);
 for(const year of ['2026-27','2027-28']){
  const start=year.slice(0,4)+'-09-01',end=year.slice(0,4)+'-09-02';
  const r=await f.call('/api/v1/sessions?start='+start+'&end='+end);
  assert.equal(r.status,200);assert.equal(r.jsonBody.sessions.length,1);assert.equal(r.jsonBody.sessions[0].topic,'LIVE-CALENDAR-'+year);
  assert.deepEqual(f.calls.at(-1),['sessions',{start,end,facultyId:null,includeAssignmentTargets:false,includeBatchEditToken:false}]);
 }
 const payload=JSON.stringify(all.jsonBody);for(const secret of ['PRIVATE-ID','PRIVATE-TOKEN','private@example.test','"doe"','assignmentsJson','batchEditToken'])assert.ok(!payload.includes(secret),secret);
 assert.equal(f.legacy,0);
});
test('canonical leadership directory shares the existing projection with no personal identifiers or DOE',async()=>{
 const f=fixture();
 for(const academicYear of ['2026-27','2027-28']){
  const r=await f.call('/api/v1/dashboard/leadership-directory?academicYear='+academicYear);
  assert.equal(r.status,200);assert.equal(r.jsonBody.academicYear,academicYear);assert.equal(r.jsonBody.hiccCc.length,2);assert.equal(r.jsonBody.visc.length,1);assert.deepEqual(f.calls.at(-1),['directory',academicYear]);
  assert.equal(r.jsonBody.hiccCc[0].facultyName,'Fixture, Person');
  assert.doesNotMatch(JSON.stringify(r.jsonBody),/PRIVATE-|private@example\.test|"doe"|facultyKey|appointmentKey/);
 }
});
test('only exact read queries with valid dates/year are accepted',async()=>{
 const f=fixture();
 for(const q of ['start=2026-09-01','end=2026-09-02','start=2026-09-02&end=2026-09-01','start=bad&end=2026-09-02','start=2026-09-01&end=2028-09-01','start=2026-09-01&start=2026-09-02&end=2026-09-03','facultyId=secret','includeAssignmentTargets=true'])assert.equal((await f.call('/api/v1/sessions?'+q)).status,400,q);
 for(const q of ['','academicYear=2026-2027','academicYear=2026-27&academicYear=2027-28','academicYear=2026-27&facultyId=x','academicYear=bad'])assert.equal((await f.call('/api/v1/dashboard/leadership-directory?'+q)).status,400,q);
 assert.equal(f.calls.length,0);
});
test('four exact GET routes are the complete Other Office authority; every other path and mutation is denied',async()=>{
 const f=fixture();
 const paths=['/api/v1/published-office/years','/api/v1/published-office/timetable?academicYear=2026-27','/api/v1/sessions/id','/api/v1/sessions/batch','/api/v1/sessions/batch-edit','/api/v1/sessions/id/assignments','/api/v1/dashboard/faculty','/api/v1/dashboard/roles','/api/v1/dashboard/trainees/export','/api/v1/teaching-assignments/work-queue','/api/v1/teaching-assignments/published','/api/v1/doe/summary','/api/v1/ccc-schedule','/api/v1/calendar-activities','/api/v1/change-history','/api/v1/reports','/api/v1/swaps','/api/v1/afc-requests','/api/v1/afc-forms','/api/v1/ccc-replacements','/api/v1/faculty/availability/bulk','/api/v1/scheduling-tasks','/api/v1/access/accounts','/api/v1/access/catalog','/api/v1/access/groups','/api/v1/access/announcements','/api/v1/access/commit','/api/v1/support','/api/v1/support/start','/api/v1/future-module'];
 for(const p of paths)for(const m of ['GET','POST','PATCH','PUT','DELETE','HEAD'])assert.equal((await f.call(p,m)).status,403,m+' '+p);
 for(const p of ['/api/v1/me','/api/v1/access/self','/api/v1/sessions','/api/v1/dashboard/leadership-directory?academicYear=2026-27'])for(const m of ['POST','PATCH','PUT','DELETE','HEAD'])assert.equal((await f.call(p,m)).status,403,m+' '+p);
 assert.equal((await f.call('/api/v1/sessions','GET',{'x-paws-support-context':'fixture'})).status,403);
 assert.equal(f.calls.length,0);assert.equal(f.legacy,0);
});
test('self metadata is active, unlinked and cannot manage accounts or groups',async()=>{
 const f=fixture(),me=await f.call('/api/v1/me'),self=await f.call('/api/v1/access/self');
 assert.deepEqual(me.jsonBody.profile,{displayName:'Other Office',role:ROLE,facultyId:null,active:true,mustChangePassword:false});
 assert.equal(self.jsonBody.access.canManageAccounts,false);assert.equal(self.jsonBody.access.canManageGroups,false);assert.deepEqual(self.jsonBody.access.effectiveRoles,[ROLE]);
});
test('normal roles are delegated unchanged; obsolete published-reader routes are retired',async()=>{
 for(const role of ['other_office','faculty','hicc','visc','developer','adfa_general','adfa_regular','adc','lab']){
  const f=fixture({profile:{...actor,baseRole:role}});
  assert.equal((await f.call('/api/v1/sessions')).status,299);assert.equal((await f.call('/api/v1/dashboard/leadership-directory?academicYear=2026-27')).status,299);
  assert.equal((await f.call('/api/v1/published-office/years')).status,403);assert.equal(f.calls.length,0);
 }
});
test('inactive, linked, password-pending, mismatched UID and missing version fail before data reads',async()=>{
 for(const p of [{...actor,active:false},{...actor,facultyId:'fixture'},{...actor,mustChangePassword:true},{...actor,firebaseUid:'different'},{...actor,version:null}]){
  const f=fixture({profile:p});assert.equal((await f.call('/api/v1/sessions')).status,403);assert.equal(f.calls.length,0);assert.equal(f.legacy,0);
 }
});
test('revocation during canonical reads cannot return data',async()=>{
 for(const path of ['/api/v1/sessions','/api/v1/dashboard/leadership-directory?academicYear=2026-27']){
  let calls=0;const f=fixture({readProfile:async()=>++calls===1?actor:{...actor,version:'0000000000000002'}});
  const r=await f.call(path);assert.equal(r.status,403);assert.equal(r.jsonBody.error.code,'ACCESS_CHANGED');assert.doesNotMatch(JSON.stringify(r),/LIVE-CALENDAR|Fixture, Person/);
 }
});
test('the runtime binds the exact same canonical repositories for normal and Other Office reads',()=>{
 const s=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/runtime/swa-sql-runtime.js'),'utf8');
 assert.match(s,/listSessions: sessions\.list/);assert.match(s,/listSessions:sessions\.list,listDirectory:leadershipDirectoryRepository\.list/);assert.match(s,/repository:leadershipDirectoryRepository/);
 assert.doesNotMatch(s,/createSqlPublishedOfficeRepository/);
});

test('repository calls only two parameterized publication reader procedures',async()=>{
 const calls=[];const db={query:async (sql,args)=>{calls.push({sql,args});if(sql.includes('ListPublishedOfficeYears'))return [{academicYear:'2026-27',releaseVersion:1,directoryAvailable:1}];return [{releaseId:'r',academicYear:'2026-27',releaseVersion:1,sessionsJson:'[]',directoryReleaseId:null}];}};
 const repo=createSqlPublishedOfficeRepository(db);
 assert.equal((await repo.listYears({uid:actor.firebaseUid,version:VERSION}))[0].directoryAvailable,true);
 assert.deepEqual((await repo.getRelease({uid:actor.firebaseUid,version:VERSION,academicYear:'2026-27'})).sessions,[]);
 assert.equal(calls.length,2);assert.match(calls[0].sql,/^EXEC paws_api.ListPublishedOfficeYears/);assert.match(calls[1].sql,/^EXEC paws_api.GetPublishedOfficeTimetable/);
 assert.equal(calls[1].args.academicYear,'2026-27');
});

test('publication snapshot writer is an exact-release, explicitly approved operation with no reader grant or Working fallback',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const sql=fs.readFileSync(path.join(__dirname,'../../database/azure-sql/079_published_office_reader.sql'),'utf8');
 const start=sql.indexOf('CREATE PROCEDURE paws_api.RecordPublishedOfficeDirectory');
 assert.ok(start>=0,'explicit publication writer required');
 const body=sql.slice(start,sql.indexOf('\nGO',start));
 for(const required of ['@ExpectedReleaseVersion','@ApprovedSourceReceiptSha256','@ExpectedDirectorySha256','@ActorAccessVersion','CurrentReleaseId','BEGIN TRANSACTION','UPDLOCK','HOLDLOCK','HASHBYTES','published_office_reader','PublishedTimetableDirectorySnapshot','RecordedByFirebaseUid']){
  if(required==='published_office_reader')continue;
  assert.ok(body.includes(required),required);
 }
 assert.ok(!body.includes('paws.Session')&&!body.includes('paws.RoleAssignment')&&!body.includes('paws.Faculty'));
 assert.ok(!sql.includes('GRANT EXECUTE ON OBJECT::paws_api.RecordPublishedOfficeDirectory TO paws_runtime_published_office_read'));
});
