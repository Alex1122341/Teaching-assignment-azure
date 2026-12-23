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
const {modulePath,frontend,OWNER,DEVICES,openPaws,launch,sourceBar,selected,choose,dvmPanel,dvmBlocks,dvmBlockCount,settle,shot,note,noteRetry,panelRetry,settled}=require('./helpers/dvm-calendar-page');

for(const device of DEVICES){
 test(`[${device.name}] 1f. Owner sees the entry after a transient first-read failure and recovers with Retry, without a reload`,{skip:!modulePath},async t=>{
  const {page,errors,calls,source}=await openPaws(await launch(t),device,OWNER,{sourceMode:'fail'});
  await page.evaluate(()=>{window.__noReload='kept';});
  await sourceBar(page).waitFor({state:'visible'});
  assert.equal(await selected(page),'paws','Original PAWS Calendar stays the default');
  assert.equal(await page.locator('#cal-card').isVisible(),true);assert.equal(await dvmPanel(page).isVisible(),false);
  await note(page).waitFor({state:'visible'});assert.match(await note(page).innerText(),/temporarily unavailable/);
  const search=page.locator('#search-input');await search.fill('VTMD 410');
  await shot(page,`dvm-recovery-unavailable-${device.name}`);
  source.state.mode='ok';
  await noteRetry(page).click();
  await note(page).waitFor({state:'hidden'});
  assert.equal(await selected(page),'paws','recovery does not switch the view');
  assert.equal(await search.inputValue(),'VTMD 410','Original PAWS filters are preserved');
  await choose(page,'dvm');await page.locator('#cal-card').getByText('Suggested: Source Suggested Three; Source Suggested Four').first().waitFor();
  assert.equal(await settled(page),'current');
  assert.equal(await page.evaluate(()=>window.__noReload),'kept','recovered without a page reload');
  assert.deepEqual(calls.dvm.map(c=>c.method+c.query),['GET','GET?refresh=1','GET'],'first read, Retry, then the latest schedule on opening Lab/DVM');
  assert.deepEqual(errors,[]);
 });
 test(`[${device.name}] 1f. Choosing Lab / DVM before it has loaded shows a clear unavailable state with Retry, never an empty calendar`,{skip:!modulePath},async t=>{
  const {page,errors,source}=await openPaws(await launch(t),device,OWNER,{sourceMode:'partial'});
  await sourceBar(page).waitFor({state:'visible'});
  await choose(page,'dvm');await dvmPanel(page).waitFor({state:'visible'});
  assert.equal(await settled(page),'unavailable');assert.match(await dvmPanel(page).innerText(),/temporarily unavailable[^]*Original PAWS is still available/);
  assert.equal(await dvmBlocks(page).count(),0);
  assert.equal(await page.locator('#cal-card').isVisible(),false);
  source.state.mode='two-pages';
  await panelRetry(page).click();
  await dvmBlocks(page).first().waitFor();assert.equal(await dvmBlockCount(page),4);assert.equal(await page.locator('#cal-card').isVisible(),true);
  assert.equal(await settled(page),'current');
  await choose(page,'paws');assert.equal(await page.locator('#cal-card').isVisible(),true);
  assert.deepEqual(errors,[]);
 });
 test(`[${device.name}] 1f. A throttled retry says when it can run again, then recovers`,{skip:!modulePath},async t=>{
  const {page,errors,source,server}=await openPaws(await launch(t),device,OWNER,{sourceMode:'fail',advanceServer:false,installClock:true});
  await sourceBar(page).waitFor({state:'visible'});await note(page).waitFor({state:'visible'});
  source.state.mode='ok';
  await noteRetry(page).click();
  await note(page).getByText(/Retry is available in 15 seconds/).waitFor();
  assert.equal(await noteRetry(page).isDisabled(),true,'Retry waits for the server window');
  await choose(page,'dvm');assert.equal(await settled(page),'throttled');assert.equal(await panelRetry(page).isDisabled(),true);
  await shot(page,`dvm-recovery-throttled-${device.name}`);
  server.advance(16_000);await page.clock.fastForward(16_000);
  await page.waitForFunction(()=>!document.querySelector('#paws-dvm-calendar [data-dvm-retry]')?.disabled);
  await panelRetry(page).click();
  await dvmBlocks(page).first().waitFor();assert.equal(await settled(page),'current');
  assert.deepEqual(errors,[]);
 });
 test(`[${device.name}] A later refresh failure keeps the last complete snapshot and labels it stale`,{skip:!modulePath},async t=>{
  const {page,errors,source}=await openPaws(await launch(t),device,OWNER);
  await sourceBar(page).waitFor({state:'visible'});await choose(page,'dvm');await dvmBlocks(page).first().waitFor();
  source.state.mode='partial';
  await page.getByRole('button',{name:'Refresh source'}).click();
  await dvmPanel(page).locator('[data-dvm-state="stale"]').waitFor();
  assert.match(await dvmPanel(page).innerText(),/Data may be outdated \(stale\)[^]*Could not refresh the source[^]*Last successful sync/);
  assert.equal(await panelRetry(page).isVisible(),true,'Retry is offered beside stale data');
  assert.equal(await dvmBlockCount(page),4,'nothing removed');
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
 const snapshotSize=()=>page.evaluate(()=>window.PAWS_DVM_CALENDAR.snapshot()?.rows.length||0);
 const start=async(steps,user='u1')=>{await page.evaluate(async ([steps,user])=>{window.PAWS_DVM_CALENDAR.sync(null);window.next=steps;await window.PAWS_DVM_CALENDAR.sync({uid:user,role:'adfa_general'});},[steps,user]);};
 for(const [steps,visible,label] of [[[[401]],false,'401'],[[[403]],false,'403'],[[[404]],false,'404 (feature off)'],[[[0]],false,'network error before eligibility'],
  [[[503]],false,'503 without server confirmation'],[[[503,{eligible:true}]],true,'503 confirmed'],[[[429,{eligible:true,retryAfterSeconds:3}]],true,'429 confirmed']]){
  await start(steps,'u-'+label);assert.equal(await bar.isVisible(),visible,label);
 }
 // Eligibility confirmed by a snapshot is withdrawn by a later 403, and the snapshot is cleared.
 await start(['ok','ok'],'u-revoke');await page.locator('[data-calendar-source="dvm"]').click();await panel.locator('[data-dvm-state="current"]').waitFor();assert.equal(await snapshotSize(),1);
 await page.evaluate(()=>{window.next=[[403]];});await panel.getByRole('button',{name:'Refresh source'}).click();
 await bar.waitFor({state:'hidden'});assert.equal(await panel.isVisible(),false);assert.equal(await snapshotSize(),0,'the snapshot is cleared');assert.equal(await page.locator('#cal-card').isVisible(),true);
 // A network error after eligibility keeps the snapshot, labelled stale.
 await start(['ok','ok'],'u-network');await page.locator('[data-calendar-source="dvm"]').click();await panel.locator('[data-dvm-state="current"]').waitFor();assert.equal(await snapshotSize(),1);
 await page.evaluate(()=>{window.next=[[0]];});await panel.getByRole('button',{name:'Refresh source'}).click();
 await panel.locator('[data-dvm-state="stale"]').waitFor();assert.equal(await snapshotSize(),1,'the last complete snapshot is kept');
 // A remembered Lab / DVM preference applies only to a successful first read: after a failed first
 // read Original PAWS stays the view, before and after recovery.
 await page.evaluate(()=>localStorage.setItem('paws-teaching-calendar:u-pref','dvm'));
 await start([[503,{eligible:true}]],'u-pref');assert.equal(await page.locator('#paws-calendar-source [aria-pressed="true"]').getAttribute('data-calendar-source'),'paws');assert.equal(await panel.isVisible(),false);
 await page.evaluate(()=>{window.next=['ok','ok'];});await page.locator('#paws-dvm-source-note').getByRole('button',{name:'Retry'}).click();
 await page.locator('#paws-dvm-source-note').waitFor({state:'hidden'});
 assert.equal(await page.locator('#paws-calendar-source [aria-pressed="true"]').getAttribute('data-calendar-source'),'paws','a recovery after a failed first read never switches the view');
 await page.locator('[data-calendar-source="dvm"]').click();await panel.locator('[data-dvm-state="current"]').waitFor();assert.equal(await snapshotSize(),1);
 assert.deepEqual(errors,[]);
});
