'use strict';
const { repositoryPath } = require('../tools/build/frontend-paths');
const test=require('node:test');const assert=require('node:assert/strict');const path=require('node:path');
// Browser plugin is not available. Use the existing bundled Playwright runtime,
// supplied explicitly for the browser lane; do not add a product dependency.
const modulePath=process.env.PAWS_UI_PLAYWRIGHT_MODULE;
async function harness(t){
 const {chromium}=require(modulePath);const browser=await chromium.launch({...(process.env.PAWS_UI_BROWSER_PATH?{executablePath:process.env.PAWS_UI_BROWSER_PATH}:{channel:'chrome'}),headless:true});t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:1280,height:900}});const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.setContent('<!doctype html><title>PAWS Tasks synthetic acceptance</title><body><header class="timetable-top-actions"></header><main class="main-view"><h1>PAWS Calendar</h1><p>Synthetic schedule</p><output id="opened"></output></main></body>');
 await page.addStyleTag({path:repositoryPath(__dirname,'../workspace.css')});
 await page.evaluate(()=>{
  const facultyA='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',facultyB='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const tasks=Array.from({length:55},(_,index)=>({issueKey:index.toString(16).toUpperCase().padStart(64,'A'),facultyKey:index%2?facultyA:facultyB,displayName:index%2?'Faculty Alpha':'Faculty Beta',courseCode:index%2?'207':'206',sessionId:'session-'+index,date:index===1?null:'2026-11-05',startTime:index===1?null:'09:00',endTime:index===1?null:'10:00',type:index===1?'missing_schedule':'instructor_overlap',severity:index===1?'Needs Review':'Conflict',reviewStatus:index===0?'Reviewed':'Unreviewed',evidenceVersion:'B'.repeat(64),reviewVersion:'0000000000000001',canReview:true,relatedSessions:index===1?[]:[{id:'related-'+index,courseCode:'208',date:'2026-11-05',startTime:'09:30',endTime:'10:30'}]}));
  window.fixture={tasks,calls:[],reviews:[],loggedIn:true,identity:'synthetic-a',fail:false,defer:false,canReview:true};
  window.UCVM_PAWS_DATA={
   async schedulingTasks(query){
    const f=window.fixture;f.calls.push({...query});
    if(f.fail)throw Error('PRIVATE failure');
    if(query.cursor&&f.stalePage){f.stalePage=false;throw Object.assign(Error('stale'),{code:'SCHEDULING_TASK_STALE'});}
    if(f.defer)return new Promise(resolve=>{f.resolve=resolve;});
    const filtered=f.tasks.filter(row=>(!row.academicYear||row.academicYear===query.academicYear)&&(!query.type||row.type===query.type)&&(!query.facultyKey||row.facultyKey===query.facultyKey)&&(!query.courseCode||row.courseCode===query.courseCode)&&(!query.reviewStatus||row.reviewStatus===query.reviewStatus)&&(query.undated!=='only'||!row.date)&&(query.undated!=='exclude'||row.date));
    const offset=query.cursor?50:0;
    return {tasks:filtered.slice(offset,offset+50).map(row=>({...row,canReview:f.canReview})),total:filtered.length,nextCursor:filtered.length>offset+50?'C'.repeat(64)+':50':null,snapshotVersion:'C'.repeat(64),academicYears:f.academicYears||[{academicYear:'2026-27'}],filters:f.facetsByYear?.[query.academicYear]||{faculty:[{facultyKey:facultyA,displayName:'Faculty Alpha'},{facultyKey:facultyB,displayName:'Faculty Beta'}],courses:[{courseCode:'206'},{courseCode:'207'}]},capabilities:{canReview:f.canReview}};
   },
   async reviewSchedulingTask(key,body){const f=window.fixture;f.reviews.push({key,body});if(f.reviewStale)throw Object.assign(Error('stale'),{code:'SCHEDULING_TASK_STALE'});const row=f.tasks.find(row=>row.issueKey===key);row.reviewStatus=body.reviewStatus;return {...row};},
   async swapQueue(){window.fixture.swapReads=(window.fixture.swapReads||0)+1;return {requests:[{requestId:'request-one',courseCode:'209',status:'pending',nextStage:'adfa'}]};}
  };
  window.PAWS_SWAP={openDetail:id=>{document.getElementById('opened').textContent=id;}};
 });
 await page.addScriptTag({path:repositoryPath(__dirname,'../workspace-tasks.js')});
 await page.evaluate(()=>{
  window.PAWS_TASKS.configure({hasUser:()=>window.fixture.loggedIn,identity:()=>window.fixture.identity,academicYear:()=> '2026-27',supportMode:()=>Boolean(window.fixture.support),allSessions:async()=>{window.fixture.sessionReads=(window.fixture.sessionReads||0)+1;if(window.fixture.failSessions)throw Error('unavailable');return window.fixture.sessions||[{id:'undated',academicYear:'2026-27',date:null},{id:'early',academicYear:'2026-27',course:'206',date:'2026-11-05',start:'06:00',end:'07:00'}];},disposition:s=>({disposition:s.id==='undated'?'invalid':'before'}),reason:()=> 'Outside calendar display hours',openSession:(id,options)=>{document.getElementById('opened').textContent=id;if(options?.jumpToBlock){window.fixture.jumped=id;options.reveal();}}});
  return window.PAWS_TASKS.refresh();
 });
 return {page,errors};
}
test('Tasks sidebar shows current issues, filters, both session links and durable review without hiding unresolved work',{skip:!modulePath},async t=>{
 const {page,errors}=await harness(t);
 assert.equal(await page.getByLabel('Academic year',{exact:true}).count(),1);
 assert.equal(await page.getByRole('button',{name:'Load more issues',exact:true}).count(),1);
 assert.match(await page.locator('.workspace-task-list').innerText(),/Reviewed.*Conflict remains/s);
 await page.getByRole('button',{name:'Load more issues',exact:true}).click();
 await page.waitForFunction(()=>document.querySelectorAll('[data-issue-key]').length===55);
 assert.equal(await page.locator('[data-issue-key]').count(),55);
 await page.locator('[data-issue-key]').first().getByRole('button',{name:'Open session',exact:true}).click();assert.equal(await page.locator('#opened').innerText(),'session-0');
 await page.locator('[data-issue-key]').first().getByRole('button',{name:'Open conflicting session',exact:true}).click();assert.equal(await page.locator('#opened').innerText(),'related-0');
 await page.locator('[data-issue-key]').first().getByRole('button',{name:'Reopen review',exact:true}).click();
 await page.waitForFunction(()=>window.fixture.reviews.length===1);
 assert.equal(await page.evaluate(()=>window.fixture.reviews[0].body.reviewStatus),'Unreviewed');
 assert.equal(await page.getByRole('button',{name:/delete|dismiss/i}).count(),0);
 await page.locator('summary').filter({hasText:'Schedule filters'}).click();
 await page.getByLabel('Conflict type',{exact:true}).selectOption('missing_schedule');
 await page.waitForFunction(()=>document.querySelectorAll('[data-issue-key]').length===1);
 assert.match(await page.locator('.workspace-task-list').innerText(),/Needs Review/);
 assert.equal(await page.locator('[data-id="undated"]').count(),0);
 assert.deepEqual(errors,[]);
});

test('absent course/faculty selections stay visible after year and facet changes',{skip:!modulePath},async t=>{
 const {page}=await harness(t);
 await page.evaluate(async()=>{
  window.fixture.academicYears=[{academicYear:'2026-27'},{academicYear:'2027-28'}];
  window.fixture.sessions=[{id:'a',academicYear:'2026-27'},{id:'b',academicYear:'2027-28'}];
  window.fixture.facetsByYear={'2027-28':{faculty:[],courses:[]}};
  await window.PAWS_TASKS.refresh();
 });
 assert.equal(await page.getByLabel('Academic year',{exact:true}).locator('option[value="2027-28"]').count(),1);
 await page.locator('summary').filter({hasText:'Schedule filters'}).click();
 await page.getByLabel('Course',{exact:true}).selectOption('206');
 await page.waitForFunction(()=>window.fixture.calls.at(-1).courseCode==='206'&&!document.querySelector('.workspace-task-caption').textContent.includes('Loading'));
 await page.getByLabel('Faculty',{exact:true}).selectOption('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
 await page.waitForFunction(()=>window.fixture.calls.at(-1).facultyKey==='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'&&!document.querySelector('.workspace-task-caption').textContent.includes('Loading'));
 await page.getByLabel('Academic year',{exact:true}).selectOption('2027-28');
 await page.waitForFunction(()=>window.fixture.calls.at(-1).academicYear==='2027-28'&&!document.querySelector('.workspace-task-caption').textContent.includes('Loading'));
 assert.equal(await page.getByLabel('Academic year',{exact:true}).inputValue(),'2027-28');
 assert.equal(await page.getByLabel('Course',{exact:true}).inputValue(),'206');
 assert.equal(await page.getByLabel('Faculty',{exact:true}).inputValue(),'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
 assert.match(await page.getByLabel('Course',{exact:true}).locator('option:checked').innerText(),/206.*not in current issues/i);
 assert.match(await page.getByLabel('Faculty',{exact:true}).locator('option:checked').innerText(),/Faculty Beta.*not in current issues/i);
 // Removing the selected faculty's final issue also cannot silently hide that filter.
 await page.getByLabel('Academic year',{exact:true}).selectOption('2026-27');
 await page.waitForFunction(()=>window.fixture.calls.at(-1).academicYear==='2026-27'&&!document.querySelector('.workspace-task-caption').textContent.includes('Loading'));
 await page.evaluate(async()=>{window.fixture.facetsByYear['2026-27']={faculty:[],courses:[]};await window.PAWS_TASKS.refresh();});
 assert.equal(await page.getByLabel('Course',{exact:true}).inputValue(),'206');
 assert.match(await page.getByLabel('Faculty',{exact:true}).locator('option:checked').innerText(),/not in current issues/i);
});

test('server academic years supplement the schedule scope without discarding the selected year',{skip:!modulePath},async t=>{
 const {page}=await harness(t);
 await page.evaluate(async()=>{window.fixture.academicYears=[{academicYear:'2026-27'},{academicYear:'2027-28'}];await window.PAWS_TASKS.refresh();});
 assert.equal(await page.getByLabel('Academic year',{exact:true}).locator('option[value="2027-28"]').count(),1);
});

test('reviewed incomplete data stays Needs Review and conflicting course/time are visible without hover',{skip:!modulePath},async t=>{
 const {page}=await harness(t);
 assert.match(await page.locator('[data-issue-key]').first().innerText(),/208.*2026-11-05.*09:30.*10:30/s);
 await page.evaluate(async()=>{window.fixture.tasks[1].reviewStatus='Reviewed';await window.PAWS_TASKS.refresh();});
 const text=await page.locator('[data-issue-key]').nth(1).innerText();
 assert.match(text,/Needs Review/);assert.doesNotMatch(text,/Conflict remains/);
});

test('Tasks clears failed/late data, keeps independent requests and resets filters when identity changes',{skip:!modulePath},async t=>{
 const {page}=await harness(t);
 await page.evaluate(async()=>{window.fixture.fail=true;await window.PAWS_TASKS.refresh();});
 assert.equal(await page.locator('[data-issue-key]').count(),0);
 assert.equal(await page.getByRole('button',{name:'Retry',exact:true}).count(),1);
 assert.match(await page.locator('.workspace-task-list').innerText(),/SWAP.*209/s);
 assert.doesNotMatch(await page.locator('.workspace-task-list').innerText(),/PRIVATE/);
 await page.evaluate(()=>{window.fixture.fail=false;window.fixture.defer=true;window.oldRefresh=window.PAWS_TASKS.refresh();});
 await page.waitForFunction(()=>typeof window.fixture.resolve==='function');
 await page.evaluate(async()=>{window.fixture.loggedIn=false;await window.PAWS_TASKS.refresh();window.fixture.resolve({tasks:window.fixture.tasks,total:55});await window.oldRefresh;});
 assert.equal(await page.locator('#workspace-tasks').isHidden(),true);assert.equal(await page.locator('[data-issue-key]').count(),0);
 await page.evaluate(async()=>{window.fixture.loggedIn=true;window.fixture.identity='synthetic-b';window.fixture.defer=false;window.fixture.canReview=false;await window.PAWS_TASKS.refresh();});
 assert.equal(await page.locator('[data-review-issue]').count(),0);
 await page.getByLabel('Search loaded tasks',{exact:true}).fill('Faculty Alpha');
 await page.evaluate(async()=>{window.fixture.identity='synthetic-c';await window.PAWS_TASKS.refresh();});
 assert.equal(await page.getByLabel('Search loaded tasks',{exact:true}).inputValue(),'');
});

test('a load-more attempt while refresh is pending cannot invalidate the current queue',{skip:!modulePath},async t=>{
 const {page}=await harness(t);
 await page.evaluate(()=>{window.fixture.defer=true;window.pendingRefresh=window.PAWS_TASKS.refresh();});
 await page.waitForFunction(()=>typeof window.fixture.resolve==='function');
 await page.evaluate(async()=>{await window.PAWS_TASKS.refresh({append:true});window.fixture.defer=false;window.fixture.resolve({tasks:window.fixture.tasks.slice(0,50),total:55,nextCursor:'C'.repeat(64)+':50'});await window.pendingRefresh;});
 assert.equal(await page.locator('[data-issue-key]').count(),50);
 assert.doesNotMatch(await page.locator('.workspace-task-caption').innerText(),/Loading/);
});

test('stale page and review refresh safely; mobile filters and keyboard navigation stay usable',{skip:!modulePath},async t=>{
 const {page,errors}=await harness(t);
 await page.evaluate(()=>{window.fixture.stalePage=true;});
 await page.getByRole('button',{name:'Load more issues',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('[role="status"]')?.textContent.includes('queue was refreshed'));
 assert.equal(await page.locator('[data-issue-key]').count(),50);
 await page.evaluate(()=>{window.fixture.reviewStale=true;});
 await page.locator('[data-issue-key]').first().getByRole('button',{name:'Reopen review',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('[role="status"]')?.textContent.includes('before reviewing again'));
 assert.match(await page.locator('[data-issue-key]').first().innerText(),/Reviewed/);
 await page.setViewportSize({width:390,height:844});
 await page.locator('summary').filter({hasText:'Schedule filters'}).click();
 await page.getByLabel('Faculty',{exact:true}).focus();await page.keyboard.press('Tab');
 assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('aria-label')),'Course');
 for(const label of ['From date','Before date','Faculty','Course','Conflict type','Review status','Undated records'])assert.equal(await page.getByLabel(label,{exact:true}).count(),1);
 assert.equal(await page.locator('#workspace-tasks').evaluate(node=>node.scrollWidth<=node.clientWidth+1),true);
 assert.deepEqual(errors,[]);
 if(process.env.PAWS_UI_SCREENSHOT_DIR){require('node:fs').mkdirSync(process.env.PAWS_UI_SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:path.join(process.env.PAWS_UI_SCREENSHOT_DIR,'tasks-mobile.png')});await page.setViewportSize({width:1280,height:900});await page.locator('summary').filter({hasText:'Schedule filters'}).click();await page.screenshot({path:path.join(process.env.PAWS_UI_SCREENSHOT_DIR,'tasks-desktop.png')});}
});

test('filters reuse session and SWAP sources, manual refresh renews them, and support keeps permitted tasks',{skip:!modulePath},async t=>{
 const {page}=await harness(t);
 const counts=()=>page.evaluate(()=>[window.fixture.sessionReads,window.fixture.swapReads,window.fixture.calls.length]);
 assert.deepEqual(await counts(),[1,1,1]);
 await page.getByText('Schedule filters',{exact:true}).click();
 await page.locator('[data-task-filter="courseCode"]').selectOption('206');
 await page.waitForFunction(()=>window.fixture.calls.length===2);
 assert.deepEqual(await counts(),[1,1,2]);
 await page.evaluate(()=>window.PAWS_TASKS.refresh());
 assert.deepEqual(await counts(),[2,2,3]);
 await page.evaluate(async()=>{window.fixture.failSessions=true;await window.PAWS_TASKS.refresh();});
 assert.equal((await counts())[2],4);
 assert.match(await page.locator('.workspace-task-list').innerText(),/Schedule scope could not be loaded/);
 await page.evaluate(async()=>{window.fixture.identity='support-user';window.fixture.support=true;window.fixture.failSessions=false;await window.PAWS_TASKS.refresh();});
 assert.equal((await counts())[2],4);
 assert.match(await page.locator('.workspace-task-list').innerText(),/unavailable in support mode/);
 assert.equal(await page.locator('[data-retry]').count(),0);
 assert.ok(await page.locator('[data-kind="requests"]').count());
});

test('scheduling remains usable while SWAP is pending and a failed SWAP does not evict sessions',{skip:!modulePath},async t=>{
 const {page}=await harness(t);
 await page.evaluate(()=>{
   window.UCVM_PAWS_DATA.swapQueue=()=>new Promise((resolve,reject)=>{window.rejectSwap=reject;});
   window.pendingRefresh=window.PAWS_TASKS.refresh();
 });
 await page.waitForFunction(()=>typeof window.rejectSwap==='function'&&document.querySelectorAll('[data-issue-key]').length===50);
 assert.equal(await page.locator('[data-review-issue]').first().isEnabled(),true);
 await page.evaluate(()=>{window.rejectSwap(Error('Temporary outage'));return window.pendingRefresh;});
 const sessionReads=await page.evaluate(()=>window.fixture.sessionReads);
 await page.getByText('Schedule filters',{exact:true}).click();
 await page.locator('[data-task-filter="courseCode"]').selectOption('206');
 await page.waitForFunction(()=>window.fixture.calls.at(-1).courseCode==='206');
 assert.equal(await page.evaluate(()=>window.fixture.sessionReads),sessionReads);
});

test('Tasks can fill the viewport and restore without reloading, losing filters, or covering session details',{skip:!modulePath},async t=>{
 const {page,errors}=await harness(t);
 const panel=page.locator('#workspace-tasks'),list=panel.locator('.workspace-task-list');
 const maximize=page.getByRole('button',{name:'Expand tasks to full screen',exact:true});
 const restore=page.getByRole('button',{name:'Restore tasks panel',exact:true});
 await page.setViewportSize({width:1920,height:900});
 await page.evaluate(()=>{
  document.body.classList.add('paws-calendar-shell');
  document.body.style.setProperty('--paws-header-height','75px');
  const mock=document.createElement('div');mock.className='modal-container';
  mock.setAttribute('role','dialog');mock.setAttribute('aria-label','Session details');mock.hidden=true;
  mock.style.cssText='position:fixed;inset:100px 20%;background:white';
  mock.innerHTML='<button type="button">Close session details</button><p></p>';
  mock.querySelector('button').onclick=()=>{
   mock.hidden=true;mock.classList.remove('open');
   document.querySelector('[data-task-size]').focus();
  };
  mock.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();mock.querySelector('button').click();}};
  document.body.append(mock);
  new MutationObserver(()=>{
   const value=document.getElementById('opened').textContent;
   if(value.startsWith('related-')){mock.querySelector('p').textContent=value;mock.hidden=false;mock.classList.add('open');mock.querySelector('button').focus();}
  }).observe(document.getElementById('opened'),{childList:true});
 });
 await page.getByRole('button',{name:'Schedule',exact:true}).click();
 await page.getByRole('button',{name:'Load more issues',exact:true}).click();
 await page.waitForFunction(()=>document.querySelectorAll('[data-issue-key]').length===55);
 await page.getByLabel('Search loaded tasks',{exact:true}).fill('Faculty Beta');
 const count=await page.locator('[data-issue-key]').count();assert.equal(count,28);
 await list.evaluate(n=>{n.scrollTop=180;});
 const scroll=await list.evaluate(n=>n.scrollTop);assert.ok(scroll>0);
 const calls=await page.evaluate(()=>window.fixture.calls.length);
 assert.equal(await page.locator('body').evaluate(n=>getComputedStyle(n).paddingRight),'320px');
 await maximize.click();
 assert.equal(await panel.getByLabel('Search loaded tasks',{exact:true}).isHidden(),true);
 assert.equal(await panel.getByRole('button',{name:'Search & filters',exact:true}).getAttribute('aria-expanded'),'false');
 const size=await panel.evaluate(n=>{
  const list=n.querySelector('.workspace-task-list'),rows=[...list.querySelectorAll('[data-issue-key]')],bounds=list.getBoundingClientRect();
  return {listTop:bounds.top,visibleRows:rows.filter(r=>r.getBoundingClientRect().top>=bounds.top&&r.getBoundingClientRect().bottom<=bounds.bottom).length,firstRow:rows[0].getBoundingClientRect().height};
 });
 assert.ok(size.listTop<175&&size.visibleRows>=12&&size.firstRow<=49,JSON.stringify(size));
 if(process.env.PAWS_COMPACT_EVIDENCE){console.log('TASKS_COMPACT_LAYOUT '+JSON.stringify(size));await panel.screenshot({path:process.env.PAWS_COMPACT_EVIDENCE});}
 const controls=panel.getByRole('button',{name:'Search & filters',exact:true});
 await controls.click();
 assert.equal(await panel.getByLabel('Search loaded tasks',{exact:true}).isVisible(),true);
 await controls.click();
 const bounds=await panel.boundingBox();assert.deepEqual(bounds,{x:0,y:0,width:1920,height:900});
 assert.equal(await page.locator('body').evaluate(n=>getComputedStyle(n).paddingRight),'0px');
 assert.equal(await panel.getByRole('button',{name:'Schedule',exact:true}).getAttribute('aria-pressed'),'true');
 assert.equal(await panel.getByLabel('Search loaded tasks',{exact:true}).inputValue(),'Faculty Beta');
 assert.equal(await panel.locator('[data-issue-key]').count(),count);
 assert.equal(await list.evaluate(n=>n.scrollTop),scroll);
 await panel.locator('[data-issue-key]').nth(1).getByRole('button',{name:'Details',exact:true}).click();
 const conflict=panel.locator('[data-issue-key]').nth(1).getByRole('button',{name:'Open conflicting session',exact:true});
 await conflict.click();
 const dialog=page.getByRole('dialog',{name:'Session details'});
 await dialog.waitFor({state:'visible'});
 assert.match(await dialog.innerText(),/related-/);
 assert.equal(await dialog.evaluate(n=>{const b=n.querySelector('button');const r=b.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b;}),true);
 await page.keyboard.press('Escape');assert.equal(await dialog.isHidden(),true);
 assert.equal(await restore.isVisible(),true);
 await page.keyboard.press('Escape');assert.equal(await maximize.isVisible(),true);
 assert.equal(await list.evaluate(n=>n.scrollTop),scroll);
 assert.equal(await panel.locator('[data-issue-key]').count(),count);
 assert.equal(await page.evaluate(()=>window.fixture.calls.length),calls);
 // Jump is a distinct action and closes the overlay only when the calendar is ready.
 await maximize.click();
 await panel.locator('[data-issue-key]').first().getByRole('button',{name:'Go to block',exact:true}).click();
 assert.equal(await page.evaluate(()=>window.fixture.jumped),'session-0');
 assert.equal(await panel.isHidden(),true);
 await page.locator('#workspace-tasks-toggle').click();
 await page.setViewportSize({width:390,height:760});
 await page.evaluate(()=>document.documentElement.classList.add('dark'));
 await maximize.click();
 assert.deepEqual(await panel.boundingBox(),{x:0,y:0,width:390,height:760});
 assert.equal(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth),true);
 await panel.getByRole('button',{name:'Close tasks',exact:true}).click();
 assert.equal(await panel.isHidden(),true);
 assert.equal(await page.locator('body').evaluate(n=>n.classList.contains('workspace-tasks-maximized')),false);
 await page.locator('#workspace-tasks-toggle').click();
 assert.equal(await maximize.isVisible(),true);
 await maximize.click();
 await page.evaluate(async()=>{window.fixture.loggedIn=false;await window.PAWS_TASKS.refresh();});
 assert.equal(await panel.isHidden(),true);
 assert.equal(await page.locator('body').evaluate(n=>n.classList.contains('workspace-tasks-maximized')),false);
 assert.deepEqual(errors,[]);
});

test('reopening a recently loaded Tasks panel renders immediately without fetching, then revalidates after expiry',{skip:!modulePath},async t=>{
 const {page}=await harness(t);
 const toggle=page.locator('#workspace-tasks-toggle');
 const count=()=>page.evaluate(()=>[window.fixture.sessionReads,window.fixture.swapReads,window.fixture.calls.length]);
 const prior=await count();
 await toggle.click();
 await toggle.click();
 assert.equal(await page.locator('[data-issue-key]').count(),50);
 assert.deepEqual(await count(),prior,'reopening a fresh queue must send zero requests');
 await page.evaluate(()=>{const now=Date.now();Date.now=()=>now+31_000;});
 await toggle.click();
 await toggle.click();
 await page.waitForFunction(()=>window.fixture.calls.length===2&&document.querySelectorAll('[data-issue-key]').length===50);
 assert.deepEqual(await count(),[2,2,2]);
});

test('calendar publications coalesce while loading; real revisions refresh and account switches clear old rows',{skip:!modulePath},async t=>{
 const {page}=await harness(t);
 await page.evaluate(()=>{
  const sync=window.PAWS_TASKS.sync||window.PAWS_TASKS.refresh;
  window.fixture.defer=true;
  window.syncTasks=sync;
  window.fixture.revision=1;
  window.PAWS_TASKS.configure({hasUser:()=>window.fixture.loggedIn,identity:()=>window.fixture.identity,academicYear:()=> '2026-27',revision:()=>window.fixture.revision,allSessions:async()=>[]});
  sync();sync();sync();
 });
 await page.waitForFunction(()=>typeof window.fixture.resolve==='function');
 assert.equal(await page.evaluate(()=>window.fixture.calls.length),2,'three publications for a new scope should start one issue request');
 await page.evaluate(()=>{
  window.oldResolve=window.fixture.resolve;
  window.fixture.identity='synthetic-b';
  window.syncTasks();
  window.oldResolve({tasks:window.fixture.tasks.slice(0,1),total:1});
 });
 assert.equal(await page.locator('[data-issue-key]').count(),0);
 await page.evaluate(()=>window.fixture.resolve({tasks:[],total:0}));
 await page.waitForFunction(()=>document.querySelector('.workspace-task-caption').textContent.includes('0 schedule issues'));
 assert.equal(await page.evaluate(()=>window.fixture.calls.length),3);
});
