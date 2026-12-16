'use strict';
// Faculty UX PR 4 (H01–H11) in a real browser: the history component in the standard presentation,
// answered by the real server change-history API (personal projection, snapshots, paging, export)
// over a synthetic repository. The Developer presentation is checked to be unchanged.
// Runs when PAWS_UI_PLAYWRIGHT_MODULE points at Playwright; PAWS_UI_BROWSER_PATH may name a Chromium binary.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {repositoryPath}=require('../tools/build/frontend-paths');
const {createChangeHistoryApi}=require('../server/src/history/change-history-api');
const modulePath=process.env.PAWS_UI_PLAYWRIGHT_MODULE;
const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
let n=0;const ev=extra=>({source:'audit',eventId:'e'+(++n),actorName:'Jordan Office',beforeJson:null,afterJson:null,metadataJson:null,contextJson:null,...extra});
const session=(date,facultyId=A)=>JSON.stringify({academicYear:'2026-27',courseCode:'VTMD 306',topic:'Cardiology',date,assignments:[{facultyId,sourceFacultyName:'Avery Lindqvist'}]});
function events(){
 const mine=[ev({source:'work',eventType:'ccc_activity_added',entityType:'calendar_activity',occurredAtUtc:'2026-11-03T16:00:00Z',afterJson:JSON.stringify({facultyId:A,label:'CCC',category:'ccc',startDate:'2026-11-02',endDate:'2026-11-02'})})];
 // 120 teaching changes so Load More is needed (the API pages 100 rows at a time).
 for(let i=0;i<120;i++)mine.push(ev({eventType:'session_updated',entityType:'session',occurredAtUtc:new Date(Date.UTC(2026,9,10,16,i)).toISOString(),actorName:'Riley Scheduler',beforeJson:session('2026-10-05'),afterJson:session(`2026-10-${String(6+i%20).padStart(2,'0')}`)}));
 const dashboard=[...mine.slice(0,1),
  ev({eventType:'afc_request_submitted',entityType:'afc_request',occurredAtUtc:'2026-11-04T16:00:00Z',actorName:'Avery Lindqvist',metadataJson:JSON.stringify({facultyId:A}),afterJson:JSON.stringify({facultyId:A,startDate:'2026-11-05',endDate:'2026-11-06',reasonCode:'medical',purpose:'PRIVATE PURPOSE',status:'submitted'})}),
  ev({source:'doe',eventType:'faculty_doe_target_updated',entityType:'faculty_doe_target',facultyId:A,academicYear:'2026-27',occurredAtUtc:'2026-11-05T16:00:00Z',beforeJson:JSON.stringify({overrideDoe:45,overrideReason:'PRIVATE REASON'}),afterJson:JSON.stringify({overrideDoe:40,overrideReason:'PRIVATE REASON 2'})}),
  ev({eventType:'FacultyUpdated',entityType:'Faculty',entityId:A,occurredAtUtc:'2026-10-06T16:00:00Z',beforeJson:'{"rank":"Assistant Professor"}',afterJson:'{"rank":"Associate Professor"}'}),
  // A prior-year AFC record corrected after May 1: archive year 2025-26, actual correction date.
  ev({eventType:'afc_dates_changed',entityType:'afc_record',occurredAtUtc:'2026-10-15T17:00:00Z',beforeJson:JSON.stringify({facultyId:A,startDate:'2026-03-10',endDate:'2026-03-11',reasonCode:'vacation'}),afterJson:JSON.stringify({facultyId:A,startDate:'2026-03-12',endDate:'2026-03-13',reasonCode:'vacation'})}),
  ev({eventType:'FacultyUpdated',entityType:'Faculty',entityId:B,occurredAtUtc:'2026-10-07T16:00:00Z',beforeJson:'{"rank":"OTHER"}',afterJson:'{"rank":"OTHER PERSON"}'})];
 return {mine,dashboard};
}
async function openHistory(t,{standard}){
 const {chromium}=require(modulePath);
 const browser=await chromium.launch({...(process.env.PAWS_UI_BROWSER_PATH?{executablePath:process.env.PAWS_UI_BROWSER_PATH}:{channel:process.env.PAWS_UI_BROWSER_CHANNEL||'chrome'}),headless:true});t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:1366,height:900},acceptDownloads:true}),errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.clock.setFixedTime(new Date('2026-12-09T19:00:00Z'));
 const source=events(),calls=[];
 const api=createChangeHistoryApi({verifyToken:async()=>({uid:'faculty-a'}),findUser:async()=>({firebaseUid:'faculty-a',baseRole:'faculty',facultyId:A,active:true,mustChangePassword:false,displayName:'Lindqvist, Avery',email:'a@example.test'}),
  repository:{list:async args=>{calls.push(args.scope);return source[args.scope]||[];}},clock:()=>Date.parse('2026-12-09T19:00:00Z')});
 const unwrap=result=>{if(result.status!==200)throw Object.assign(Error(result.body.error.message),{code:result.body.error.code,status:result.status});return result.body;};
 await page.exposeFunction('historyQuery',async filters=>unwrap(await api.query('token',filters)));
 await page.exposeFunction('historyPage',async(snapshot,offset)=>unwrap(await api.page('token',{snapshot,offset})));
 await page.exposeFunction('historyExport',async(snapshot,format)=>unwrap(await api.export('token',{snapshot,format})));
 await page.setContent('<!doctype html><title>PAWS My Change History · Synthetic</title><main style="max-width:1280px;margin:24px auto;padding:0 12px"><h2>My Change History</h2><div id="history"></div></main>');
 await page.addStyleTag({path:repositoryPath(__dirname,'../change-history.css')});
 await page.addScriptTag({path:repositoryPath(__dirname,'../faculty-name.js')});await page.addScriptTag({path:repositoryPath(__dirname,'../change-history.js')});
 await page.evaluate(standard=>{
  document.documentElement.setAttribute('data-paws-presentation',standard?'standard':'developer');
  window.PAWS_PRESENTATION={isStandard:()=>standard};
  window.UCVM_PAWS_DATA={changeHistory:filters=>window.historyQuery(filters),changeHistoryPage:(s,o)=>window.historyPage(s,o),changeHistoryExport:(s,f)=>window.historyExport(s,f)};
  window.view=window.PAWS_CHANGE_HISTORY.mount(document.querySelector('#history'),{api:window.UCVM_PAWS_DATA,scope:'mine',academicYear:'2026-27'});
 },standard);
 return {page,errors,calls};
}
const rowsText=page=>page.locator('.history-personal-table tbody').innerText();

test('standard My Change History: single heading, explanation, four columns, Load More, filters, Archive and safe export',{skip:!modulePath},async t=>{
 const {page,errors,calls}=await openHistory(t,{standard:true});
 await page.locator('[data-personal-status]',{hasText:/changes/}).waitFor();
 assert.equal(await page.locator('h3').count(),0,'no duplicate My Change History title inside the page');
 assert.equal(await page.locator('.history-personal-intro').innerText(),'This page shows selected changes to your faculty record, teaching assignments, workload, and schedule. History for faculty profile, AFC, and DOE changes is available from October 5, 2026. HICC/VISC role grants and faculty record creation and activation are not shown.');
 assert.deepEqual(await page.locator('.history-personal-table thead th').allTextContents(),['Date of Change','Change Category','What Changed?','Changed By']);
 assert.equal(await page.locator('[data-personal-heading]').innerText(),'Academic year 2026-27');
 assert.equal(await page.locator('[data-personal-status]').innerText(),'124 changes');
 assert.equal(await page.locator('.history-personal-table tbody tr').count(),100);
 assert.equal(await page.getByRole('button',{name:/^(Previous|Next)$/}).count(),0);
 const first=await page.locator('.history-personal-table tbody tr').first().innerText();
 assert.match(first,/Nov 5, 2026\s+Workload\s+Office Teaching target updated from 45% to 40%\.\s+Office, Jordan/);
 const text=await rowsText(page);
 assert.match(text,/AFC request submitted: November 5, 2026 – November 6, 2026 \(Leave\)\./);assert.match(text,/Working schedule updated: CCC day added \(November 2, 2026\)\./);
 assert.doesNotMatch(text,/PRIVATE|OTHER PERSON|medical/i);
 await page.getByRole('button',{name:'Load More'}).click();
 await page.waitForFunction(()=>document.querySelectorAll('.history-personal-table tbody tr').length===124);
 assert.equal(await page.getByRole('button',{name:'Load More'}).isVisible(),false);
 assert.match(await rowsText(page),/Rank changed from Assistant Professor to Associate Professor\./);
 await page.getByLabel('Change Category').selectOption('Workload');
 await page.locator('[data-personal-status]',{hasText:'1 change'}).waitFor();
 await page.getByLabel('Change Category').selectOption('');await page.locator('[data-personal-status]',{hasText:'124 changes'}).waitFor();
 assert.ok((await page.getByLabel('Changed By').locator('option').allInnerTexts()).includes('Scheduler, Riley'));
 await page.getByLabel('Changed By').selectOption('Lindqvist, Avery');await page.locator('[data-personal-status]',{hasText:'1 change'}).waitFor();
 await page.getByLabel('Changed By').selectOption('');await page.getByLabel('Start Date').fill('2026-11-04');await page.getByLabel('End Date').fill('2026-11-04');await page.getByLabel('End Date').dispatchEvent('change');
 await page.locator('[data-personal-status]',{hasText:'1 change'}).waitFor();assert.match(await rowsText(page),/AFC request submitted/);
 await page.getByRole('button',{name:'Reset Filters'}).click();await page.locator('[data-personal-status]',{hasText:'124 changes'}).waitFor();
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Download CSV'}).click();const file=await download;
 assert.equal(file.suggestedFilename(),'paws-my-change-history.csv');const csv=fs.readFileSync(await file.path(),'utf8');
 assert.match(csv,/"Date of Change \(Calgary\)","Change Category","What Changed\?","Changed By","Academic year"/);assert.doesNotMatch(csv,/PRIVATE|OTHER PERSON/);assert.equal(csv.trim().split('\r\n').length,125);
 await page.getByRole('button',{name:'Archive'}).click();
 await page.locator('[data-personal-heading]',{hasText:'Archive · 2025-26'}).waitFor();await page.locator('[data-personal-status]',{hasText:'1 change'}).waitFor();
 assert.match(await rowsText(page),/Oct 15, 2026\s+AFC\s+AFC dates changed from March 10, 2026 – March 11, 2026 to March 12, 2026 – March 13, 2026 \(Vacation\)\./,'prior-year record keeps its year and shows the actual correction date');
 await page.getByRole('button',{name:'Back to Current Year'}).click();await page.locator('[data-personal-heading]',{hasText:'Academic year 2026-27'}).waitFor();
 if(process.env.PAWS_UI_SCREENSHOT_DIR)await page.screenshot({path:require('node:path').join(process.env.PAWS_UI_SCREENSHOT_DIR,'my-change-history.png')});
 assert.ok(calls.every(scope=>['mine','dashboard'].includes(scope)));assert.deepEqual(errors,[]);
});
test('Developer My Change History keeps the original layout and scope',{skip:!modulePath},async t=>{
 const {page,errors,calls}=await openHistory(t,{standard:false});
 await page.getByRole('button',{name:'Next',exact:true}).waitFor();
 assert.equal(await page.locator('.paws-personal-history').count(),0);assert.equal(await page.locator('h3',{hasText:'My Change History'}).count(),1);
 assert.equal(await page.locator('[data-history-filter="domain"] option').count(),3);
 await page.waitForFunction(()=>!document.querySelector('[data-history-export="csv"]').disabled);
 assert.deepEqual([...new Set(calls)],['mine'],'the Developer view still reads only the existing personal scope');
 assert.deepEqual(errors,[]);
});
