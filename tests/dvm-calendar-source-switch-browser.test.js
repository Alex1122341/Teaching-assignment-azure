'use strict';
// Lab/DVM as a second, read-only data source for the shared PAWS Calendar, desktop and mobile.
//
// The Owner switches between "Original PAWS" and "Lab/DVM" with two buttons. Both sources use the same
// Day / Week / Month / List views, navigation and filters; the sources are never mixed. Lab/DVM rows
// are read-only, suggested instructors are labelled as suggestions, and a complete refresh reports
// sessions added, updated and removed from the source. Synthetic fixtures only; see the harness.
//
// Run: PAWS_UI_PLAYWRIGHT_MODULE=<playwright> [PAWS_UI_BROWSER_PATH=<chromium>] \
//      node --test --test-concurrency=1 tests/dvm-calendar-source-switch-browser.test.js
const test=require('node:test'),assert=require('node:assert/strict');
const {modulePath,FIXTURE,OWNER,DEVICES,firestoreDocument,openPaws,launch,sourceBar,selected,choose,dvmPanel,dvmBlocks,dvmBlockCount,shot,assertNoExternalTraffic,settled}=require('./helpers/dvm-calendar-page');

const blockIds=page=>page.evaluate(()=>[...new Set([...document.querySelectorAll('#cal-card [data-session-id]')].map(n=>n.dataset.sessionId))].sort());
const pawsIds=FIXTURE.pawsSessions.map(row=>row.id).sort();
const visible=(page,selector)=>page.locator(selector).first().isVisible().catch(()=>false);
async function openFilters(page){
 const toggle=page.locator('#schedule-filter-toggle');
 if(await toggle.isVisible()&&await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();
}
async function openDvm(page){
 await sourceBar(page).waitFor({state:'visible'});
 await page.locator('#cal-card [data-session-id]').first().waitFor();
 await choose(page,'dvm');await dvmBlocks(page).first().waitFor();
 assert.equal(await settled(page),'current');
}

for(const device of DEVICES){
 test(`[${device.name}] Two buttons switch the shared calendar between sources without mixing them, keeping the date and view`,{skip:!modulePath},async t=>{
  const {page,errors,requests}=await openPaws(await launch(t),device,OWNER);
  await sourceBar(page).waitFor({state:'visible'});
  const paws=page.getByRole('button',{name:'Original PAWS'}),dvm=page.getByRole('button',{name:'Lab/DVM'});
  assert.equal(await paws.getAttribute('aria-pressed'),'true','Original PAWS is the default');assert.equal(await dvm.getAttribute('aria-pressed'),'false');
  await page.locator('#cal-card [data-session-id]').first().waitFor();
  const label=await page.locator('#cal-label').textContent();
  assert.deepEqual(await blockIds(page),pawsIds,'Original PAWS shows only PAWS sessions');
  const pawsTools={export:await visible(page,'#compact-export-bar'),select:await visible(page,'#select-sessions-btn'),tasks:await visible(page,'#workspace-tasks-toggle')};
  assert.equal(pawsTools.tasks,true,'the Tasks drawer is available in Original PAWS');

  await dvm.click();await dvmBlocks(page).first().waitFor();
  assert.equal(await dvm.getAttribute('aria-pressed'),'true');assert.equal(await paws.getAttribute('aria-pressed'),'false');
  assert.deepEqual(await blockIds(page),['lab-dvm:dvm-synthetic-306-a','lab-dvm:dvm-synthetic-306-b','lab-dvm:dvm-synthetic-410','lab-dvm:dvm-synthetic-exam'],'Lab/DVM shows only Lab/DVM sessions');
  assert.equal(await page.locator('#cal-label').textContent(),label,'the selected week is kept');
  assert.equal(await settled(page),'current');
  assert.match(await dvmPanel(page).innerText(),/Last successful sync: .*Calgary time[^]*Showing 4 sessions/);
  assert.equal(await page.getByRole('button',{name:'Refresh source'}).isVisible(),true);
  for(const selector of ['#compact-export-bar','#select-sessions-btn','#workspace-tasks-toggle','#workspace-tasks','#working-activities-lane','#bulk-add-session-btn'])
   assert.equal(await visible(page,selector),false,selector+' is hidden in Lab/DVM');
  // Blocks label suggestions as suggestions, never as PAWS instructors.
  assert.match(await page.locator('[data-session-id="lab-dvm:dvm-synthetic-410"]').first().innerText(),/Suggested: Source Suggested Three; Source Suggested Four/);
  assert.match(await page.locator('[data-session-id="lab-dvm:dvm-synthetic-exam"]').first().innerText(),/No suggested instructor/);
  await shot(page,`dvm-source-week-${device.name}`);

  // The view is shared: Month in Lab/DVM stays Month in Original PAWS, and the week is kept.
  await page.locator('#cal-month-btn').click();await dvmBlocks(page).first().waitFor();
  assert.equal(await dvmBlockCount(page),4);
  await shot(page,`dvm-source-month-${device.name}`);
  await paws.click();await page.locator('#cal-card [data-session-id]').first().waitFor();
  assert.equal(await page.locator('#cal-month-btn').evaluate(n=>n.classList.contains('active')),true,'Month view is kept');
  assert.deepEqual(await blockIds(page),pawsIds,'Original PAWS is restored unchanged');
  assert.equal(await dvmPanel(page).isVisible(),false);
  assert.deepEqual({export:await visible(page,'#compact-export-bar'),select:await visible(page,'#select-sessions-btn'),tasks:await visible(page,'#workspace-tasks-toggle')},pawsTools,'PAWS-only tools are restored');
  await page.locator('#cal-week-btn').click();
  assert.equal(await page.locator('#cal-label').textContent(),label);
  assertNoExternalTraffic(requests);assert.deepEqual(errors,[]);
 });

 test(`[${device.name}] Filters, search and years apply to Lab/DVM; curriculum years come from the PAWS course list`,{skip:!modulePath},async t=>{
  const {page,errors}=await openPaws(await launch(t),device,OWNER);
  await openDvm(page);await openFilters(page);
  // VTMD 306 is in the PAWS course list (Year 2); VTMD 410 is not, so it appears only under All Years.
  await page.locator('#year-btn-row [data-year="2"]').click();
  assert.deepEqual(await blockIds(page),['lab-dvm:dvm-synthetic-306-a','lab-dvm:dvm-synthetic-306-b']);
  await page.locator('#year-btn-row [data-year="3"]').click();assert.equal(await dvmBlockCount(page),0);
  await page.locator('#year-btn-row [data-year="all"]').click();assert.equal(await dvmBlockCount(page),4);
  // Course filter: the PAWS short code for matched courses, the source text otherwise.
  await page.locator('#course-filter-summary').click();
  const options=await page.locator('#filter-course-options [data-course-choice]').evaluateAll(nodes=>nodes.map(n=>n.value));
  assert.ok(options.includes('306')&&options.includes('VTMD 410'),'course options include 306 and VTMD 410');
  assert.equal(options.includes('VTMD 306'),false,'a matched course is not listed twice');
  await page.locator('#filter-course-options [data-course-choice][value="VTMD 410"]').check();
  assert.deepEqual(await blockIds(page),['lab-dvm:dvm-synthetic-410','lab-dvm:dvm-synthetic-exam']);
  await page.locator('#filter-course-options [data-course-all]').click();assert.equal(await dvmBlockCount(page),4);
  await page.locator('#course-filter-summary').click();
  // Session type filter.
  await page.locator('#activity-type-filter summary').click();
  await page.locator('#activity-type-filter input[value="teaching:EXAM"]').uncheck();
  assert.equal(await page.locator('[data-session-id="lab-dvm:dvm-synthetic-exam"]').count(),0,'EXAM hidden by the type filter');
  await page.locator('#activity-type-filter input[value="teaching:EXAM"]').check();
  await page.locator('#activity-type-filter summary').click();
  // Search covers the student group, suggested instructors and the source course text.
  const search=page.locator('#search-input');
  await search.fill('Group 2');await search.press('Enter');assert.deepEqual(await blockIds(page),['lab-dvm:dvm-synthetic-306-b']);
  await search.fill('Source Suggested Four');await search.press('Enter');assert.deepEqual(await blockIds(page),['lab-dvm:dvm-synthetic-410']);
  await search.fill('VTMD 306');await search.press('Enter');assert.equal(await dvmBlockCount(page),2);
  await search.fill('');await search.press('Enter');assert.equal(await dvmBlockCount(page),4);
  // List view uses the Lab/DVM academic years.
  const list=page.locator('#cal-list-btn');
  if(await list.count()){await list.click();
   assert.equal(await page.locator('#list-academic-year').inputValue(),FIXTURE.academicYear);
   assert.equal(await dvmBlockCount(page),4);await shot(page,`dvm-source-list-${device.name}`);}
  assert.deepEqual(errors,[]);
 });

 test(`[${device.name}] Lab/DVM details are read-only and keep suggestions apart from PAWS assignments`,{skip:!modulePath},async t=>{
  const {page,errors,requests}=await openPaws(await launch(t),device,OWNER);
  await openDvm(page);
  await page.locator('[data-session-id="lab-dvm:dvm-synthetic-306-b"]').first().click();
  const detail=page.locator('[data-lab-dvm-detail]');await detail.waitFor();
  const text=await detail.innerText();
  for(const expected of [/VTMD 306 · Science of What Goes Wrong II/,/Synthetic auscultation lab/,/LAB/,/2026-12-08/,/09:00 – 10:50/,/Synthetic Lab C/,/Group 2/,/2026-27/,/Year 2/,
   /Suggested instructors \(from Lab\/DVM\)\s*Source Suggested Two/i,/not PAWS teaching assignments/,/dvm-synthetic-306-b/])assert.match(text,expected);
  const footer=await page.locator('.modal-footer button').allInnerTexts();
  assert.deepEqual(footer.map(s=>s.trim()),['Close'],'no Edit, Manage Instructors, SWAP, Assign, To Do or DOE action');
  await shot(page,`dvm-source-details-${device.name}`);
  await page.locator('#detail-close').click();
  assertNoExternalTraffic(requests);assert.deepEqual(errors,[]);
 });

 test(`[${device.name}] A complete refresh shows added, updated and removed sessions; an incomplete refresh removes nothing`,{skip:!modulePath},async t=>{
  const {page,errors,source,calls}=await openPaws(await launch(t),device,OWNER);
  await openDvm(page);
  const docs=FIXTURE.dvmDocuments.map(doc=>JSON.parse(JSON.stringify(doc)));
  const moved=docs.find(doc=>doc.id==='dvm-synthetic-410');moved.fields.startTime='14:00';moved.fields.endTime='15:50';moved.updateTime='2026-12-09T18:00:00.000000Z';
  const added={id:'dvm-synthetic-306-c',updateTime:'2026-12-09T18:00:00.000000Z',fields:{...docs[0].fields,group:'Group 3',room:'Synthetic Lab D'}};
  source.state.documents=[...docs.filter(doc=>doc.id!=='dvm-synthetic-exam'),added].map(firestoreDocument);
  await page.getByRole('button',{name:'Refresh source'}).click();
  await dvmPanel(page).locator('[data-dvm-changes="1/1/1"]').waitFor();
  assert.match(await dvmPanel(page).innerText(),/1 added, 1 updated, 1 removed from source/);
  assert.deepEqual(await blockIds(page),['lab-dvm:dvm-synthetic-306-a','lab-dvm:dvm-synthetic-306-b','lab-dvm:dvm-synthetic-306-c','lab-dvm:dvm-synthetic-410']);
  assert.match(await page.locator('[data-session-id="lab-dvm:dvm-synthetic-410"]').first().innerText(),/14:00-15:50/);
  await shot(page,`dvm-source-refresh-${device.name}`);
  // An incomplete read keeps the last complete schedule, labelled stale, with Retry.
  source.state.mode='partial';
  await page.getByRole('button',{name:'Refresh source'}).click();
  await dvmPanel(page).locator('[data-dvm-state="stale"]').waitFor();
  assert.match(await dvmPanel(page).innerText(),/Data may be outdated[^]*Last successful sync/);
  assert.equal(await dvmBlockCount(page),4,'nothing removed by an incomplete read');
  assert.deepEqual(calls.dvm.map(c=>c.method),['GET','GET','GET','GET'],'reads only');
  assert.deepEqual(errors,[]);
 });

 test(`[${device.name}] A Lab/DVM failure leaves Original PAWS working`,{skip:!modulePath},async t=>{
  const {page,errors}=await openPaws(await launch(t),device,OWNER,{sourceMode:'fail'});
  await sourceBar(page).waitFor({state:'visible'});
  await page.locator('#cal-card [data-session-id]').first().waitFor();
  assert.deepEqual(await blockIds(page),pawsIds);assert.equal(await selected(page),'paws');
  await choose(page,'dvm');assert.equal(await settled(page),'unavailable');
  assert.equal(await page.locator('#cal-card').isVisible(),false,'no empty calendar before a complete read');
  await choose(page,'paws');await page.locator('#cal-card [data-session-id]').first().waitFor();
  assert.deepEqual(await blockIds(page),pawsIds);assert.equal(await visible(page,'#workspace-tasks-toggle'),true);
  assert.deepEqual(errors,[]);
 });
}
