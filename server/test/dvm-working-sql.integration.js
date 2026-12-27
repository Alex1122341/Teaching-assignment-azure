'use strict';
// Intentionally refuses all non-disposable endpoints. Run only in the labelled
// GitHub workflow-created Docker database; no live/server connection override.
const test=require('node:test'),assert=require('node:assert/strict');
const {createSqlConnection}=require('../src/data/sql-connection');
const {createSqlDvmWorkingRepository}=require('../src/data/sql-dvm-working-repository');
const {createDvmWorking}=require('../src/teaching-assignment/dvm-working');
const {createDoeCalculationService}=require('../src/doe/doe-calculation-service');
test('085 real SQL transaction, actor, receipt, rollback and concurrency',async t=>{
 assert.equal(process.env.PAWS_DVM_SQL_DISPOSABLE,'1');const password=process.env.PAWS_DVM_SQL_TEST_PASSWORD;
 assert.match(password||'',/^Synthetic-[a-f0-9]{36}!Aa1$/);
 const db=createSqlConnection({sql:require('mssql'),config:{server:'127.0.0.1',port:14339,database:'PawsDvm085Disposable',user:'paws_dvm_fixture',password,options:{encrypt:true,trustServerCertificate:true}}});
 t.after(()=>db.close());
 assert.equal((await db.query("SELECT DB_NAME() AS db, Marker AS marker FROM dbo.PawsDisposable085"))[0].marker,85);
 const year='2026-27',course='VTMD 410',facultyId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',pawsId='22222222-2222-4222-8222-222222222222';
 const original={id:pawsId,batchEditToken:'p1',academicYear:year,courseCode:course,date:'2026-12-10',startTime:'09:00:00',endTime:'10:00:00',sessionType:'LAB',curriculumYear:2};
 const repository=createSqlDvmWorkingRepository(db,{list:async()=>[original]});
 let rows=[{id:'lab-a',version:'v1',academicYear:year,course,type:'LAB',date:'2026-12-10',start:'09:00',end:'10:00',timeValid:true,suggestions:['Source Suggested'],group:'A'}],fail=false;
 const policy={version:{policyVersionId:'p1',academicYear:year,status:'active',revision:1},rules:[{ruleId:'r1',ruleKey:'lab_primary',category:'teaching',activityType:'LAB',ruleLabel:'Lab Primary',priority:1,calculationMode:'per_hour',resultKind:'credit',enabled:true,reviewStatus:'approved',parameters:[{name:'rate',valueNumber:.21}],inputs:[{inputName:'hours',required:true}],selectors:[{field:'activityType',operator:'equals',valueText:'LAB'},{field:'teachingRole',operator:'equals',valueText:'Lab Primary'}]}],references:[],exceptions:[],courseMappings:[],subjectMappings:[]};
 const svc=createDoeCalculationService({repository:{loadActivePolicy:async()=>{if(fail)throw Error('fixture DOE failed');return policy;}}});
 const workflow=createDvmWorking({repository,read:async()=>({rows,checkedAt:'2026-12-10T08:00:00Z'}),calculate:svc.preview});
 const command=(action,extra={})=>workflow.command('fixture-owner',{year,course,action,commandId:action+'-1',expectedRevision:0,...extra});
 await assert.rejects(db.query('SELECT StateJson FROM paws.DvmWorkingPlan'),/permission/i);
 await assert.rejects(repository.list('fixture-faculty',year),/authorized/);
 const posted=await command('post');assert.equal(posted.tasks[0].workingDoe,0);
 const assign={sourceId:'lab-a',sourceVersion:'v1',pawsId,pawsVersion:'p1',requiredInstructors:1,assignments:[{facultyId,teachingRole:'Lab Primary'}],expectedRevision:1};
 fail=true;await assert.rejects(command('assign',assign),/nothing was saved/i);assert.equal((await repository.list('fixture-owner',year))[0].revision,1);
 fail=false;const assigned=await command('assign',assign);assert.equal(assigned.tasks[0].workingDoe,.21);assert.equal(assigned.tasks[0].status,'done');
 assert.deepEqual(await command('assign',assign),assigned);
 await assert.rejects(command('assign',{...assign,expectedRevision:2}),/replay/i);
 // Exercise real version storage / transaction with synthetic session and credit adapters.
 const {createEditions}=require('../src/teaching-assignment/dvm-working-editions');
 const readFixture=async()=> (await db.query('SELECT People, Credit FROM dbo.EditionFixture WHERE Id=1'))[0];
 let rejectDoe=false;
 const editions=createEditions({db,repository,fresh:async()=>({rows}),
  gates:{sessionBatchEdit:true,sessionEdit:true,taPublish:true,doeRecalculate:true},
  sessions:{
   list:async()=>[{...original,batchAssignmentReadOnly:false,assignmentsJson:(await readFixture()).People}],
   replaceAssignments:async({assignments})=>db.query('UPDATE dbo.EditionFixture SET People=@people',{people:JSON.stringify(assignments)})
  },
  recalculate:require('../src/doe/doe-session-service').createDoeSessionService({
   calculationService:svc,
   repository:{
    async loadSessionDoeFacts(){
     const fixture=await readFixture();
     const assignments=JSON.parse(fixture.People).map(a=>({...a,sessionAssignmentId:'fixture-a'}));
     return {...original,sessionDate:original.date,assignments,
      orphanedAssignments:!assignments.length&&fixture.Credit?[{assignmentFactId:'old'}]:[]};
    },
    async deactivateOrphanedSessionDoeFacts(){await db.query('UPDATE dbo.EditionFixture SET Credit=0');},
    async saveSessionDoeCalculations({rows}){
     await db.query('UPDATE dbo.EditionFixture SET Credit=@credit',{credit:rows[0].resultDoe});
     if(rejectDoe)throw Error('synthetic policy failure');
    }
   }
  }).recalculate});
 const uid='fixture-owner', key=(await editions.list(uid,year,[assigned])).key;
 const pub={year,action:'publish',seq:0,edition:0,key,commandId:require('crypto').randomUUID()};
 await assert.rejects(editions.command('fixture-faculty',pub),/authorized/);
 const originalRows=rows;
 rows=[{...rows[0],version:'newer'}];
 await assert.rejects(editions.command(uid,pub),/confirm each current/);
 rows=originalRows;
 await editions.command(uid,pub);
 assert.equal((await readFixture()).People,'[]');
 const activate={...pub,action:'switch',seq:1,edition:1,commandId:require('crypto').randomUUID()};
 await db.query("INSERT paws.SwapRequest VALUES(@id,'pending')",{id:pawsId});
 await assert.rejects(editions.command(uid,activate),/Swap Requests/);
 await db.query('DELETE FROM paws.SwapRequest');
 rejectDoe=true;await assert.rejects(editions.command(uid,activate),/synthetic policy/);
 assert.equal((await readFixture()).People,'[]');assert.equal((await readFixture()).Credit,0);
 rejectDoe=false;
 const switched=await editions.command(uid,activate);
 assert.equal(switched.active,1);assert.equal((await readFixture()).Credit,.21);
 assert.equal((await editions.command(uid,activate)).seq,2);
 await assert.rejects(editions.command(uid,{...activate,edition:0}),/already used/);
 await editions.command(uid,{...activate,seq:2,edition:0,commandId:require('crypto').randomUUID()});
 assert.equal((await readFixture()).Credit,0);
 assert.equal((await readFixture()).People,'[]');
 const draft={action:'draft',year,course,expectedRevision:2,commandId:require('crypto').randomUUID(),
  sourceId:'lab-a',sourceVersion:'v1',slots:'2',assignments:[{facultyId:'',teachingRole:'Lab'}],reference:null};
 await workflow.command(uid,draft);
 const draftResult=await workflow.command(uid,draft);
 assert.equal(draftResult.revision,3);assert.equal(draftResult.tasks[0].workingDoe,.21);
 const blocked={...pub,seq:3,key:(await editions.list(uid,year,[draftResult])).key,commandId:require('crypto').randomUUID()};
 await assert.rejects(editions.command(uid,blocked),/Finish all tasks/);
 rows=[{...rows[0],id:'replacement'}];
 const races=await Promise.allSettled([command('refresh',{expectedRevision:3,commandId:'refresh-a'}),command('refresh',{expectedRevision:3,commandId:'refresh-b'})]);
 assert.equal(races.filter(x=>x.status==='fulfilled').length,1);
 const canonical=await repository.candidates('fixture-owner',year,rows[0]);
 assert.ok(canonical.some(r=>r.kind==='course'&&r.courseCode===course));
 const [saved]=await repository.list('fixture-owner',year);assert.equal(saved.revision,4);assert.equal(saved.tasks.find(t=>t.source.id==='lab-a').workingDoe,.21);assert.equal(saved.tasks.find(t=>t.source.id==='lab-a').status,'source_review');assert.equal(saved.tasks.find(t=>t.source.id==='replacement').workingDoe,0);
});
