'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const source=require('../test-support/source-function');
const {createPawsDataClient}=require('../frontend/scripts/paws-data-client');
const {createEffectiveAccessGuard}=require('../frontend/scripts/effective-access-guard');
const tick=()=>new Promise(resolve=>setImmediate(resolve));

function fixture({role='owner',ready=true}={}){
  const events=[],pending=[];
  let blocked=false,client;
  const guard=createEffectiveAccessGuard({load:()=>client.effectiveAccess(),onChange:()=>{blocked=true;}});
  client=createPawsDataClient({accessGuard:guard,tokenProvider:async()=>'fixture',fetchImpl:url=>new Promise(resolve=>{
    const path=new URL(url).pathname.split('/').pop();
    events.push(path);
    pending.push({path,url,finish(body,status=200){resolve({ok:status===200,status,json:async()=>body});}});
  })});
  const noop=()=>{};
  const context={text:{},authSettings:{},user:{uid:'fixture'},UCVM:{ready:async()=>ready},
    window:{UCVM_PAWS_DATA:client,PAWS_FACULTY_NAME:{format:()=>''},dispatchEvent:noop},
    bootstrapStillCurrent:()=>!blocked,getRoleProfile:async()=>({role,active:true}),
    roleIsOtherOffice:p=>p.role==='other_office',roleIsFaculty:p=>p.role==='faculty',
    canEditExistingSqlSession:()=>role==='owner',sessionCache:new Map(),sessionRangeLoads:new Map(),sessionDateLoads:new Map(),
    allSessionsLoadGeneration:0,sessionUnsubscribe:null,visibleSessionRange:()=>({start:'2026-09-07',end:'2026-09-11'}),
    ymd:()=> '2026-09-12',addDays:noop,parseYmd:noop,cachedSessionsForRange:()=>null,mapPawsSessionRow:r=>r,
    activityTypeFilter:{setSessionTypes:noop},Event,cacheSessionRange:()=>events.push('cache'),
    markLoginStage:s=>events.push(s),publishPageData:()=>events.push('publish'),
    setAppLocked:locked=>events.push(locked?'lock':'unlock'),scheduleAllSessionsPrefetch:(_,after)=>after.then(()=>events.push('prefetch')),
    console:{warn:noop,error:noop}};
  for(const name of ('setLoginProgress failLoginPerformance settleInteractiveLogin invalidateAllSessions resetWorkingCalendar '+
    'resetCalendarActivityFilterForUser resetSessionSelection setViewButtons updateAuthUI unsubscribeFacultyDirectory render '+
    'prefetchDashboardShell setAccessRecovery updateScheduleSourceUI closeModal toast scheduleOptionalFacultyEnrichment populateCourseFilter').split(' '))context[name]=noop;
  context.updateAuthUI=()=>events.push('controls');
  context.render=()=>events.push('paint');
  const code=['bootstrapForUser','subscribeSessions','sessionRequestRange','fetchPawsSessions'].map(n=>source('timetable.js',n)).join('\n');
  const done=vm.runInNewContext(code+'\nbootstrapForUser(user,{})',context);
  async function finish(path,body,status){
    const item=pending.find(r=>r.path===path);assert.ok(item,path+' must be pending');
    pending.splice(pending.indexOf(item),1);item.finish(body,status);await tick();
  }
  const check=()=>finish('self',{access:{allowed:true,status:'ready',role,version:'0000000000000001'}});
  return {events,pending,client,done,finish,check,context,guard};
}

test('editor reads overlap behind one access check; early rows stay private until capabilities settle',async()=>{
  const h=fixture();await tick();await h.check();
  assert.deepEqual(h.pending.map(p=>p.path).sort(),['sessions','write-capabilities']);
  assert.equal(new URL(h.pending.find(p=>p.path==='sessions').url).search,'?start=2026-09-07&end=2026-09-12');
  await h.finish('sessions',{sessions:[{id:'s'}]});
  assert.equal(h.client.sessionEditEnabled(),false);
  assert(!h.events.some(e=>['cache','publish','controls','paint','unlock'].includes(e)));
  await h.finish('write-capabilities',{writeCapabilities:{sessionEdit:true}});await h.done;
  assert.equal(h.client.sessionEditEnabled(),true);
  assert.deepEqual(h.events.filter(e=>['unlock','cache','T7','prefetch'].includes(e)),['unlock','T7','cache','prefetch']);
  assert.equal(h.pending.length,0);
});
test('capability outage leaves the schedule readable, with editing disabled',async()=>{
  const h=fixture();await tick();await h.check();await h.finish('write-capabilities',{},503);
  assert(h.events.includes('unlock'));assert.equal(h.client.sessionEditEnabled(),false);
  await h.finish('sessions',{sessions:[]});assert(h.events.includes('cache'));
});
test('access revoked during bootstrap discards early data and never unlocks',async()=>{
  const h=fixture();await tick();await h.check();await h.finish('sessions',{sessions:[{id:'s'}]});
  h.guard.invalidate('changed');await h.finish('write-capabilities',{writeCapabilities:{sessionEdit:true}});await h.done;
  assert.equal(h.client.sessionEditEnabled(),false);
  assert(!h.events.some(e=>['cache','publish','controls','paint','unlock','prefetch'].includes(e)));
});
test('no reads before readiness, and non-editors never request write capabilities',async()=>{
  const denied=fixture({ready:false});await denied.done;assert.equal(denied.pending.length,0);
  for(const role of ['faculty','other_office','adc','lab']){
    const h=fixture({role});await tick();await h.check();
    assert.deepEqual(h.pending.map(p=>p.path),['sessions']);await h.finish('sessions',{sessions:[]});
    assert(h.events.includes('unlock'));
  }
});
test('early read failure is handled only after capability loading; no failed data is cached',async()=>{
  const h=fixture();await tick();await h.check();
  await h.finish('sessions',{},503);assert(!h.events.includes('unlock'));
  await h.finish('write-capabilities',{writeCapabilities:{sessionEdit:false}});
  assert.equal(h.context.scheduleSource,'vetmed-ops-error');assert(!h.events.includes('cache'));
});
test('an invalidated initial generation is refetched rather than cached',async()=>{
  const h=fixture();await tick();await h.check();
  await h.finish('sessions',{sessions:[{id:'stale'}]});
  h.context.allSessionsLoadGeneration++;
  await h.finish('write-capabilities',{writeCapabilities:{}});
  assert(!h.events.includes('cache'));await h.check();
  await h.finish('sessions',{sessions:[{id:'fresh'}]});
  assert.equal(h.context.sessions[0].id,'fresh');
});
test('a rejected access check issues neither protected request',async()=>{
  const h=fixture();await tick();await h.finish('self',{access:{allowed:false,status:'inactive'}});await h.done;
  assert.equal(h.pending.length,0);
  assert(!h.events.some(e=>['sessions','write-capabilities','cache','publish','unlock'].includes(e)));
});
test('a replacement bootstrap for the same UID cannot inherit pending rows',async()=>{
  const h=fixture();await tick();await h.check();
  h.context.currentUser={...h.context.currentUser};
  await h.finish('sessions',{sessions:[{id:'stale'}]});
  await h.finish('write-capabilities',{writeCapabilities:{}});await h.done;
  assert(!h.events.some(e=>['cache','publish','controls','paint','unlock','prefetch'].includes(e)));
});
test('sign-out with both reads in flight cannot repaint controls or publish a stale row',async()=>{
  const h=fixture();await tick();await h.check();
  h.context.currentUser=null;h.guard.invalidate('signed_out');
  await h.finish('write-capabilities',{writeCapabilities:{sessionEdit:true}});
  await h.finish('sessions',{sessions:[{id:'stale'}]});await h.done;
  assert.equal(h.client.sessionEditEnabled(),false);
  assert(!h.events.some(e=>['cache','publish','controls','paint','unlock','prefetch'].includes(e)));
});
