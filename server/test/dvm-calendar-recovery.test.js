'use strict';
// Lab/DVM first-load recovery: the route separates access eligibility from the source read.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createDvmCalendar,createFirestoreSnapshot,PATH}=require('../src/calendar/dvm-calendar-api');
const doc=id=>({name:'projects/timetable-23438/databases/(default)/documents/sessions/'+id,updateTime:'2026-12-18T19:00:00.123456Z',
 fields:Object.fromEntries(Object.entries({academicCycle:'2026-2027',date:'2027-01-04',course:'VTMD 306',type:'LAB',topic:'Synthetic',startTime:'9:00',endTime:'10:00'}).map(([k,v])=>[k,{stringValue:v}]))});
const req=(token='owner',extra={},query='')=>new Request('https://paws.example'+PATH+query,{headers:{...(token?{authorization:'Bearer '+token}:{}),...extra}});
const identity={verify:async token=>({uid:token}),findUser:async uid=>({baseRole:uid,active:true,mustChangePassword:false})};

test('a source failure after the direct-Owner check is 503 with server-confirmed eligibility',async()=>{
 const handler=createDvmCalendar({...identity,enabled:true,ownerUid:'owner',read:async()=>{throw Error('source down');}});
 const reply=await handler(req());
 assert.equal(reply.status,503);assert.equal(reply.jsonBody.error.code,'DVM_CALENDAR_UNAVAILABLE');assert.deepEqual(reply.jsonBody.error.details,{eligible:true});
 assert.match(reply.headers['Cache-Control'],/no-store/);
});
test('refusals never carry eligibility: non-owner, wrong role, support context, disabled feature, unauthenticated',async()=>{
 let reads=0;const read=async()=>{reads++;throw Error('must not read');};
 const handler=createDvmCalendar({...identity,enabled:true,ownerUid:'owner',read});
 const otherOwnerRole=createDvmCalendar({verify:async()=>({uid:'owner'}),findUser:async()=>({baseRole:'faculty',active:true,mustChangePassword:false}),enabled:true,ownerUid:'owner',read});
 for(const [reply,status] of [[await handler(req('adfa_general')),403],[await otherOwnerRole(req()),403],[await handler(req('owner',{'x-paws-support-context':'ctx'})),403],
  [await createDvmCalendar({...identity,enabled:false,ownerUid:'owner',read})(req()),404],[await handler(req('')),401]]){
  assert.equal(reply.status,status);assert.equal(reply.jsonBody.error.details,undefined,'no eligibility on a refusal');
 }
 assert.equal(reads,0,'the source is never read for a refused request');
});
test('an access check that cannot complete is not eligibility (and is not reported as a source outage)',async()=>{
 const handler=createDvmCalendar({verify:async()=>({uid:'owner'}),findUser:async()=>{throw Error('SQL unavailable');},enabled:true,ownerUid:'owner',read:async()=>{throw Error('must not read');}});
 const reply=await handler(req());
 assert.equal(reply.status,503);assert.equal(reply.jsonBody.error.code,'DVM_ACCESS_UNVERIFIED');assert.equal(reply.jsonBody.error.details,undefined);
});
test('a retry inside the 15 s window after a failed read is 429 with Retry-After, then recovers',async()=>{
 let now=Date.parse('2026-12-22T20:00:00Z'),available=false;
 const read=createFirestoreSnapshot({clock:()=>now,fetchImpl:async()=>available?new Response(JSON.stringify({documents:[doc('one')]})):new Response('',{status:503})});
 const handler=createDvmCalendar({...identity,enabled:true,ownerUid:'owner',read});
 assert.equal((await handler(req())).status,503);
 available=true;now+=4_000;
 const throttled=await handler(req('owner',{},'?refresh=1'));
 assert.equal(throttled.status,429);assert.equal(throttled.jsonBody.error.code,'DVM_CALENDAR_THROTTLED');
 assert.deepEqual(throttled.jsonBody.error.details,{eligible:true,retryAfterSeconds:11});assert.equal(throttled.headers['Retry-After'],'11');
 now+=11_000;
 const recovered=await handler(req('owner',{},'?refresh=1'));
 assert.equal(recovered.status,200);assert.equal(recovered.jsonBody.rows.length,1);
});
