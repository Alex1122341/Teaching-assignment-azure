'use strict';
// Faculty UX PR 2 (S01–S19) in the real index page with synthetic people only.
// /api/v1/me and the Swap API are answered by the real server modules (createDataApi,
// createSwapApi + swap-view); only the SQL repositories are synthetic.
// Runs when PAWS_UI_PLAYWRIGHT_MODULE points at Playwright; PAWS_UI_BROWSER_PATH may name a Chromium binary.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createDataApi}=require('../server/src/data/data-api');
const {createSwapApi}=require('../server/src/swap/swap-api');
const modulePath=process.env.PAWS_UI_PLAYWRIGHT_MODULE,frontend=path.join(__dirname,'../frontend'),token='synthetic-only-token';
const shots=process.env.PAWS_UI_SCREENSHOT_DIR;
const PROFILES={
 'swap-owner':{firebaseUid:'swap-owner',email:'owner@example.test',displayName:'Owner, Synthetic',baseRole:'adfa_general',facultyId:null,active:true,mustChangePassword:false,version:'0000000000000001'},
 'swap-faculty':{firebaseUid:'swap-faculty',email:'faculty@example.test',displayName:'Lindqvist, Avery',baseRole:'faculty',facultyId:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',active:true,mustChangePassword:false,version:'0000000000000001'},
 'swap-developer':{firebaseUid:'swap-developer',email:'dev@example.test',displayName:'Developer, Synthetic',baseRole:'developer',facultyId:null,active:true,mustChangePassword:false,version:'0000000000000001'}
};
const R=n=>`${n}${n}${n}${n}${n}${n}${n}${n}-${n}${n}${n}${n}-4${n}${n}${n}-8${n}${n}${n}-${n}${n}${n}${n}${n}${n}${n}${n}${n}${n}${n}${n}`;
const requester={firstName:'Mary Jane',lastName:'de la Cruz'};
const raw=(n,extra)=>({requestId:R(n),sessionId:R('f'),revision:1,changes:{room:'Room 104'},notifyReplacement:false,note:'',createdAtUtc:'2026-11-20T18:00:00',updatedAtUtc:'2026-11-21T18:00:00',requester,isMine:false,canDecide:false,requiresOverride:false,...extra});
const QUEUE=[
 raw('1',{courseCode:'VTMD 306',topic:'Cardiology',date:'2026-12-08',academicYear:'2026-27',startTime:'09:00:00',endTime:'10:50:00',status:'pending',nextStage:'adfa',canDecide:true,note:'Conference travel'}),
 raw('2',{courseCode:'VTMD 410',topic:'Surgery',date:'2026-12-09',academicYear:'2026-27',startTime:'13:00:00',endTime:'14:00:00',status:'applied',nextStage:null,isMine:true}),
 raw('3',{courseCode:'VTMD 205',topic:'Anatomy',date:'2026-12-10',academicYear:'2026-27',startTime:'08:00:00',endTime:'09:00:00',status:'withdrawn',nextStage:null}),
 raw('4',{courseCode:'VTMD 101',topic:'Last year',date:'2025-10-01',academicYear:'2025-26',startTime:'10:00:00',endTime:'11:00:00',status:'rejected',nextStage:null})
];
const DETAIL={request:{...QUEUE[0],assignmentId:null,snapshotToken:'a'.repeat(64),original:{courseCode:'VTMD 306',date:'2026-12-08',startTime:'09:00:00',endTime:'10:50:00',sessionType:'LEC',topic:'Cardiology',room:'Room 101'},routing:{needsAdc:true,needsLab:false,needsVisc:false,notifyReplacement:false}},
 capabilities:{canDecide:true,canRevise:false,canWithdraw:false,decisions:['approve','reject','push_back']},
 history:[{revision:1,stage:'adc',decision:'approve',comment:'Room is free',createdAtUtc:'2026-11-22T17:00:00',actor:{firstName:'David',lastName:'Hall'}}],revisions:[{revision:1,createdAtUtc:'2026-11-20T18:00:00',actor:requester}],notifications:[]};

function apisFor(uid){
 const owner=uid==='swap-owner';
 const requests=owner?[
  {...QUEUE[0],nextStage:'adc',requiresOverride:true},
  raw('5',{courseCode:'VTMD 555',topic:'Earlier decision',date:'2025-02-11',academicYear:'2024-25',status:'pending',nextStage:'adfa',canDecide:true})
 ]:QUEUE;
 const detail=owner?{...DETAIL,request:{...DETAIL.request,nextStage:'adc'},history:[],
  capabilities:{...DETAIL.capabilities,requiresOverride:true,canOverride:true}}:DETAIL;
 const verifyToken=async t=>{if(t!==token)throw Error('invalid');return {uid};},findUser=async who=>PROFILES[who];
 return {
  data:createDataApi({verifyToken,findUser,listSessions:async()=>[],listTeachingResponsibilities:async()=>[],clock:()=>Date.parse('2026-12-09T19:00:00Z')}),
  swap:createSwapApi({verifyToken,findUser,writeGates:{swapRequest:true,swapDecision:true,swapApply:true},repository:{queue:async()=>({requests,notifications:[]}),detail:async({requestId})=>requestId===R('1')?detail:null}})
 };
}
const sdk=uid=>`(()=>{if(window.firebase)return;const user={uid:'${uid}',email:'synthetic@ucalgary.ca',getIdToken:async()=> '${token}'};const listeners=new Set();const auth={currentUser:user,setPersistence:async()=>{},onAuthStateChanged(cb){listeners.add(cb);queueMicrotask(()=>cb(auth.currentUser));return()=>listeners.delete(cb);},async signOut(){this.currentUser=null;for(const cb of listeners)cb(null);}};const db={enablePersistence:async()=>{},collection(){return {doc(){return {onSnapshot(_next,error){queueMicrotask(()=>error?.({code:'permission-denied'}));return()=>{};}};}};}};const authFn=Object.assign(()=>auth,{Auth:{Persistence:{LOCAL:'local'}}});window.firebase={apps:[{}],auth:authFn,firestore:()=>db,initializeApp(){}};})();`;
async function openPage(browser,uid){
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.clock.setFixedTime(new Date('2026-12-09T19:00:00Z'));
 const {data,swap}=apisFor(uid);
 await page.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url()),headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,PUT,OPTIONS'};
  if(url.pathname.startsWith('/api/')){
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
   const auth=String(req.headers().authorization||'').replace(/^Bearer /,'');let result;
   if(url.pathname==='/api/v1/me')result=await data.currentUser(auth);
   else if(url.pathname==='/api/v1/sessions')result=await data.sessions(auth,{start:url.searchParams.get('start'),end:url.searchParams.get('end')});
   else if(url.pathname==='/api/v1/swaps/queue')result=await swap.queue(auth);
   else if(url.pathname==='/api/v1/swaps/capabilities')result=await swap.capabilities(auth);
   else if(url.pathname.startsWith('/api/v1/swaps/'))result=await swap.detail(auth,decodeURIComponent(url.pathname.split('/').pop()));
   else if(url.pathname==='/api/v1/access/self')result={status:200,body:{access:{authority:'University SQL',allowed:true,status:'ready',role:PROFILES[uid].baseRole,facultyId:PROFILES[uid].facultyId,version:'0000000000000001',effectiveRoles:[PROFILES[uid].baseRole],responsibilities:[],scopeVersion:null,academicYear:null}}};
   else if(url.pathname==='/api/v1/scheduling-tasks')result={status:200,body:{tasks:[],total:0,nextCursor:null,filters:{faculty:[],courses:[]}}};
   else if(url.pathname==='/api/v1/dashboard/faculty/'+PROFILES['swap-faculty'].facultyId)result={status:200,body:{faculty:{facultyId:PROFILES[uid].facultyId,displayName:PROFILES[uid].displayName}}};
   else if(url.pathname==='/api/v1/afc-requests/write-capabilities')result={status:200,body:{writeCapabilities:{}}};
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
 const closeTasks=page.locator('#workspace-tasks [data-close]');await closeTasks.waitFor({timeout:10000});if(await closeTasks.isVisible())await closeTasks.click();
 return {page,errors};
}
const launch=async t=>{const {chromium}=require(modulePath);const browser=await chromium.launch({...(process.env.PAWS_UI_BROWSER_PATH?{executablePath:process.env.PAWS_UI_BROWSER_PATH}:{channel:process.env.PAWS_UI_BROWSER_CHANNEL||'chrome'}),headless:true});t.after(()=>browser.close());return browser;};

test('Faculty: Swap Requests list, filters, details with progress and notes, Back and Close',{skip:!modulePath},async t=>{
 const {page,errors}=await openPage(await launch(t),'swap-faculty');
 const entry=page.locator('#swap-inbox-btn');await page.waitForFunction(()=>document.documentElement.getAttribute('data-paws-presentation')==='standard');
 await page.waitForFunction(()=>document.getElementById('swap-inbox-btn')?.textContent.includes('Swap Requests'));
 assert.equal((await entry.textContent()).replace('⇄','').trim(),'Swap Requests');assert.equal(await entry.getAttribute('aria-label'),'Swap Requests');
 await entry.click();
 const dialog=page.locator('dialog.sql-swap-dialog');await dialog.locator('[data-queue-results] table').waitFor();
 assert.equal(await dialog.locator('#sql-swap-title').innerText(),'Swap Requests');
 assert.equal(await dialog.locator('[data-queue-count]').innerText(),'3 results');
 assert.equal(await dialog.locator('[data-queue-heading]').innerText(),'Academic year 2026-27');
 assert.equal(await dialog.locator('[data-queue-year-field]').isVisible(),false,'the archive year selector appears only in the Archive');
 const table=await dialog.locator('[data-queue-results]').innerText();
 assert.match(table,/VTMD 306/);assert.match(table,/Tue, Dec 8, 2026 · 09:00–10:50/);assert.match(table,/Pending ADFAD Approval/);assert.match(table,/Completed/);assert.match(table,/Cancelled/);
 assert.match(table,/de la Cruz, Mary Jane/);assert.match(table,/Nov 20, 2026/);assert.doesNotMatch(table,/Last year/);
 assert.equal(await dialog.locator('th',{hasText:/^Action$/}).count(),0);
 if(shots)await page.screenshot({path:path.join(shots,'swap-requests-list.png')});
 await page.setViewportSize({width:390,height:844});
 const list=dialog.locator('[data-queue-results] .sql-swap-table-scroll');
 assert.ok(await list.evaluate(node=>node.scrollWidth<=node.clientWidth+1),'the detail action fits without horizontal scrolling');
 await page.setViewportSize({width:1440,height:1000});
 await dialog.locator('[data-queue-filter]').selectOption('pending_mine');
 assert.equal(await dialog.locator('[data-queue-count]').innerText(),'1 result');
 await dialog.locator('[data-queue-archive]').click();assert.equal(await dialog.locator('[data-queue-year-field]').isVisible(),true);assert.match(await dialog.locator('[data-queue-results]').innerText()+await dialog.locator('[data-queue-count]').innerText(),/0 results/);
 await dialog.locator('[data-queue-filter]').selectOption('all');assert.match(await dialog.locator('[data-queue-results]').innerText(),/Last year/);
 await dialog.locator('[data-queue-archive]').click();await dialog.locator('[data-queue-filter]').selectOption('pending_mine');
 await dialog.getByRole('button',{name:/View full details: VTMD 306/}).click();
 await dialog.locator('.sql-swap-progress').waitFor();
 assert.equal(await dialog.locator('#sql-swap-title').innerText(),'Swap Request Details');
 const detail=await dialog.locator('.sql-swap-content').innerText();
 assert.match(detail,/ADC Approval\s*Approved\s*Hall, David · Nov 22, 2026/);assert.match(detail,/Room is free/);assert.match(detail,/ADFAD Approval\s*Awaiting approval/);
 assert.match(detail,/Requester Notes\s*Conference travel/);assert.match(detail,/Requested changes/);
 for(const name of ['Approve & apply to timetable','Reject','Push back / request changes','Back to All Swap Requests','Close'])assert.equal(await dialog.getByRole('button',{name,exact:true}).count(),1,name);
 assert.equal(await dialog.locator('[data-state="current"]').evaluate(node=>getComputedStyle(node).boxShadow),'none','no red Developer accent on the yellow pending step');
 if(shots)await page.screenshot({path:path.join(shots,'swap-request-details.png'),fullPage:false});
 await dialog.getByRole('button',{name:'Back to All Swap Requests'}).click();await dialog.locator('[data-queue-results] table').waitFor();
 assert.equal(await dialog.locator('[data-queue-filter]').inputValue(),'pending_mine','Back keeps the filters');
 await dialog.getByRole('button',{name:'View Full Details'}).first().click();await dialog.locator('.sql-swap-progress').waitFor();
 await dialog.getByRole('button',{name:'Close',exact:true}).click();assert.equal(await dialog.evaluate(node=>node.open),false);
 await entry.click();await dialog.locator('[data-queue-results] table').waitFor();
 assert.equal(await dialog.locator('[data-queue-filter]').inputValue(),'all','a fresh open starts from All Requests');
 await dialog.locator('[data-queue-archive]').click();
 await dialog.locator('[data-queue-search]').fill('last');
 // Escape in a focused search field clears the query before it can dismiss a native dialog.
 await dialog.locator('[data-queue-filter]').focus();await page.keyboard.press('Escape');
 await dialog.waitFor({state:'hidden'});await entry.click();await dialog.locator('[data-queue-results] table').waitFor();
 assert.equal(await dialog.locator('[data-queue-year-field]').isVisible(),false);
 assert.equal(await dialog.locator('[data-queue-search]').inputValue(),'');
 assert.equal(await dialog.locator('[data-queue-count]').innerText(),'3 results');
 assert.deepEqual(errors,[]);
});

test('Owner: the pending count and filter exclude overrides while the authorized detail keeps the action',{skip:!modulePath},async t=>{
 const {page,errors}=await openPage(await launch(t),'swap-owner');
 const notice=page.locator('.paws-workflow-notice');
 await notice.getByText('1 Swap request awaiting your decision',{exact:true}).waitFor();
 await page.locator('#swap-inbox-btn').click();
 const dialog=page.locator('dialog.sql-swap-dialog');
 await dialog.locator('[data-queue-filter]').selectOption('pending_mine');
 assert.equal(await dialog.locator('[data-queue-count]').innerText(),'1 result');
 assert.match(await dialog.locator('[data-queue-results]').innerText(),/VTMD 555/);
 await dialog.locator('[data-queue-filter]').selectOption('all');
 assert.match(await dialog.locator('[data-queue-results]').innerText(),/Override only/);
 await dialog.getByRole('button',{name:/View full details: VTMD 306/}).click();
 const approve=dialog.getByRole('button',{name:'Override & apply to timetable',exact:true});
 assert.match(await dialog.locator('[data-override]').locator('..').innerText(),/required/i);
 assert.doesNotMatch(await dialog.locator('.sql-swap-next-step').innerText(),/your account can review this stage/i);
 await approve.click();
 assert.match(await dialog.locator('[data-error]').innerText(),/recorded override reason/i);
 await dialog.locator('[data-override]').fill('Synthetic exception');
 await approve.click();
 assert.equal(await dialog.locator('[data-error]').isVisible(),false,'the corrected reason clears the validation error');
 assert.equal(await dialog.locator('[data-confirm-action]').count(),1);
 await dialog.locator('[data-close-detail]').click();
 assert.deepEqual(errors,[]);
});

test('Developer: original SWAP & Approvals list and detail are unchanged',{skip:!modulePath},async t=>{
 const {page,errors}=await openPage(await launch(t),'swap-developer');
 await page.waitForFunction(()=>document.documentElement.getAttribute('data-paws-presentation')==='developer');
 assert.equal((await page.locator('#swap-inbox-btn').textContent()).replace('⇄','').trim(),'SWAP & Approvals');assert.equal(await page.locator('#swap-inbox-btn').getAttribute('aria-label'),'SWAP & Approvals');
 await page.locator('#swap-inbox-btn').click();const dialog=page.locator('dialog.sql-swap-dialog');await dialog.locator('[data-queue-results] table').waitFor();
 assert.equal(await dialog.locator('#sql-swap-title').innerText(),'SWAP & Approvals');
 assert.equal(await dialog.locator('[data-queue-view]').count(),1);assert.equal(await dialog.locator('[data-queue-filter]').count(),0);
 assert.match(await dialog.locator('[data-queue-count]').innerText(),/of 4 matching · 4 in scope/);
 await dialog.getByRole('button',{name:/^Open VTMD 306/}).click();await dialog.locator('.sql-swap-flow').waitFor();
 assert.equal(await dialog.locator('#sql-swap-title').innerText(),'SWAP request & approvals');
 assert.equal(await dialog.getByRole('button',{name:'Back to All Swap Requests'}).count(),0);assert.equal(await dialog.locator('.sql-swap-notes').count(),0);
 assert.deepEqual(errors,[]);
});
