'use strict';
// Exercise the real repositories and DOE rule engine. Intercept SQL at db.query.
// The disposable SQL workflow separately exercises locking and receipt persistence.
const test = require('node:test');
const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
const {createSqlSessionRepository} = require('../src/data/sql-session-repository');
const {createSqlDoeAssignmentRepository} = require('../src/data/sql-doe-assignment-repository');
const {createSqlDvmWorkingRepository} = require('../src/data/sql-dvm-working-repository');
const {createDvmWorking} = require('../src/teaching-assignment/dvm-working');
const {createEditions} = require('../src/teaching-assignment/dvm-working-editions');
const {createDoeCalculationService} = require('../src/doe/doe-calculation-service');
const {createDoeSessionService} = require('../src/doe/doe-session-service');

const year='2026-27', owner='test-owner', course='VTMD 410';
const policy={
  version:{policyVersionId:'p1',academicYear:year,status:'active',revision:1},
  rules:[{ruleId:'r1',ruleKey:'lab_primary',category:'teaching',activityType:'LAB',
    ruleLabel:'Lab Primary',priority:1,calculationMode:'per_hour',resultKind:'credit',
    enabled:true,reviewStatus:'approved',parameters:[{name:'rate',valueNumber:.21}],
    inputs:[{inputName:'hours',required:true}],selectors:[
      {field:'activityType',operator:'equals',valueText:'LAB'},
      {field:'teachingRole',operator:'equals',valueText:'Lab Primary'}
    ]}],
  references:[],exceptions:[],courseMappings:[],subjectMappings:[]
};
const calc=createDoeCalculationService({repository:{loadActivePolicy:async()=>policy}});

async function fixture(hours) {
  const id=randomUUID();
  const assignments=hours.map(()=>({facultyId:randomUUID(),teachingRole:'Lab Primary'}));
  const source={id:'lab-one',version:'v1',academicYear:year,date:'2026-12-10',timeValid:true,course,
    type:'LAB',group:'A',topic:'Lab',room:'A',start:'09:00',end:'10:00',requiredInstructors:hours.length,suggestions:[]};
  const raw={id,academicYear:year,date:source.date,startTime:'09:00:00',endTime:'10:00:00',curriculumYear:2,
    sessionType:'LAB',topic:source.topic,courseCode:'410',room:'A',courseName:'Synthetic',
    sessionalContributorsJson:'[]',unresolvedAssignmentCount:0};
  const f={hours,finalHours:null,saves:0,state:{events:[]}};
  const db={
    async transaction(fn){
      const before=structuredClone(f.state);
      try{return await fn();}catch(e){f.state=before;throw e;}
    },
    async query(sql,p){
      const state=f.state;
      if(sql.includes('FROM paws.vCalendarSession c')){
        assert.ok(p.sessionId===id||p.academicYear===year);
        const internal=/sa\.CreditedHours AS creditedHours/i.test(sql);
        const rows=assignments.map((a,i)=>({...a,facultyId:a.facultyId.toUpperCase(),active:true,
          ...(internal?{creditedHours:f.hours[i]}:{})}));
        return [{...raw,assignmentsJson:JSON.stringify(rows.reverse())}];
      }
      if(sql.includes('sa.CreditedHours AS creditedHours')){
        assert.equal(p.sessionId,id);
        return assignments.map((a,i)=>({...raw,...a,sessionId:id,sessionDate:raw.date,
          creditedHours:(f.finalHours||f.hours)[i],sessionAssignmentId:randomUUID(),doeRevision:0})).reverse();
      }
      if(sql.includes('NOT EXISTS (SELECT 1 FROM paws.SessionAssignment AS sa'))return [];
      if(sql.includes('INSERT paws.DoeCalculationRecord')){
        assert.equal(p.actorUid,owner);
        f.saves++;
        state.saved=JSON.parse(p.rowsJson);
        return state.saved;
      }
      if(sql.includes('FROM paws.Faculty'))return [{facultyId:p.facultyId||p.id}];
      if(sql.includes('LockDvmWorkingReceipt'))return [];
      if(sql.includes('LockDvmWorkingPlan')||sql.includes('ListDvmWorkingPlans'))
        return state.plan?[{stateJson:state.plan}]:[];
      if(sql.includes('SaveDvmWorkingPlan')){state.plan=p.stateJson;return [];}
      assert.match(sql,/DvmEditionCommand/);
      switch(p.action){
        case 'receipt':return [];
        case 'list':return state.events.slice().reverse();
        case 'lock':return [{seq:state.events.length,previousState:state.previous,snapshotJson:p.Edition?state.snapshot:null}];
        case 'swaps':return [{pending:0,historyBlocked:0}];
        case 'publish':case 'switch':
          if(p.action==='publish')state.snapshot=p.Snapshot;
          state.previous=p.State;
          state.events.push({seq:p.Seq+1,action:p.action,edition:p.Edition});
          return [];
        default:assert.fail(p.action);
      }
    }
  };
  const sessions=createSqlSessionRepository(db);
  const repository=createSqlDvmWorkingRepository(db,sessions);
  const service=createDoeSessionService({calculationService:calc,repository:createSqlDoeAssignmentRepository(db)});
  const read=async()=>({rows:[source],checkedAt:'2026-12-01T11:00:00Z'});
  const editions=createEditions({db,repository,sessions,ownerUid:owner,fresh:read,calculator:()=>calc.preview,
    recalculate:service.recalculate,gates:{taPublish:true,sessionEdit:true,sessionBatchEdit:true,doeRecalculate:true},
    checkSchedule:async(_,changes)=>changes.map(()=>'clear')});
  const api=createDvmWorking({repository,read,calculate:calc.preview,editions});
  const send=(action,extra)=>api.command(owner,{year,action,commandId:randomUUID(),...extra});
  const posted=await send('post',{course,expectedRevision:0});
  assert.equal(posted.tasks[0].workingDoe,0);
  const args={sessionId:id,includeAssignmentTargets:true,includeBatchEditToken:true};
  const [ordinary]=await sessions.list(args);
  assert.doesNotMatch(ordinary.assignmentsJson,/creditedHours/i);
  const [viewer]=await sessions.list({...args,viewerFacultyId:assignments[0].facultyId,viewerCurrentYear:year,includeDvmHours:true});
  assert.doesNotMatch(viewer.assignmentsJson,/creditedHours/i);
  const assigned=await send('assign',{course,expectedRevision:1,sourceId:source.id,sourceVersion:'v1',
    pawsId:id,pawsVersion:ordinary.batchEditToken,requiredInstructors:hours.length,assignments});
  assert.doesNotMatch(JSON.stringify(assigned),/creditedHours/i);
  const {key}=await editions.list(owner,year,[assigned]);
  const version={key,seq:1,edition:1};
  const values=(rows,property)=>assignments.map(a=>rows.find(r=>r.facultyId===a.facultyId)[property]);
  f.working=values(assigned.tasks[0].assignments,'doe');
  f.publish=async()=>{
    await send('publish',{key,seq:0,edition:0});
    const frozen=await send('version',version);
    return values(frozen.rows[0].credits,'doe');
  };
  f.preview=()=>send('impact',version);
  f.activate=impact=>send('switch',{...version,impactKey:impact.impactKey});
  f.actual=()=>values(f.state.saved,'resultDoe');
  return f;
}

for(const hours of [[null],[1],[2],[0],[1.5],[2,0],[0,2],[2,null]]){
  test('Working, version and activated DOE agree per person for hours '+JSON.stringify(hours),async()=>{
    const f=await fixture(hours);
    const expected=hours.map(h=>(h??1)*.21);
    assert.deepEqual(f.working,expected);
    assert.deepEqual(await f.publish(),expected);
    const impact=await f.preview();
    assert.equal(impact.changed,0);
    assert.equal(f.saves,0);
    assert.equal((await f.activate(impact)).active,1);
    assert.deepEqual(f.actual(),expected);
    assert.equal(f.saves,1);
  });
}
test('changed credits invalidate publication, preview and activation even when the sum is unchanged',async()=>{
  const f=await fixture([2,0]);
  f.hours=[0,2];
  await assert.rejects(f.publish(),{code:'CALENDAR_REVIEW'});
  f.hours=[2,0];
  await f.publish();
  const impact=await f.preview();
  const before=structuredClone(f.state);
  f.hours=[0,2];
  await assert.rejects(f.preview(),{code:'CALENDAR_REVIEW'});
  await assert.rejects(f.activate(impact),{code:'CALENDAR_REVIEW'});
  assert.deepEqual(f.state,before);
  assert.equal(f.saves,0);
});
test('a final calculation discrepancy stops the entire switch before saving DOE',async()=>{
  const f=await fixture([2,0]);
  await f.publish();
  const impact=await f.preview();
  const before=structuredClone(f.state);
  f.finalHours=[0,2];
  await assert.rejects(f.activate(impact),{code:'CALENDAR_REVIEW'});
  assert.deepEqual(f.state,before);
  assert.equal(f.saves,0);
  f.finalHours=null;
  assert.equal((await f.activate(impact)).active,1);
  assert.deepEqual(f.actual(),[.42,0]);
});

test('retained PAWS hours are scoped to this Faculty and role, including partial staffing',()=>{
  const {workingHours}=require('../src/teaching-assignment/dvm-working-planner');
  const current={facultyId:randomUUID(),teachingRole:'Lab Primary'};
  const other={facultyId:randomUUID(),teachingRole:'Lab Primary'};
  const row={assignmentsJson:JSON.stringify([{...current,creditedHours:2}])};
  const hours=workingHours(row,'09:00','10:00',[other,current],true);
  assert.equal(hours(other.facultyId),1);
  assert.equal(hours(current.facultyId),2);
  assert.equal(workingHours(row,'09:00','10:00',[other],false)(other.facultyId),1);
  assert.throws(()=>workingHours(row,'09:00','10:00',[other],true),{code:'CALENDAR_REVIEW'});
  const changed={...current,teachingRole:'Lab Secondary'};
  assert.throws(()=>workingHours(row,'09:00','10:00',[changed],true),{code:'CALENDAR_REVIEW'});
});

test('each fractional teaching credit is identical in Working, published version and SQL decimal(12,6)', async()=>{
  // Two independently credited people; never round only the combined total.
  const f=await fixture([1/6,1/6].map(h=>h/3));
  const expected=[.011667,.011667];
  assert.deepEqual(f.working,expected);
  assert.deepEqual(await f.publish(),expected);
  const impact=await f.preview();
  await f.activate(impact);
  assert.deepEqual(f.actual(),expected);
});
