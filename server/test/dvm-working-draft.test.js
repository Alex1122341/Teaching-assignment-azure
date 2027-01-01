'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { createDvmWorking } = require('../src/teaching-assignment/dvm-working');
const { createScheduleCheck } = require('../src/teaching-assignment/dvm-working-checks');
const { createDoeCalculationService } = require('../src/doe/doe-calculation-service');

const year='2026-27', course='VTMD 410', date='2026-12-10', uid='synthetic-owner';
const primary='Lab Primary', secondary='Lab Secondary';
const [one,two,three,four,sessionId,otherSession]=Array.from({length:6},()=>randomUUID());
const people=[one,two,three,four].map(facultyId=>({facultyId,teachingRole:primary}));
const reference={id:sessionId,kind:'session',version:'p1'};
const base={course,expectedRevision:1,sourceId:'lab',sourceVersion:'r1'};
const event=(facultyId,kind,id=otherSession)=>({facultyId,sessionId:id,kind,eventKey:randomUUID(),
  startDate:date,endDate:date,startTime:'09:30',endTime:'10:30',detail:'private fixture detail'});
const makeRule=(teachingRole,rate)=>({
  ruleId:teachingRole,ruleKey:teachingRole,category:'teaching',activityType:'LAB',ruleLabel:teachingRole,
  priority:1,calculationMode:'per_hour',resultKind:'credit',enabled:true,reviewStatus:'approved',
  parameters:[{name:'rate',valueNumber:rate}],inputs:[{inputName:'hours',required:true}],
  selectors:[{field:'activityType',operator:'equals',valueText:'LAB'},{field:'teachingRole',operator:'equals',valueText:teachingRole}]
});

function fixture(){
  const source={id:'lab',academicYear:year,course,version:'r1',date,start:'09:00',end:'11:00',
    timeValid:true,type:'LAB',topic:'Synthetic lab',group:'A',room:'Training'};
  const link={...reference,academicYear:year,courseCode:course,curriculumYear:2,sessionType:'LAB',
    date,startTime:'09:00:00',endTime:'11:00:00',assignmentsJson:'[]',batchAssignmentReadOnly:false};
  const data={plan:{year,course,revision:1,tasks:[{source:structuredClone(source),status:'todo',assignments:[],workingDoe:0}]},
    receipts:new Map(),events:[],complete:true,other:[],inactive:[],ledger:[],reads:[],stores:0,bulk:0,link,source,
    policy:{version:{policyVersionId:'annual',academicYear:year,status:'active',revision:4},
      rules:[makeRule(primary,.21),makeRule(secondary,.19)],references:[],exceptions:[],courseMappings:[],subjectMappings:[]}};
  const service=createDoeCalculationService({repository:{loadActivePolicy:async()=>data.policy}});
  const repository={
    list:async()=>structuredClone([data.plan,...data.other]),
    transaction:async run=>{
      const plan=structuredClone(data.plan),receipts=structuredClone(data.receipts);
      const result=await run({
        load:async(y,c)=>y===year&&c===course?plan:null,
        faculty:async(id,when)=>when===date&&!data.inactive.includes(id),
        link:async id=>id===link.id?link:null,
        courseLink:async id=>id===sessionId?{id,courseCode:course,version:'p1',curriculumYear:'2'}:null,
        credits:async()=>data.ledger,
        projections:async()=>data.projections,
        receipt:async(actor,key)=>receipts.get(actor+key),
        store:async(p,actor,key,intent,result)=>{
          data.stores++;receipts.set(actor+key,{intent,result:structuredClone(result)});
          if(data.failStore)throw Error('synthetic transaction failure');
          data.plan=structuredClone(p);
        }
      });
      data.receipts=receipts;
      return result;
    }
  };
  const checkSchedule=createScheduleCheck({bulk:async({facultyIds,actorFirebaseUid})=>{
    assert.equal(actorFirebaseUid,uid);data.bulk++;
    return {faculty:facultyIds.map(facultyId=>({facultyId,active:true,undatedRoles:0,undatedSessions:0})),
      complete:data.complete,today:date,localTime:'08:00',events:data.events.filter(e=>facultyIds.includes(e.facultyId)),
      clockChanges:[],unlinkedTeaching:[]};
  }});
  const flow=createDvmWorking({repository,calculate:service.preview,checkSchedule,read:async mode=>{
    data.reads.push(mode);
    if(data.throttle&&mode==='assign')throw Object.assign(Error('wait'),{code:'DVM_SOURCE_THROTTLED'});
    return {rows:[source,...(data.extra||[])],checkedAt:'2026-12-10T08:00:00Z'};
  }});
  const run=body=>flow.command(uid,{year,...body});
  const item={...base,reference,assignments:people,slots:'4'};
  const preview=async(changes={})=>(await run({action:'previewDraft',items:[{...item,...changes}]})).rows[0];
  const confirm=(previewKey,changes={})=>run({action:'assign',commandId:randomUUID(),...base,
    referenceKind:'session',pawsId:sessionId,pawsVersion:'p1',requiredInstructors:4,assignments:people,...(previewKey?{previewKey}:{}),...changes});
  return {data,preview,confirm,run,item};
}

test('preview is read only, prices four people with active rules and tells AFC, teaching, pending and own time apart',async()=>{
  const {data,preview}=fixture(),before=structuredClone(data.plan);
  data.events=[event(one,'afc'),event(two,'teaching'),event(three,'pending'),event(four,'teaching',sessionId)];
  const result=await preview({slots:'',assignments:[...people.slice(0,3),{facultyId:four,teachingRole:secondary}]});
  assert.deepEqual(result.people.map(p=>p.availability),['unavailable','busy','tentative','clear']);
  assert.deepEqual(result.people.map(p=>p.reasons),[['afc'],['teaching'],['pending'],[]]);
  assert.deepEqual(result.people.map(p=>p.doe),[.42,.42,.42,.38]);
  assert.equal(result.total,1.64);assert.equal(result.key,null);
  assert.equal(data.bulk,1);assert.doesNotMatch(JSON.stringify(result),/private fixture|eventKey/);
  assert.deepEqual(data.plan,before);assert.equal(data.stores,0);assert.equal(data.receipts.size,0);
  assert.deepEqual(data.reads,[false]);
});

test('recorded zero and credited override outrank time. Missing role, link, policy and inactive Faculty stay unknown',async()=>{
  const {data,preview}=fixture();
  data.link.assignmentsJson=JSON.stringify([{...people[0],creditedHours:0},{...people[1],creditedHours:1.5}]);
  data.ledger=[{facultyId:one,doe:0},{facultyId:two,doe:.315}];
  const ok=await preview();
  assert.deepEqual(ok.people.map(p=>[p.hours,p.doe,p.delta]),[[0,0,0],[1.5,.315,0],[2,.42,.42],[2,.42,.42]]);
  assert.equal(ok.total,1.155);assert.equal(ok.delta,.84);assert.equal(ok.baseline,'calendar');
  assert.equal(ok.people[0].basis,'recorded');
  const unknown=await preview({reference:null});
  assert.equal(unknown.total,null);assert.equal(unknown.people[0].doe,null);assert.equal(unknown.people[0].availability,'clear');
  data.inactive=[four];
  const partial=await preview({assignments:[...people.slice(0,2),{facultyId:three,teachingRole:''},people[3]]});
  assert.deepEqual(partial.people.map(p=>p.doe),[0,.315,null,null]);assert.equal(partial.total,null);
  assert.equal(partial.people[2].issue,'ROLE_REQUIRED');assert.equal(partial.people[3].issue,'FACULTY_NOT_ACTIVE');
  data.policy.rules=[];assert.equal((await preview()).people[0].doe,null);
  assert.equal(data.stores,0);
});

test('same-session Working credit is replaced once, removed people subtract, and a second group still clashes',async()=>{
  const {data,preview}=fixture(),task=data.plan.tasks[0];
  task.assignments=[{...people[0],doe:.42},{...people[1],doe:.42}];task.workingDoe=.84;task.status='done';
  data.ledger=[{facultyId:one,doe:.9}];data.events=[event(one,'teaching',sessionId)];
  const changes={slots:'2',assignments:[{facultyId:one,teachingRole:secondary},people[2]]};
  const r=await preview(changes);
  assert.deepEqual(r.people.map(p=>[p.availability,p.previous,p.doe,p.delta]),[['clear',.42,.38,-.04],['clear',0,.42,.42]]);
  assert.equal(r.baseline,'working');assert.equal(r.total,.8);assert.equal(r.delta,-.04);
  assert.deepEqual(r.removed,[{facultyId:two,previous:.42,delta:-.42}]);
  data.other=[{course:'VTMD 411',year,tasks:[{source:{...data.source,id:'other'},assignments:[people[0]]}]}];
  const other=await preview(changes);assert.equal(other.people[0].availability,'busy');
  assert.deepEqual(other.people[0].reasons,['working']);assert.equal(other.key,null);
  assert.equal(data.stores,0);
});

test('no ready preview for an uncertain schedule or missing count, invalid inputs cannot inject credit or duplicate IDs',async()=>{
  const {data,preview}=fixture();
  data.complete=false;const r=await preview();
  assert.equal(r.key,null);assert.equal(r.people[0].availability,'unknown');
  data.complete=true;
  for(const slots of ['','0','3'])assert.equal((await preview({slots})).key,null);
  for(const assignments of [[people[0],{...people[0],facultyId:one.toUpperCase()}],[{...people[0],doe:8}],[{...people[0],creditedHours:8}]]){
    await assert.rejects(preview({assignments}),{status:400});
  }
  assert.equal(data.stores,0);
});

test('a real change in availability, source, policy, credited hours or eligibility between preview and Save cannot slip through',async()=>{
  for(const change of [
    d=>d.events.push(event(two,'afc')),d=>d.events.push(event(one,'teaching')),
    d=>d.complete=false,d=>d.source.version='r2',d=>d.inactive.push(three),d=>d.policy.version.revision++,
    d=>d.link.assignmentsJson=JSON.stringify([{...people[1],creditedHours:0}])
  ]){
    const {data,preview,confirm}=fixture(),{key}=await preview();
    assert.match(key,/^[0-9a-f]{64}$/);change(data);
    await assert.rejects(confirm(key),e=>[400,409].includes(e.status));
    assert.deepEqual(data.plan.tasks[0].assignments,[]);assert.equal(data.receipts.size,0);assert.equal(data.stores,0);
  }
  const {data,confirm}=fixture();data.events=[event(one,'afc')];
  await assert.rejects(confirm(undefined),{status:409});assert.equal(data.stores,0);
});

test('draft and preview are not Assign. Cooldown, rollback and same-intent response recovery never multiply Working DOE',async()=>{
  const {data,preview,confirm,run,item}=fixture();
  const commandId=randomUUID(),draft={...item,action:'draft',commandId:randomUUID()};
  const saved=await run(draft);assert.deepEqual(await run(draft),saved);
  assert.equal(saved.tasks[0].workingDoe,0);assert.deepEqual(saved.tasks[0].assignments,[]);
  const args={expectedRevision:2,commandId},result=await preview({expectedRevision:2});
  data.throttle=true;await assert.rejects(confirm(result.key,args),{code:'DVM_SOURCE_THROTTLED'});
  data.throttle=false;data.failStore=true;await assert.rejects(confirm(result.key,args),/synthetic transaction failure/);
  assert.equal(data.plan.tasks[0].workingDoe,0);assert.deepEqual(data.plan.tasks[0].draft.assignments,people);
  data.failStore=false;const ok=await confirm(result.key,args);
  data.throttle=true;assert.deepEqual(await confirm(result.key,args),ok);
  assert.equal(ok.tasks[0].workingDoe,1.68);assert.equal(ok.tasks[0].draft,undefined);assert.equal(data.receipts.size,2);
  await assert.rejects(confirm(result.key,{...args,requiredInstructors:5}),{code:'REPLAY_CONFLICT'});
});

test('even a previous UI with no preview key cannot commit through a new AFC absence',async()=>{
  const {data,confirm}=fixture();data.events=[event(one,'afc')];
  await assert.rejects(confirm(undefined),{status:409});assert.equal(data.stores,0);
});

test('an empty new draft has no projected credit. A missing or repeated source is never ready',async()=>{
  const {data,preview}=fixture();
  const empty=await preview({assignments:[]});
  assert.equal(empty.key,null);assert.equal(empty.total,null);
  data.extra=[{...data.source,version:'other'},data.source];
  assert.equal((await preview()).key,null);
  assert.equal(data.stores,0);
});

test('an active edition replaces exactly its own generated session, never its neighbour or a changed edit token',async()=>{
  const {projectionSignature}=require('../src/teaching-assignment/dvm-working-editions');
  const {data,preview}=fixture(),courseRef={...reference,kind:'course'};
  const signature=projectionSignature(year,data.source,{courseCode:course,curriculumYear:2},'2');
  data.projections={created:[{signature,id:sessionId}],tokens:{[sessionId]:'p1'}};
  data.events=[event(one,'teaching',sessionId)];
  const own=await preview({reference:courseRef});
  assert.equal(own.people[0].availability,'clear');assert.ok(own.key);
  data.events.push(event(two,'teaching',otherSession));
  const neighbour=await preview({reference:courseRef});
  assert.equal(neighbour.people[1].availability,'busy');assert.equal(neighbour.key,null);
  data.projections.tokens[sessionId]='outdated';
  assert.equal((await preview({reference:courseRef})).issue,'LINK_CHANGED');
  assert.equal(data.stores,0);
});

test('two sessions on a page cannot suppress each other’s event. A changed row does not hide a valid sibling',async()=>{
  const {data,item,run}=fixture();
  const other={...data.source,id:'sibling',version:'r2',group:'B'};
  data.extra=[other];
  data.plan.tasks.push({source:other,status:'todo',assignments:[],workingDoe:0});
  const sibling={...item,sourceId:other.id,sourceVersion:'r2',reference:null};
  data.events=[event(one,'teaching',sessionId)];
  const page=async()=>(await run({action:'previewDraft',items:[item,sibling]})).rows;
  const [linked,unlinked]=await page();
  assert.equal(linked.people[0].availability,'clear');
  assert.equal(unlinked.people[0].availability,'busy');
  assert.equal(unlinked.people[0].doe,null);
  assert.equal(data.bulk,1);
  data.extra=[];
  const [unchanged,stale]=await page();
  assert.ok(unchanged.key);assert.equal(stale.issue,'STALE_PLAN');assert.equal(stale.key,null);
  assert.equal(data.stores,0);
});

test('an uncosted ledger entry stays unknown and incomplete evidence cannot authorize a role or person transfer',async()=>{
  const {data,preview,confirm}=fixture();
  data.link.assignmentsJson=JSON.stringify([{...people[0],creditedHours:1.25}]);
  data.ledger=[{facultyId:one,doe:null}];
  const saved=await preview();
  assert.equal(saved.people[0].doe,.2625);assert.equal(saved.people[0].previous,null);
  assert.equal(saved.people[0].delta,null);assert.equal(saved.delta,null);
  for(const next of [{...people[0],teachingRole:secondary},people[1]]){
    const blocked=await preview({slots:'1',assignments:[next]});
    assert.equal(blocked.issue,'CALENDAR_REVIEW');assert.equal(blocked.key,null);
    await assert.rejects(confirm(null,{requiredInstructors:1,assignments:[next]}),{code:'CALENDAR_REVIEW'});
  }
  data.link.assignmentsJson=JSON.stringify([{...people[0],creditedHours:'invalid'}]);
  assert.equal((await preview()).issue,'HOURS_REQUIRED');assert.equal(data.stores,0);
});
