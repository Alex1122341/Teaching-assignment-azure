'use strict';
// PAWS Beta Lab/DVM Calendar acceptance (desktop and mobile).
//
// The real PAWS page (frontend/pages/index.html and its scripts) runs in Chromium with every
// request intercepted. /api/v1/me and /api/v1/sessions are answered by the real server data API,
// and /api/v1/dvm-calendar by the real createDvmCalendar route reading through the real
// createFirestoreSnapshot, whose fetch is a synthetic Firestore page sequence. Nothing leaves the
// machine: no backend credentials, database, production account or Lab/DVM system is used.
//
// What this proves: frontend behaviour and the route module's own checks against synthetic
// profiles. It does NOT prove SQL transactions, real Firebase/SQL permissions or the live feed.
//
// Scenarios main does not implement yet are declared as `todo` tests (they run and report, but do
// not fail the suite). See docs/testing/dvm-calendar-acceptance.md for expected results and the
// missing integration point of each.
//
// Run: PAWS_UI_PLAYWRIGHT_MODULE=<path to playwright> [PAWS_UI_BROWSER_PATH=<chromium>] \
//      node --test --test-concurrency=1 tests/dvm-calendar-acceptance-browser.test.js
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

async function openPaws(browser,device,uid,{support=null,routeEnabled=true,sourceMode='ok'}={}){
 const context=await browser.newContext(device.options),page=await context.newPage();
 const errors=[],requests=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('request',request=>requests.push({method:request.method(),url:request.url(),body:request.postData()}));
 await page.clock.setFixedTime(new Date(FIXTURE.clock));
 if(support)await page.addInitScript(value=>sessionStorage.setItem('paws-support-context-v1',JSON.stringify(value)),{id:'synthetic-support-context',actorUid:uid});
 const verifyToken=async token=>{if(token!==TOKEN)throw Error('invalid');return {uid};};
 // In support mode the API answers as the target account (as the real support service does).
 const effective=support||uid;
 const data=createDataApi({verifyToken:async token=>({uid:(await verifyToken(token)).uid===uid?effective:uid}),findUser:async who=>PROFILES[who],
  listSessions:async()=>FIXTURE.pawsSessions.map(({assignees,...row})=>row),listTeachingResponsibilities:async()=>[],clock:()=>Date.parse(FIXTURE.clock)});
 const source=syntheticSource();source.state.mode=sourceMode;
 let serverNow=Date.parse(FIXTURE.clock);
 const dvm=createDvmCalendar({verify:verifyToken,findUser:async who=>PROFILES[who],enabled:routeEnabled,ownerUid:OWNER,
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
    serverNow+=60_000;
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
 return {page,context,errors,requests,calls,source};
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

for(const device of DEVICES){
 // ---------- 1. Access and recovery ----------
 test(`[${device.name}] 1a. Owner sees the Lab/DVM entry after a successful read and switches to the read-only schedule`,{skip:!modulePath},async t=>{
  const {page,errors,calls,requests}=await openPaws(await launch(t),device,OWNER);
  await sourceBar(page).waitFor({state:'visible'});
  assert.equal(await select(page).inputValue(),'paws','Original PAWS Calendar stays the default');
  assert.equal(await dvmPanel(page).isVisible(),false);
  await select(page).selectOption('dvm');await dvmPanel(page).waitFor({state:'visible'});
  const text=await dvmPanel(page).innerText();
  for(const value of ['Lab / DVM schedule','VTMD 306','VTMD 410','Source Suggested One','Source Suggested Three · Source Suggested Four','Read-only source.'])assert.ok(text.includes(value),value);
  assert.equal(await page.locator('#cal-card').isVisible(),false,'the original calendar is hidden, not removed');
  await shot(page,`dvm-owner-${device.name}`);
  assert.deepEqual(calls.dvm.map(c=>c.method+c.query),['GET']);assertNoExternalTraffic(requests);assert.deepEqual(errors,[]);
 });
 test(`[${device.name}] 1b. Switching back to Original PAWS preserves its filters and restores its views`,{skip:!modulePath},async t=>{
  const {page,errors}=await openPaws(await launch(t),device,OWNER);
  await sourceBar(page).waitFor({state:'visible'});
  const search=page.locator('#search-input');
  await search.fill('VTMD 306');
  await select(page).selectOption('dvm');await dvmPanel(page).waitFor({state:'visible'});
  assert.equal(await search.isVisible(),false);
  await select(page).selectOption('paws');await settle(page);
  assert.equal(await dvmPanel(page).isVisible(),false);assert.equal(await dvmPanel(page).locator('tbody tr').count(),0,'the Lab/DVM rows are unmounted');
  assert.equal(await page.locator('#cal-card').isVisible(),true);assert.equal(await search.inputValue(),'VTMD 306','Original PAWS filters are preserved');
  assert.deepEqual(errors,[]);
 });
 test(`[${device.name}] 1c. Non-Owner accounts never see the entry (Faculty, Developer and a non-owner ADFA General)`,{skip:!modulePath},async t=>{
  const browser=await launch(t);
  for(const uid of ['dvm-synthetic-faculty','dvm-synthetic-developer','dvm-synthetic-adfa']){
   const {page,context,errors,calls}=await openPaws(browser,device,uid);
   await settle(page);
   assert.equal(await sourceBar(page).isVisible(),false,uid);assert.equal(await dvmPanel(page).isVisible(),false,uid);
   // Faculty and Developer are filtered in the browser; the non-owner ADFA General is refused by the route (403).
   assert.equal(calls.dvm.length,uid==='dvm-synthetic-adfa'?1:0,uid);
   assert.deepEqual(errors,[],uid);await context.close();
  }
 });
 test(`[${device.name}] 1d. Developer Support impersonating the Owner cannot open Lab/DVM`,{skip:!modulePath},async t=>{
  const {page,errors,calls}=await openPaws(await launch(t),device,'dvm-synthetic-developer',{support:OWNER});
  await settle(page);
  assert.equal(await sourceBar(page).isVisible(),false);assert.equal(calls.dvm.length,0,'the browser does not even request it in support mode');
  assert.deepEqual(errors,[]);
 });
 test(`[${device.name}] 1e. Route module refuses support context, other accounts and a disabled feature (synthetic, not a real permission proof)`,{skip:!modulePath},async()=>{
  const source=syntheticSource();
  const route=enabled=>createDvmCalendar({verify:async()=>({uid:OWNER}),findUser:async who=>PROFILES[who],enabled,ownerUid:OWNER,read:createFirestoreSnapshot({fetchImpl:source.fetchImpl})});
  const get=(handler,headers={})=>handler(new Request('https://paws-fixture.test/api/v1/dvm-calendar',{headers:{authorization:'Bearer '+TOKEN,...headers}}));
  assert.equal((await get(route(true),{'x-paws-support-context':'ctx'})).status,403);
  assert.equal((await get(route(false))).status,404);
  const other=createDvmCalendar({verify:async()=>({uid:'dvm-synthetic-adfa'}),findUser:async who=>PROFILES[who],enabled:true,ownerUid:OWNER,read:async()=>{throw Error('must not read');}});
  assert.equal((await get(other)).status,403);
  assert.equal((await get(route(true))).status,200);
 });
 test(`[${device.name}] 1f. Owner sees the entry even when the first read fails, and can retry`,{skip:!modulePath,todo:'Not implemented on main: dvm-calendar.js hides the Calendar selector until a first successful read (bar.hidden=!uid||!snap) and offers no retry before that. LIVE-PILOT.md documents this as intended for the pilot.'},async t=>{
  const {page,source}=await openPaws(await launch(t),device,OWNER,{sourceMode:'fail'});
  await settle(page);
  assert.equal(await sourceBar(page).isVisible(),true,'expected: the Owner still sees the Calendar selector');
  source.state.mode='ok';
  await page.getByRole('button',{name:/retry|refresh/i}).first().click();
  await select(page).selectOption('dvm');await dvmPanel(page).getByText('VTMD 306').first().waitFor();
 });

 // ---------- 4. Source changes (supported part: incomplete refresh keeps what is shown) ----------
 test(`[${device.name}] 4a. An incomplete refresh (continuation page fails) keeps the last complete schedule`,{skip:!modulePath},async t=>{
  const {page,errors,source}=await openPaws(await launch(t),device,OWNER);
  await sourceBar(page).waitFor({state:'visible'});await select(page).selectOption('dvm');await dvmPanel(page).getByText('VTMD 410').first().waitFor();
  const before=await dvmPanel(page).locator('tbody tr').count();
  for(const mode of ['partial','fail']){
   source.state.mode=mode;
   await page.getByRole('button',{name:'Refresh source'}).click();
   await page.getByText(/Could not refresh the source/).waitFor();
   assert.equal(await dvmPanel(page).locator('tbody tr').count(),before,mode+': no rows removed');
   assert.match(await dvmPanel(page).innerText(),/Source Suggested Three/,mode);
  }
  source.state.mode='two-pages';await page.getByRole('button',{name:'Refresh source'}).click();
  await page.getByText(/Last successful refresh/).waitFor();assert.equal(await dvmPanel(page).locator('tbody tr').count(),before,'a complete two-page read replaces the snapshot');
  assert.deepEqual(errors,[]);
 });

 // ---------- 5. Publish boundary ----------
 test(`[${device.name}] 5a. Browsing Lab/DVM (switch, weeks, year, refresh) sends nothing to Lab/DVM and makes no write request`,{skip:!modulePath},async t=>{
  const {page,errors,requests,calls,source}=await openPaws(await launch(t),device,OWNER);
  await sourceBar(page).waitFor({state:'visible'});await select(page).selectOption('dvm');await dvmPanel(page).waitFor({state:'visible'});
  await page.getByRole('button',{name:'Next week'}).click();await page.getByRole('button',{name:'Previous week'}).click();
  await page.getByLabel('DVM Academic year').selectOption('2026-27');
  await page.getByRole('button',{name:'Refresh source'}).click();await page.getByText(/Last successful refresh/).waitFor();
  await select(page).selectOption('paws');await settle(page);
  assertNoExternalTraffic(requests);
  assert.deepEqual(requests.filter(r=>r.method!=='GET'&&new URL(r.url).pathname.startsWith('/api/')).map(r=>r.method+' '+r.url),[],'no API write of any kind');
  assert.ok(calls.dvm.every(c=>c.method==='GET'));
  assert.ok(source.state.methods.every(m=>m==='GET'),'the server-side reader only uses GET on the synthetic source');
  assert.ok(source.state.urls.every(u=>/mask\.fieldPaths=/.test(u)&&!/notes/i.test(u)),'the reader asks for a field mask without notes');
  assert.deepEqual(errors,[]);
 });
}

// ---------- Scenarios with no PAWS frontend/API on main (see the handoff document) ----------
test.todo('2. Post the Lab/DVM plan: one To Do per eligible session, source instructors kept as Suggested, Assigned empty, zero Working DOE, Original PAWS unchanged (missing: Post/link UI, To Do task source and a PAWS crosswalk API)');
test.todo('3a. Assign: after a successful save the UI shows the assigned faculty, the updated Working DOE and the task as Done (missing: Assign/Save UI and PAWS Working assignment + DOE API)');
test.todo('3b. A DOE calculation failure never shows the task as Done (missing: Assign/Save API with a pending or failed DOE state)');
test.todo('3c. Retrying after a lost response shows one assignment and counts Working DOE once (missing: Assign command ID with an actor-scoped receipt)');
test.todo('4b. An incomplete refresh does not clear assignments or duplicate tasks (missing: persisted tasks and assignments to protect)');
test.todo('4c. A staffing-relevant source change reopens only the affected task (missing: source version reconciliation and task reopen)');
test.todo('4d. A missing source row goes to Source Review, not automatic cancellation (missing: Source Review queue)');
test.todo('5b. Importing and assigning send nothing to Lab/DVM (missing: import and assign actions to exercise)');
