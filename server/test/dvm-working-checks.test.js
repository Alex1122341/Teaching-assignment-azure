'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createScheduleCheck, projectWorkload } = require('../src/teaching-assignment/dvm-working-checks');
const facultyId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', other='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const sessionId='22222222-2222-4222-8222-222222222222';
const date='2026-12-10', year='2026-27';
const candidate={sessionId,date,start:'09:00',end:'10:00',assignments:[{facultyId}]};
const data={
  faculty:[{facultyId,active:true,undatedSessions:0,undatedRoles:0}], complete:true, today:date,
  localTime:'08:00', events:[], clockChanges:[], unlinkedTeaching:[]
};
const own={kind:'teaching',facultyId,sessionId,eventKey:'teaching1',startDate:date,endDate:date,startTime:'09:00',endTime:'10:00'};
const check=input=>createScheduleCheck({bulk:async args=>{
  assert.equal(args.actorFirebaseUid,'fixture');
  assert.deepEqual(args.facultyIds,[facultyId]);
  return {...data,...input};
}});
test('check the affected times only, preserve Busy, leave, Unknown and source data safeguards', async()=>{
  for (const [patch,expected] of [
    [{events:[own]},'clear'],
    [{events:[own,{...own,eventKey:'sibling',sessionId:'11111111-1111-4111-8111-111111111111'}]},'busy'],
    [{events:[{...own,kind:'afc'}]},'unavailable'],
    [{events:[{...own,kind:'pending'}]},'tentative'],
    [{complete:false},'unknown'],[{faculty:[]},'unknown'],[{unlinkedTeaching:null},'unknown'],
    [{unlinkedTeaching:[{date,startTime:'09:10',endTime:'09:30'}]},'unknown'],
    [{unlinkedTeaching:[{date,startTime:'08:00',endTime:'09:00'}]},'clear'],
    [{faculty:[{...data.faculty[0],undatedRoles:1}]},'unknown']
  ]) assert.deepEqual(await check(patch)('fixture',[candidate]),[expected]);
});
test('same-time double staffing across groups or a previous Working task is blocked, adjacent slots allowed',async()=>{
  const next={...candidate,sessionId:'33333333-3333-4333-8333-333333333333'};
  assert.deepEqual(await check({})('fixture',[candidate,next]),['busy','busy']);
  assert.deepEqual(await check({})('fixture',[candidate,{...next,start:'10:00',end:'11:00'}]),['clear','clear']);
  assert.deepEqual(await check({})('fixture',[candidate],[{source:next,assignments:[{facultyId}]}]),['busy']);
  assert.deepEqual(await createScheduleCheck({bulk:async()=>{throw Error('unavailable');}})('fixture',[candidate]),['unknown']);
});
test('year projection uses actual worksheet rules, subtracts only replaced teaching and preserves adjustments and non-teaching lines',async()=>{
  const reservePolicy={splitThreshold:50,splitRatio:0.5,highTeachingTraineeCeiling:30,teachingFocusedTraineeCeiling:20,rollingAverageYears:3,contractReserveCap:1};
  const sources=[facultyId,other].map(id=>({facultyId:id,academicYear:year,stream:'teaching_focused',
    reservePolicy,supervisionDataAvailable:true,target:{effectiveTargetDoe:10,contractTeachingDoe:10},lines:[
      ...(id===other?[{category:'teaching',sourceEntityType:'session_assignment',sessionId,resultDoe:1.2}]:[]),
      {category:'role',sourceEntityType:'legacy_role_assignment',resultDoe:1},
      {category:'adjustment',sourceEntityType:'manual_doe_assignment',resultDoe:2,sessionId},
      {category:'teaching',sourceEntityType:'legacy_session_assignment',sessionId:'untouched',resultDoe:1}
    ]}));
  const task={status:'done',source:{id:'lab'},link:{pawsId:sessionId,referenceKind:'session'},assignments:[{facultyId,doe:.21}]};
  const input=structuredClone(sources);
  const out=await projectWorkload(sources,year,[{tasks:[task]}]);
  const first=out.rows.find(r=>r.facultyId===facultyId), second=out.rows.find(r=>r.facultyId===other);
  assert.equal(first.current,4);assert.equal(first.projected,4.21);assert.equal(first.target,10);
  assert.equal(second.current,5.2);assert.equal(second.projected,4);
  assert.deepEqual(sources,input);
  assert.equal(JSON.stringify(out).includes('legacy_role_assignment'),false);
  const newSession={...task,link:{referenceKind:'course',pawsId:'course'}};
  const active=await projectWorkload(sources,year,[{tasks:[newSession]}],[sessionId]);
  assert.equal(active.rows.find(r=>r.facultyId===other).projected,4);
  const incomplete=await projectWorkload([{...sources[0],supervisionDataAvailable:false}],year,[{tasks:[task]}]);
  assert.equal(incomplete.rows[0].projected,null);
});

test('trusted cancellation projects zero for the linked teaching only, without changing official facts',async()=>{
 const source={facultyId,academicYear:year,stream:'teaching_focused',
   reservePolicy:{splitThreshold:50,splitRatio:.5,highTeachingTraineeCeiling:30,teachingFocusedTraineeCeiling:20,rollingAverageYears:3,contractReserveCap:1},
   supervisionDataAvailable:true,target:{effectiveTargetDoe:10,contractTeachingDoe:10},lines:[
    {category:'teaching',sourceEntityType:'session_assignment',sessionId,resultDoe:.42},
    {category:'teaching',sourceEntityType:'session_assignment',sessionId:'other-session',resultDoe:.21},
    {category:'adjustment',sourceEntityType:'manual_doe_assignment',sessionId,resultDoe:1}
   ]};
 const task={status:'cancelled',source:{id:'lab'},link:{referenceKind:'session',pawsId:sessionId},cancellation:{sourceVersion:'v1',cancellationVersion:'v2'},assignments:[],workingDoe:0};
 const before=structuredClone(source);
 const output=await projectWorkload([source],year,[{tasks:[task]}]);
 assert.equal(output.rows[0].current,1.63);assert.equal(output.rows[0].projected,1.21);assert.equal(output.rows[0].working,0);
 assert.deepEqual(source,before);
 const unknown=await projectWorkload([source],year,[{tasks:[{...task,status:'source_review',cancellation:undefined}]}]);
 assert.deepEqual(unknown.rows,[]);
});
