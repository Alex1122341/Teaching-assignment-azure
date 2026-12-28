'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const {createEditions} = require('../src/teaching-assignment/dvm-working-editions');
const year='2026-27', owner='owner', planner='planner', sessionId='22222222-2222-4222-8222-222222222222';
const facultyId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', courseId='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const linked={id:sessionId,academicYear:year,date:'2026-12-10',startTime:'09:00:00',endTime:'10:00:00',
  sessionType:'LAB',topic:'Skills',room:'A',courseCode:'410',curriculumYear:2,batchAssignmentReadOnly:false,
  batchEditToken:'p1',assignmentsJson:'[]'};
const course={id:courseId,version:'c1',courseCode:'410',curriculumYear:2,kind:'course'};
const source={id:'lab1',academicYear:year,date:linked.date,start:'09:00',end:'10:00',timeValid:true,
  type:'LAB',topic:'Skills',room:'A',course:'VTMD 410',group:'Group A',version:'v1'};
const assignment={facultyId,teachingRole:'Lab Primary',doe:.21,policyVersionId:'p1',policyRevision:1,ruleKey:'lab'};
function task(row,kind='session') {
  return {source:row,status:'done',confirmedSlots:1,workingDoe:.21,assignments:[assignment],
    link:{referenceKind:kind,pawsId:kind==='course'?courseId:sessionId,pawsVersion:kind==='course'?'c1':'p1',sourceVersion:'v1'}};
}
function fixture() {
  const f={rows:[source],plans:[{year,course:source.course,revision:1,tasks:[task(source)]}],
    data:{events:[],snapshots:{},rows:{[sessionId]:structuredClone(linked)},doe:{},receipts:{}},swaps:[]};
  const db={
    async transaction(fn){const before=structuredClone(f.data);try{return await fn();}catch(e){f.data=before;throw e;}},
    async query(sql,p){
      const d=f.data;
      if (sql.includes('FROM paws.Faculty')) return [{facultyId}];
      assert.match(sql,/DvmEditionCommand/);
      if (p.action==='list') return d.events.slice().reverse();
      if (p.action==='receipt') return [d.receipts[p.uid+p.CommandId]].filter(Boolean);
      if (p.action==='lock') return [{seq:d.events.length,previousState:d.state,snapshotJson:d.snapshots[p.Edition]}];
      if (p.action==='swaps') {
        const ids=JSON.parse(p.Snapshot);
        const retiring=JSON.parse(p.Retiring||'[]');
        return [{pending:f.swaps.filter(s=>ids.includes(s)).length,
          historyBlocked:retiring.filter(id=>f.closedSwaps?.includes(id)).length}];
      }
      if (p.action==='create') {
        const record=JSON.parse(p.Snapshot), id=randomUUID();
        d.rows[id]={...record,id,batchAssignmentReadOnly:false,batchEditToken:'created',
          assignmentsJson:JSON.stringify(record.assignments)};
        return [{id}];
      }
      if (p.action==='retire') {
        const id=p.SessionId;
        assert.notEqual(id,sessionId);
        assert.deepEqual(JSON.parse(d.rows[id].assignmentsJson),[]);
        assert.equal(d.doe[id],0);
        delete d.rows[id]; return [];
      }
      assert.ok(['publish','switch'].includes(p.action));
      if (p.action==='publish') d.snapshots[p.Seq+1]=p.Snapshot;
      d.state=p.State;
      d.events.push({seq:p.Seq+1,action:p.action,edition:p.Edition,recorded:'2026-12-10',name:JSON.parse(p.State).name});
      d.receipts[p.uid+p.CommandId]={seq:p.Seq+1,active:p.Edition,intent:p.Intent};
      return [];
    }
  };
  f.gates={taPublish:true,sessionEdit:true,sessionBatchEdit:true,sessionCreate:true,doeRecalculate:true};
  f.api=createEditions({db,ownerUid:owner,gates:f.gates,
    repository:{list:async()=>f.plans,courseLink:async()=>course},
    sessions:{
      list:async({sessionId:id})=>id?[f.data.rows[id]].filter(Boolean):Object.values(f.data.rows),
      replaceAssignments:async({sessionId:id,assignments})=>{
        f.data.rows[id].assignmentsJson=JSON.stringify(assignments);
        f.data.rows[id].batchEditToken=randomUUID();
      }
    },
    fresh:async()=>({rows:f.rows}),
    checkSchedule:async(uid,rows)=>rows.map(()=>f.conflict||'clear'),
    calculator:()=>async()=>({status:'calculated',resultDoe:f.rate??.21,policyVersionId:'p1',policyRevision:1,ruleKey:'lab'}),
    recalculate:async({sessionId:id,verifyCalculations})=>{
      if (f.failDoe) throw Error('failed policy');
      const actual=JSON.parse(f.data.rows[id].assignmentsJson);
      const count=actual.length;
      if(verifyCalculations&&!f.skipProof)verifyCalculations(actual.map(a=>({
        facultyId:a.facultyId,roleType:a.teachingRole,calculationStatus:'calculated',resultDoe:.21,
        policyVersionId:'p1',policyRevision:1,ruleKey:'lab',...f.actualOverride
      })));
      f.data.doe[id]=count*.21;
      return {status:'calculated',calculatedCount:count,assignmentCount:count};
    }
  });
  f.command=async(action,edition,extra={},uid=owner)=>{
    const {seq,key}=await f.api.list(uid,year,f.plans);
    return f.api.command(uid,{action,year,seq,key,edition,commandId:randomUUID(),...extra});
  };
  f.activate=async edition=>{
    const result=await f.command('impact',edition);
    return f.command('switch',edition,{impactKey:result.impactKey});
  };
  return f;
}
test('a planner publishes a named immutable snapshot, only Owner can switch after an impact check',async()=>{
  const f=fixture();
  await f.command('publish',0,{name:'Winter review'},planner);
  assert.equal(f.data.doe[sessionId],undefined);
  assert.equal(f.data.events[0].edition,0);
  const stored=await f.command('version',1,{},planner);
  assert.equal(stored.rows[0].source.room,'A');
  assert.equal(stored.rows[0].source.group,'Group A');
  assert.equal(stored.rows[0].credits[0].doe,.21);
  assert.equal(stored.rows[0].credits[0].policyRevision,1);
  await assert.rejects(f.command('switch',1,{},planner),/Owner/);
  await assert.rejects(f.command('switch',1),/preview/i);
  f.swaps=['11111111-1111-4111-8111-111111111111'];
  const preview=await f.command('impact',1);
  assert.equal(preview.pending,0);
  assert.equal(preview.changed,1);
  const state=structuredClone(f.data);
  f.swaps=[sessionId];
  await assert.rejects(f.command('switch',1,{impactKey:preview.impactKey}),/Swap Requests/);
  assert.deepEqual(f.data,state);
  f.swaps=[]; f.conflict='unavailable';
  await assert.rejects(f.command('switch',1,{impactKey:preview.impactKey}),/conflict/i);
  f.conflict=null; f.rate=.4;
  await assert.rejects(f.command('switch',1,{impactKey:preview.impactKey}),/DOE/);
  f.rate=.21;f.failDoe=true;
  await assert.rejects(f.activate(1),/failed policy/);
  assert.deepEqual(f.data,state);
  f.failDoe=false;await f.activate(1);
  assert.equal(f.data.doe[sessionId],.21);
  await f.activate(0);assert.equal(f.data.doe[sessionId],0);
  assert.equal(f.data.rows[sessionId].assignmentsJson,'[]');
  assert.equal(f.data.snapshots[1],state.snapshots[1]);
});
test('course-only additions need the session-create gate, preserve group boundaries, and retire only version-created sessions',async()=>{
  const f=fixture();
  const next={...source,id:'lab2',date:'2026-12-11',group:'Group B'};
  f.rows.push(next);
  f.plans[0].tasks.push(task(next,'course'));
  await f.command('publish',0);
  f.gates.sessionCreate=false;
  await assert.rejects(f.activate(1),/creation/i);
  f.gates.sessionCreate=true;
  await f.activate(1);
  const id=Object.keys(f.data.rows).find(id=>id!==sessionId);
  assert.ok(id);
  assert.match(f.data.rows[id].topic,/Group B/);
  assert.equal(f.data.doe[id],.21);
  f.swaps=[id];
  await assert.rejects(f.activate(0),/Swap Requests/);
  assert.ok(f.data.rows[id]);
  f.swaps=[];await f.activate(0);
  assert.deepEqual(Object.keys(f.data.rows),[sessionId]);
  assert.equal(f.data.doe[id],0);
  assert.equal(f.data.doe[sessionId],0);
  f.rows[1]={...next,version:'v2'};
  await assert.rejects(f.command('publish',0),/confirm each current/);
});

test('refuse an unverified or different credit even if the count matches',async()=>{
  const f=fixture();
  await f.command('publish',0);
  const original=structuredClone(f.data);
  for(const override of [{resultDoe:0},{resultDoe:.42},{roleType:'Lab Secondary'},
    {facultyId:courseId},{policyVersionId:'other'},{policyRevision:2},{ruleKey:'other'}]){
    f.actualOverride=override;
    await assert.rejects(f.activate(1),/Calculated DOE differs/);
    assert.deepEqual(f.data,original);
  }
  f.actualOverride=null;
  f.skipProof=true;
  await assert.rejects(f.activate(1),/could not be verified/);
  assert.deepEqual(f.data,original);
});

test('closed swaps only block retiring projections, including after a clean preview',async()=>{
  const f=fixture();
  const extra={...source,id:'lab2',date:'2026-12-11',group:'B'};
  f.rows.push(extra);f.plans[0].tasks.push(task(extra,'course'));
  await f.command('publish',0);
  f.closedSwaps=[sessionId];
  await f.activate(1);
  const added=Object.keys(f.data.rows).find(id=>id!==sessionId);
  const clean=await f.command('impact',0);
  const before=structuredClone(f.data);
  f.closedSwaps.push(added);
  const blocked=await f.command('impact',0);
  assert.equal(blocked.historyBlocked,1);
  assert.notEqual(blocked.impactKey,clean.impactKey);
  for(const preview of [clean,blocked]){
    await assert.rejects(f.command('switch',0,{impactKey:preview.impactKey}),/swap history/i);
    assert.deepEqual(f.data,before);
  }
});

test('Original recovery verifies the recalculated people and roles, not just a count',async()=>{
  const f=fixture();
  const original=[{facultyId:courseId,teachingRole:'Lab Secondary'}];
  f.data.rows[sessionId].assignmentsJson=JSON.stringify(original);
  await f.command('publish',0);await f.activate(1);
  const before=structuredClone(f.data);
  for(const wrong of [{facultyId},{roleType:'Lab Primary'},{resultDoe:NaN}]){
    f.actualOverride=wrong;
    await assert.rejects(f.activate(0),/DOE/);
    assert.deepEqual(f.data,before);
  }
  f.actualOverride=null;
  await f.activate(0);
  assert.deepEqual(JSON.parse(f.data.rows[sessionId].assignmentsJson),original);
});
