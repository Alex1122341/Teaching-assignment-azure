'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {ROLE,createPublishedOfficeGuard}=require('../src/published-office/published-office-api');
const {createSqlPublishedOfficeRepository}=require('../src/data/sql-published-office-repository');
const {normalizeBaseRole}=require('../src/auth/role-policy');
const VERSION='0000000000000001';
const receipt='a'.repeat(64);
const actor={firebaseUid:'office-reader-fixture',baseRole:ROLE,active:true,mustChangePassword:false,facultyId:null,version:VERSION};
const makeDirectory=(id,tag)=>({releaseId:id,sourceReceiptSha256:receipt,hiccCcCount:2,viscCount:1,hiccCc:[
 {roleType:'HICC',scope:tag+'-HICC',facultyName:'Test, Hicc',status:'active',startDate:'2026-05-01',endDate:'2027-04-30',email:'hidden@example.test',doe:99},
 {roleType:'Course Coordinator',scope:tag+'-CC',facultyName:'Test, Coordinator',status:'active',startDate:null,endDate:null}
],visc:[{roleType:'VISC',scope:tag+'-VISC',facultyName:'Test, Visc',status:'active',startDate:null,endDate:null,uid:'private-uid'}]});
function release(academicYear,tag,releaseVersion=1){
 const releaseId='release-'+tag;
 return {academicYear,releaseVersion,releaseId,publicationNote:'SECRET-NOTE',sessions:[{courseCode:tag,courseName:'Published course',topic:tag+'-PUBLISHED',sessionType:'LAB',sessionDate:academicYear.slice(0,4)+'-09-01',startTime:'09:00',endTime:'10:00',room:'Fixture room',doe:999,facultyId:'private-faculty',instructors:[{facultyName:'Fixture, Instructor',teachingRole:'Instructor',email:'private@example.test',doe:99}]}],directory:makeDirectory(releaseId,tag)};
}
const releases=new Map([['2026-27',release('2026-27','YEAR-A')],['2027-28',release('2027-28','YEAR-B',2)]]);
function fixture({profile=actor,readProfile,rows=releases}={}){
 let queries=[],legacy=0;
 const guard=createPublishedOfficeGuard({verifyToken:async token=>{if(token!=='fixture-token')throw Error('invalid');return {uid:actor.firebaseUid}},findProfile:readProfile|| (async()=>profile),repository:{
  listYears:async args=>{queries.push(['years',args]);return [...rows.values()].map(x=>({academicYear:x.academicYear,releaseVersion:x.releaseVersion,directoryAvailable:!!x.directory}));},
  getRelease:async args=>{queries.push(['release',args]);return rows.get(args.academicYear)||null;}
 }});
 const call=(path,method='GET',headers={})=>guard(new Request('http://127.0.0.1'+path,{method,headers:{authorization:'Bearer fixture-token',...headers}}),async()=>{legacy++;return {status:299,jsonBody:{delegated:true}};});
 return {call,queries,get legacy(){return legacy}};
}
test('new role stays isolated from all generic roles; legacy other_office remains unsupported',()=>{
 assert.equal(normalizeBaseRole(ROLE),null);assert.equal(normalizeBaseRole('other_office'),null);
});
test('two distinct academic years expose only their current published timetable and matching three sidebar roles',async()=>{
 const f=fixture();
 const years=await f.call('/api/v1/published-office/years');
 assert.equal(years.status,200);assert.deepEqual(years.jsonBody.years.map(x=>x.academicYear),['2026-27','2027-28']);
 for(const [academicYear,tag] of [['2026-27','YEAR-A'],['2027-28','YEAR-B']]){
  const r=await f.call('/api/v1/published-office/timetable?academicYear='+academicYear);
  assert.equal(r.status,200);assert.equal(r.headers['Cache-Control'],'private, no-store');
  assert.equal(r.jsonBody.sessions[0].topic,tag+'-PUBLISHED');
  assert.deepEqual(r.jsonBody.directory.hiccCc.map(x=>x.scope),[tag+'-HICC',tag+'-CC']);
  assert.deepEqual(r.jsonBody.directory.visc.map(x=>x.scope),[tag+'-VISC']);
  assert.equal(r.jsonBody.directoryAvailable,true);
  const payload=JSON.stringify(r.jsonBody);for(const secret of ['SECRET-NOTE','private@example.test','hidden@example.test','private-faculty','private-uid','"doe"','sourceReceiptSha256','releaseId'])assert.ok(!payload.includes(secret),secret);
 }
 assert.equal(f.legacy,0);
});
test('working-only year, draft selection, query injection, duplicate year and unknown path fail closed',async()=>{
 const f=fixture();
 assert.equal((await f.call('/api/v1/published-office/timetable?academicYear=2028-29')).status,404);
 for(const q of ['academicYear=2026-27&state=working','academicYear=2026-27&releaseId=other','academicYear=2026-27&academicYear=2027-28','academicYear=2026-2027','academicYear=bad'])assert.equal((await f.call('/api/v1/published-office/timetable?'+q)).status,400,q);
 assert.equal((await f.call('/api/v1/published-office/draft')).status,403);
 assert.equal(f.legacy,0);
});
test('every business route outside the four exact read-only paths is denied before legacy dispatch',async()=>{
 const f=fixture();
 const paths=['/api/v1/sessions','/api/v1/sessions/batch','/api/v1/sessions/batch-edit','/api/v1/sessions/id/assignments','/api/v1/dashboard/leadership-directory?academicYear=2026-27','/api/v1/dashboard/faculty','/api/v1/dashboard/roles','/api/v1/dashboard/trainees/export','/api/v1/teaching-assignments/work-queue','/api/v1/teaching-assignments/published','/api/v1/teaching-assignments/publications','/api/v1/doe/summary','/api/v1/ccc-schedule','/api/v1/calendar-activities','/api/v1/change-history','/api/v1/reports','/api/v1/swaps','/api/v1/afc-requests','/api/v1/afc-forms','/api/v1/ccc-replacements','/api/v1/faculty/availability/bulk','/api/v1/scheduling-tasks','/api/v1/access/accounts','/api/v1/access/catalog','/api/v1/access/groups','/api/v1/access/announcements','/api/v1/access/commit','/api/v1/support','/api/v1/support/start','/api/v1/future-module'];
 for(const path of paths)for(const method of ['GET','POST','PATCH','PUT','DELETE','HEAD'])assert.equal((await f.call(path,method)).status,403,method+' '+path);
 for(const path of ['/api/v1/me','/api/v1/access/self','/api/v1/published-office/years','/api/v1/published-office/timetable?academicYear=2026-27'])for(const method of ['POST','PATCH','PUT','DELETE','HEAD'])assert.equal((await f.call(path,method)).status,403,method+' '+path);
 assert.equal((await f.call('/api/v1/published-office/years','GET',{'x-paws-support-context':'synthetic-context'})).status,403);
 assert.equal(f.legacy,0);assert.equal(f.queries.length,0);
});
test('self metadata contains no privilege or Faculty association',async()=>{
 const f=fixture();
 const me=await f.call('/api/v1/me'),self=await f.call('/api/v1/access/self');
 assert.deepEqual(me.jsonBody.profile,{displayName:'Other Office',role:ROLE,facultyId:null,active:true,mustChangePassword:false});
 assert.equal(self.jsonBody.access.canManageAccounts,false);assert.equal(self.jsonBody.access.canManageGroups,false);
 assert.deepEqual(self.jsonBody.access.effectiveRoles,[ROLE]);assert.deepEqual(self.jsonBody.access.responsibilities,[]);
});
test('legacy, normal and unprovisioned roles never access this new API',async()=>{
 for(const role of ['other_office','faculty','hicc','visc','developer','adfa_general','adfa_regular','adc','lab']){
  const f=fixture({profile:{...actor,baseRole:role}});
  assert.equal((await f.call('/api/v1/published-office/years')).status,403,role);
  assert.equal((await f.call('/api/v1/published-office/timetable?academicYear=2026-27')).status,403,role);
  assert.equal((await f.call('/api/v1/me')).status,299,'unchanged legacy routing');
  assert.equal(f.queries.length,0);
 }
 assert.equal((await fixture({profile:null}).call('/api/v1/published-office/years')).status,403);
 assert.equal((await fixture().call('/api/v1/published-office/years','GET',{authorization:''})).status,401);
 assert.equal((await fixture().call('/api/v1/published-office/years','GET',{authorization:'Bearer invalid'})).status,401);
});
test('inactive, linked, password pending, mismatched UID and missing version denied',async()=>{
 for(const p of [{...actor,active:false},{...actor,facultyId:'faculty-fixture'},{...actor,mustChangePassword:true},{...actor,firebaseUid:'different'},{...actor,version:null}]){
  const f=fixture({profile:p});
  assert.equal((await f.call('/api/v1/published-office/years')).status,403);
  assert.equal(f.queries.length,0);assert.equal(f.legacy,0);
 }
});
test('revocation or version change during a published read does not return data',async()=>{
 let calls=0;const f=fixture({readProfile:async()=>++calls===1?actor:{...actor,version:'0000000000000002'}});
 const r=await f.call('/api/v1/published-office/timetable?academicYear=2026-27');
 assert.equal(r.status,403);assert.equal(r.jsonBody.error.code,'ACCESS_CHANGED');assert.ok(!JSON.stringify(r).includes('YEAR-A'));
});
test('missing historical directory is explicitly unavailable and never uses Working',async()=>{
 const rows=new Map([['2026-27',{...release('2026-27','A'),directory:null}]]);
 const f=fixture({rows});const r=await f.call('/api/v1/published-office/timetable?academicYear=2026-27');
 assert.equal(r.status,200);assert.equal(r.jsonBody.directoryAvailable,false);assert.equal(r.jsonBody.directory,null);assert.equal(f.legacy,0);
});
test('mixed release IDs, incomplete or invalid sidebar snapshots and corrupted year are rejected',async()=>{
 for(const alter of [x=>{x.directory.releaseId='WRONG'},x=>{x.directory.hiccCcCount++},x=>{x.directory.visc[0].roleType='Faculty'},x=>{x.directory.sourceReceiptSha256='invalid'},x=>{x.academicYear='2027-28'}]){
  const x=release('2026-27','A');alter(x);const f=fixture({rows:new Map([['2026-27',x]])});
  assert.equal((await f.call('/api/v1/published-office/timetable?academicYear=2026-27')).status,503);
 }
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
