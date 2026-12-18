'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const {projectDocument, loadSnapshot, diffSchedule, instructorTask}=require('./source.cjs');
const f=s=>({stringValue:s});
function fixture(id='source-1', patch={}, updateTime='2026-12-17T20:00:00.100000Z'){
 return {name:'projects/synthetic/databases/(default)/documents/sessions/'+id,updateTime,fields:{
 academicCycle:f('2026-2027'),type:f('LAB'),course:f('TEST100'),date:f('2027-02-11'),startTime:f('09:00'),endTime:f('10:00'),group:f('A'),room:f('R1'),topic:f('Synthetic Topic'),numInstructors:{integerValue:'2'}, notes:f('Private note'),primaryInstructor:f('Private external name'),...patch}};
}
test('projection keeps source id/version and schedule data, not external names or notes',()=>{
 const v=projectDocument(fixture());
 assert.equal(v.id,'source-1');assert.equal(v.version,'2026-12-17T20:00:00.100000Z');
 assert.equal(v.academicYear,'2026-27');assert.equal(v.requiredInstructors,2);
 assert.doesNotMatch(JSON.stringify(v),/Private/);
 assert.throws(()=>projectDocument(fixture('bad',{date:f('2027-02-30')})),/Invalid source schedule/);
});
test('reading walks page tokens, never returns a partial snapshot on failure or repeated cursor',async()=>{
 const calls=[];
 const rows=await loadSnapshot(async token=>{calls.push(token);return token?{documents:[fixture('source-2')]}:{documents:[fixture()],nextPageToken:'next'}});
 assert.deepEqual(calls,[undefined,'next']);assert.deepEqual(rows.map(r=>r.id),['source-1','source-2']);
 await assert.rejects(()=>loadSnapshot(async token=>{if(token)throw Error('down');return {documents:[fixture()],nextPageToken:'next'};}),/down/);
 await assert.rejects(()=>loadSnapshot(async()=>({documents:[],nextPageToken:'repeat'})),/repeated cursor/);
});
test('metadata-only revision preserves assignments, scheduling impact goes to recheck, disappearance is not a cancellation',()=>{
 const v=projectDocument(fixture());
 const versionOnly=projectDocument(fixture('source-1',{},'2026-12-17T20:00:00.200000Z'));
 assert.deepEqual(diffSchedule([v],[versionOnly]),[]);
 const moved=projectDocument(fixture('source-1',{startTime:f('08:00')},'2026-12-17T20:00:00.200000Z'));
 assert.deepEqual(diffSchedule([v],[moved]).map(x=>x.kind),['changed']);
 assert.deepEqual(diffSchedule([v],[]).map(x=>x.kind),['missing-unverified']);
});
test('needs-instructor requires a known course type and a confirmed positive slot count',()=>{
 const v=projectDocument(fixture());
 const approved=new Set(['LAB']);
 assert.equal(instructorTask(v,approved,1),'needs-instructor');assert.equal(instructorTask(v,approved,2),null);
 for(const count of [null,'', 'TBD'])assert.equal(instructorTask({...v,requiredInstructors:count},approved,0),'needs-scope-check');
 assert.equal(instructorTask({...v,type:'Event'},approved,0),null);
});
test('source suggestions are opt-in and never satisfy a PAWS assignment or create publish data',()=>{
 const raw=fixture('external-1',{finalizedInstructors:f('Suggested only'),secondaryInstructor:f('Second suggestion')});
 const publicProjection=projectDocument(raw);
 assert.equal(publicProjection.suggestions,undefined);
 const authorizedProjection=projectDocument(raw,{includeSuggestions:true});
 assert.deepEqual(authorizedProjection.suggestions.map(s=>s.source),['primary','secondary','finalized']);
 assert.equal(instructorTask(authorizedProjection,new Set(['LAB']),0),'needs-instructor');
});
