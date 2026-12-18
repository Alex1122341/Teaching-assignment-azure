'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {PATH,createTags}=require('../src/runtime/visc-tags');
const id='11111111-1111-4111-8111-111111111111';
const input={facultyId:id,tag:'synthetic',active:true,version:null};
function fixture(overrides={}){
 const calls=[];
 const route=createTags({enabled:true,verify:async t=>t==='signed'?{uid:'real'}:null,
  findUser:async()=>({active:true,baseRole:'faculty',facultyId:id}),
  db:{query:async(sql,args)=>{
   calls.push(args);
   if(args.tag==='foreign')throw Object.assign(Error(),{number:51001});
   if(args.version)throw Object.assign(Error(),{number:51003});
   return [{tag:'synthetic',label:'Synthetic',facultyId:id,firstName:'A',lastName:'Sample',email:'private'}];
  }},...overrides});
 return {calls,send:(body,headers={})=>route({method:body?'POST':'GET',body,
   url:'https://example.invalid'+PATH+'?academicYear=2026-27',headers:new Headers({authorization:'Bearer signed',...headers})})};
}
test('directory limits fields and uses verified identity',async()=>{
 const {send,calls}=fixture();const r=await send();
 assert.equal(r.status,200);assert.equal(r.jsonBody.rows[0].name,'Sample, A');
 assert.ok(!JSON.stringify(r.jsonBody).includes('private'));assert.equal(calls[0].uid,'real');
 assert.equal((await send(input)).status,200);
});
test('no impersonation, forged actor, invalid version or unauthorized tag',async()=>{
 const {send,calls}=fixture();
 assert.equal((await send(input,{'x-paws-support-context':'active'})).status,403);
 assert.equal((await send({...input,uid:'other'})).status,400);
 assert.equal((await send({...input,active:false})).status,400);
 assert.equal((await send(input,{authorization:''})).status,401);
 assert.equal(calls.length,0);
 assert.equal((await send({...input,tag:'foreign'})).status,403);
 assert.equal((await send({...input,active:false,version:'0123456789abcdef'})).status,409);
});
test('disabled or inactive profiles cannot read or change tags',async()=>{
 for(const [opts,expected] of [[{enabled:false},404],[{findUser:async()=>({active:false})},403]]){
  const {send,calls}=fixture(opts);assert.equal((await send()).status,expected);
  assert.equal((await send(input)).status,expected);assert.equal(calls.length,0);
 }
});
