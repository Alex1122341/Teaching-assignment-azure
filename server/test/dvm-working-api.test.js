'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createDvmWorkingRoute,PATH}=require('../src/teaching-assignment/dvm-working-api');
const request=(token,method='GET',query='?capability=1',support=false,body)=>new Request('https://paws.test'+PATH+query,{method,headers:{...(token?{authorization:'Bearer '+token}:{}),...(support?{'x-paws-support-context':'impersonation'}:{})},...(body?{body:JSON.stringify(body)}:{})});
test('working endpoint independently confirms exact direct Owner and fails closed when disabled',async()=>{
 let calls=0;
 const opts={verify:async token=>({uid:token}),findUser:async()=>({baseRole:'adfa_general',active:true}),ownerUid:'owner',enabled:true,workflow:{get:async()=>{calls++;return{};},command:async()=>{calls++;return{};}}};
 const route=createDvmWorkingRoute(opts);
 for(const [req,expected] of [[request('', 'GET'),401],[request('general'),403],[request('owner','GET','?capability=1',true),403],[request('owner','POST','',true,{}),403]])assert.equal((await route(req)).status,expected);
 assert.equal((await createDvmWorkingRoute({...opts,enabled:false})(request('owner'))).status,404);
 assert.equal((await createDvmWorkingRoute({...opts,findUser:async()=>({baseRole:'owner',active:false})})(request('owner'))).status,403);
 assert.equal(calls,0);
 const capability=await route(request('owner'));assert.deepEqual(capability.jsonBody,{enabled:true});assert.match(capability.headers['Cache-Control'],/no-store/);
 assert.equal((await route(request('owner','GET','?academicYear=2026-27'))).status,200);
 assert.equal((await route(request('owner','POST','',false,{commandId:'command'}))).status,200);
 assert.equal(calls,2);
});

test('retirement rejection is actionable without retrying an unknown commit',async()=>{
 const route=createDvmWorkingRoute({verify:async()=>({uid:'owner'}),ownerUid:'owner',enabled:true,
  findUser:async()=>({baseRole:'owner',active:true}),
  workflow:{command:async()=>{throw Object.assign(Error('private SQL detail'),{number:58608});}}});
 const result=await route(request('owner','POST','',false,{action:'switch'}));
 assert.equal(result.status,409);assert.match(result.jsonBody.error.message,/swap history/i);
 assert.doesNotMatch(JSON.stringify(result),/private SQL/);
});

test('the Working route reports the bounded remaining cooldown for an explicit retry',async()=>{
 const route=createDvmWorkingRoute({verify:async()=>({uid:'owner'}),ownerUid:'owner',enabled:true,
  findUser:async()=>({baseRole:'owner',active:true}),
  workflow:{command:async()=>{throw Object.assign(Error('internal failure detail'),{code:'DVM_SOURCE_THROTTLED',retryAfterMs:3001});}}});
 const result=await route(request('owner','POST','',false,{action:'assignBatch'}));
 assert.equal(result.status,429);
 assert.equal(result.headers['Retry-After'],'4');
 assert.equal(result.jsonBody.error.details.retryAfterSeconds,4);
 assert.match(result.jsonBody.error.message,/4 seconds/);
 assert.equal(result.headers['Cache-Control'],'private, no-store');
 assert.doesNotMatch(JSON.stringify(result),/internal failure detail/);
});

test('preparation uses the existing planner permission, never enables impersonation or unrelated roles',async()=>{
 const seen=[];
 const options={verify:async uid=>({uid}),ownerUid:'owner',enabled:true,allowPlanning:true,
   findUser:async uid=>({baseRole:uid==='faculty'?'faculty':'adfa_general',active:true}),
   workflow:{command:async(uid,body)=>{seen.push([uid,body.action]);return {status:'blocked_mapping'};}}};
 const route=createDvmWorkingRoute(options),body={action:'prepare'};
 for(const [uid,support,status] of [['owner',false,200],['planner',false,200],['faculty',false,403],['owner',true,403],['planner',true,403]])
   assert.equal((await route(request(uid,'POST','',support,body))).status,status);
 assert.equal((await createDvmWorkingRoute({...options,allowPlanning:false})(request('planner','POST','',false,body))).status,403);
 assert.deepEqual(seen,[['owner','prepare'],['planner','prepare']]);
});

test('staffing preview has the existing direct-planner gates and no support context',async()=>{
 const seen=[];
 const options={verify:async token=>({uid:token}),ownerUid:'owner',enabled:true,
   findUser:async uid=>({active:true,baseRole:uid==='faculty'?'faculty':'adfa_general'}),
   workflow:{command:async uid=>{seen.push(uid);return {rows:[]};}}};
 for(const [uid,allowPlanning,support,status] of [['owner',false,false,200],['general',false,false,403],
    ['general',true,false,200],['faculty',true,false,403],['owner',true,true,403],['',true,false,401]]){
   const res=await createDvmWorkingRoute({...options,allowPlanning})(request(uid,'POST','',support,{action:'previewDraft'}));
   assert.equal(res.status,status);
 }
 assert.deepEqual(seen,['owner','general']);
});
