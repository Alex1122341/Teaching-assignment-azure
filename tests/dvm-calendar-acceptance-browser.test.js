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
const test=require('node:test'),assert=require('node:assert/strict');
const {createDvmCalendar,createFirestoreSnapshot}=require('../server/src/calendar/dvm-calendar-api');
const {modulePath,FIXTURE,OWNER,DEVICES,openPaws,launch,sourceBar,selected,choose,dvmPanel,dvmBlocks,dvmBlockCount,settle,shot,assertNoExternalTraffic,noteRetry,panelRetry,settled,syntheticSource,PROFILES,TOKEN}=require('./helpers/dvm-calendar-page');
async function openSchedule(page){
 await sourceBar(page).waitFor({state:'visible'});
 await choose(page,'dvm');
 await dvmBlocks(page).first().waitFor();
 assert.equal(await settled(page),'current');
}
for(const device of DEVICES){
 // ---------- 1. Access and recovery ----------
 test(`[${device.name}] 1a. Owner sees the Lab/DVM entry after a successful read and switches to the read-only schedule`,{skip:!modulePath},async t=>{
  const {page,errors,calls,requests}=await openPaws(await launch(t),device,OWNER);
  await sourceBar(page).waitFor({state:'visible'});
  assert.equal(await selected(page),'paws','Original PAWS Calendar stays the default');
  assert.equal(await dvmPanel(page).isVisible(),false);
  await openSchedule(page);
  const text=await page.locator('#cal-card').innerText();
  for(const value of ['306','VTMD 410','Source Suggested One','Source Suggested Three; Source Suggested Four'])assert.ok(text.includes(value),value);
  assert.equal(await dvmBlockCount(page),4);
  assert.equal(await page.locator('#cal-card').isVisible(),true);
  await shot(page,`dvm-owner-${device.name}`);
  assert.deepEqual(calls.dvm.map(c=>c.method+c.query),['GET','GET']);assertNoExternalTraffic(requests);assert.deepEqual(errors,[]);
 });
 test(`[${device.name}] 1b. Switching back to Original PAWS preserves its filters and restores its views`,{skip:!modulePath},async t=>{
  const {page,errors}=await openPaws(await launch(t),device,OWNER);
  await sourceBar(page).waitFor({state:'visible'});
  const search=page.locator('#search-input');
  const filters=page.locator('#schedule-filter-toggle');
  if(await filters.isVisible()&&await filters.getAttribute('aria-expanded')!=='true')await filters.click();
  await search.fill('VTMD 306');
  await openSchedule(page);
  await choose(page,'paws');await settle(page);
  assert.equal(await dvmBlockCount(page),0);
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
 test(`[${device.name}] 1f. Owner sees the entry even when the first read fails, and can retry`,{skip:!modulePath},async t=>{
  const {page,source}=await openPaws(await launch(t),device,OWNER,{sourceMode:'fail'});
  await noteRetry(page).waitFor();
  assert.equal(await selected(page),'paws');
  source.state.mode='ok';
  await noteRetry(page).click();
  await openSchedule(page);
 });

 test(`[${device.name}] 4a. Failed reads preserve the last complete schedule`,{skip:!modulePath},async t=>{
  const {page,errors,source}=await openPaws(await launch(t),device,OWNER);
  await openSchedule(page);
  const ids=()=>dvmBlocks(page).evaluateAll(nodes=>nodes.map(n=>n.dataset.sessionId).sort());
  const before=await ids();
  for(const mode of ['partial','fail']){
   source.state.mode=mode;
   await page.getByRole('button',{name:'Refresh source'}).click();
   await dvmPanel(page).locator('[data-dvm-state="stale"]').waitFor();
   assert.deepEqual(await ids(),before);
   assert.match(await page.locator('#cal-card').innerText(),/Source Suggested Three/);
  }
  source.state.mode='two-pages';await panelRetry(page).click();
  await dvmPanel(page).locator('[data-dvm-state="current"]').waitFor();
  assert.deepEqual(await ids(),before);
  assert.deepEqual(errors,[]);
 });

 // ---------- 5. Publish boundary ----------
 test(`[${device.name}] 5a. Browsing Lab/DVM (switch, weeks, year, refresh) sends nothing to Lab/DVM and makes no write request`,{skip:!modulePath},async t=>{
  const {page,errors,requests,calls,source}=await openPaws(await launch(t),device,OWNER);
  await openSchedule(page);
  await page.locator('#cal-next').click();await page.locator('#cal-prev').click();
  await page.locator('#cal-list-btn').click();
  assert.equal(await page.locator('#list-academic-year').inputValue(),FIXTURE.academicYear);
  await page.getByRole('button',{name:'Refresh source'}).click();
  assert.equal(await settled(page),'current');
  await choose(page,'paws');await settle(page);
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
