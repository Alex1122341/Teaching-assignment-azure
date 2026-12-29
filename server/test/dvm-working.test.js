'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const {createDvmWorking}=require('../src/teaching-assignment/dvm-working');
const year='2026-27',course='VTMD 410',faculty='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const make=(id='lab-a',version='v1',extra={})=>({id,version,academicYear:year,course,type:'LAB',date:'2026-12-10',start:'09:00',end:'10:00',timeValid:true,group:'A',suggestions:['Suggested Name'],requiredInstructors:2,...extra});
const original={id:'22222222-2222-4222-8222-222222222222',version:'p1',academicYear:year,date:'2026-12-10',startTime:'09:00:00',endTime:'10:00:00',courseCode:course,sessionType:'LAB',curriculumYear:2};
function fixture(){
 let state={plans:new Map(),receipts:new Map()};let rows=[make()],fail=false,facultyActive=true;
 const repo={list:async()=>[...state.plans.values()].map(plan=>structuredClone(plan)),transaction:async fn=>{
  const next=structuredClone(state);
  const tx={load:async(y,c)=>next.plans.get(y+'/'+c)||null,receipt:async(uid,id)=>next.receipts.get(uid+'/'+id)||null,
   store:async(p,uid,id,intent,result)=>{next.plans.set(p.year+'/'+p.course,structuredClone(p));next.receipts.set(uid+'/'+id,{intent,result:structuredClone(result)});},
   faculty:async()=>facultyActive,link:async()=>original,courseLink:async()=>({id:original.id,version:'c1',courseCode:course,curriculumYear:2})};
  const result=await fn(tx);state=next;return result;
 }};
 const api=createDvmWorking({repository:repo,read:async()=>({rows,checkedAt:'2026-12-10T08:00:00Z'}),calculate:async()=>{if(fail)throw Error('DOE fault');return {status:'calculated',resultDoe:0.21,policyVersionId:'policy',policyRevision:1,ruleKey:'lab_primary'};}});
 const cmd=(action,extra={})=>api.command('owner',{action,year,course,commandId:action+'-1',expectedRevision:0,...extra});
 return {api,cmd,setRows:r=>rows=r,fail:()=>fail=true,inactivate:()=>facultyActive=false,state:()=>state};
}
test('Post creates one To Do per source identity and never assigns source names',async()=>{
 const f=fixture();f.setRows([make(),make('lab-b','v1',{group:'B'})]);
 const p=await f.cmd('post');assert.equal(p.revision,1);assert.equal(p.tasks.length,2);assert.deepEqual(p.tasks.map(t=>[t.status,t.assignments,t.workingDoe]),[['todo',[],0],['todo',[],0]]);assert.equal(p.tasks[0].source.suggestions[0],'Suggested Name');
});
test('a confirmed link and staffing count are required; actual assign updates DOE and task atomically',async()=>{
 const f=fixture();await f.cmd('post');
 const args={expectedRevision:1,sourceId:'lab-a',sourceVersion:'v1',pawsId:original.id,pawsVersion:'p1',assignments:[{facultyId:faculty,teachingRole:'Lab Primary'}],requiredInstructors:1};
 const p=await f.cmd('assign',args);assert.equal(p.tasks[0].workingDoe,0.21);assert.equal(p.tasks[0].status,'done');assert.equal(p.tasks[0].assignments[0].facultyId,faculty);
 const replay=await f.cmd('assign',args);assert.deepEqual(replay,p);
 await assert.rejects(f.cmd('assign',{...args,expectedRevision:2}),/replay/i);
});
test('DOE failure leaves saved plan and receipt unchanged',async()=>{
 const f=fixture();const before=await f.cmd('post');f.fail();
 await assert.rejects(f.cmd('assign',{expectedRevision:1,sourceId:'lab-a',sourceVersion:'v1',pawsId:original.id,pawsVersion:'p1',requiredInstructors:1,assignments:[{facultyId:faculty,teachingRole:'Lab Primary'}]}));
 assert.deepEqual([...f.state().plans.values()][0],before);assert.equal(f.state().receipts.size,1);
});
test('missing ID and similar new ID preserve prior work and open a separate task',async()=>{
 const f=fixture();await f.cmd('post');
 await f.cmd('assign',{expectedRevision:1,sourceId:'lab-a',sourceVersion:'v1',pawsId:original.id,pawsVersion:'p1',requiredInstructors:1,assignments:[{facultyId:faculty,teachingRole:'Lab Primary'}]});
 f.setRows([make('lab-new')]);const p=await f.cmd('refresh',{expectedRevision:2});assert.equal(p.tasks.length,2);assert.equal(p.tasks.find(x=>x.source.id==='lab-a').status,'source_review');assert.equal(p.tasks.find(x=>x.source.id==='lab-a').workingDoe,0.21);assert.equal(p.tasks.find(x=>x.source.id==='lab-new').status,'todo');assert.equal(p.tasks.find(x=>x.source.id==='lab-new').workingDoe,0);
});
test('stale source version and inactive Faculty fail before saving',async()=>{
 const f=fixture();await f.cmd('post');f.inactivate();
 const args={expectedRevision:1,sourceId:'lab-a',sourceVersion:'v1',pawsId:original.id,pawsVersion:'p1',requiredInstructors:1,assignments:[{facultyId:faculty,teachingRole:'Lab Primary'}]};
 await assert.rejects(f.cmd('assign',args),/faculty/i);f.setRows([make('lab-a','v2')]);await assert.rejects(f.cmd('assign',args),/source/i);
});
test('source-only suggestion update does not reopen an assigned task; changed time does',async()=>{
 const f=fixture();await f.cmd('post');
 const a={expectedRevision:1,sourceId:'lab-a',sourceVersion:'v1',pawsId:original.id,pawsVersion:'p1',requiredInstructors:1,assignments:[{facultyId:faculty,teachingRole:'Lab Primary'}]};await f.cmd('assign',a);
 f.setRows([make('lab-a','v2',{suggestions:['Other suggestion']})]);
 const refreshed=await f.cmd('refresh',{expectedRevision:2});assert.equal(refreshed.tasks[0].status,'done');assert.equal(refreshed.tasks[0].workingDoe,.21);
 f.setRows([make('lab-a','v3',{start:'09:30'})]);const next=await f.cmd('refresh',{expectedRevision:3,commandId:'refresh-2'});
 assert.equal(next.tasks[0].status,'source_review');assert.equal(next.tasks[0].workingDoe,.21);
});
test('same-time groups are not merged or assigned to the same reference',async()=>{
 const f=fixture();f.setRows([make(),make('lab-b','v1',{group:'B'})]);await f.cmd('post');
 const a={expectedRevision:1,sourceId:'lab-a',sourceVersion:'v1',pawsId:original.id,pawsVersion:'p1',requiredInstructors:1,assignments:[{facultyId:faculty,teachingRole:'Lab Primary'}]};
 await f.cmd('assign',a);await assert.rejects(f.cmd('assign',{...a,expectedRevision:2,sourceId:'lab-b',commandId:'assign-2'}),/another source row/);
 assert.equal([...f.state().plans.values()][0].tasks[1].workingDoe,0);
});
test('a partially staffed session credits actual DOE but stays To Do',async()=>{
 const f=fixture();await f.cmd('post');const p=await f.cmd('assign',{expectedRevision:1,sourceId:'lab-a',sourceVersion:'v1',pawsId:original.id,pawsVersion:'p1',requiredInstructors:2,assignments:[{facultyId:faculty,teachingRole:'Lab Primary'}]});assert.equal(p.tasks[0].status,'todo');assert.equal(p.tasks[0].workingDoe,.21);
});
test('a new source session may explicitly link to the canonical course rather than an Original PAWS session',async()=>{
 const f=fixture();f.setRows([make('new-lab','v1',{date:'2026-12-11'})]);await f.cmd('post');
 const result=await f.cmd('assign',{expectedRevision:1,sourceId:'new-lab',sourceVersion:'v1',referenceKind:'course',pawsId:original.id,pawsVersion:'c1',requiredInstructors:1,assignments:[{facultyId:faculty,teachingRole:'Lab Primary'}]});
 assert.equal(result.tasks[0].status,'done');assert.equal(result.tasks[0].link.referenceKind,'course');assert.equal(result.tasks[0].workingDoe,.21);
});
test('a staffing-relevant edit reopens only its exact source row, preserving sibling DOE',async()=>{
 const f=fixture();f.setRows([make(),make('lab-b','v1',{group:'B'})]);await f.cmd('post');
 const base={sourceVersion:'v1',referenceKind:'course',pawsId:original.id,pawsVersion:'c1',requiredInstructors:1,assignments:[{facultyId:faculty,teachingRole:'Lab Primary'}]};
 await f.cmd('assign',{...base,expectedRevision:1,sourceId:'lab-a'});
 await f.cmd('assign',{...base,expectedRevision:2,sourceId:'lab-b',commandId:'assign-b'});
 f.setRows([make('lab-a','v2',{start:'09:15'}),make('lab-b','v1',{group:'B'})]);
 const p=await f.cmd('refresh',{expectedRevision:3});assert.equal(p.tasks.find(t=>t.source.id==='lab-a').status,'source_review');assert.equal(p.tasks.find(t=>t.source.id==='lab-b').status,'done');assert.equal(p.tasks.find(t=>t.source.id==='lab-b').workingDoe,.21);
});

test('reading an older working plan rounds each person without rewriting its receipt or edition',async()=>{
 const f=fixture();await f.cmd('post');
 const [plan]=f.state().plans.values();
 const t=plan.tasks[0];
 t.assignments=[{facultyId:faculty,doe:.03166667},{facultyId:original.id,doe:.03166667}];
 t.workingDoe=.06333334;
 const before=structuredClone(plan);
 const shown=(await f.api.get('owner',year)).plans[0].tasks[0];
 assert.deepEqual(shown.assignments.map(a=>a.doe),[.031667,.031667]);
 assert.equal(shown.workingDoe,.063334);
 assert.deepEqual(plan,before);
});
