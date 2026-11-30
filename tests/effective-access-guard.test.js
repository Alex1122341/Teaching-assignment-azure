'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
let createEffectiveAccessGuard;
try{({createEffectiveAccessGuard}=require('../frontend/scripts/effective-access-guard'));}catch(error){if(error.code!=='MODULE_NOT_FOUND')throw error;}
const access=(patch={})=>({allowed:true,status:'ready',role:'faculty',facultyId:'faculty-a',version:'0000000000000001',...patch});
test('teaching authority epoch and current academic year invalidate a page with unchanged base access',()=>{
 for(const patch of [{scopeVersion:'b'.repeat(64)},{academicYear:'2027-28'},{scopeVersion:null}]){
  const h=fixture(),initial=access({scopeVersion:'a'.repeat(64),academicYear:'2026-27'});
  h.guard.observe(initial);const pending=h.guard.capture();h.guard.observe({...initial,...patch});
  assert.equal(h.guard.current(pending),false);assert.deepEqual(h.changes,['changed']);
 }
 const malformed=fixture();malformed.guard.observe(access({scopeVersion:'untrusted'}));assert.deepEqual(malformed.changes,['unverified']);
});
function fixture(load=async()=>access()){
 assert.equal(typeof createEffectiveAccessGuard,'function');const changes=[];
 return {changes,guard:createEffectiveAccessGuard({load,onChange:reason=>changes.push(reason)})};
}
test('SQL scope or version changes invalidate pending private results without a token refresh',()=>{
 for(const patch of [{role:'hicc'},{facultyId:'faculty-b'},{version:'0000000000000002'},{allowed:false,status:'inactive'},{allowed:false,status:'password_required'}]){
  const h=fixture();h.guard.observe(access());const token=h.guard.capture();assert.equal(h.guard.current(token),true);
  h.guard.observe(access(patch));assert.equal(h.guard.current(token),false);assert.equal(h.changes.length,1);h.guard.observe(access(patch));assert.equal(h.changes.length,1);
 }
 const unchanged=fixture();unchanged.guard.observe(access());const generation=unchanged.guard.capture();unchanged.guard.observe(access({displayName:'Updated display'}));assert.equal(unchanged.guard.current(generation),true);assert.equal(unchanged.changes.length,0);
});
test('revoked or unverifiable access clears private state, while ordinary business denial does not sign out',async()=>{
 const h=fixture();h.guard.observe(access());h.guard.reject({status:403,code:'AFC_SCOPE_DENIED'});assert.equal(h.changes.length,0);
 h.guard.reject({status:403,code:'PROFILE_REQUIRED'});assert.equal(h.changes.length,1);
 const missing=fixture();missing.guard.observe(access({version:null}));assert.equal(missing.guard.current(missing.guard.capture()),false);
 const failed=fixture(async()=>{throw Error('Service unavailable');});failed.guard.observe(access());await failed.guard.check();assert.equal(failed.changes[0],'unverified');
});

test('an ordinary current-profile response detects changed scope before the next polling interval',()=>{
 const h=fixture();h.guard.observe(access());assert.equal(typeof h.guard.observeProfile,'function');h.guard.observeProfile({active:true,role:'hicc',facultyId:'faculty-a'});assert.equal(h.changes.length,1);
 const race=fixture();race.guard.observeProfile({active:true,role:'faculty',facultyId:'faculty-a'});race.guard.observe(access({facultyId:'faculty-b'}));assert.equal(race.changes.length,1);
});
test('focus and polling checks share one pending authoritative read and teardown stops listeners',async()=>{
 let done,reads=0;const h=fixture(()=>{reads++;return new Promise(resolve=>done=resolve);});h.guard.observe(access());
 const events=new Map(),timers=new Map();let serial=0;
 const surface={addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:(name,fn)=>{if(events.get(name)===fn)events.delete(name);},setInterval:fn=>{timers.set(++serial,fn);return serial;},clearInterval:id=>timers.delete(id)};
 const stop=h.guard.start(surface,()=>true);events.get('focus')();[...timers.values()][0]();await Promise.resolve();assert.equal(reads,1);done(access({version:'0000000000000002'}));await h.guard.check();assert.equal(h.changes.length,1);stop();assert.equal(events.size,0);assert.equal(timers.size,0);
});

test('initial transport failure preserves existing sign-in recovery when no private scope was verified',async()=>{
 const h=fixture(async()=>{throw Object.assign(Error('Temporary API outage'),{code:'SERVICE_UNAVAILABLE',status:503});});
 await assert.rejects(h.guard.check(),error=>error.code==='SERVICE_UNAVAILABLE');assert.equal(h.changes.length,0);assert.equal(h.guard.current(h.guard.capture()),true);
});

test('all API entry pages load the SQL revocation guard and shared helper starts it without a legacy privilege listener',()=>{
 const fs=require('node:fs'),vm=require('node:vm');
 for(const name of ['index','faculty-admin','teaching-assignments']){
  const html=fs.readFileSync('frontend/pages/'+name+'.html','utf8');assert.ok(html.includes('src="effective-access-guard.js"'),name);
 }
 let starts=0,legacy=0;const auth={},db={enablePersistence:()=>Promise.resolve(),doc:()=>{legacy++;throw Error('Legacy listener');}};
 const window={UCVM_EFFECTIVE_ACCESS:{guard:{},start:value=>{assert.equal(value,auth);starts++;}}};
 const context={window,document:{getElementById:()=>null},firebase:{apps:[{}],firestore:()=>db,auth:()=>auth},console};
 vm.runInNewContext(fs.readFileSync('frontend/scripts/faculty-access.js','utf8'),context);
 window.UCVM.init();const stop=window.UCVM.watch({uid:'person'},{});assert.equal(typeof stop,'function');assert.equal(starts,1);assert.equal(legacy,0);
});

function browserGuard({notification='before',fail=false}={}){
 const fs=require('node:fs'),vm=require('node:vm');
 const messages=[],navigations=[],events=[];
 const element=()=>({setAttribute(){},append(...children){this.children=children;},focus(){}});
 let notify;
 const auth={currentUser:{uid:'synthetic-user'},onAuthStateChanged(fn){notify=fn;},async signOut(){
  if(fail)throw Error('Sign out unavailable');
  this.currentUser=null;
  if(notification==='before')notify(null);
 }};
 const window={
  document:{createElement:element,body:{replaceChildren(panel){messages.push(panel.children[0].textContent);}}},
  CustomEvent:class{constructor(type,options){this.detail=options.detail;}},
  dispatchEvent(event){events.push(event.detail.reason);},location:{replace:page=>navigations.push(page)},
  addEventListener(){},setInterval(){},UCVM_PAWS_DATA:{effectiveAccess:async()=>access()}
 };
 vm.runInNewContext(fs.readFileSync('frontend/scripts/effective-access-guard.js','utf8'),{window});
 const {guard}=window.UCVM_EFFECTIVE_ACCESS.start(auth);
 notify(auth.currentUser);
 return {auth,guard,events,messages,navigations,notify,signOut:()=>window.UCVM_EFFECTIVE_ACCESS.signOut()};
}

test('a deliberate Calendar sign-out retires pending access and returns to public login for either observer order',async()=>{
 for(const notification of ['before','after']){
  const h=browserGuard({notification});const generation=h.guard.capture();
  await h.signOut();
  if(notification==='after')h.notify(null);
  assert.equal(h.auth.currentUser,null);
  assert.equal(h.guard.current(generation),false);
  assert.deepEqual(h.messages,[]);
  assert.deepEqual(h.events,['signed_out']);
  assert.deepEqual(h.navigations,['index.html']);
 }
});

test('a failed sign-out keeps the session and an unexpected auth loss still shows revocation',async()=>{
 const h=browserGuard({fail:true});
 const generation=h.guard.capture();
 await assert.rejects(h.signOut,/Sign out unavailable/);
 assert.equal(h.guard.current(generation),true);
 assert.deepEqual(h.navigations,[]);
 h.auth.currentUser=null;h.notify(null);
 assert.equal(h.guard.current(generation),false);
 assert.deepEqual(h.events,['changed']);
 assert.deepEqual(h.messages,['Your access has changed']);
});
