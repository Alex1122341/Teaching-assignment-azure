'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createDvmCalendar,createFirestoreSnapshot,PATH}=require('../src/calendar/dvm-calendar-api');
const f=stringValue=>({stringValue});
const doc=(id,fields={})=>({name:'projects/timetable-23438/databases/(default)/documents/sessions/'+id,updateTime:'2026-12-18T19:00:00.123456Z',fields:{academicCycle:f('2026-2027'),date:f('2027-01-04'),course:f('COURSE'),type:f('LEC'),topic:f('Topic'),startTime:f('9:00'),endTime:f('10:00'),primaryInstructor:f('Suggested'),notes:f('not for PAWS'),...fields}});
const payload=(documents,nextPageToken)=>new Response(JSON.stringify({documents,...(nextPageToken?{nextPageToken}:{})}));
const req=(path=PATH,token='owner',extra={})=>new Request('https://paws.example'+path,{headers:{...(token?{authorization:'Bearer '+token}:{}),...extra}});
const identity={verify:async token=>({uid:token}),findUser:async uid=>({baseRole:uid==='expired'?'owner':uid,active:uid!=='expired'})};
test('only the active real Owner can read the source and the feature can be disabled',async()=>{
 let reads=0;const read=async()=>{reads++;return {rows:[],checkedAt:'now'};};
 const handler=createDvmCalendar({...identity,read,enabled:true,ownerUid:'owner'});
 for(const [input,status] of [[req(PATH,''),401],[req(PATH,'faculty'),403],[req(PATH,'otheroffice'),403],[req(PATH,'expired'),403],[req(PATH,'owner',{'x-paws-support-context':'x'}),403]])assert.equal((await handler(input)).status,status);
 assert.equal((await createDvmCalendar({...identity,read,enabled:false})(req())).status,404);
 assert.equal((await handler(new Request('https://paws.example'+PATH,{method:'POST'}))).status,405);
 assert.equal((await handler(req(PATH+'?extra=1'))).status,400);
 assert.equal(reads,0);
 const result=await handler(req());assert.equal(result.status,200);assert.match(result.headers['Cache-Control'],/no-store/);
});
test('Firestore acquisition paginates with a field mask, excludes source notes, and shares concurrent reads',async()=>{
 const seen=[];const fetchImpl=async url=>{seen.push(new URL(url));return seen.length===1?payload([doc('one')],'more'):payload([doc('two',{primaryInstructor:f('')})]);};
 const read=createFirestoreSnapshot({fetchImpl,clock:()=>Date.parse('2026-12-18T20:00:00Z')});
 const [a,b]=await Promise.all([read(),read()]);assert.deepEqual(a,b);
 assert.equal(seen.length,2);assert.equal(seen[1].searchParams.get('pageToken'),'more');assert.equal(seen[0].hostname,'firestore.googleapis.com');
 assert.equal(seen[0].searchParams.getAll('mask.fieldPaths').includes('notes'),false);
 assert.deepEqual(a.rows[0].suggestions,['Suggested']);assert.equal(a.rows[0].start,'09:00');assert.doesNotMatch(JSON.stringify(a),/not for PAWS/);
 assert.equal((await read()).rows.length,2);assert.equal(seen.length,2);
});
test('an incomplete refresh cannot replace the last verified snapshot',async()=>{
 let now=1,calls=0;const read=createFirestoreSnapshot({clock:()=>now,fetchImpl:async()=>{calls++;if(calls===1)return payload([doc('one')]);if(calls===2)return payload([doc('other')],'x');return new Response('',{status:503});}});
 const old=await read();now=old.checkedAtMs+30_000;
 await assert.rejects(()=>read(true),/source/i);
 assert.equal((await read()).rows[0].id,'one');
});

test('records with incomplete course metadata are visible without inventing an assignment',async()=>{
 const read=createFirestoreSnapshot({fetchImpl:async()=>payload([doc('alternate.id',{course:f(''),type:f('')})])});
 const [row]=(await read()).rows;
 assert.equal(row.course,'Course not provided');assert.equal(row.type,'Type not provided');
});
test('optional explicit source staffing count is not inferred from display suggestions',async()=>{
 const read=createFirestoreSnapshot({fetchImpl:async()=>payload([doc('slots',{numInstructors:{integerValue:'3'}}),doc('unknown')])});
 const [known,unknown]=(await read()).rows;
 assert.equal(known.requiredInstructors,3);assert.equal(known.suggestions.length,1);assert.equal(unknown.requiredInstructors,null);
});

test('instructor source groups prefer full raw names, accept arrays, and preserve explicit staffing independently',async()=>{
 const read=createFirestoreSnapshot({fetchImpl:async()=>payload([
  doc('multi',{primaryInstructor:f('Avery Lindqvist, Nola Šimek, Kai Ortiz'),primaryInstructorDisplay:f('Lindqvist, Šimek, Ortiz'),
   secondaryInstructor:{arrayValue:{values:[f('Other Instructor'),f(''),f('Jo de Solis')]}},
   secondaryInstructorDisplay:f('Instructor, de Solis'),finalizedInstructors:f('Lindqvist, Avery'),numInstructors:{integerValue:'3'}}),
  doc('fallback',{primaryInstructor:f(''),primaryInstructorDisplay:{arrayValue:{values:[f('Lindqvist'),f('Šimek')]}}})
 ])});
 const [multi,fallback]=(await read()).rows;
 assert.equal(multi.requiredInstructors,3);
 assert.deepEqual(multi.suggestions,['Avery Lindqvist, Nola Šimek, Kai Ortiz','Other Instructor','Jo de Solis','Lindqvist, Avery']);
 assert.deepEqual(multi.suggestionGroups,[
  {role:'primary',labels:['Avery Lindqvist, Nola Šimek, Kai Ortiz'],displayOnly:false},
  {role:'secondary',labels:['Other Instructor','Jo de Solis'],displayOnly:false},
  {role:'finalized',labels:['Lindqvist, Avery'],displayOnly:false}
 ]);
 assert.equal(fallback.requiredInstructors,null);
 assert.deepEqual(fallback.suggestionGroups,[{role:'primary',labels:['Lindqvist','Šimek'],displayOnly:true}]);
});

test('new assignments never reuse a hot, pending or incomplete read; ordinary views still share the cache',async()=>{
 let now=0,calls=0,release;
 const read=createFirestoreSnapshot({clock:()=>now,fetchImpl:async(url,options)=>{
  assert.equal(options.method,'GET');calls++;
  if(calls===1)return payload([doc('first')]);
  if(calls===2)return new Promise(resolve=>{release=()=>resolve(payload([doc('background')]))});
  if(calls===3)return payload([doc('short')],'more');
  if(calls===4)return new Response('',{status:503});
  return payload([doc('fresh')]);
 }});
 const first=await read(false);
 now=14999;
 assert.equal(await read(true),first);
 await assert.rejects(read('assign'),{code:'DVM_SOURCE_THROTTLED',retryAfterMs:1});
 assert.equal(calls,1);
 now=15000;
 const refresh=read(true);
 await assert.rejects(read('assign'),{code:'DVM_SOURCE_THROTTLED'});
 await assert.rejects(read('publish'),{code:'DVM_SOURCE_THROTTLED'});
 release();const background=await refresh;
 assert.equal(background.rows[0].id,'background');assert.equal(calls,2);
 now=30000;
 await assert.rejects(read('assign'),/source unavailable/i);
 assert.equal(await read(false),background);
 await assert.rejects(read('assign'),{code:'DVM_SOURCE_THROTTLED'});
 now=45000;assert.equal((await read('assign')).rows[0].id,'fresh');assert.equal(calls,5);
});
