'use strict';
// Shared harness for the Lab/DVM Calendar browser tests: the real PAWS page in Chromium with every
// request intercepted. /api/v1/me and /api/v1/sessions come from the real data API, /api/v1/dvm-calendar
// from the real createDvmCalendar route reading a synthetic Firestore page sequence through
// createFirestoreSnapshot. Synthetic fixtures only; nothing leaves the machine.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createDataApi}=require('../../server/src/data/data-api');
const {createDvmCalendar,createFirestoreSnapshot}=require('../../server/src/calendar/dvm-calendar-api');
const modulePath=process.env.PAWS_UI_PLAYWRIGHT_MODULE,frontend=path.join(__dirname,'../../frontend');
const FIXTURE=JSON.parse(fs.readFileSync(path.join(__dirname,'../fixtures/dvm-calendar/synthetic-schedule.json'),'utf8'));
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
const selected=page=>page.locator('#paws-calendar-source [aria-pressed="true"]').getAttribute('data-calendar-source');
const choose=(page,source)=>page.locator(`#paws-calendar-source [data-calendar-source="${source}"]`).click();
// Lab/DVM sessions render in the shared PAWS Calendar with ids prefixed lab-dvm:.
const dvmBlocks=page=>page.locator('#cal-card [data-session-id^="lab-dvm:"]');
const dvmBlockCount=page=>page.evaluate(()=>new Set([...document.querySelectorAll('#cal-card [data-session-id^="lab-dvm:"]')].map(n=>n.dataset.sessionId)).size);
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
// Opening Lab/DVM reads the latest schedule, so wait for that read to settle before checking the state.
const settled=async page=>{await dvmPanel(page).locator('[data-dvm-state]:not([data-dvm-state="loading"])').waitFor();return state(page);};

module.exports={syntheticSource,PROFILES,TOKEN,modulePath,frontend,FIXTURE,OWNER,DEVICES,firestoreDocument,openPaws,launch,sourceBar,selected,choose,dvmPanel,dvmBlocks,dvmBlockCount,settle,shot,assertNoExternalTraffic,note,noteRetry,panelRetry,state,settled};
