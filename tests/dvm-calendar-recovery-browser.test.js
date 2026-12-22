'use strict';
// Lab/DVM Calendar first-load recovery (scenario 1f of the PR #219 acceptance suite), desktop and mobile.
//
// Real PAWS page in Chromium; every request intercepted. /api/v1/me and /api/v1/sessions come from the
// real data API, /api/v1/dvm-calendar from the real createDvmCalendar route reading a synthetic Firestore
// page sequence through createFirestoreSnapshot. Synthetic fixtures only; nothing leaves the machine.
// These are frontend and route-module tests; they do not prove SQL transactions or real permissions.
//
// Run: PAWS_UI_PLAYWRIGHT_MODULE=<playwright> [PAWS_UI_BROWSER_PATH=<chromium>] \
//      node --test --test-concurrency=1 tests/dvm-calendar-recovery-browser.test.js
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createDataApi}=require('../server/src/data/data-api');
const {createDvmCalendar,createFirestoreSnapshot}=require('../server/src/calendar/dvm-calendar-api');
const modulePath=process.env.PAWS_UI_PLAYWRIGHT_MODULE,frontend=path.join(__dirname,'../frontend');
const FIXTURE=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/dvm-calendar/synthetic-schedule.json'),'utf8'));
const TOKEN='synthetic-only-token',OWNER='dvm-synthetic-owner';
const DEVICES=[{name:'desktop',options:{viewport:{width:1440,height:1000}}},{name:'mobile',options:{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}}];
const PROFILES={
 [OWNER]:{firebaseUid:OWNER,email:'owner@example.test',displayName:'Owner, Synthetic',baseRole:'owner',facultyId:null,active:true,mustChangePassword:false,version:'0000000000000001'},
 'dvm-synthetic-adfa':{firebaseUid:'dvm-synthetic-adfa',email:'adfa@example.test',displayName:'General, Synthetic',baseRole:'adfa_general',facultyId:null,active:true,mustChangePassword:false,version:'0000000000000001'},
 'dvm-synthetic-faculty':{firebaseUid:'dvm-synthetic-faculty',email:'faculty@example.test',displayName:'Lindqvist, Avery',baseRole:'faculty',facultyId:FIXTURE.faculty.avery,active:true,mustChangePassword:false,version:'0000000000000001'},
 'dvm-synthetic-developer':{firebaseUid:'dvm-synthetic-developer',email:'dev@example.test',displayName:'Developer, Synthetic',baseRole:'developer',facultyId:null,active:true,mustChangePassword:false,version:'0000000000000001'}
};
// /api/v1/me reports the mapped role (owner -> adfa_general); /api/v1/access/self must agree.
const EFFECTIVE_ROLE={owner:'adfa_general',administrator:'adfa_regular',admin:'adfa_regular'};
const firestoreDocument=doc=>({name:`projects/timetable-23438/databases/(default)/documents/sessions/${doc.id}`,updateTime:doc.updateTime,
 fields:Object.fromEntries(Object.entries(doc.fields).map(([key,value])=>[key,{stringValue:value}]))});

// A synthetic Firestore source. mode: 'ok' (one complete page), 'fail' (network error),
// 'partial' (first page fine, the continuation page fails), 'two-pages' (complete over two pages).
function syntheticSource(){
 const state={mode:'ok',documents:FIXTURE.dvmDocuments.map(firestoreDocument),urls:[],methods:[]};
 const fetchImpl=async(url,options={})=>{
  state.urls.push(String(url));state.methods.push(options.method||'GET');
  const page=new URL(String(url)).searchParams.get('pageToken');
  const json=body=>({ok:true,json:async()=>body});
  if(state.mode==='fail')throw Error('synthetic source offline');
  if(state.mode==='partial'||state.mode==='two-pages'){
   if(!page)return json({documents:state.documents.slice(0,2),nextPageToken:'synthetic-page-2'});
   if(state.mode==='partial')return {ok:false,json:async()=>({})};
   return json({documents:state.documents.slice(2)});
  }
  return json({documents:state.documents});
 };
 return {state,fetchImpl};
}
const sdk=uid=>`(()=>{if(window.firebase)return;const user={uid:'${uid}',email:'synthetic@ucalgary.ca',getIdToken:async()=> '${TOKEN}'};const listeners=new Set();const auth={currentUser:user,setPersistence:async()=>{},onAuthStateChanged(cb){listeners.add(cb);queueMicrotask(()=>cb(auth.currentUser));return()=>listeners.delete(cb);},async signOut(){this.currentUser=null;for(const cb of listeners)cb(null);}};const db={enablePersistence:async()=>{},collection(){return {doc(){return {onSnapshot(_next,error){queueMicrotask(()=>error?.({code:'permission-denied'}));return()=>{};}};}};}};const authFn=Object.assign(()=>auth,{Auth:{Persistence:{LOCAL:'local'}}});window.firebase={apps:[{}],auth:authFn,firestore:()=>db,initializeApp(){}};})();`;

async function openPaws(browser,device,uid,{support=null,routeEnabled=true,sourceMode='ok',advanceServer=true,installClock=false,accessCheckFails=false}={}){
 const context=await browser.newContext(device.options),page=await context.newPage();
 const errors=[],requests=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('request',request=>requests.push({method:request.method(),url:request.url(),body:request.postData()}));
 // installClock lets a test move browser time forward (throttle countdown); otherwise time is fixed.
 if(installClock)await page.clock.install({time:new Date(FIXTURE.clock)});else await page.clock.setFixedTime(new Date(FIXTURE.clock));
 if(support)await page.addInitScript(value=>sessionStorage.setItem('paws-support-context-v1',JSON.stringify(value)),{id:'synthetic-support-context',actorUid:uid});
 const verifyToken=async token=>{if(token!==TOKEN)throw Error('invalid');return {uid};};
 // In support mode the API answers as the target account (as the real support service does).
 const effective=support||uid;
 const data=createDataApi({verifyToken:async token=>({uid:(await verifyToken(token)).uid===uid?effective:uid}),findUser:async who=>PROFILES[who],
  listSessions:async()=>FIXTURE.pawsSessions.map(({assignees,...row})=>row),listTeachingResponsibilities:async()=>[],clock:()=>Date.parse(FIXTURE.clock)});
 const source=syntheticSource();source.state.mode=sourceMode;
 let serverNow=Date.parse(FIXTURE.clock);
 const dvm=createDvmCalendar({verify:verifyToken,findUser:async who=>{if(accessCheckFails)throw Error('synthetic SQL unavailable');return PROFILES[who];},enabled:routeEnabled,ownerUid:OWNER,
  read:createFirestoreSnapshot({fetchImpl:source.fetchImpl,clock:()=>serverNow})});
 const calls={dvm:[]};
 await page.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url());
  const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,PUT,OPTIONS'};
  if(url.pathname.startsWith('/api/')){
   if(request.method()==='OPTIONS')return route.fulfill({status:204,headers});
   const auth=String(request.headers().authorization||'').replace(/^Bearer /,'');
   let result;
   if(url.pathname==='/api/v1/dvm-calendar'){
    // Each source read happens "later" so the route's refresh throttle never hides a request.
    if(advanceServer)serverNow+=60_000;
    calls.dvm.push({method:request.method(),query:url.search,support:Boolean(request.headers()['x-paws-support-context'])});
    const reply=await dvm(new Request(url.href,{method:request.method(),headers:request.headers()}));
    return route.fulfill({status:reply.status,headers:{...headers,...reply.headers},contentType:'application/json',body:JSON.stringify(reply.jsonBody)});
   }
   if(url.pathname==='/api/v1/me'){result=await data.currentUser(auth);if(support&&result.status===200)result.body.support={id:'synthetic-support-context',actorName:'Developer, Synthetic',targetName:PROFILES[support].displayName,expiresAtUtc:'2026-12-09T19:30:00Z'};}
   else if(url.pathname==='/api/v1/sessions')result=await data.sessions(auth,{start:url.searchParams.get('start'),end:url.searchParams.get('end')});
   else if(url.pathname==='/api/v1/access/self')result={status:200,body:{access:{authority:'University SQL',allowed:true,status:'ready',role:EFFECTIVE_ROLE[PROFILES[effective].baseRole]||PROFILES[effective].baseRole,facultyId:PROFILES[effective].facultyId,version:'0000000000000001',effectiveRoles:[EFFECTIVE_ROLE[PROFILES[effective].baseRole]||PROFILES[effective].baseRole],responsibilities:[],scopeVersion:null,academicYear:null}}};
   else if(url.pathname==='/api/v1/scheduling-tasks')result={status:200,body:{tasks:[],total:0,nextCursor:null,filters:{faculty:[],courses:[]}}};
   else if(url.pathname==='/api/v1/swaps/queue')result={status:200,body:{requests:[]}};
   else if(url.pathname==='/api/v1/afc-requests')result={status:200,body:{afcRequests:[]}};
   else if(url.pathname==='/api/v1/access/announcements')result={status:200,body:{messages:[]}};
   else result={status:404,body:{error:{code:'NOT_FOUND',message:'Not part of this synthetic fixture.'}}};
   return route.fulfill({status:result.status,headers,contentType:'application/json',body:JSON.stringify(result.body)});
  }
  if(url.hostname==='www.gstatic.com')return route.fulfill({contentType:'text/javascript',body:sdk(uid)});
  if(url.hostname!=='paws-fixture.test')return route.abort();
  const name=url.pathname.split('/').pop()||'index.html',ext=path.extname(name),folder={'.html':'pages','.js':'scripts','.css':'styles','.pdf':'assets'}[ext];
  if(!folder)return route.fulfill({status:404,body:''});
  const file=path.join(frontend,folder,name);if(!fs.existsSync(file))return route.fulfill({status:404,body:''});
  return route.fulfill({path:file,contentType:{'.html':'text/html','.js':'text/javascript','.css':'text/css','.pdf':'application/pdf'}[ext]});
 });
 await page.goto('https://paws-fixture.test/index.html');
 await page.waitForFunction(()=>document.documentElement.hasAttribute('data-paws-presentation'),null,{timeout:15000});
 const closeTasks=page.locator('#workspace-tasks [data-close]');
 if(await closeTasks.isVisible().catch(()=>false))await closeTasks.click();
 const server={advance:ms=>{serverNow+=ms;}};
 return {page,context,errors,requests,calls,source,server};
}
async function launch(t){
 const {chromium}=require(modulePath);
 const browser=await chromium.launch(process.env.PAWS_UI_BROWSER_PATH?{executablePath:process.env.PAWS_UI_BROWSER_PATH,headless:true}:{channel:process.env.PAWS_UI_BROWSER_CHANNEL||'chrome',headless:true});
 t.after(()=>browser.close());return browser;
}
const sourceBar=page=>page.locator('#paws-calendar-source-bar');
const select=page=>page.locator('#paws-calendar-source');
const dvmPanel=page=>page.locator('#paws-dvm-calendar');
const settle=page=>page.waitForTimeout(400);
const shot=async(page,name)=>{if(process.env.PAWS_UI_SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.PAWS_UI_SCREENSHOT_DIR,name+'.png')});};
// The browser never contacts the Lab/DVM source (its Firestore project) and never writes
// anywhere except the PAWS API. PAWS API calls (any /api/ path) are intercepted locally.
function assertNoExternalTraffic(requests){
 const source=requests.filter(r=>/firestore\.googleapis\.com|firebaseio\.com|timetable-23438/i.test(r.url));
 assert.deepEqual(source.map(r=>r.method+' '+r.url),[],'the browser never calls the Lab/DVM source');
 const writes=requests.filter(r=>r.method!=='GET'&&r.method!=='OPTIONS'&&!new URL(r.url).pathname.startsWith('/api/'));
 assert.deepEqual(writes.map(r=>r.method+' '+r.url),[],'no write request leaves PAWS');
}

const note=page=>page.locator('#paws-dvm-source-note');
const noteRetry=page=>note(page).getByRole('button',{name:'Retry'});
const panelRetry=page=>dvmPanel(page).getByRole('button',{name:'Retry'});
const state=page=>dvmPanel(page).locator('[data-dvm-state]').getAttribute('data-dvm-state');

for(const device of DEVICES){
 test(`[${device.name}] 1f. Owner sees the entry after a transient first-read failure and recovers with Retry, without a reload`,{skip:!modulePath},async t=>{
  const {page,errors,calls,source}=await openPaws(await launch(t),device,OWNER,{sourceMode:'fail'});
  await page.evaluate(()=>{window.__noReload='kept';});
  await sourceBar(page).waitFor({state:'visible'});
  assert.equal(await select(page).inputValue(),'paws','Original PAWS Calendar stays the default');
  assert.equal(await page.locator('#cal-card').isVisible(),true);assert.equal(await dvmPanel(page).isVisible(),false);
  await note(page).waitFor({state:'visible'});assert.match(await note(page).innerText(),/temporarily unavailable/);
  const search=page.locator('#search-input');await search.fill('VTMD 410');
  await shot(page,`dvm-recovery-unavailable-${device.name}`);
  source.state.mode='ok';
  await noteRetry(page).click();
  await note(page).waitFor({state:'hidden'});
  assert.equal(await select(page).inputValue(),'paws','recovery does not switch the view');
  assert.equal(await search.inputValue(),'VTMD 410','Original PAWS filters are preserved');
  await select(page).selectOption('dvm');await dvmPanel(page).getByText('Source Suggested Three · Source Suggested Four').waitFor();
  assert.equal(await state(page),'current');
  assert.equal(await page.evaluate(()=>window.__noReload),'kept','recovered without a page reload');
  assert.deepEqual(calls.dvm.map(c=>c.method+c.query),['GET','GET?refresh=1']);
  assert.deepEqual(errors,[]);
 });
 test(`[${device.name}] 1f. Choosing Lab / DVM before it has loaded shows a clear unavailable state with Retry, never an empty table`,{skip:!modulePath},async t=>{
  const {page,errors,source}=await openPaws(await launch(t),device,OWNER,{sourceMode:'partial'});
  await sourceBar(page).waitFor({state:'visible'});
  await select(page).selectOption('dvm');await dvmPanel(page).waitFor({state:'visible'});
  assert.equal(await state(page),'unavailable');assert.match(await dvmPanel(page).innerText(),/temporarily unavailable[^]*Original PAWS Calendar is still available/);
  assert.equal(await dvmPanel(page).locator('table').count(),0);
  assert.equal(await page.locator('#cal-card').isVisible(),false);
  source.state.mode='two-pages';
  await panelRetry(page).click();
  await dvmPanel(page).getByText('VTMD 410').first().waitFor();assert.equal(await dvmPanel(page).locator('tbody tr').count(),4);
  assert.equal(await state(page),'current');
  await select(page).selectOption('paws');assert.equal(await page.locator('#cal-card').isVisible(),true);
  assert.deepEqual(errors,[]);
 });
 test(`[${device.name}] 1f. A throttled retry says when it can run again, then recovers`,{skip:!modulePath},async t=>{
  const {page,errors,source,server}=await openPaws(await launch(t),device,OWNER,{sourceMode:'fail',advanceServer:false,installClock:true});
  await sourceBar(page).waitFor({state:'visible'});await note(page).waitFor({state:'visible'});
  source.state.mode='ok';
  await noteRetry(page).click();
  await note(page).getByText(/Retry is available in 15 seconds/).waitFor();
  assert.equal(await noteRetry(page).isDisabled(),true,'Retry waits for the server window');
  await select(page).selectOption('dvm');assert.equal(await state(page),'throttled');assert.equal(await panelRetry(page).isDisabled(),true);
  await shot(page,`dvm-recovery-throttled-${device.name}`);
  server.advance(16_000);await page.clock.fastForward(16_000);
  await page.waitForFunction(()=>!document.querySelector('#paws-dvm-calendar [data-dvm-retry]')?.disabled);
  await panelRetry(page).click();
  await dvmPanel(page).getByText('VTMD 306').first().waitFor();assert.equal(await state(page),'current');
  assert.deepEqual(errors,[]);
 });
 test(`[${device.name}] A later refresh failure keeps the last complete snapshot and labels it stale`,{skip:!modulePath},async t=>{
  const {page,errors,source}=await openPaws(await launch(t),device,OWNER);
  await sourceBar(page).waitFor({state:'visible'});await select(page).selectOption('dvm');await dvmPanel(page).getByText('VTMD 410').first().waitFor();
  source.state.mode='partial';
  await page.getByRole('button',{name:'Refresh source'}).click();
  await dvmPanel(page).locator('[data-dvm-state="stale"]').waitFor();
  assert.match(await dvmPanel(page).innerText(),/Could not refresh the source[^]*\(stale\)/);
  assert.equal(await dvmPanel(page).locator('tbody tr').count(),4,'nothing removed');
  await shot(page,`dvm-recovery-stale-${device.name}`);
  source.state.mode='ok';await page.getByRole('button',{name:'Refresh source'}).click();
  await dvmPanel(page).locator('[data-dvm-state="current"]').waitFor();
  assert.deepEqual(errors,[]);
 });
 test(`[${device.name}] Access is not broadened: non-owner ADFA General, unverified access, disabled feature and support impersonation stay hidden`,{skip:!modulePath},async t=>{
  const browser=await launch(t);
  for(const [label,uid,options] of [['non-owner ADFA General','dvm-synthetic-adfa',{sourceMode:'fail'}],['access check unavailable',OWNER,{accessCheckFails:true}],
   ['feature disabled',OWNER,{routeEnabled:false}],['support impersonating the Owner','dvm-synthetic-developer',{support:OWNER,sourceMode:'fail'}],
   ['Faculty','dvm-synthetic-faculty',{sourceMode:'fail'}]]){
   const {page,context,errors,calls}=await openPaws(browser,device,uid,options);
   await settle(page);await settle(page);
   assert.equal(await sourceBar(page).isVisible(),false,label);assert.equal(await dvmPanel(page).isVisible(),false,label);
   assert.equal(await note(page).count()?await note(page).isVisible():false,false,label);
   if(label.startsWith('support')||label==='Faculty')assert.equal(calls.dvm.length,0,label+': no request');
   assert.deepEqual(errors,[],label);await context.close();
  }
 });
}

// Script-level checks of the status mapping, using the PAWS markup and styles with a fake data client.
test('status mapping: only server-confirmed 503/429 keep an eligible Owner; 401, 403, 404 and network errors never grant or keep access',{skip:!modulePath},async t=>{
 const browser=await launch(t),page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const html=fs.readFileSync(path.join(frontend,'pages/index.html'),'utf8');
 const controls=html.match(/<div id="paws-calendar-source-bar"[^]*?<\/div>\s*<section id="paws-dvm-calendar"[^]*?<\/section>/)[0];
 // Served from the synthetic origin (not about:blank) so browser storage behaves as on PAWS.
 await page.route('https://paws-fixture.test/status-mapping.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Status mapping</title>'+controls+'<div id="cal-card">Original PAWS row</div>'}));
 await page.goto('https://paws-fixture.test/status-mapping.html');
 await page.addStyleTag({path:path.join(frontend,'styles/workspace.css')});
 await page.evaluate(()=>{
  window.PAWS_SUPPORT={contextId:()=>''};window.queue=[];
  const date=new Date().toLocaleDateString('en-CA',{timeZone:'America/Edmonton'}),y=Number(date.slice(0,4))-(Number(date.slice(5,7))<5?1:0);
  window.snapshot={checkedAt:new Date().toISOString(),rows:[{id:'1',date,academicYear:y+'-'+String(y+1).slice(-2),start:'09:00',end:'10:00',timeValid:true,course:'Synthetic',type:'LAB',topic:'Example',suggestions:['Suggested Demo']}]};
  const fail=(status,details)=>Object.assign(Error('synthetic'),status?{status,code:'HTTP_'+status,...(details?{details}:{})}:{});
  window.next=[];window.UCVM_PAWS_DATA={dvmCalendar:async()=>{const step=window.next.shift();if(step==='ok')return window.snapshot;throw fail(...step);}};
 });
 await page.addScriptTag({path:path.join(frontend,'scripts/dvm-calendar.js')});
 const bar=page.locator('#paws-calendar-source-bar'),panel=page.locator('#paws-dvm-calendar');
 const start=async(steps,user='u1')=>{await page.evaluate(async ([steps,user])=>{window.PAWS_DVM_CALENDAR.sync(null);window.next=steps;await window.PAWS_DVM_CALENDAR.sync({uid:user,role:'adfa_general'});},[steps,user]);};
 for(const [steps,visible,label] of [[[[401]],false,'401'],[[[403]],false,'403'],[[[404]],false,'404 (feature off)'],[[[0]],false,'network error before eligibility'],
  [[[503]],false,'503 without server confirmation'],[[[503,{eligible:true}]],true,'503 confirmed'],[[[429,{eligible:true,retryAfterSeconds:3}]],true,'429 confirmed']]){
  await start(steps,'u-'+label);assert.equal(await bar.isVisible(),visible,label);
 }
 // Eligibility confirmed by a snapshot is withdrawn by a later 403, and the snapshot is cleared.
 await start(['ok'],'u-revoke');await page.locator('#paws-calendar-source').selectOption('dvm');await panel.getByText('Suggested Demo').waitFor();
 await page.evaluate(()=>{window.next=[[403]];});await panel.getByRole('button',{name:'Refresh source'}).click();
 await bar.waitFor({state:'hidden'});assert.equal(await panel.isVisible(),false);assert.equal(await panel.locator('tbody tr').count(),0);assert.equal(await page.locator('#cal-card').isVisible(),true);
 // A network error after eligibility keeps the snapshot, labelled stale.
 await start(['ok'],'u-network');await page.locator('#paws-calendar-source').selectOption('dvm');await panel.getByText('Suggested Demo').waitFor();
 await page.evaluate(()=>{window.next=[[0]];});await panel.getByRole('button',{name:'Refresh source'}).click();
 await panel.locator('[data-dvm-state="stale"]').waitFor();assert.match(await panel.innerText(),/Suggested Demo/);
 // A remembered Lab / DVM preference applies only to a successful first read: after a failed first
 // read Original PAWS stays the view, before and after recovery.
 await page.evaluate(()=>localStorage.setItem('paws-teaching-calendar:u-pref','dvm'));
 await start([[503,{eligible:true}]],'u-pref');assert.equal(await page.locator('#paws-calendar-source').inputValue(),'paws');assert.equal(await panel.isVisible(),false);
 await page.evaluate(()=>{window.next=['ok'];});await page.locator('#paws-dvm-source-note').getByRole('button',{name:'Retry'}).click();
 await page.locator('#paws-dvm-source-note').waitFor({state:'hidden'});
 assert.equal(await page.locator('#paws-calendar-source').inputValue(),'paws','a recovery after a failed first read never switches the view');
 await page.locator('#paws-calendar-source').selectOption('dvm');await panel.getByText('Suggested Demo').waitFor();
 assert.deepEqual(errors,[]);
});
