'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { createDvmWorking } = require('../src/teaching-assignment/dvm-working');
const { createDvmWorkingRoute, PATH } = require('../src/teaching-assignment/dvm-working-api');
const year = '2026-27', owner = 'owner', course = 'VTMD 410';
const a = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', b = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const person = { facultyId: a, preferredFirstName: 'Avery', preferredLastName: 'Lindqvist', teachingArea: 'Small Animal', active: true };
const row = { id:'one', course, version:'v1', date:'2026-12-10', start:'09:00', end:'10:00', type:'LAB',
  academicYear:year, group:'A', timeValid:true, requiredInstructors:1, suggestions:['Avery Lindqvist'] };
const other = { ...row, id:'two', course:'VTMD 306', start:'11:00', end:'12:00', group:'B', suggestions:['Lindqvist, Avery'] };
const originals = [row, other].map((r,i)=>({
  id: i ? '33333333-3333-4333-8333-333333333333' : '22222222-2222-4222-8222-222222222222',
  academicYear:year, date:r.date, startTime:r.start, endTime:r.end, sessionType:r.type, courseCode:r.course,
  curriculumYear:2, batchAssignmentReadOnly:false, batchEditToken:'s1', assignmentsJson:'[]'
}));

function fixture(trusted=false) {
  const f = { rows:[row,other], faculty:[person], originals:structuredClone(originals), plans:[], receipts:new Map(), reads:0 };
  const repo = {
    list:async()=>structuredClone(f.plans),
    planning:async()=>({ faculty:f.faculty, sessions:f.originals, previous:f.previous || [], tags:[],courses:f.courses||[] }),
    transaction:async fn=>{
      const plans=structuredClone(f.plans), receipts=structuredClone(f.receipts);
      const value=await fn({
        load:async(y,c)=>plans.find(p=>p.year===y && p.course===c),
        courseLink:async id=>f.courses?.find(c=>c.id===id),
        link:async id=>{const r=f.originals.find(r=>r.id===id);return r && {...r,version:r.batchEditToken};},
        faculty:async id=>f.faculty.some(p=>p.facultyId===id),
        receipt:async(uid,id)=>receipts.get(uid+'/'+id),
        store:async(plan,uid,id,intent,result,expected)=>{
          assert.equal(plan.revision,expected+1);
          assert.deepEqual(result,plan);
          const pos=plans.findIndex(p=>p.course===plan.course);
          if (pos<0) plans.push(plan); else plans[pos]=plan;
          receipts.set(uid+'/'+id,structuredClone({intent,result}));
        }
      });
      f.plans=plans; f.receipts=receipts;
      return value;
    }
  };
  const api=createDvmWorking({
    repository:repo,...(trusted?{trustedCancellations:s=>s.cancellationEvidence}:{}),
    read:async force=>{
      f.reads++;
      if(force==='assign'&&f.beforeAssignRead)await f.beforeAssignRead();
      if(f.cooling&&force==='assign')throw Object.assign(Error('cooldown'),{code:'DVM_SOURCE_THROTTLED'});
      if (f.failure) throw Error('short page with continuation failed');return {checkedAt:'2026-12-10T08:00:00Z',rows:f.rows,cancellationEvidence:f.events};},
    calculate:async({facts})=>{
      if (f.failCourse===facts.courseCode) throw Error('DOE unavailable');
      return {status:'calculated',resultDoe:f.rate??(f.hourly?facts.hours*.21:0.21),policyVersionId:'p1',policyRevision:1,ruleKey:'lab'};
    },
    checkSchedule:async(uid,items)=>items.map(()=>f.conflict||'clear')
  });
  f.get=()=>api.get(owner,year);
  f.send=(body,uid=owner)=>api.command(uid,structuredClone(body));
  f.importBody=async()=>({action:'import',year,commandId:randomUUID(), courses:(await f.get()).planning.courses});
  f.batch=plans=>({action:'checkBatch',year,items:plans.map(p=>({course:p.course,expectedRevision:p.revision,
    sourceId:p.tasks[0].source.id,sourceVersion:p.tasks[0].source.version,reference:p.tasks[0].proposal.link,
    requiredInstructors:1,teachingRole:'Lab Primary',mode:'matched'}))});
  f.propose=async()=>{const current=await f.get();return f.batch(current.plans);};
  f.commit=(check,preview)=>({...check,action:'assignBatch',commandId:randomUUID(),previewKey:preview.key});
  return f;
}

test('whole-year import checks the exact preview, preserves separate groups and never assigns a suggested person',async()=>{
  const f=fixture();
  f.rows.push({...other,id:'three',group:'C',requiredInstructors:null});
  const body=await f.importBody();
  assert.equal(body.courses.length,2);
  f.rows[0]={...row,version:'v2'};
  await assert.rejects(f.send(body),{code:'SOURCE_CHANGED'});
  assert.deepEqual(f.plans,[]);
  f.rows[0]=row;
  await f.send(body);
  const data=await f.get(), tasks=data.plans.flatMap(p=>p.tasks);
  assert.equal(tasks.length,3);
  assert.ok(tasks.every(t=>t.status==='todo'&&!t.assignments.length&&!t.workingDoe&&!t.confirmedSlots));
  assert.equal(tasks.filter(t=>t.proposal.link).length,1);
  assert.equal(tasks.find(t=>t.source.id==='three').proposal.slots,null);
  assert.equal(tasks.find(t=>t.source.id==='one').proposal.people[0].name,'Lindqvist, Avery');
  assert.equal(f.plans[0].tasks[0].proposal,undefined,'suggestions are derived on read only');
  assert.deepEqual(f.originals,originals);
});
test('ambiguous, surname, initial and missing-count cases stay manual, same-name references stay distinct',async()=>{
  const f=fixture();
  f.faculty.push({...person,facultyId:b});
  f.rows=[{...row,suggestions:['Lindqvist','Lindqvist, A.','Avery Lindqvist']},{...other,suggestions:['Nobody'],requiredInstructors:null}];
  await f.send(await f.importBody());
  const {plans,planning}=await f.get();
  assert.ok(plans.every(p=>!p.tasks[0].proposal.ready));
  assert.equal(new Set(planning.faculty.map(f=>f.reference)).size,2);
  assert.equal(plans.find(p=>p.course===course).tasks[0].proposal.people[0].choices.length,2);
  await assert.rejects(f.send(await f.propose()),{code:'REVIEW_REQUIRED'});
});
test('batch preview is read-only, policy failure rolls back every course, lost reply replays exact results without a second read',async()=>{
  const f=fixture();
  const body=await f.importBody(), saved=await f.send(body);
  f.failure=true; assert.deepEqual(await f.send(body),saved); f.failure=false;
  const batch=await f.propose(),preview=await f.send(batch);
  assert.equal(preview.rows.length,2);
  assert.equal(preview.total,.42);
  assert.ok(f.plans.every(p=>p.revision===1&&!p.tasks[0].workingDoe));
  const confirm=f.commit(batch,preview);
  f.failCourse=course;
  await assert.rejects(f.send(confirm),{code:'DOE_CALCULATION_FAILED'});
  assert.ok(f.plans.every(p=>p.revision===1&&!p.tasks[0].workingDoe));
  f.failCourse=null; f.rate=.25;
  await assert.rejects(f.send(confirm),{code:'PREVIEW_CHANGED'});
  f.rate=.21;
  const receipt=await f.send(confirm),reads=f.reads;
  f.failure=true;
  assert.deepEqual(await f.send(confirm),receipt);
  assert.equal(reads,f.reads);
  assert.ok(f.plans.every(p=>p.revision===2&&p.tasks[0].workingDoe===.21&&p.tasks[0].status==='done'));
  const changed=structuredClone(confirm); changed.items[0].expectedRevision++;
  await assert.rejects(f.send(changed),{code:'REPLAY_CONFLICT'});
  changed.items[0].sourceVersion='v4';
  await assert.rejects(f.send(changed),{code:'REPLAY_CONFLICT'});
  await assert.rejects(f.send(confirm,'planner'),/continuation failed/);
  assert.deepEqual(f.originals,originals);
});
test('batch refuses duplicates, changed source or target, incomplete refresh and newly conflicted slots',async()=>{
  const f=fixture();
  await f.send(await f.importBody());
  const batch=await f.propose(),confirm=f.commit(batch,await f.send(batch));
  await assert.rejects(f.send({...batch,items:[batch.items[0],batch.items[0]]}),{code:'INVALID_BATCH'});
  f.failure=true;
  await assert.rejects(f.send(confirm),/continuation failed/);f.failure=false;
  f.rows=[other];await assert.rejects(f.send(confirm),{code:'SOURCE_CHANGED'});f.rows=[row,other];
  f.originals[0].batchEditToken='v2';await assert.rejects(f.send(confirm),{code:'LINK_CHANGED'});
  f.originals[0].batchEditToken='s1'; f.conflict='unavailable';
  await assert.rejects(f.send(confirm),{code:'REVIEW_REQUIRED'});
  assert.ok(f.plans.every(p=>p.revision===1));
});
test('previous teaching and an explicit assignment never turn into automatic future credit',async()=>{
  const f=fixture();
  f.previous=[{...originals[0],academicYear:'2025-26',assignmentsJson:JSON.stringify([{facultyId:a,teachingRole:'Lab Primary'}])}];
  f.rows=[{...row,suggestions:[],requiredInstructors:null}];
  await f.send(await f.importBody());
  const data=await f.get(),task=data.plans[0].tasks[0];
  assert.deepEqual(task.proposal.previous,[a]);
  assert.equal(task.proposal.ready,false);
  const check=await f.propose();
  Object.assign(check.items[0],{mode:'manual',facultyId:a,requiredInstructors:2});
  const preview=await f.send(check);
  await f.send(f.commit(check,preview));
  const partial=f.plans[0].tasks[0];
  assert.equal(partial.status,'todo');
  assert.equal(partial.workingDoe,.21);
  await assert.rejects(f.send({...check,items:[{...check.items[0],expectedRevision:2}]}),{code:'REVIEW_REQUIRED'});
});
test('a single verified existing course can stage a new session without touching Original PAWS',async()=>{
  const f=fixture();
  f.originals=[]; f.rows=[row];
  const reference={id:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',courseCode:'410',version:'c1',curriculumYear:2};
  f.courses=[reference];
  await f.send(await f.importBody());
  const check=await f.propose();
  assert.equal(check.items[0].reference.kind,'course');
  const preview=await f.send(check);
  assert.equal(preview.rows[0].newSession,true);
  f.courses.push({...reference,id:'dddddddd-dddd-4ddd-8ddd-dddddddddddd'});
  await assert.rejects(f.send(f.commit(check,preview)),{code:'LINK_CHANGED'});
  f.courses=[reference];
  await f.send(f.commit(check,preview));
  assert.equal(f.plans[0].tasks[0].link.referenceKind,'course');
  assert.deepEqual(f.originals,[]);
});
test('confirming an abbreviation is scoped to selected occurrences and never assigns or credits',async()=>{
  const f=fixture();
  f.rows=[{...row,suggestions:['Lindqvist']},{...other,suggestions:['Lindqvist']}];
  await f.send(await f.importBody());
  const body={year,action:'identify',course,raw:'Lindqvist',facultyId:a,expectedRevision:1,commandId:randomUUID(),
    items:[{sourceId:row.id,sourceVersion:row.version}]};
  const saved=await f.send(body);
  assert.deepEqual(await f.send(body),saved);
  const {plans}=await f.get();
  assert.equal(plans.find(p=>p.course===course).tasks[0].proposal.ready,true);
  assert.equal(plans.find(p=>p.course===other.course).tasks[0].proposal.ready,false);
  assert.ok(plans.every(p=>p.tasks[0].workingDoe===0&&p.tasks[0].assignments.length===0));
  await assert.rejects(f.send({...body,items:[{sourceId:other.id,sourceVersion:'v1'}]}),{code:'REPLAY_CONFLICT'});
});
test('delegation is explicit, never impersonated, and a planner cannot switch or roll back',async()=>{
  let calls=0;
  const opts={verify:async uid=>({uid}),ownerUid:owner,enabled:true,
    findUser:async uid=>({baseRole:uid==='planner'?'adfa_general':uid,active:true}),
    workflow:{get:async()=>({}),command:async()=>{calls++;return{};}}};
  async function request(uid,action,delegate=true,support=false){
    return createDvmWorkingRoute({...opts,allowPlanning:delegate})(new Request('https://paws.test'+PATH,{
      method:'POST',headers:{authorization:'Bearer '+uid,...(support?{'x-paws-support-context':'on'}:{})},body:JSON.stringify({action})
    }));
  }
  assert.equal((await request('planner','import',false)).status,403);
  for(const uid of ['developer','adfa_regular','faculty','administrator'])assert.equal((await request(uid,'import')).status,403);
  assert.equal((await request('planner','import',true,true)).status,403);
  assert.equal((await request('planner','import')).status,200);
  assert.equal((await request('planner','publish')).status,200);
  assert.equal((await request('planner','switch')).status,403);
  assert.equal((await request('planner','future-action')).status,403);
  assert.equal((await request(owner,'switch')).status,200);
  assert.equal(calls,3);
});

test('a credited hour change invalidates an open batch even across two sessions with the same total',async()=>{
  const f=fixture();
  f.hourly=true;
  const credit=(index,hours)=>{
    f.originals[index].assignmentsJson=JSON.stringify([{facultyId:a.toUpperCase(),active:true,
      teachingRole:'Lab Primary',creditedHours:hours}]);
  };
  credit(0,2);credit(1,0);
  await f.send(await f.importBody());
  const request=await f.propose(),preview=await f.send(request);
  const amounts=rows=>Object.fromEntries(rows.map(r=>[r.sourceId,r.doe]));
  assert.deepEqual(amounts(preview.rows),{one:.42,two:0});
  assert.equal(preview.total,.42);
  assert.doesNotMatch(JSON.stringify(preview),/creditedHours/i);
  const confirm=f.commit(request,preview);
  credit(0,0);credit(1,2);
  await assert.rejects(f.send(confirm),{code:'PREVIEW_CHANGED'});
  assert.ok(f.plans.every(p=>p.revision===1&&p.tasks[0].workingDoe===0));
  const fresh=await f.send(request);
  assert.equal(fresh.total,preview.total);
  assert.deepEqual(amounts(fresh.rows),{one:0,two:.42});
  const save=f.commit(request,fresh),receipt=await f.send(save);
  assert.deepEqual(await f.send(save),receipt);
  assert.ok(f.plans.every(p=>p.revision===2&&p.tasks[0].status==='done'));
  assert.deepEqual(amounts(f.plans.map(p=>({sourceId:p.tasks[0].source.id,doe:p.tasks[0].workingDoe}))),{one:0,two:.42});
});

const c='cccccccc-cccc-4ccc-8ccc-cccccccccccc',d='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const multiFaculty=[
 person,
 {facultyId:b,preferredFirstName:'Nola',preferredLastName:'Šimek',displayName:'Nola Simek',active:true},
 {facultyId:c,preferredFirstName:'Kai',preferredLastName:"O’Neill",active:true},
 {facultyId:d,preferredFirstName:'Mary Jane',preferredLastName:'de Solis',active:true}
];
test('three comma-separated full names become three exact suggestions without assigning or crediting',async()=>{
 const f=fixture();f.faculty=multiFaculty;f.rows=[{...row,requiredInstructors:3,suggestions:["Avery Lindqvist, Nola Šimek, Kai O'Neill"]}];
 await f.send(await f.importBody());
 const task=(await f.get()).plans[0].tasks[0];
 assert.deepEqual(task.proposal.people.map(p=>p.facultyId),[a,b,c]);
 assert.deepEqual(task.proposal.people.map(p=>p.name),['Lindqvist, Avery','Šimek, Nola','O’Neill, Kai']);
 assert.equal(task.proposal.suggestedCount,3);
 assert.equal(task.proposal.slots,3);
 assert.deepEqual(task.assignments,[]);assert.equal(task.workingDoe,0);
 assert.equal(task.proposal.ready,false,'multiple roles still require explicit staffing review');
 assert.deepEqual(f.originals,originals);
});
test('canonical Last, First and compound names survive mixed delimiters; exact aliases and source roles deduplicate',async()=>{
 const f=fixture();f.faculty=multiFaculty;
 f.rows=[{...row,requiredInstructors:null,suggestions:['old combined display'],
  suggestionGroups:[
   {role:'primary',labels:['  Lindqvist, Avery ; de Solis, Mary Jane\nNola Simek'],displayOnly:false},
   {role:'secondary',labels:["kai O'Neill, Nola S\u030Cimek, Unmapped Visitor"],displayOnly:false},
   {role:'finalized',labels:['Avery Lindqvist','N/A',''],displayOnly:false}
 ]}];
 await f.send(await f.importBody());
 const {proposal}= (await f.get()).plans[0].tasks[0];
 assert.deepEqual(proposal.people.map(p=>p.facultyId),[a,d,b,c,null]);
 assert.deepEqual(proposal.people.map(p=>p.name),['Lindqvist, Avery','de Solis, Mary Jane','Šimek, Nola','O’Neill, Kai','Visitor, Unmapped']);
 assert.deepEqual(proposal.people[0].sourceRoles,['primary','finalized']);
 assert.deepEqual(proposal.people[2].sourceRoles,['primary','secondary']);
 assert.equal(proposal.suggestedCount,5);
 assert.equal(proposal.slots,null,'suggested headcount must not invent approved staffing count');
 assert.equal(proposal.ready,false);
});
test('an ambiguous segmentation cannot be confirmed as one person; homonyms remain distinct choices',async()=>{
 const f=fixture();f.faculty=[...multiFaculty,{...person,facultyId:'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'}];
 f.rows=[{...row,suggestions:['Avery Lindqvist, Nola Šimek; Unlisted Person, Other Visitor'],requiredInstructors:3}];
 await f.send(await f.importBody());
 const {proposal}=(await f.get()).plans[0].tasks[0];
 assert.equal(proposal.people[0].facultyId,null);
 assert.equal(proposal.people[0].choices.length,2);
 assert.equal(proposal.people[1].facultyId,b);
 assert.equal(proposal.people[2].kind,'ambiguous-list');
 assert.equal(proposal.suggestedCount,2);
 const body={year,action:'identify',course,raw:'Unlisted Person, Other Visitor',facultyId:c,expectedRevision:1,commandId:randomUUID(),
  items:[{sourceId:row.id,sourceVersion:row.version}]};
 await assert.rejects(f.send(body),{code:'REVIEW_REQUIRED'});
});
test('existing plan uses exact-version refreshed full source evidence; identify applies only to one parsed name in selected occurrences',async()=>{
 const f=fixture();f.faculty=multiFaculty;const two={...row,id:'same-course-two',start:'11:00',end:'12:00'};
 f.rows=[{...row,suggestions:['Lindqvist, Visitor']},{...two,suggestions:['Lindqvist, Visitor']}];
 await f.send(await f.importBody());
 const raw='Avery Lindqvist, Unmapped Visitor';
 f.rows=[{...row,suggestions:[raw],suggestionGroups:[{role:'primary',labels:[raw],displayOnly:false}]},
  {...two,suggestions:['Unmapped  Visitor, Avery Lindqvist'],suggestionGroups:[{role:'primary',labels:['Unmapped  Visitor, Avery Lindqvist'],displayOnly:false}]}];
 const current=(await f.get()).plans[0];
 assert.deepEqual(current.tasks[0].proposal.people.map(p=>p.facultyId),[a,null]);
 assert.deepEqual(current.tasks[1].proposal.people.map(p=>p.facultyId),[null,a]);
 assert.equal(current.tasks[0].proposal.people[1].key,current.tasks[1].proposal.people[0].key);
 assert.deepEqual(f.plans[0].tasks[0].source.suggestions,['Lindqvist, Visitor'],'raw historical snapshot is not silently rewritten');
 const body={year,action:'identify',course,raw:'Unmapped Visitor',facultyId:b,expectedRevision:1,commandId:randomUUID(),
  items:[{sourceId:row.id,sourceVersion:row.version},{sourceId:two.id,sourceVersion:two.version}]};
 await assert.rejects(f.send({...body,raw,commandId:randomUUID()}),{code:'REVIEW_REQUIRED'});
 await f.send(body);
 const updated=(await f.get()).plans[0];
 for(const task of updated.tasks){
   assert.deepEqual(new Set(task.proposal.people.map(p=>p.facultyId)),new Set([a,b]));
   assert.equal(task.workingDoe,0);assert.deepEqual(task.assignments,[]);
 }
 assert.deepEqual(f.originals,originals);
 f.rows[0]={...f.rows[0],version:'v2'};
 assert.equal((await f.get()).plans[0].tasks[0].proposal.current,false);
});

test('display-only comma surnames stay distinct review candidates; a same-surname collision is never auto-assigned',async()=>{
 const f=fixture();f.faculty=[...multiFaculty,{...person,facultyId:'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',preferredFirstName:'Another'}];
 f.rows=[{...row,requiredInstructors:2,suggestions:['Lindqvist, Šimek'],
  suggestionGroups:[{role:'primary',labels:['Lindqvist, Šimek'],displayOnly:true}]}];
 await f.send(await f.importBody());
 const {proposal}=(await f.get()).plans[0].tasks[0];
 assert.deepEqual(proposal.people.map(p=>p.raw),['Lindqvist','Šimek']);
 assert.equal(proposal.people[0].choices.length,2);
 assert.equal(proposal.people[0].facultyId,null);assert.equal(proposal.people[1].facultyId,null);
 assert.equal(proposal.suggestedCount,2);assert.equal(proposal.slots,2);
});

test('raw surname-plus-unmapped full name and raw adjacent surnames cannot be confirmed as one person',async()=>{
 const f=fixture();f.faculty=multiFaculty;
 f.rows=[{...row,requiredInstructors:2,suggestions:['Lindqvist, Unmapped Visitor; Lindqvist, Šimek']}];
 await f.send(await f.importBody());
 const {proposal}=(await f.get()).plans[0].tasks[0];
 assert.deepEqual(proposal.people.map(p=>p.kind),['ambiguous-list','ambiguous-list']);
 const body={year,action:'identify',course,raw:'Lindqvist, Unmapped Visitor',facultyId:a,expectedRevision:1,commandId:randomUUID(),
  items:[{sourceId:row.id,sourceVersion:row.version}]};
 await assert.rejects(f.send(body),{code:'REVIEW_REQUIRED'});
});

test('display-only surname list colliding with a canonical comma label stays ambiguous; explicit zero and placeholders remain truthful',async()=>{
 const f=fixture();f.faculty=[...multiFaculty,{facultyId:'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',preferredFirstName:'Šimek',preferredLastName:'Lindqvist',active:true}];
 f.rows=[{...row,requiredInstructors:0,suggestions:['Lindqvist, Šimek; Locum; No faculty; N/A'],
  suggestionGroups:[{role:'primary',labels:['Lindqvist, Šimek; Locum; No faculty; N/A'],displayOnly:true}]}];
 await f.send(await f.importBody());
 const {proposal}=(await f.get()).plans[0].tasks[0];
 assert.deepEqual(proposal.people.map(p=>p.kind),['ambiguous-list']);
 assert.equal(proposal.suggestedCount,0);assert.equal(proposal.slots,0);assert.equal(proposal.ready,false);
});

function identifyLabel(f,raw,facultyId=a){
 return f.send({action:'identify',year,course,commandId:randomUUID(),expectedRevision:f.plans[0].revision,
  raw,facultyId,items:[{sourceId:row.id,sourceVersion:row.version}]});
}

for(const [order,labels] of [
 ['exact first',['Avery Lindqvist','Lindqvist']],
 ['review first',['Lindqvist','Avery Lindqvist']]
])test('one Faculty ID after a reviewed surname, '+order+'; preview needs no extra slot or automatic credit',async()=>{
 const f=fixture();f.faculty=multiFaculty;
 f.rows=[{...row,suggestions:labels,suggestionGroups:[
  {role:'primary',labels:[labels[0]]},{role:'secondary',labels:[labels[1]]},{role:'finalized',labels:['Lindqvist']}
 ]}];
 await f.send(await f.importBody());
 await identifyLabel(f,'Lindqvist');
 const task=(await f.get()).plans[0].tasks[0],p=task.proposal;
 assert.equal(p.suggestedCount,1);
 assert.deepEqual(p.people.map(person=>person.facultyId),[a]);
 assert.deepEqual(p.people[0].sourceRoles,['primary','secondary','finalized']);
 assert.deepEqual(p.people[0].sourceNames.map(n=>n.raw),labels);
 const alias=p.people[0].sourceNames.find(n=>n.raw==='Lindqvist');
 assert.deepEqual(alias.sourceRoles,[order==='exact first'?'secondary':'primary','finalized']);
 assert.equal(p.slots,1);assert.equal(p.ready,true);
 const check=await f.propose(),preview=await f.send(check);
 assert.deepEqual(preview.rows[0].assignments.map(actor=>actor.facultyId),[a]);
 assert.deepEqual(f.plans[0].tasks[0].assignments,[]);assert.equal(f.plans[0].tasks[0].workingDoe,0);
 await assert.rejects(identifyLabel(f,'Avery Lindqvist',b),{code:'REVIEW_REQUIRED'});
 await identifyLabel(f,'Lindqvist',b);
 const corrected=(await f.get()).plans[0].tasks[0];
 assert.equal(corrected.proposal.ready,false);
 assert.equal(corrected.proposal.suggestedCount,2);
 assert.equal(corrected.proposal.people.find(p=>p.facultyId===b).name,'Šimek, Nola');
 await assert.rejects(f.send(f.commit(check,preview)),{code:'STALE_PLAN'});
 assert.deepEqual(f.originals,originals);
});

test('two reviewed aliases stay editable independently; unresolved suggestions keep their own entries',async()=>{
 const f=fixture();f.faculty=multiFaculty;
 f.rows=[{...row,suggestions:['A. Lindqvist','Lindqvist','Visiting Instructor','Guest Instructor'],requiredInstructors:null}];
 await f.send(await f.importBody());
 for(const raw of ['A. Lindqvist','Lindqvist'])await identifyLabel(f,raw);
 const read=async()=> (await f.get()).plans[0].tasks[0];
 const {proposal}=await read();
 assert.deepEqual(proposal.people.map(p=>p.facultyId),[a,null,null]);
 assert.equal(proposal.suggestedCount,3);assert.equal(proposal.slots,null);
 for(const raw of ['A. Lindqvist','Lindqvist']){
  await identifyLabel(f,raw,b);
  const t=await read();
  assert.equal(t.proposal.suggestedCount,4);
  assert.equal(t.proposal.people.find(p=>p.facultyId===b).raw,raw);
  assert.equal(t.verifiedNames.find(n=>n.raw!==raw).facultyId,a);
  await identifyLabel(f,raw);
 }
 const t=await read();
 assert.equal(t.proposal.suggestedCount,3);assert.equal(t.proposal.ready,false);
 assert.equal(t.status,'todo');assert.deepEqual(t.assignments,[]);assert.equal(t.workingDoe,0);
});

test('alias collapse never replaces explicit staffing with a suggested count',async()=>{
 for(const requiredInstructors of [null,0,3]){
  const f=fixture();f.rows=[{...row,requiredInstructors,suggestions:['Lindqvist','Avery Lindqvist']}];
  await f.send(await f.importBody());await identifyLabel(f,'Lindqvist');
  const task=(await f.get()).plans[0].tasks[0];
  assert.equal(task.proposal.suggestedCount,1);
  assert.equal(task.proposal.slots,requiredInstructors);assert.equal(task.proposal.ready,false);
  await assert.rejects(f.send(await f.propose()),{code:'REVIEW_REQUIRED'});
  assert.deepEqual(task.assignments,[]);assert.equal(task.workingDoe,0);
 }
});

for(const displayFirst of [false,true])test('mixed raw and display comma evidence requires an individual review, display first='+displayFirst,async()=>{
 const f=fixture(), label='Lindqvist, Avery';
 f.faculty=[person,{...person,facultyId:b,preferredFirstName:'Kai',preferredLastName:'Avery'}];
 f.rows=[{...row,suggestionGroups:[
  {role:'primary',labels:[label],displayOnly:displayFirst},
  {role:'secondary',labels:['LINDQVIST,Avery'],displayOnly:!displayFirst},
  {role:'finalized',labels:[label],displayOnly:false}
 ]}];
 await f.send(await f.importBody());
 const {proposal:p}=(await f.get()).plans[0].tasks[0];
 assert.equal(p.ready,false);
 assert.equal(p.suggestedCount,0);
 assert.equal(p.people.length,1);
 assert.equal(p.people[0].kind,'ambiguous-list');
 assert.deepEqual(p.people[0].sourceNames[0].sourceRoles,['primary','secondary','finalized']);
 await assert.rejects(identifyLabel(f,label),{code:'REVIEW_REQUIRED'});
 await assert.rejects(f.send(await f.propose()),{code:'REVIEW_REQUIRED'});
 const manual=await f.propose();
 Object.assign(manual.items[0],{mode:'manual',facultyId:a});
 await assert.rejects(f.send(manual),{code:'REVIEW_REQUIRED'});
 assert.equal(f.plans[0].tasks[0].workingDoe,0);
});

async function legacyReview(confirmed){
 const f=fixture();
 f.faculty=[person,{...person,facultyId:b,preferredFirstName:'Kwame'}];
 f.rows=[{...row,suggestions:['Lindqvist']}];
 await f.send(await f.importBody());
 await identifyLabel(f,'Lindqvist',confirmed);
 f.rows=[{...row,suggestionGroups:[{role:'primary',labels:row.suggestions,displayOnly:false}]}];
 return f;
}
test('same source revision keeps a displaced human match visible and out of both batch modes',async()=>{
 const f=await legacyReview(b);
 for(const refresh of [false,true]){
  if(refresh)await f.send({action:'refresh',course,year,commandId:randomUUID(),expectedRevision:f.plans[0].revision});
  const before=structuredClone(f.plans);
  const {proposal:p}=(await f.get()).plans[0].tasks[0];
  assert.equal(p.ready,false);
  assert.equal(p.people[0].facultyId,a);
  assert.equal(p.suggestedCount,1);
  assert.deepEqual(p.reviewConflicts,[{raw:'Lindqvist',name:'Lindqvist, Kwame'}]);
  for(const mode of ['matched','manual']){
   const request=await f.propose();
   if(mode==='manual')Object.assign(request.items[0],{mode,facultyId:a});
   await assert.rejects(f.send(request),{code:'REVIEW_REQUIRED'});
   await assert.rejects(f.send(f.commit(request,{key:'0'.repeat(64)})),{code:'REVIEW_REQUIRED'});
  }
  assert.deepEqual(f.plans,before);
 }
 const t=(await f.get()).plans[0].tasks[0];
 await f.send({action:'assign',identityReviewKey:t.proposal.identityReviewKey,course,year,commandId:randomUUID(),expectedRevision:f.plans[0].revision,
  sourceId:t.source.id,sourceVersion:t.source.version,pawsId:originals[0].id,pawsVersion:'s1',
  requiredInstructors:1,assignments:[{facultyId:b,teachingRole:'Lab Primary'}]});
 const saved=(await f.get()).plans[0].tasks[0];
 assert.equal(saved.status,'done');assert.equal(saved.workingDoe,.21);
 assert.equal(saved.assignments[0].facultyId,b);
 assert.equal(saved.verifiedNames[0].facultyId,b);
 assert.equal(saved.proposal.ready,false);
 assert.deepEqual(f.originals,originals);
});
test('same-person legacy verification still permits a batch, a departed reviewer selection cannot fall through',async()=>{
 const f=await legacyReview(a);
 assert.equal((await f.get()).plans[0].tasks[0].proposal.ready,true);
 assert.equal((await f.send(await f.propose())).rows[0].assignments[0].facultyId,a);
 const g=await legacyReview(b);
 g.faculty=[person];
 const review=(await g.get()).plans[0].tasks[0].proposal;
 assert.equal(review.ready,false);
 assert.deepEqual(review.reviewConflicts,[{raw:'Lindqvist',name:null}]);
 await assert.rejects(g.send(await g.propose()),{code:'REVIEW_REQUIRED'});
});

for(const mode of ['assign','assignBatch'])test(mode+' requires a fresh snapshot after checking the saved receipt',async()=>{
 const f=fixture();f.rows=[row];
 await f.send(await f.importBody());
 const batch=await f.propose(),preview=await f.send(batch);
 const body=mode==='assignBatch'?f.commit(batch,preview):{action:mode,course,year,commandId:randomUUID(),expectedRevision:1,
  sourceId:row.id,sourceVersion:row.version,pawsId:originals[0].id,pawsVersion:'s1',
  requiredInstructors:1,assignments:[{facultyId:a,teachingRole:'Lab Primary'}]};
 const before=structuredClone(f.plans);
 f.cooling=true;
 await assert.rejects(f.send(body),{code:'DVM_SOURCE_THROTTLED'});
 assert.deepEqual(f.plans,before);
 f.cooling=false;f.rows=[{...row,version:'v2'}];
 await assert.rejects(f.send(body),{code:'SOURCE_CHANGED'});
 assert.deepEqual(f.plans,before);
 f.rows=[row];const result=await f.send(body);const reads=f.reads;
 f.cooling=true;assert.deepEqual(await f.send(body),result);assert.equal(f.reads,reads);
 assert.equal(f.plans[0].tasks[0].workingDoe,.21);
 assert.equal(f.plans[0].revision,2);
});

async function twoRoles({grouped=false,slots=2}={}){
 const f=fixture();
 f.faculty=[{...person,preferredFirstName:'Cal',preferredLastName:'Vale'},
   {...person,facultyId:b,preferredFirstName:'Bea',preferredLastName:'Vale'}];
 const labels=['Vale','Bea Vale'];
 const roles=(primary,secondary)=>[
  {role:'primary',labels:[primary],displayOnly:primary==='Vale'},
  {role:'secondary',labels:[secondary]}
 ];
 f.rows=[{...row,requiredInstructors:slots,suggestions:labels,
  ...(grouped?{suggestionGroups:roles(...labels)}:{})}];
 await f.send(await f.importBody());
 await identifyLabel(f,'Vale',b);
 const current=(primary,secondary)=>{
  f.rows=[{...row,requiredInstructors:slots,suggestions:[primary,secondary],suggestionGroups:roles(primary,secondary)}];
 };
 const manual=async()=>{
  const body=await f.propose();
  Object.assign(body.items[0],{mode:'manual',requiredInstructors:2,facultyId:a});
  return body;
 };
 return {f,current,manual};
}

for(const path of ['preview','commit'])test('legacy Vale in secondary cannot stand in for a reviewed primary on manual '+path,async()=>{
 const {f,current,manual}=await twoRoles();
 current('Cal Vale','Bea Vale');
 for(const refresh of [false,true]){
  if(refresh)await f.send({action:'refresh',course,year,commandId:randomUUID(),expectedRevision:f.plans[0].revision});
  const before=structuredClone([f.plans,f.receipts]);
  const body=await manual();
  // Reproduce a previously admissible preview with the very same plan, revision
  // and selections, but without the conflicting review that an old client missed.
  const old=fixture();old.faculty=f.faculty;old.plans=structuredClone(f.plans);old.rows=f.rows;
  delete old.plans[0].tasks[0].verifiedNames;
  const valid=await old.send(body);
  assert.equal(valid.rows[0].assignments[0].facultyId,a);
  await assert.rejects(f.send(path==='preview'?body:f.commit(body,valid)),{code:'REVIEW_REQUIRED'});
  const p=(await f.get()).plans[0].tasks[0].proposal;
  assert.equal(p.ready,false);
  assert.deepEqual(p.reviewConflicts,[{raw:'Vale',name:'Vale, Bea'}]);
  assert.deepEqual(p.people.map(s=>[s.facultyId,s.sourceRoles]),[[a,['primary']],[b,['secondary']]]);
  assert.deepEqual([f.plans,f.receipts],before);
  assert.equal(f.plans[0].tasks[0].workingDoe,0);
 }
});

test('the label must retain its own reviewed roles even when aliases still give the person both roles',async()=>{
 const {f,current,manual}=await twoRoles({grouped:true});
 assert.deepEqual(f.plans[0].tasks[0].verifiedNames[0].sourceRoles,['primary']);
 assert.equal((await f.get()).plans[0].tasks[0].proposal.individualReview,false);
 const request=await manual(),preview=await f.send(request);
 assert.equal(preview.rows.length,1);
 current('Bea Vale','Vale');
 const p=(await f.get()).plans[0].tasks[0].proposal;
 assert.equal(p.people.length,1);
 assert.deepEqual(p.people[0].sourceRoles,['primary','secondary']);
 assert.equal(p.individualReview,true);
 assert.deepEqual(p.reviewConflicts,[{raw:'Vale',name:'Vale, Bea',sourceRoles:['primary']}]);
 await assert.rejects(f.send(f.commit(request,preview)),{code:'REVIEW_REQUIRED'});
 assert.equal(f.plans[0].tasks[0].workingDoe,0);
 await identifyLabel(f,'Vale',b);
 const confirmed=(await f.get()).plans[0].tasks[0];
 assert.deepEqual(confirmed.verifiedNames[0].sourceRoles,['secondary']);
 assert.equal(confirmed.proposal.individualReview,false);
 assert.equal(confirmed.proposal.suggestedCount,1);
 assert.equal(confirmed.proposal.ready,false);
 assert.equal(confirmed.proposal.slots,2);
 assert.equal(confirmed.status,'todo');
 assert.deepEqual(confirmed.assignments,[]);
});

test('legacy unknown, zero and multi-slot requirements do not prove a displaced alias belongs to this role',async()=>{
 for(const slots of [null,0,2]){
  const {f,current,manual}=await twoRoles({slots});
  current('Bea Vale','Bea Vale');
  const p=(await f.get()).plans[0].tasks[0].proposal;
  assert.equal(p.slots,slots);assert.equal(p.suggestedCount,1);
  assert.equal(p.ready,false);assert.equal(p.individualReview,true);
  await assert.rejects(f.send(await manual()),{code:'REVIEW_REQUIRED'});
 }
});

for(const action of ['assign','assignBatch'])test(action+' concurrent duplicates replay only the original actor and intent',async()=>{
 const f=fixture();f.rows=[row];
 await f.send(await f.importBody());
 const batch=await f.propose(), preview=await f.send(batch);
 const request=action==='assignBatch'?f.commit(batch,preview):{
  action,course,year,commandId:randomUUID(),expectedRevision:1,sourceId:row.id,sourceVersion:row.version,
  pawsId:originals[0].id,pawsVersion:'s1',requiredInstructors:1,assignments:[{facultyId:a,teachingRole:'Lab Primary'}]
 };
 const changed=structuredClone(request);
 if(action==='assign')changed.sourceVersion='v2';else changed.items[0].sourceVersion='v2';
 const started=Promise.withResolvers(),release=Promise.withResolvers();
 let freshReads=0;
 f.beforeAssignRead=async()=>{
  if(++freshReads>1)throw Object.assign(Error('pending'),{code:'DVM_SOURCE_THROTTLED'});
  started.resolve();await release.promise;
 };
 const first=f.send(request);await started.promise;
 const results=Promise.allSettled([first,f.send(request),f.send(changed),f.send(request,'general'),
  f.send({...request,commandId:randomUUID()})]);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(f.plans[0].revision,1);assert.equal(f.plans[0].tasks[0].workingDoe,0);
 release.resolve();
 const [saved,retry,different,actor,other]=await results;
 assert.equal(saved.status,'fulfilled');assert.deepEqual(retry,saved);
 assert.equal(different.reason.code,'REPLAY_CONFLICT');
 assert.equal(actor.reason.code,'DVM_SOURCE_THROTTLED');
 assert.equal(other.reason.code,'DVM_SOURCE_THROTTLED');
 assert.equal(freshReads,3);
 assert.equal(f.receipts.size,2);assert.equal(f.plans[0].revision,2);
 assert.equal(f.plans[0].tasks[0].workingDoe,.21);
 assert.deepEqual(await f.send(request),saved.value);
 assert.equal(freshReads,3);
});

test('a same-role exact identity can replace a label, a namesake elsewhere cannot',async()=>{
 const f=fixture();
 f.faculty=[person,{...person,facultyId:b,preferredFirstName:'Kwame'}];
 const source=(primary,secondary=[])=>({...row,suggestionGroups:[
  {role:'primary',labels:primary},{role:'secondary',labels:secondary}
 ]});
 f.rows=[source(['Lindqvist'])];
 await f.send(await f.importBody());await identifyLabel(f,'Lindqvist',a);
 f.rows=[source(['Avery Lindqvist'])];
 const stable=(await f.get()).plans[0].tasks[0];
 assert.deepEqual(stable.verifiedNames[0].sourceRoles,['primary']);
 assert.equal(stable.proposal.ready,true);
 const request=await f.propose(),preview=await f.send(request);
 assert.equal(preview.rows[0].assignments[0].facultyId,a);
 for(const next of [source(['Kwame Lindqvist'],['Avery Lindqvist']),
    source(['Avery Lindqvist','Kwame Lindqvist']),source([],['Avery Lindqvist'])]){
  f.rows=[next];
  const p=(await f.get()).plans[0].tasks[0].proposal;
  assert.equal(p.individualReview,true);assert.equal(p.ready,false);
  await assert.rejects(f.send(f.commit(request,preview)),{code:'REVIEW_REQUIRED'});
  assert.equal(f.plans[0].tasks[0].workingDoe,0);
 }
});

test('P2 reviewed identity follows this row across revisions, not substitutions, role movement or other rows',async()=>{
 const f=fixture();f.faculty=multiFaculty;
 const src=(version,groups)=>({...row,version,suggestionGroups:groups.map(([role,labels])=>({role,labels}))});
 f.rows=[src('v1',[['primary',['Lindqvist']]]),{...other,suggestions:['Lindqvist']}];
 await f.send(await f.importBody());await identifyLabel(f,'Lindqvist',a);
 const refresh=async groups=>{
  f.rows[0]=src('v'+(f.plans.find(p=>p.course===course).revision+1),groups);
  await f.send({action:'refresh',year,course,commandId:randomUUID(),expectedRevision:f.plans.find(p=>p.course===course).revision});
  return (await f.get()).plans.find(p=>p.course===course).tasks[0];
 };
 let t=await refresh([['primary',['Lindqvist']]]);
 assert.equal(t.proposal.people[0].kind,'reviewed');assert.equal(t.proposal.ready,true);
 assert.equal(t.proposal.counts.reviewed,1);assert.equal(t.proposal.counts.assigned,0);
 assert.equal((await f.get()).plans.find(p=>p.course===other.course).tasks[0].proposal.people[0].facultyId,null);
 t=await refresh([['secondary',['Lindqvist']],['primary',['Nola Šimek']]]);
 assert.equal(t.proposal.individualReview,true);assert.equal(t.proposal.reviewConflicts.length,1);
 assert.equal(t.assignments.length,0);assert.equal(t.workingDoe,0);
 f.faculty=multiFaculty.filter(p=>p.facultyId!==a);
 t=await refresh([['primary',['Lindqvist']]]);
 assert.equal(t.proposal.individualReview,true);assert.equal(t.proposal.reviewConflicts[0].name,null);
});
test('P2 three matched people require distinct explicit roles and confirmation in both batch phases',async()=>{
 const f=fixture();f.faculty=multiFaculty;
 f.rows=[{...row,requiredInstructors:3,suggestions:["Avery Lindqvist; Nola Šimek; Kai O’Neill"]}];
 await f.send(await f.importBody());const p=(await f.get()).plans[0].tasks[0].proposal;
 assert.equal(p.ready,false);assert.equal(p.rolesReady,true);
 assert.deepEqual(p.counts,{suggested:3,exact:3,reviewed:0,unresolved:0,required:3,assigned:0});
 const request=await f.propose(),item=request.items[0];item.requiredInstructors=3;
 await assert.rejects(f.send(request),{code:'REVIEW_REQUIRED'});
 delete item.teachingRole;const m=(id,role)=>({facultyId:id,teachingRole:role});
 item.assignments=[m(a,'Lab Primary'),m(b,'Lab Secondary'),m(c,'Lab Secondary')];
 const pre=await f.send(request);assert.equal(pre.rows[0].assignments.length,3);assert.equal(f.plans[0].tasks[0].workingDoe,0);
 for(const wrong of [[m(a,'Lab Primary')],[m(a,'Lab Primary'),m(b,'Lab Secondary'),m(b,'Lab Secondary')],[m(a,'Lab Primary'),m(b,'Lab Secondary'),m(d,'Lab Secondary')]]){
  await assert.rejects(f.send({...request,items:[{...item,assignments:wrong}]}));assert.equal(f.plans[0].tasks[0].workingDoe,0);
 }
 const confirm=f.commit(request,pre),saved=await f.send(confirm);
 assert.deepEqual(await f.send(confirm),saved);const t=(await f.get()).plans[0].tasks[0];
 assert.equal(t.workingDoe,.63);assert.equal(t.proposal.counts.assigned,3);
 assert.deepEqual(t.assignments.map(x=>x.teachingRole),['Lab Primary','Lab Secondary','Lab Secondary']);
});
test('P2 compact freshness check reads no assignment, faculty or DOE data; detects changed versions across pages',async()=>{
 let rows=[row,other],readCount=0;const forbidden=()=>{throw Error('no planning or SQL reads for freshness');};
 const workflow=createDvmWorking({repository:{transaction:forbidden,list:forbidden,planning:forbidden},calculate:forbidden,
   read:async mode=>{assert.equal(mode,'poll');readCount++;return {rows,checkedAt:'2026-12-29T18:00:00Z'};}});
 const route=createDvmWorkingRoute({verify:async uid=>({uid}),findUser:async uid=>({baseRole:uid,active:true}),ownerUid:'owner',enabled:true,workflow});
 const req=uid=>new Request('https://local.test'+PATH+'?academicYear='+year+'&sourceStatus=1',{headers:{authorization:'Bearer '+uid}});
 assert.equal((await route(req('faculty'))).status,403);assert.equal(readCount,0);
 const first=await route(req('owner'));assert.equal(first.status,200);const signature=first.jsonBody.sourceKey;
 assert.match(signature,/^[a-f0-9]{64}$/);assert.ok(first.jsonBody.sourceAvailable);assert.equal(first.jsonBody.checkedAt,'2026-12-29T18:00:00Z');
 for(const key of ['plans','faculty','sourceRows','rows','workload'])assert.equal(first.jsonBody[key],undefined);
 rows=[other,row];assert.equal((await route(req('owner'))).jsonBody.sourceKey,signature);
 rows=[other,{...row,version:'v2'}];assert.notEqual((await route(req('owner'))).jsonBody.sourceKey,signature);
});

test('trusted synthetic cancellation consumes local identity; a returned row never resurrects it',async()=>{
 const f=fixture(true);const named={...row,suggestions:['Lindqvist']};f.rows=[named];
 await f.send(await f.importBody());await identifyLabel(f,'Lindqvist',a);
 const refresh=()=>f.send({action:'refresh',year,course,commandId:randomUUID(),expectedRevision:f.plans[0].revision});
 f.rows=[];await refresh();assert.equal(f.plans[0].tasks[0].verifiedNames.length,1,'absence alone is not cancellation');
 f.events=[{academicYear:year,course,sourceId:row.id,previousVersion:'v1',cancellationVersion:'v2'}];
 await refresh();assert.equal(f.plans[0].tasks[0].status,'cancelled');assert.equal(f.plans[0].tasks[0].verifiedNames,undefined);
 f.rows=[{...named,version:'v3'}];await refresh();const returned=(await f.get()).plans[0].tasks[0];
 assert.equal(returned.status,'source_review');assert.equal(returned.proposal.people[0].facultyId,null);
 assert.equal(returned.proposal.ready,false);assert.equal(returned.workingDoe,0);assert.equal(returned.assignments.length,0);
});
test('a new exact directory owner of a previously reviewed label cannot silently inherit the old match',async()=>{
 const f=fixture();f.rows=[{...row,suggestionGroups:[{role:'primary',labels:['Unknown Visitor']}]}];
 await f.send(await f.importBody());await identifyLabel(f,'Unknown Visitor',a);
 assert.equal((await f.get()).plans[0].tasks[0].proposal.ready,true);
 f.faculty.push({...person,facultyId:b,preferredFirstName:'Unknown',preferredLastName:'Visitor'});
 const t=(await f.get()).plans[0].tasks[0];assert.equal(t.proposal.individualReview,true);
 assert.equal(t.proposal.ready,false);assert.equal(t.proposal.people[0].facultyId,null);
 assert.deepEqual(t.proposal.people[0].choices,[b]);assert.equal(t.proposal.reviewConflicts[0].name,'Lindqvist, Avery');
 await assert.rejects(f.send(await f.propose()),{code:'REVIEW_REQUIRED'});
 await identifyLabel(f,'Unknown Visitor',b);assert.equal((await f.get()).plans[0].tasks[0].proposal.ready,true);
 assert.equal(f.plans[0].tasks[0].workingDoe,0);assert.deepEqual(f.plans[0].tasks[0].assignments,[]);
});

test('an assigned review conflict keeps staffing and credit intact until explicit save against that identity evidence',async()=>{
 const f=fixture(),newPerson={...person,facultyId:b,preferredFirstName:'Unknown',preferredLastName:'Visitor'};
 f.rows=[{...row,suggestions:['Unknown Visitor']}];await f.send(await f.importBody());await identifyLabel(f,'Unknown Visitor',a);
 const check=await f.propose();await f.send(f.commit(check,await f.send(check)));
 f.faculty.push(newPerson);const {tasks,revision}=(await f.get()).plans[0],held=tasks[0];
 assert.equal(held.proposal.reviewConflicts.length,1);assert.equal(held.assignments[0].facultyId,a);assert.equal(held.workingDoe,.21);
 const save={action:'assign',year,course,expectedRevision:revision,sourceId:row.id,sourceVersion:row.version,commandId:randomUUID(),
  pawsId:originals[0].id,pawsVersion:'s1',requiredInstructors:1,assignments:[{facultyId:a,teachingRole:'Lab Primary'}]};
 await assert.rejects(f.send(save),{code:'REVIEW_REQUIRED'});assert.deepEqual(f.plans[0].tasks[0].assignments,held.assignments);
 await f.send({...save,identityReviewKey:held.proposal.identityReviewKey});
 const accepted=(await f.get()).plans[0].tasks[0];assert.equal(accepted.proposal.reviewConflicts.length,0);
 assert.equal(accepted.verifiedNames[0].facultyId,a);assert.equal(accepted.assignments[0].facultyId,a);assert.equal(accepted.workingDoe,.21);
 f.faculty.pop();f.faculty.push({...newPerson,facultyId:'cccccccc-cccc-4ccc-8ccc-cccccccccccc'});
 assert.equal((await f.get()).plans[0].tasks[0].proposal.reviewConflicts.length,1);
});

// All directory and source examples here are fictional.
const marquez = [
  [b,'Mina','Márquez'], [c,'Maya','Márquez'], [a,'Zoe','Márquez'], [d,'Tara','de la Cruz']
].map(([facultyId,preferredFirstName,preferredLastName])=>({facultyId,preferredFirstName,preferredLastName,active:true}));
const directoryFor = records=>require('../src/teaching-assignment/dvm-working-planner').prepareDirectory(records);
const clues = (entry,index=0)=>entry.sourceNames[index].candidates?.map(({facultyId,reason})=>[facultyId,reason])||[];

test('identity shortlist ranks full surname plus initial, never resolves by initials, accent folding, prefix or surname',()=>{
 const directory=directoryFor(marquez);
 const parse=raw=>directory.suggestions({...row,suggestions:[raw]});
 for(const [value,expected] of [
   ['Z. Márquez',[[a,'initial'],[c,'surname'],[b,'surname']]],
   ['M. Márquez',[[c,'initial'],[b,'initial'],[a,'surname']]],
   ['Márquez, Z.',[[a,'initial'],[c,'surname'],[b,'surname']]],
   ['Prof. T. de la Cruz',[[d,'initial']]],
   ['Dr de la Cruz',[[d,'surname']]],
   ['Ta de la Cruz',[[d,'prefix']]],
   ['Zoe Marquez',[[a,'spelling'],[c,'spelling-surname'],[b,'spelling-surname']]],
   ['Z.Marquez',[[a,'spelling-initial'],[c,'spelling-surname'],[b,'spelling-surname']]],
   ['T. dela Cruz',[]]
 ]){
   const people=parse(value);
   assert.equal(people.length,1,value);
   assert.equal(people[0].facultyId,null,value);
   assert.equal(people[0].raw,value);
   assert.deepEqual(clues(people[0]),expected,value);
 }
 const shuffled=directoryFor([...marquez].reverse());
 assert.deepEqual(shuffled.suggestions({...row,suggestions:['M. Márquez']}),parse('M. Márquez'));
});

test('honorifics preserve exact compound people, raw labels and source roles without turning a list into one person',async()=>{
 const f=fixture();f.faculty=marquez;
 f.rows=[{...row,requiredInstructors:3,suggestionGroups:[
  {role:'primary',labels:['Dr. Zoe Márquez, Professor Tara de la Cruz, Dr. Maya Márquez']},
  {role:'secondary',labels:['de la Cruz, Tara;Márquez, Zoe']},
  {role:'finalized',labels:['Dr. Zoe Márquez']}
 ]}];
 await f.send(await f.importBody());
 const task=(await f.get()).plans[0].tasks[0];
 assert.deepEqual(task.proposal.people.map(p=>p.facultyId),[a,d,c]);
 assert.deepEqual(task.proposal.people[1].sourceNames.map(n=>n.raw),['Professor Tara de la Cruz','de la Cruz, Tara']);
 assert.deepEqual(task.proposal.people[0].sourceNames[0].sourceRoles,['primary','finalized']);
 assert.deepEqual(task.proposal.counts,{exact:3,reviewed:0,suggested:3,required:3,unresolved:0,assigned:0});
 assert.equal(task.proposal.rolesReady,true);
 assert.equal(task.proposal.ready,false);
 assert.deepEqual(task.assignments,[]);assert.equal(task.workingDoe,0);
 const [unclear]=directoryFor(marquez).suggestions({...row,suggestions:['Márquez, de la Cruz']});
 assert.equal(unclear.kind,'ambiguous-list');assert.equal(unclear.facultyId,null);
 assert.deepEqual(unclear.choices,[],'a comma group has no single-person action');
 assert.deepEqual(clues(unclear),[[d,'surname'],[c,'surname'],[b,'surname'],[a,'surname']]);
});

test('only active, eligible directory evidence counts on a session date, and duplicate full names stay review-only',()=>{
 const directory=directoryFor([...marquez.map(f=>f.facultyId===c?{...f,active:false}:f),
  {...marquez[2],facultyId:'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',activationDate:'2026-12-11'}]);
 const parse=(value,date)=>directory.suggestions({...row,date,suggestions:[value]})[0];
 const before=parse('Z. Márquez','2026-12-10');
 assert.deepEqual(clues(before),[[a,'initial'],[b,'surname']]);
 const later=parse('Dr Zoe Márquez','2026-12-11');
 assert.equal(later.facultyId,null);
 assert.deepEqual(clues(later).map(([,reason])=>reason),['homonym','homonym']);
 const future=directoryFor([{...marquez[3],activationDate:'2026-12-11'}]);
 const [early]=future.suggestions({...row,suggestions:['Tara de la Cruz']},[{raw:'Tara de la Cruz',facultyId:d}]);
 assert.equal(early.facultyId,null);assert.deepEqual(early.choices,[]);
 assert.equal(future.suggestions({...row,date:'2026-12-11',suggestions:['Tara de la Cruz']})[0].facultyId,d);
});

test('review evidence is specific to each raw label, even after a full and two short forms collapse to one person',()=>{
 const names=['Dr. Zoe Márquez','Z. Márquez','Márquez'];
 const directory=directoryFor(marquez);
 const people=directory.suggestions({...row,suggestionGroups:names.map((raw,i)=>({
   role:['primary','secondary','finalized'][i],labels:[raw]
 }))},names.slice(1).map(raw=>({raw,facultyId:a})));
 assert.equal(people.length,1);
 assert.deepEqual(people[0].sourceNames.map(n=>[n.raw,n.kind,n.sourceRoles[0]]),[
   [names[0],'matched','primary'],[names[1],'reviewed','secondary'],[names[2],'reviewed','finalized']
 ]);
 assert.deepEqual(clues(people[0],1)[0],[a,'initial']);
 assert.deepEqual(clues(people[0],2).map(([,reason])=>reason),['surname','surname','surname']);
});

test('only unambiguous comma boundaries split short names; a qualifier or a second possible person is a clue, never proof',()=>{
 const index=directoryFor(marquez);
 const parse=(raw,displayOnly=false)=>index.suggestions({...row,suggestionGroups:[{role:'primary',labels:[raw],displayOnly}]});
 const separated=parse('Z. Márquez, T. de la Cruz');
 assert.deepEqual(separated.map(s=>s.kind),['review','review']);
 assert.deepEqual(separated.map(s=>clues(s)[0]),[[a,'initial'],[d,'initial']]);
 assert.equal(parse('Márquez, Z.',true).length,1);
 assert.equal(parse('Márquez, Z')[0].facultyId,null);
 assert.deepEqual(clues(parse('Márquez, Z')[0])[0],[a,'initial']);
 const [mixed]=parse('Tara de la Cruz (Zoe Márquez)');
 assert.equal(mixed.facultyId,null);
 assert.deepEqual(new Set(clues(mixed).map(([id])=>id)),new Set([a,d]));
 assert.ok(clues(mixed).every(([,reason])=>reason==='name-part'));
 const [prefixed]=parse('Lab: Zoe Márquez');
 assert.equal(prefixed.facultyId,null);assert.deepEqual(clues(prefixed)[0],[a,'name-part']);
 assert.equal(parse('Márquez, de la Cruz, Unknown Visitor')[0].kind,'ambiguous-list');
 assert.equal(parse('de la Cruz, Unmapped Visitor')[0].kind,'ambiguous-list');
});

test('a date-ineligible prior review stays unresolved and retains the original evidence',async()=>{
 const f=fixture();
 f.faculty=marquez;
 f.rows=[{...row,suggestions:['T. de la Cruz']}];
 await f.send(await f.importBody());await identifyLabel(f,'T. de la Cruz',d);
 f.faculty=marquez.map(p=>p.facultyId===d?{...p,activationDate:'2027-01-01'}:p);
 const {proposal}= (await f.get()).plans[0].tasks[0];
 assert.equal(proposal.people[0].facultyId,null);assert.equal(proposal.ready,false);
 assert.equal(proposal.reviewConflicts.length,1);assert.equal(proposal.individualReview,true);
 assert.equal(f.plans[0].tasks[0].verifiedNames[0].facultyId,d);
 assert.equal(f.plans[0].tasks[0].workingDoe,0);
});

test('multiple occurrences cannot overwrite a prior manual decision; single correction and exact replay remain possible',async()=>{
 const f=fixture();f.faculty=marquez;
 f.rows=[{...row,suggestions:['M. Márquez']},{...row,id:'next',date:'2026-12-11',suggestions:['M. Márquez']}];
 await f.send(await f.importBody());await identifyLabel(f,'M. Márquez',b);
 const intent={action:'identify',year,course,raw:'M. Márquez',commandId:randomUUID(),facultyId:c,expectedRevision:2,
   items:f.rows.map(s=>({sourceId:s.id,sourceVersion:s.version}))};
 await assert.rejects(f.send(intent),{code:'REVIEW_REQUIRED'});
 assert.equal(f.plans[0].revision,2);assert.equal(f.plans[0].tasks[0].verifiedNames[0].facultyId,b);
 const correction={...intent,items:intent.items.slice(0,1),commandId:randomUUID()};
 const result=await f.send(correction);f.failure=true;
 assert.deepEqual(await f.send(correction),result);
 await assert.rejects(f.send({...correction,facultyId:a}),{code:'REPLAY_CONFLICT'});
 assert.equal(f.plans[0].revision,3);assert.equal(f.plans[0].tasks[0].verifiedNames[0].facultyId,c);
 assert.ok(f.plans[0].tasks.every(t=>!t.workingDoe&&!t.assignments.length&&t.status==='todo'));
});

test('one or multiple initials cannot become an exact alias, and reverse initials stay manual',()=>{
 const index=directoryFor(marquez.map(f=>f.facultyId===a?{...f,displayName:'Z.M. Márquez'}:f));
 const read=raw=>index.suggestions({...row,suggestions:[raw]})[0];
 for(const raw of ['Z.M. Márquez','Zoe M.','Dr. Márquez','Marquez','Márquez Z.']){
   const person=read(raw);assert.equal(person.facultyId,null,raw);
   assert.ok(clues(person).length>0,raw);
 }
 assert.deepEqual(clues(read('Zoe M.')),[[a,'family-initial']]);
 assert.equal(read('T. de la Cruz').name,'de la Cruz, T.');
 assert.equal(read('de la Cruz').name,'de la Cruz');
 assert.equal(read('Zoe M.').name,'Zoe M.');
});

test('each selected occurrence checks effective dates, saves its own source label and role, and preserves unrelated years',async()=>{
 const f=fixture();f.faculty=marquez.map(p=>p.facultyId===a?{...p,activationDate:'2026-12-11'}:p);
 const two={...row,date:'2026-12-11',id:'two',version:'v2'};
 f.rows=[{...row,suggestionGroups:[{role:'primary',labels:['Z. Márquez']}]},
   {...two,suggestionGroups:[{role:'secondary',labels:['Z.  MÁRQUEZ']}]}];
 await f.send(await f.importBody());
 const body={action:'identify',year,course,facultyId:a,expectedRevision:1,commandId:randomUUID(),raw:'Z. Márquez',
   items:f.rows.map(s=>({sourceId:s.id,sourceVersion:s.version}))};
 const saved=structuredClone(f.plans);
 await assert.rejects(f.send(body),{code:'FACULTY_NOT_ACTIVE'});
 assert.deepEqual(f.plans,saved);
 f.faculty=marquez;
 const [first,second]=f.rows;
 for(const changed of [{...second,academicYear:'2027-28'},{...second,course:'VTMD 411'},{...second,version:'v3'}]){
  f.rows=[first,changed];await assert.rejects(f.send(body),{code:'REVIEW_REQUIRED'});
  assert.deepEqual(f.plans,saved);
 }
 f.rows=[second,first];
 await f.send(body);
 assert.deepEqual(f.plans[0].tasks.map(t=>t.verifiedNames[0]),[
   {facultyId:a,raw:'Z. Márquez',reviewedVersion:'v1',sourceRoles:['primary']},
   {facultyId:a,raw:'Z.  MÁRQUEZ',reviewedVersion:'v2',sourceRoles:['secondary']}
 ]);
 assert.deepEqual(f.originals,originals);
});

test('separator warnings show only bounded directory clues and never enable a one-person confirmation or a guessed count',async()=>{
 const f=fixture();f.faculty=[...marquez,...Array.from({length:5},(_,i)=>({
  facultyId:randomUUID(),preferredFirstName:'Zora'+i,preferredLastName:'Márquez',active:true
 }))];
 const raw='Z. Márquez, Unknown Visitor';
 f.rows=[{...row,suggestions:[raw],requiredInstructors:null}];
 await f.send(await f.importBody());
 const p=(await f.get()).plans[0].tasks[0].proposal;
 assert.equal(p.individualReview,true);assert.equal(p.slots,null);assert.equal(p.suggestedCount,0);
 assert.equal(p.people[0].kind,'ambiguous-list');assert.equal(p.people[0].facultyId,null);
 assert.equal(clues(p.people[0]).length,5);
 assert.ok(p.people[0].sourceNames[0].candidates.every(c=>Object.keys(c).sort().join(',')==='facultyId,reason'));
 await assert.rejects(identifyLabel(f,raw,a),{code:'REVIEW_REQUIRED'});
 assert.equal(f.plans[0].tasks[0].workingDoe,0);
});
