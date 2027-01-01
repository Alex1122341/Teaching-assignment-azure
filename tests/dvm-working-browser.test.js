'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createDvmWorking}=require('../server/src/teaching-assignment/dvm-working');
const {createFirestoreSnapshot}=require('../server/src/calendar/dvm-calendar-api');
const {createDvmWorkingRoute}=require('../server/src/teaching-assignment/dvm-working-api');
const {createScheduleCheck}=require('../server/src/teaching-assignment/dvm-working-checks');
const {createDoeCalculationService}=require('../server/src/doe/doe-calculation-service');
const {modulePath,frontend,DEVICES,launch,FIXTURE}=require('./helpers/dvm-calendar-page');
const id=FIXTURE.faculty.avery,year=FIXTURE.academicYear,course='VTMD 410';
const source={id:'dvm-synthetic-410',version:'v1',academicYear:year,course,type:'LAB',date:'2026-12-10',start:'13:00',end:'14:50',timeValid:true,topic:'Synthetic suturing lab',group:'Group 1',suggestions:['Source Suggested Three','Source Suggested Four']};
const original={...FIXTURE.pawsSessions[1],version:'p1'};
const policy={version:{policyVersionId:'test-policy',academicYear:year,status:'active',revision:1},rules:[{ruleId:'r1',ruleKey:'lab_primary',category:'teaching',activityType:'LAB',ruleLabel:'Lab Primary',priority:1,calculationMode:'per_hour',resultKind:'credit',enabled:true,reviewStatus:'approved',parameters:[{name:'rate',valueNumber:.21}],inputs:[{inputName:'hours',required:true}],selectors:[{field:'activityType',operator:'equals',valueText:'LAB'},{field:'teachingRole',operator:'equals',valueText:'Lab Primary'}]}],references:[],exceptions:[],courseMappings:[],subjectMappings:[]};
const secondary={...structuredClone(policy.rules[0]),ruleId:'r2',ruleKey:'lab_secondary',ruleLabel:'Lab Secondary',parameters:[{name:'rate',valueNumber:.19}],selectors:[{field:'activityType',operator:'equals',valueText:'LAB'},{field:'teachingRole',operator:'equals',valueText:'Lab Secondary'}]};
policy.rules.push(secondary);
const shortNameRoster=['Mina','Maya','Zoe'].map((preferredFirstName,i)=>({
 facultyId:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa'+(i+1),preferredFirstName,preferredLastName:'Márquez',active:true
}));
async function open(browser,device,uid='owner',desk=false,creditedHours=null,preparationEnabled=false,extraFaculty=[],originalSession=original){
 const reference=creditedHours===null?originalSession:{...originalSession,assignmentsJson:JSON.stringify([
   {facultyId:id.toUpperCase(),teachingRole:'Lab Primary',active:true,creditedHours}
 ])};
 const page=await browser.newPage(device.options);const traffic=[],errors=[];page.on('request',q=>traffic.push({url:q.url(),method:q.method()}));page.on('pageerror',e=>errors.push(e.message));
 const originalBefore=JSON.stringify(FIXTURE.pawsSessions);let plan,waitMs=0,receipts=new Map(),fail=false,lose=false,down=false,rows=[source];const posts=[],previews=[];
 let events=[];
 const checkSchedule=createScheduleCheck({bulk:async({facultyIds})=>({
  complete:true,today:source.date,localTime:'08:00',clockChanges:[],unlinkedTeaching:[],
  faculty:facultyIds.map(facultyId=>({facultyId,active:true,undatedSessions:0,undatedRoles:0})),
  events:events.filter(e=>facultyIds.includes(e.facultyId))
 })});
 if(desk)rows=[{...source,suggestions:['Lindqvist'],requiredInstructors:1}];
 const service=createDoeCalculationService({repository:{loadActivePolicy:async()=>{if(fail)throw Error('DOE unavailable');return policy;}}});
 const repo={
  list:async()=>plan?[structuredClone(plan)]:[],candidates:async()=>[originalSession],
  transaction:async fn=>{let next=structuredClone(plan),replay=structuredClone(receipts);const result=await fn({load:async()=>next,receipt:async(u,key)=>replay.get(u+key),faculty:async()=>true,link:async()=>reference,store:async(p,u,key,intent,result)=>{next=structuredClone(p);replay.set(u+key,{intent,result:structuredClone(result)});}});plan=next;receipts=replay;return result;}
 };
 if(desk)repo.planning=async()=>({
   faculty:[...extraFaculty,{facultyId:id,preferredFirstName:'Avery',preferredLastName:'Lindqvist',active:true,teachingArea:'Large Animal'},
     {facultyId:FIXTURE.faculty.kwame,preferredFirstName:'Kwame',preferredLastName:'Baptiste',active:true,teachingArea:'Small Animal'},
     {facultyId:'dddddddd-dddd-4ddd-8ddd-dddddddddddd',preferredFirstName:'Nola',preferredLastName:'Šimek',active:true}],
   tags:[{facultyId:id,member:true,label:'Bovine'}],
   sessions:[{...originalSession,batchEditToken:'p1',batchAssignmentReadOnly:false}]
 });
 let seq=0,active=0,historyBlocked=0,prepared=null;
 const editions={
  list:async()=>({seq,active,key:'a'.repeat(64),versions:seq?[{id:1,at:'2026-12-10'}]:[],...(preparationEnabled?{canPrepare:true,preparations:prepared?[prepared]:[]}:{})}),
  command:async(actor,body)=>{
   assert.ok(actor==='owner'||(desk&&actor==='general'&&['publish','version','prepare'].includes(body.action)));assert.equal(body.seq,seq);
   if(body.action==='version')return {edition:body.edition,rows:[{source:plan.tasks[0].source,sourceId:plan.tasks[0].source.id,revision:plan.tasks[0].source.version,credits:plan.tasks[0].assignments}]};
   if(body.action==='prepare'){assert.equal(preparationEnabled,true);assert.equal(prepared,null);prepared={edition:body.edition,status:'blocked_mapping',sessions:1,instructors:1,projectionHash:'b'.repeat(64)};return prepared;}
   if(body.action==='impact')return {changed:1,recalculated:1,added:0,retired:historyBlocked,historyBlocked,reviews:[],pending:0,impactKey:'a'.repeat(64)};
   if(body.action==='switch')active=body.edition;
   return {seq:++seq,active};
  }
 };
 const route=createDvmWorkingRoute({verify:async token=>({uid:token}),findUser:async()=>({baseRole:'adfa_general',active:true}),ownerUid:'owner',enabled:true,allowPlanning:desk,workflow:createDvmWorking({repository:repo,editions,checkSchedule,
  project:async()=>({held:0,rows:[{facultyId:id,current:5,projected:5.385,working:.385,target:8}]}),read:async mode=>{
   if(down)throw Error('Synthetic incomplete source');
   if(mode==='assign'&&waitMs)throw Object.assign(Error('cooling down'),{code:'DVM_SOURCE_THROTTLED',retryAfterMs:waitMs});
   return {rows,checkedAt:'2026-12-10T08:00:00Z'};
  },calculate:service.preview})});
 const html=fs.readFileSync(path.join(frontend,'pages/teaching-assignments.html'),'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]+>/gi,'');
 await page.route('**/*',async r=>{
  const q=r.request(),url=new URL(q.url());if(url.hostname!=='paws-fixture.test')return r.abort();
  if(url.pathname==='/api/v1/dvm-working'){
   const preview=q.method()==='POST'&&q.postDataJSON().action==='previewDraft';
   if(q.method()==='POST')(preview?previews:posts).push(q.postDataJSON());
   const result=await route(new Request(url,{method:q.method(),headers:q.headers(),...(q.method()==='POST'?{body:q.postData()}: {})}));
   if(lose&&!preview&&q.method()==='POST'&&result.status===200){lose=false;return r.abort('failed');}
   return r.fulfill({status:result.status,contentType:'application/json',body:JSON.stringify(result.jsonBody)});
  }
  if(url.pathname==='/test.html')return r.fulfill({contentType:'text/html',body:html});
  return r.abort();
 });
 await page.goto('https://paws-fixture.test/test.html');
 await page.clock.install({time:new Date(FIXTURE.clock)});
 await page.addStyleTag({path:path.join(frontend,'styles/teaching-assignments.css')});
 if(desk){
  for(const file of ['paws-presentation.css','workspace.css'])await page.addStyleTag({path:path.join(frontend,'styles',file)});
  for(const name of ['paws-presentation','workspace-navigation','office-workspace'])
   await page.addScriptTag({path:path.join(frontend,'scripts',name+'.js')});
 }
 await page.evaluate(({uid,id})=>{
  const user={uid},profile={active:true,role:'adfa_general',displayName:'Owner, Test'},auth={currentUser:user,setPersistence:async()=>{},onAuthStateChanged(fn){
   window.changeTestAuth=async next=>{
    auth.currentUser=next?{uid:next.uid}:null;
    if(next)Object.assign(profile,{role:next.role,displayName:'Faculty, Synthetic',facultyId:id});
    await fn(auth.currentUser);
   };
   queueMicrotask(()=>fn(user));
  }};
  window.firebase={apps:[{}],auth:Object.assign(()=>auth,{Auth:{Persistence:{LOCAL:'local'}}})};
  const req=async(query='',body)=>{const r=await fetch('/api/v1/dvm-working'+query,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+auth.currentUser?.uid,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const json=await r.json();if(!r.ok)throw Object.assign(Error(json.error.message),{status:r.status,code:json.error.code,details:json.error.details});return json;};
  window.UCVM_PAWS_DATA={currentUser:async()=>{dispatchEvent(new CustomEvent('paws-profile',{detail:{profile}}));return profile;},effectiveAccess:async()=>({allowed:true}),teachingAssignmentWriteCapabilities:async()=>({}),dashboardFaculty:async()=>[{facultyId:id,displayName:'Lindqvist, Avery'}],teachingAssignmentWorkQueue:async()=>[],teachingAssignmentPublished:async()=>null,dvmWorkingCapability:()=>req('?capability=1'),dvmWorkingState:(y,opt)=>req('?academicYear='+y+(opt?.refresh?'&refresh=1':'')),dvmWorkingSourceStatus:y=>req('?academicYear='+y+'&sourceStatus=1'),dvmWorkingCandidates:(y,s)=>req('?academicYear='+y+'&sourceId='+s),dvmWorkingCommand:b=>req('',b)};
 },{uid,id});
 for(const name of ['faculty-name','faculty-route-access','teaching-assignments'])await page.addScriptTag({path:path.join(frontend,'scripts',name+'.js')});
 await page.locator('#app').waitFor({state:'visible'});
 return {page,errors,traffic,posts,previews,setEvents:v=>events=v,blockRetirement:()=>{historyBlocked=1;},plan:()=>plan,setFail:v=>fail=v,lose:()=>lose=true,setRows:r=>rows=r,setDown:v=>down=v,cooldown:ms=>waitMs=ms,originalBefore};
}
for(const device of DEVICES)test(device.name+' Post → To Do → assign → real policy calculation with lost response and no upstream write',{skip:!modulePath},async t=>{
 const browser=await launch(t),f=await open(browser,device),p=f.page;
 await p.locator('#dvm-working-tab').click();
 await p.locator('#dvm-course').selectOption(course);await p.locator('[data-dvm-post]').click();
 await p.locator('[data-dvm-task]').waitFor();assert.equal(f.plan().tasks[0].status,'todo');assert.equal(f.plan().tasks[0].workingDoe,0);assert.deepEqual(f.plan().tasks[0].assignments,[]);
 await p.locator('[data-dvm-edit]').click();await p.locator('[data-dvm-save]').waitFor();
 await p.locator('[name=link]').selectOption('0');await p.locator('[name=slots]').fill('1');await p.locator('[data-dvm-add]').click();await p.locator('[data-dvm-faculty]').selectOption(id);await p.locator('[data-dvm-role]').fill('Lab Primary');
 f.setFail(true);
 await p.locator('[data-dvm-save] button[type=submit]').click();
 await p.getByText('Working DOE could not be calculated. Nothing was saved.',{exact:true}).waitFor();
 assert.equal(f.plan().tasks[0].status,'todo');assert.equal(f.plan().tasks[0].workingDoe,0);
 assert.equal(await p.locator('[data-dvm-save] [name=link]').inputValue(),'0');f.setFail(false);
 f.lose();await p.locator('[data-dvm-save] button[type=submit]').click();await p.locator('[data-dvm-retry]').waitFor();assert.equal(f.plan().tasks[0].status,'done');
 await p.locator('[data-dvm-retry]').click();await p.locator('[data-dvm-task]').getByText('Done',{exact:true}).waitFor();
 assert.equal(f.posts[2].commandId,f.posts[3].commandId);assert.equal(f.plan().revision,2);assert.equal(f.plan().tasks[0].workingDoe,.385);
 assert.equal(JSON.stringify(FIXTURE.pawsSessions),f.originalBefore);assert.deepEqual(f.errors,[]);
 f.setDown(true);await p.clock.fastForward(31_000);await p.getByText(/Source unavailable. Saved plans are preserved/).waitFor();assert.equal(f.plan().tasks[0].workingDoe,.385);assert.equal(f.plan().tasks[0].status,'done');assert.equal(f.plan().revision,2);f.setDown(false);
 f.setRows([{...source,id:'replacement',version:'v2'}]);
 await p.clock.fastForward(31_000);
 await p.getByText('Source Review',{exact:true}).waitFor();
 assert.equal(f.plan().tasks.find(t=>t.source.id===source.id).workingDoe,.385);
 assert.equal(f.plan().tasks.find(t=>t.source.id==='replacement').workingDoe,0);
 assert.equal(JSON.stringify(FIXTURE.pawsSessions),f.originalBefore);
 assert.ok(f.traffic.some(q=>q.method==='POST'&&new URL(q.url).pathname==='/api/v1/dvm-working'));
 assert.equal(f.traffic.filter(q=>new URL(q.url).hostname!=='paws-fixture.test').length,0,'browser never contacted DVM');
 assert.equal(f.traffic.filter(q=>q.method==='POST'&&new URL(q.url).pathname!=='/api/v1/dvm-working').length,0);
 await p.locator('[data-view=queue]').click();assert.equal(await p.locator('#dvm-view').isVisible(),false);
});
test('non-Owner direct ADFA General never sees the Lab/DVM Working entry',{skip:!modulePath},async t=>{
 const browser=await launch(t),f=await open(browser,DEVICES[0],'general');
 await f.page.waitForTimeout(400);assert.equal(await f.page.locator('#dvm-working-tab').isVisible(),false);assert.deepEqual(f.posts,[]);
});

for(const device of DEVICES)test(device.name+' incomplete draft survives close and reopen without DOE',{skip:!modulePath},async t=>{
 const browser=await launch(t),f=await open(browser,device),p=f.page;
 await p.locator('#dvm-working-tab').click();
 await p.locator('#dvm-course').selectOption(course);await p.locator('[data-dvm-post]').click();
 await p.locator('[data-dvm-edit]').click();await p.locator('[name=slots]').fill('2');
 await p.locator('[data-dvm-add]').click();await p.locator('[data-dvm-role]').fill('Lab');
 await p.clock.fastForward(1000);
 await p.getByText(/Draft saved/).waitFor();
 assert.equal(f.plan().tasks[0].workingDoe,0);
 assert.equal(f.plan().tasks[0].status,'todo');
 await p.locator('[data-dvm-close]').click();
 await p.locator('[data-dvm-edit]').click();
 assert.equal(await p.locator('[name=slots]').inputValue(),'2');
 assert.equal(await p.locator('[data-dvm-role]').inputValue(),'Lab');
 assert.deepEqual(f.errors,[]);
});

for(const device of DEVICES)test(device.name+' publish is separate from explicit activation and return to Original PAWS',{skip:!modulePath},async t=>{
 const browser=await launch(t),f=await open(browser,device),p=f.page;
 p.on('dialog',dialog=>dialog.accept());
 await p.locator('#dvm-working-tab').click();
 await p.locator('[data-edition=publish]').click();
 await p.locator('#dvm-target').waitFor();
 assert.equal(await p.locator('.session-card strong').first().innerText(),'Original PAWS');
 await p.locator('#dvm-target').selectOption('1');
 await p.locator('[data-edition=switch]').click();
 await p.locator('.session-card strong').getByText('Version 1',{exact:true}).or(p.locator('strong').filter({hasText:'Version 1'})).first().waitFor();
 await p.locator('#dvm-target').selectOption('0');
 await p.locator('[data-edition=switch]').click();
 await p.locator('strong').filter({hasText:'Original PAWS'}).first().waitFor();
 assert.deepEqual(f.posts.map(x=>[x.action,x.edition]),[['publish',0],['switch',1],['switch',0]]);
 assert.deepEqual(f.errors,[]);
});

async function capture(page,name){
 const dir=process.env.PAWS_UI_SCREENSHOT_DIR;
 if(dir)await page.locator('#dvm-view').screenshot({path:path.join(dir,name+'.png'),scale:'css',animations:'disabled'});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'no document overflow');
}
for(const device of DEVICES)test(device.name+' one planner imports, confirms a surname, previews a batch and reviews workload before publication',{skip:!modulePath},async t=>{
 const browser=await launch(t),f=await open(browser,device,'general',true),p=f.page;
 p.setDefaultTimeout(6000);
 p.on('dialog',dialog=>dialog.accept());
 await p.locator('#dvm-working-tab').click();
 await p.locator('[data-desk=import]').click();
 await p.locator('[data-desk=all-courses]').check();
 await capture(p,device.name+'-import');
 assert.equal(f.posts.length,0);
 await p.locator('[data-desk=post]').click();
 const task=p.locator('[data-dvm-task]');
 await task.waitFor();
 assert.equal(f.plan().tasks[0].workingDoe,0);
 await capture(p,device.name+'-review');
 await p.locator('[data-identify]').click();
 await p.locator('[data-find-person]').fill('Bovine');
 assert.equal(await p.locator('[data-person-choice] option').count(),2);
 await p.locator('[data-person-choice]').selectOption(id);
 await p.locator('[data-desk=verify]').click();
 await task.getByText('Lindqvist, Avery',{exact:true}).first().waitFor();
 assert.deepEqual(f.plan().tasks[0].assignments,[]);
 await p.locator('[data-item]').check();
 await p.locator('[data-batch-role]').fill('Lab Primary');
 await p.locator('[data-desk=preview]').click();
 await p.locator('[data-desk=confirm]').waitFor();
 await capture(p,device.name+'-confirm');
 assert.equal(f.plan().tasks[0].workingDoe,0);
 f.lose();await p.locator('[data-desk=confirm]').click();
 await p.locator('[data-dvm-retry]').click();
 await p.locator('[data-nav=doe]').click();
 await p.getByText('5.3850',{exact:true}).waitFor();
 assert.equal(f.plan().tasks[0].workingDoe,.385);
 assert.equal(f.plan().revision,3);
 const confirms=f.posts.filter(x=>x.action==='assignBatch');
 assert.equal(confirms.length,2);
 assert.deepEqual(confirms[0],confirms[1]);
 await capture(p,device.name+'-doe');
 await p.locator('[data-nav=versions]').click();
 await p.locator('[data-version-name]').fill('Winter review');
 await p.locator('[data-edition=publish]').click();
 await p.getByText('Version 1',{exact:true}).first().waitFor();
 assert.equal(await p.locator('[data-edition=switch],#dvm-target').count(),0);
 assert.equal(f.posts.at(-1).name,'Winter review');
 assert.equal(f.posts.at(-1).action,'publish');
 assert.deepEqual(f.errors,[]);
 assert.ok(f.traffic.every(q=>new URL(q.url).hostname==='paws-fixture.test'));
});
for(const device of DEVICES)test(device.name+' missing instructor, search and manual batch, Owner previews a switch without changing Original first',{skip:!modulePath},async t=>{
 const browser=await launch(t),f=await open(browser,device,'owner',true),p=f.page;
 p.setDefaultTimeout(6000);
 p.on('dialog',dialog=>dialog.accept());
 f.setRows([{...source,suggestions:[],requiredInstructors:null}]);
 await p.locator('#dvm-working-tab').click();
 await p.locator('[data-desk=import]').click();
 await p.locator('[data-import-course]').check();
 await p.locator('[data-desk=post]').click();
 await p.locator('[data-item]').check();
 await p.locator('[data-batch-mode]').selectOption('manual');
 await p.locator('[data-find-person]').fill('large animal');
 await p.locator('[data-person-choice]').selectOption(id);
 await p.locator('[data-batch-count]').fill('1');
 await p.locator('[data-batch-role]').fill('Lab Primary');
 await p.locator('[data-desk=preview]').click();
 await p.locator('[data-desk=confirm]').click();
 await p.locator('[data-nav=assignments]').click();
 await p.locator('[data-dvm-task]').getByText('Done',{exact:true}).waitFor();
 await p.locator('[data-nav=versions]').click();
 await p.locator('[data-edition=publish]').click();
 await p.locator('#dvm-target').selectOption('1');
 await p.locator('[data-desk=impact]').click();
 await p.locator('[data-edition=switch]').waitFor();
 assert.equal(f.posts.at(-1).action,'impact');
 await p.locator('#office-theme-toggle').click();
 await capture(p,device.name+'-version-dark');
 await p.locator('[data-edition=switch]').click();
 await p.locator('#dvm-target option[value="0"]').waitFor({state:'attached'});
 assert.equal(f.posts.at(-1).action,'switch');
 assert.equal(f.posts.at(-1).impactKey,'a'.repeat(64));
 f.blockRetirement();
 await p.locator('#dvm-target').selectOption('0');
 await p.locator('[data-desk=impact]').click();
 await p.getByText(/swap history/i).first().waitFor();
 assert.equal(await p.locator('[data-edition=switch]').count(),0);
 assert.equal(f.posts.at(-1).action,'impact');
 assert.deepEqual(f.errors,[]);
});

for(const device of DEVICES)test(device.name+' saved drafts can be reopened in the real planning queue and checked before assigning',{skip:!modulePath},async t=>{
 const browser=await launch(t),f=await open(browser,device,'owner',true),p=f.page;
 p.setDefaultTimeout(6000);
 await p.locator('#dvm-working-tab').click();
 await p.locator('[data-desk=import]').click();
 await p.locator('[data-import-course]').check();
 await p.locator('[data-desk=post]').click();
 await p.locator('[data-dvm-edit]').click();
 await p.locator('[name=link]').selectOption('0');
 await p.locator('[data-dvm-add]').click();
 await p.locator('[data-picker]').fill('Bovine');
 await p.locator('[data-dvm-faculty]').selectOption(id);
 await p.locator('[data-dvm-role]').fill('Lab Primary');
 await p.clock.fastForward(1000);
 await p.getByText(/Draft saved/).waitFor();
 await p.locator('[data-dvm-close]').click();
 await p.getByRole('button',{name:'Resume draft'}).click();
 assert.equal(await p.locator('[data-dvm-faculty]').inputValue(),id);
 assert.equal(await p.locator('[data-dvm-role]').inputValue(),'Lab Primary');
 await p.locator('[data-check-slot]').click();
 await p.locator('[data-slot-status]').getByText(/No PAWS conflict found/).waitFor();
 await capture(p,device.name+'-edit');
 assert.equal(f.plan().tasks[0].workingDoe,0);
 await p.locator('[data-dvm-save] button[type=submit]').click();
 await p.getByText(/All sessions are staffed/).waitFor();
 assert.equal(f.plan().tasks[0].workingDoe,.385);
 assert.deepEqual(f.errors,[]);
});

for(const device of DEVICES)test(device.name+' a late Owner response cannot reopen Lab/DVM after a same-account downgrade',{skip:!modulePath},async t=>{
 const browser=await launch(t),f=await open(browser,device,'owner',true),p=f.page;
 p.setDefaultTimeout(6000);
 await p.evaluate(()=>{
  const api=window.UCVM_PAWS_DATA,load=api.dvmWorkingState;
  api.dvmWorkingState=async(...args)=>{
   const result=await load(...args);
   await new Promise(resolve=>{window.finishPriorRead=resolve;});
   return result;
  };
 });
 await p.locator('#dvm-working-tab').click();
 await p.waitForFunction(()=>typeof window.finishPriorRead==='function');
 await p.evaluate(async()=>{
  await window.changeTestAuth({uid:'owner',role:'faculty'});
  window.finishPriorRead();
 });
 await p.getByText('No publication exists for this academic year yet.').waitFor();
 assert.equal(await p.locator('#dvm-working-tab').count(),0);
 assert.equal(await p.locator('#dvm-working-content').textContent(),'');
 assert.equal(f.posts.length,0);
 assert.deepEqual(f.errors,[]);
});

for(const device of DEVICES)test(device.name+' signing out before autosave prevents an old draft reaching the next account',{skip:!modulePath},async t=>{
 const browser=await launch(t),f=await open(browser,device,'owner',true),p=f.page;
 p.setDefaultTimeout(6000);
 await p.locator('#dvm-working-tab').click();
 await p.locator('[data-desk=import]').click();
 await p.locator('[data-import-course]').check();
 await p.locator('[data-desk=post]').click();
 await p.locator('[data-dvm-edit]').click();
 await p.locator('[name=slots]').waitFor();
 await p.evaluate(async()=>{
  const slots=document.querySelector('[name=slots]');
  slots.value='2';
  slots.dispatchEvent(new Event('input',{bubbles:true}));
  if(!document.querySelector('[data-draft-status]').textContent.includes('Unsaved'))throw Error('Draft was not queued');
  await window.changeTestAuth(null);
  await window.changeTestAuth({uid:'next-faculty',role:'faculty'});
 });
 await p.clock.fastForward(31000);
 await p.getByText('No publication exists for this academic year yet.').waitFor();
 assert.equal(await p.locator('#dvm-working-tab').count(),0);
 assert.equal(await p.locator('#dvm-working-content').textContent(),'');
 assert.deepEqual(f.posts.map(r=>r.action),['import']);
 assert.equal(f.plan().revision,1);
 assert.deepEqual(f.errors,[]);
});

for(const device of DEVICES)for(const hours of [0,2])test(device.name+' credited hours survive preview and queue reload, hours='+hours,{skip:!modulePath},async t=>{
 const browser=await launch(t),f=await open(browser,device,'owner',true,hours),p=f.page;
 const expected=hours*.21;
 p.setDefaultTimeout(6000);
 p.on('dialog',dialog=>dialog.accept());
 f.setRows([{...source,suggestions:[],requiredInstructors:1}]);
 await p.locator('#dvm-working-tab').click();
 await p.locator('[data-desk=import]').click();
 await p.locator('[data-import-course]').check();
 await p.locator('[data-desk=post]').click();
 await p.locator('[data-item]').check();
 await p.locator('[data-batch-mode]').selectOption('manual');
 await p.locator('[data-person-choice]').selectOption(id);
 await p.locator('[data-batch-count]').fill('1');
 await p.locator('[data-batch-role]').fill('Lab Primary');
 await p.locator('[data-desk=preview]').click();
 await p.locator('[data-desk=confirm]').waitFor();
 assert.ok((await p.locator('#dvm-view').innerText()).includes(expected.toFixed(4)+' Working DOE'));
 assert.equal(f.plan().tasks[0].workingDoe,0);
 await p.locator('[data-desk=confirm]').click();
 await p.locator('[data-nav=assignments]').click();
 await p.locator('[data-dvm-task]').getByText('Done',{exact:true}).waitFor();
 assert.ok((await p.locator('[data-dvm-task]').innerText()).includes(expected.toFixed(4)+' DOE'));
 assert.equal(f.plan().tasks[0].workingDoe,expected);
 assert.doesNotMatch(JSON.stringify(f.posts),/creditedHours/i);
 assert.deepEqual(f.errors,[]);
 assert.ok(f.traffic.every(q=>new URL(q.url).hostname==='paws-fixture.test'));
});


for(const device of DEVICES)test(device.name+' work queue displays three exact source people and staffing count without Identify or assignment',{skip:!modulePath},async t=>{
 const browser=await launch(t),f=await open(browser,device,'owner',true),p=f.page;
 p.setDefaultTimeout(6000);
 const raw='Avery Lindqvist, Kwame Baptiste, Nola Šimek';
 f.setRows([{...source,suggestions:[raw],requiredInstructors:3,
   suggestionGroups:[{role:'primary',labels:[raw],displayOnly:false},{role:'finalized',labels:['Lindqvist, Avery'],displayOnly:false}]}]);
 await p.locator('#dvm-working-tab').click();
 await p.locator('[data-desk=import]').click();await p.locator('[data-desk=all-courses]').check();
 await p.locator('[data-desk=post]').click();
 const task=p.locator('[data-dvm-task]');await task.waitFor();
 for(const name of ['Lindqvist, Avery','Baptiste, Kwame','Šimek, Nola'])assert.equal(await task.getByText(name,{exact:true}).count(),1);
 assert.equal(await task.locator('[data-identify]').count(),0);
 assert.equal(await task.getByText('Suggested · 3 people',{exact:true}).count(),1);
 assert.ok((await task.innerText()).includes('0 of 3 staffed'));
 assert.ok((await task.innerText()).includes('Source role: Primary · Status: Finalized'));
 assert.deepEqual(f.plan().tasks[0].assignments,[]);assert.equal(f.plan().tasks[0].workingDoe,0);
 await capture(p,device.name+'-three-source-people');
 await task.locator('[data-dvm-edit]').click();
 assert.equal(await p.locator('[name=slots]').inputValue(),'3');
 assert.equal(await p.locator('[data-dvm-faculty]').count(),3);
 assert.deepEqual(await p.locator('[data-dvm-role]').evaluateAll(ns=>ns.map(n=>n.value)),Array(3).fill('Lab Primary'));
 assert.deepEqual(f.plan().tasks[0].assignments,[]);assert.equal(f.plan().tasks[0].workingDoe,0);
 assert.equal(f.plan().tasks[0].draft,undefined);assert.deepEqual(f.posts.map(c=>c.action),['import']);
 assert.deepEqual(f.errors,[]);
 assert.equal(JSON.stringify(FIXTURE.pawsSessions),f.originalBefore);
 assert.ok(f.traffic.every(q=>new URL(q.url).hostname==='paws-fixture.test'));
});

for(const device of DEVICES)test(device.name+' only one unknown parsed source name needs Identify; unclear comma group cannot become one faculty',{skip:!modulePath},async t=>{
 const browser=await launch(t),f=await open(browser,device,'owner',true),p=f.page;
 p.setDefaultTimeout(6000);
 f.setRows([{...source,suggestions:['Avery Lindqvist, Unknown Visitor; Unlisted Person, Other Visitor'],requiredInstructors:null}]);
 await p.locator('#dvm-working-tab').click();
 await p.locator('[data-desk=import]').click();await p.locator('[data-desk=all-courses]').check();
 await p.locator('[data-desk=post]').click();
 const task=p.locator('[data-dvm-task]');await task.waitFor();
 assert.equal(await task.locator('[data-identify]').count(),1);
 assert.equal(await task.getByText('Suggested · 2 people',{exact:true}).count(),1);
 assert.ok((await task.innerText()).includes('Staffing count needed'));
 assert.ok((await task.innerText()).includes('Review source name separators'));
 await task.locator('[data-identify]').click();
 await p.getByRole('heading',{name:'Who is “Unknown Visitor” on '+course+'?'}).waitFor();
 await p.locator('[data-person-choice]').selectOption(FIXTURE.faculty.kwame);
 await p.locator('[data-desk=verify]').click();
 await task.getByText('Baptiste, Kwame',{exact:true}).waitFor();
 assert.equal(await task.getByText('Lindqvist, Avery',{exact:true}).count(),1);
 assert.deepEqual(f.plan().tasks[0].assignments,[]);
 assert.equal(f.plan().tasks[0].workingDoe,0);
 assert.deepEqual(f.errors,[]);
 await capture(p,device.name+'-source-name-review');
});

for(const device of DEVICES)for(const first of [true,false])
 test(device.name+' reviewed aliases share one suggestion and keep separate correction actions, exact '+(first?'first':'last'),{skip:!modulePath},async t=>{
  const browser=await launch(t),f=await open(browser,device,first?'owner':'general',true),p=f.page;
  const aliases=['Lindqvist','A. Lindqvist'],full='Avery Lindqvist';
  const labels=first?[full,...aliases]:[...aliases,full];
  f.setRows([{...source,requiredInstructors:1,suggestions:labels,
   suggestionGroups:labels.map((label,i)=>({role:['primary','secondary','finalized'][i],labels:[label]}))}]);
  await p.locator('#dvm-working-tab').click();
  await p.locator('[data-desk=import]').click();await p.locator('[data-desk=all-courses]').check();
  await p.locator('[data-desk=post]').click();
  const task=p.locator('[data-dvm-task]');
  async function selectName(button,raw,facultyId){
   await button.click();
   await p.getByRole('heading',{name:'Who is “'+raw+'” on '+course+'?'}).waitFor();
   await p.locator('[data-person-choice]').selectOption(facultyId);
   await p.locator('[data-desk=verify]').click();await task.waitFor();
   assert.equal(f.posts.at(-1).raw,raw);
   assert.equal(f.posts.at(-1).action,'identify');
  }
  for(const raw of aliases)await selectName(task.getByText('Check name',{exact:true}).first(),raw,id);
  assert.equal(await task.getByText('Suggested · 1 person',{exact:true}).count(),1);
  assert.equal(await task.getByText('Lindqvist, Avery',{exact:true}).count(),1);
  assert.ok((await task.innerText()).includes('Source role: Primary, Secondary · Status: Finalized'));
  assert.equal(await task.getByRole('button',{name:'Change match',exact:true}).count(),2);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  await capture(p,device.name+'-alias-'+(first?'first':'last'));
  for(const raw of aliases){
   const group=task.getByRole('group',{name:'Source name '+raw,exact:true});
   const change=group.getByRole('button',{name:'Change match',exact:true});
   await selectName(change,raw,FIXTURE.faculty.kwame);
   assert.equal(await task.getByText('Suggested · 2 people',{exact:true}).count(),1);
   assert.equal(await task.getByText('Baptiste, Kwame',{exact:true}).count(),1);
   assert.equal(f.plan().tasks[0].verifiedNames.find(n=>n.raw!==raw).facultyId,id);
   await selectName(change,raw,id);
  }
  assert.equal(await task.getByText('Ready to confirm',{exact:true}).count(),1);
  assert.ok((await task.innerText()).includes('0 of 1 staffed'));
  await task.locator('[data-item]').check();await p.locator('[data-batch-role]').fill('Lab Primary');
  await p.locator('[data-desk=preview]').click();await p.locator('[data-desk=confirm]').waitFor();
  assert.deepEqual(f.plan().tasks[0].assignments,[]);assert.equal(f.plan().tasks[0].workingDoe,0);
  assert.ok(f.posts.every(cmd=>['import','identify','checkBatch'].includes(cmd.action)));
  assert.equal(JSON.stringify(FIXTURE.pawsSessions),f.originalBefore);assert.deepEqual(f.errors,[]);
  assert.ok(f.traffic.every(q=>new URL(q.url).hostname==='paws-fixture.test'));
 });

for(const device of DEVICES){
 test(device.name+' a displaced confirmation is visible and requires individual assignment after refresh', {skip:!modulePath},async t=>{
  const browser=await launch(t),f=await open(browser,device,'owner',true),p=f.page;
  p.setDefaultTimeout(6000);
  f.setRows([{...source,suggestions:['Baptiste'],requiredInstructors:1}]);
  await p.locator('#dvm-working-tab').click();
  await p.locator('[data-desk=import]').click();
  await p.locator('[data-import-course]').check();
  await p.locator('[data-desk=post]').click();
  await p.locator('[data-identify]').click();
  await p.locator('[data-person-choice]').selectOption(FIXTURE.faculty.kwame);
  await p.locator('[data-desk=verify]').click();
  await p.locator('[data-desk=matches]').waitFor();
  f.setRows([{...source,suggestions:['Avery Lindqvist'],requiredInstructors:1}]);
  await p.locator('[data-view=queue]').click();
  await p.locator('#dvm-working-tab').click();
  await p.locator('[data-nav=queue]').click();
  const task=p.locator('[data-dvm-task]');await task.waitFor();
  const text=await task.innerText();
  assert.match(text,/Previously confirmed/);
  assert.match(text,/Baptiste, Kwame/);assert.match(text,/Lindqvist, Avery/);
  assert.equal(await p.locator('[data-item],[data-desk=matches]').count(),0);
  assert.equal(f.plan().tasks[0].workingDoe,0);
  const query=p.locator('[data-filter=query]');
  await query.fill('Baptiste');
  await query.press('End');await p.keyboard.type(', K');
  assert.equal(await query.inputValue(),'Baptiste, K');
  assert.equal(await query.evaluate(el=>el===document.activeElement),true);
  assert.equal(await task.count(),1);
  await query.fill('Nonexistent');assert.equal(await task.count(),0);
  await query.clear();assert.equal(await task.count(),1);
  await query.fill('Kwame');assert.equal(await task.count(),1);
  assert.deepEqual(f.errors,[]);
  await capture(p,device.name+'-prior-match');
  await task.getByRole('button',{name:'Review & assign',exact:true}).click();
  await p.locator('[data-dvm-add]').click();
  await p.locator('[name=link]').selectOption('0');
  await p.locator('[data-dvm-faculty]').selectOption(FIXTURE.faculty.kwame);
  await p.locator('[data-dvm-role]').fill('Lab Primary');
  await p.clock.fastForward(1100);
  await p.getByText(/Draft saved/).first().waitFor();
  f.cooldown(2300);
  const save=p.locator('[data-dvm-save] button[type=submit]');
  await save.click();await p.locator('#dvm-working-content [role=alert]').waitFor();
  assert.equal(await p.locator('[data-dvm-faculty]').inputValue(),FIXTURE.faculty.kwame);
  assert.equal(await p.locator('[data-dvm-role]').inputValue(),'Lab Primary');
  assert.equal(f.plan().tasks[0].workingDoe,0);
  f.cooldown(0);await p.clock.fastForward(3500);
  assert.equal(f.posts.filter(x=>x.action==='assign').length,1);
  await save.click();await p.getByText(/All sessions are staffed/).first().waitFor();
  assert.equal(f.plan().tasks[0].assignments[0].facultyId,FIXTURE.faculty.kwame);
  assert.equal(f.plan().tasks[0].workingDoe,.385);
  assert.deepEqual(f.errors,[]);assert.equal(JSON.stringify(FIXTURE.pawsSessions),f.originalBefore);
 });
 test(device.name+' a source cooldown preserves the batch preview until explicit reconfirmation',{skip:!modulePath},async t=>{
  const browser=await launch(t),f=await open(browser,device,'owner',true),p=f.page;
  p.setDefaultTimeout(6000);
  f.setRows([{...source,suggestions:['Avery Lindqvist'],requiredInstructors:1}]);
  await p.locator('#dvm-working-tab').click();
  await p.locator('[data-desk=import]').click();
  await p.locator('[data-import-course]').check();
  await p.locator('[data-desk=post]').click();
  await p.locator('[data-desk=matches]').click();
  await p.locator('[data-batch-role]').fill('Lab Primary');
  await p.locator('[data-desk=preview]').click();
  const save=p.locator('[data-desk=confirm]');await save.waitFor();
  f.cooldown(3900);await save.click();
  await p.locator('#dvm-working-content [role=alert]').waitFor();
  assert.equal(await save.count(),1);
  assert.match(await p.locator('.dv-review-list').innerText(),/Lindqvist, Avery/);
  assert.equal(f.plan().tasks[0].workingDoe,0);
  await capture(p,device.name+'-source-cooldown');
  f.cooldown(0);await p.clock.fastForward(4500);
  assert.equal(f.posts.filter(c=>c.action==='assignBatch').length,1);
  await save.click();await p.getByText(/All sessions are staffed/).first().waitFor();
  const attempts=f.posts.filter(c=>c.action==='assignBatch');
  assert.equal(attempts.length,2);assert.equal(attempts[0].previewKey,attempts[1].previewKey);
  assert.deepEqual(attempts[0].items,attempts[1].items);
  assert.equal(f.plan().tasks[0].workingDoe,.385);
  assert.deepEqual(f.errors,[]);
 });
}

for(const device of DEVICES)test(device.name+' legacy confirmation is not cleared by finding the same Faculty in secondary', {skip:!modulePath},async t=>{
 const browser=await launch(t),f=await open(browser,device,'owner',true),p=f.page;
 p.setDefaultTimeout(6000);
 f.setRows([{...source,suggestions:['Baptiste','Kwame Baptiste'],requiredInstructors:2}]);
 await p.locator('#dvm-working-tab').click();
 await p.locator('[data-desk=import]').click();
 await p.locator('[data-import-course]').check();
 await p.locator('[data-desk=post]').click();
 await p.locator('[data-identify]').click();
 await p.locator('[data-person-choice]').selectOption(FIXTURE.faculty.kwame);
 await p.locator('[data-desk=verify]').click();
 await p.locator('[data-dvm-task]').getByRole('button',{name:'Change match'}).waitFor();
 f.setRows([{...source,suggestions:['Avery Lindqvist','Kwame Baptiste'],requiredInstructors:2,
  suggestionGroups:[{role:'primary',labels:['Avery Lindqvist']},{role:'secondary',labels:['Kwame Baptiste']}]}]);
 await p.locator('[data-view=queue]').click();
 await p.locator('#dvm-working-tab').click();
 await p.locator('[data-nav=queue]').click();
 const card=p.locator('[data-dvm-task]');await card.waitFor();
 const text=await card.innerText();
 assert.match(text,/Previously confirmed/);
 assert.match(text,/Primary/);assert.match(text,/Secondary/);
 assert.match(text,/Lindqvist, Avery/);assert.match(text,/Baptiste, Kwame/);
 assert.equal(await card.locator('[data-item],[data-identify]').count(),0);
 assert.equal(await p.locator('[data-desk=matches]').count(),0);
 assert.equal(f.plan().tasks[0].workingDoe,0);
 assert.deepEqual(f.plan().tasks[0].assignments,[]);
 await capture(p,device.name+'-secondary-role');
 await card.getByRole('button',{name:'Review & assign'}).click();
 await p.locator('[data-dvm-add]').waitFor();
 assert.equal(await p.locator('[data-dvm-faculty]').count(),0);
 assert.deepEqual(f.errors,[]);
});

for(const device of DEVICES){
 test(device.name+' waiting for a fresh check restores autosave even on immediate submit',{skip:!modulePath},async t=>{
  const browser=await launch(t),f=await open(browser,device,'owner',true),p=f.page;
  p.setDefaultTimeout(6000);
  await p.locator('#dvm-working-tab').click();
  await p.locator('[data-desk=import]').click();
  await p.locator('[data-import-course]').check();
  await p.locator('[data-desk=post]').click();
  await p.locator('[data-dvm-edit]').click();
  await p.locator('[data-dvm-add]').click();
  await p.locator('[name=link]').selectOption('0');
  await p.locator('[data-dvm-faculty]').selectOption(id);
  f.cooldown(14700);
  // Trigger submit in the same browser task, before the draft debounce can fire.
  await p.locator('[data-dvm-role]').evaluate(input=>{
   input.value='Lab Primary';input.dispatchEvent(new Event('input',{bubbles:true}));input.form.requestSubmit();
  });
  const notice=p.locator('#dvm-working-content [role=alert]');await notice.waitFor();
  assert.match(await notice.innerText(),/15 seconds.*Save again without reloading/);
  await p.clock.fastForward(1000);
  await p.getByText(/Draft saved/).first().waitFor();
  const task=f.plan().tasks[0];
  assert.equal(task.status,'todo');assert.equal(task.workingDoe,0);
  assert.deepEqual(task.draft.assignments,[{facultyId:id,teachingRole:'Lab Primary'}]);
  assert.equal(await p.locator('[data-dvm-faculty]').inputValue(),id);
  assert.equal(await p.locator('[data-dvm-role]').inputValue(),'Lab Primary');
  f.cooldown(0);await p.clock.fastForward(14500);
  assert.equal(f.posts.filter(c=>c.action==='assign').length,1);
  await p.locator('[data-dvm-save] button[type=submit]').click();
  await p.getByText(/All sessions are staffed/).first().waitFor();
  assert.equal(f.plan().tasks[0].workingDoe,.385);
  assert.equal(f.plan().tasks[0].draft,undefined);assert.deepEqual(f.errors,[]);
 });
 test(device.name+' stale confirmation after cooldown closes the preview without applying the old batch',{skip:!modulePath},async t=>{
  const browser=await launch(t),f=await open(browser,device,'owner',true),p=f.page;
  p.setDefaultTimeout(6000);
  const initial={...source,suggestions:['Avery Lindqvist'],requiredInstructors:1};
  f.setRows([initial]);
  await p.locator('#dvm-working-tab').click();
  await p.locator('[data-desk=import]').click();
  await p.locator('[data-import-course]').check();
  await p.locator('[data-desk=post]').click();
  await p.locator('[data-desk=matches]').click();
  await p.locator('[data-batch-role]').fill('Lab Primary');
  await p.locator('[data-desk=preview]').click();
  const confirm=p.locator('[data-desk=confirm]');await confirm.waitFor();
  const before=structuredClone(f.plan());
  f.cooldown(14700);await confirm.click();
  const alert=p.locator('#dvm-working-content [role=alert]');await alert.waitFor();
  assert.match(await alert.innerText(),/15 seconds.*Confirm again without reloading/);
  assert.equal(await confirm.count(),1);assert.deepEqual(f.plan(),before);
  f.setRows([{...initial,start:'13:15',version:'v2'}]);
  f.cooldown(0);await p.clock.fastForward(15000);
  assert.equal(f.posts.filter(c=>c.action==='assignBatch').length,1);
  await confirm.click();
  await alert.filter({hasText:/selected session changed/i}).waitFor();
  assert.equal(await confirm.count(),0);assert.deepEqual(f.plan(),before);
  assert.equal(f.posts.filter(c=>c.action==='assignBatch').length,2);
  assert.deepEqual(f.errors,[]);
 });
}

for(const device of DEVICES)test(device.name+' local version and explicit blocked Lab/DVM preparation are separate',{skip:!modulePath},async t=>{
 const browser=await launch(t),f=await open(browser,device,'general',true,null,true),p=f.page;
 p.setDefaultTimeout(8000);p.on('dialog',d=>d.accept());
 f.setRows([{...source,suggestions:['Lindqvist, Avery'],requiredInstructors:1}]);
 await p.locator('#dvm-working-tab').click();await p.locator('[data-desk=import]').click();
 await p.locator('[data-desk=all-courses]').check();await p.locator('[data-desk=post]').click();
 await p.locator('[data-item]').check();await p.locator('[data-batch-role]').fill('Lab Primary');
 await p.locator('[data-desk=preview]').click();await p.locator('[data-desk=confirm]').click();
 await p.locator('[data-nav=versions]').click();await p.locator('[data-edition=publish]').click();
 await p.locator('[data-version]').waitFor();
 assert.equal(f.posts.filter(x=>x.action==='prepare').length,0);
 await p.locator('[data-version]').click();
 await p.locator('[data-desk=prepare-publication]').click();
 await p.getByText(/Prepared locally · Not sent/).waitFor();
 assert.equal(f.posts.filter(x=>x.action==='prepare').length,1);
 assert.equal(f.posts.at(-1).edition,1);
 assert.equal(await p.locator('[data-edition=switch]').count(),0);
 assert.ok(f.traffic.every(q=>new URL(q.url).hostname==='paws-fixture.test'));
 assert.deepEqual(f.errors,[]);
 await capture(p,device.name+'-publication-preparation');
});
for(const device of DEVICES)test(device.name+' P2 explicit per-person roles for three people produce one confirmed batch only',{skip:!modulePath},async t=>{
 const browser=await launch(t),f=await open(browser,device,'owner',true),p=f.page;p.setDefaultTimeout(3000);
 f.setRows([{...source,suggestions:['Avery Lindqvist; Kwame Baptiste; Nola Šimek'],requiredInstructors:3}]);
 await p.locator('#dvm-working-tab').click();await p.locator('[data-desk=import]').click();await p.locator('[data-desk=all-courses]').check();await p.locator('[data-desk=post]').click();
 const task=p.locator('[data-dvm-task]');await task.getByText('3 exact · 0 reviewed · 0 unresolved labels').waitFor();
 await task.locator('[data-item]').check();const roles=p.locator('[data-person-role]');assert.equal(await roles.count(),3);
 for(let i=0;i<3;i++){assert.equal(await roles.nth(i).inputValue(),'');await roles.nth(i).fill(i===0?'Lab Primary':'Lab Secondary');}
 await p.locator('[data-desk=preview]').click();await p.locator('[data-desk=confirm]').waitFor();
 assert.equal(f.plan().tasks[0].workingDoe,0);assert.equal(f.posts.filter(x=>x.action==='assignBatch').length,0);
 await capture(p,device.name+'-p2-multi-role');await p.locator('[data-desk=confirm]').click();
 await p.getByText('Assignments and Working DOE saved.',{exact:true}).waitFor();await p.locator('[data-nav=assignments]').click();await p.locator('[data-dvm-task] .dv-done').waitFor();
 const result=f.plan().tasks[0];assert.equal(result.assignments.length,3);
 assert.deepEqual(result.assignments.map(a=>a.teachingRole),['Lab Primary','Lab Secondary','Lab Secondary']);
 assert.equal(f.posts.filter(x=>x.action==='assignBatch').length,1);assert.deepEqual(f.errors,[]);assert.ok(f.traffic.every(q=>new URL(q.url).hostname==='paws-fixture.test'));
});

for(const device of DEVICES)test(device.name+' idle unchanged source checks do not reload all planning data or write',{skip:!modulePath},async t=>{
 const browser=await launch(t),f=await open(browser,device,'owner',true),p=f.page;
 p.setDefaultTimeout(5000);
 await p.locator('#dvm-working-tab').click();
 await p.locator('[data-desk=import]').waitFor();
 const index=f.traffic.length;
 const status=p.waitForResponse(r=>r.url().includes('sourceStatus=1'),{timeout:5000});
 await p.clock.fastForward(31_000);await status; await p.locator('[data-source-check]').waitFor();
 const reads=f.traffic.slice(index).filter(q=>q.url.includes('academicYear='));
 assert.equal(reads.length,1);assert.ok(reads[0].url.includes('sourceStatus=1'));assert.equal(f.posts.length,0);
 // Simulate this tab no longer being visible. Any old timer must remain idle.
 await p.evaluate(()=>Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'}));
 await p.clock.fastForward(31_000);await p.evaluate(()=>new Promise(resolve=>setTimeout(resolve,0)));
 assert.equal(f.traffic.slice(index).filter(q=>q.url.includes('academicYear=')).length,1);
 assert.deepEqual(f.errors,[]);
});

for(const device of DEVICES)test(device.name+' Identify suggests but never selects, confirms checked occurrences with their own roles only',{skip:!modulePath},async t=>{
 const browser=await launch(t),f=await open(browser,device,'owner',true,null,false,shortNameRoster),p=f.page;
 p.setDefaultTimeout(6000);
 const documents=['primaryInstructor','secondaryInstructor','instructorProposed','primaryInstructor'].map((field,i)=>{
   const sourceFields={academicCycle:'2026-2027',course,type:'LAB',startTime:source.start,endTime:source.end,
    date:'2026-12-1'+i,topic:source.topic,group:'Group '+(i+1),[field]:i===3?'M. Márquez':'Z. Márquez'};
   return {name:'projects/timetable-23438/databases/(default)/documents/sessions/row-'+i,updateTime:'2026-12-01T12:00:0'+i+'Z',
     fields:Object.fromEntries(Object.entries(sourceFields).map(([k,stringValue])=>[k,{stringValue}]))};
 });
 const calls=[];
 const read=createFirestoreSnapshot({synthetic:true,fetchImpl:async (url,{method})=>{
   assert.equal(url.hostname,'lab-dvm-fixture.invalid');
   calls.push(method);
   const second=url.searchParams.has('pageToken');
   return {ok:true,json:async()=>second?{documents:documents.slice(1)}:{documents:documents.slice(0,1),nextPageToken:'more'}};
 }});
 const {rows}=await read();
 assert.deepEqual(calls,['GET','GET']);
 f.setRows(rows);
 await p.locator('#dvm-working-tab').click();
 await p.locator('[data-desk=import]').click();await p.locator('[data-desk=all-courses]').check();
 await p.locator('[data-desk=post]').click();
 const card=i=>p.locator('[data-dvm-task]').filter({hasText:'Group '+(i+1)});
 const begin=async i=>{await card(i).locator('[data-identify]').click();await p.locator('[data-person-choice]').waitFor();};
 const picks=p.locator('[data-name-candidate]'), occurrences=p.locator('[data-name-occurrence]');
 const choice=p.locator('[data-person-choice]');
 await begin(3);
 assert.equal(await choice.inputValue(),'');assert.equal(await picks.count(),3);
 const hints=await picks.evaluateAll(nodes=>nodes.map(n=>n.closest('label').textContent));
 assert.match(hints[0],/Márquez, Maya.*initial/i);assert.match(hints[1],/Márquez, Mina.*initial/i);
 assert.match(hints[2],/Márquez, Zoe.*surname/i);
 assert.equal(await picks.evaluateAll(nodes=>nodes.some(n=>n.checked)),false);
 await p.locator('[data-desk=cancel-match]').click();
 assert.deepEqual(f.posts.map(b=>b.action),['import']);
 await begin(0);
 assert.equal(await choice.inputValue(),'');
 assert.equal(await occurrences.count(),3);
 assert.equal(await occurrences.evaluateAll(nodes=>nodes.filter(n=>n.checked).length),1);
 const sessions=await occurrences.evaluateAll(nodes=>nodes.map(n=>n.closest('label').textContent));
 for(const [i,role] of ['Primary','Secondary','Proposed'].entries()){
   assert.ok(sessions[i].includes(rows[i].date)&&sessions[i].includes(rows[i].group)&&sessions[i].includes(role));
 }
 assert.match(await picks.first().evaluate(n=>n.closest('label').textContent),/Márquez, Zoe.*initial/i);
 const heading=p.locator('.dv-match h3');
 if(process.env.PAWS_UI_SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.PAWS_UI_SCREENSHOT_DIR,device.name+'-identity-viewport.png'),scale:'css',animations:'disabled'});
 assert.equal(await heading.evaluate(h=>{
   const r=h.getBoundingClientRect();
   return r.y>=0&&r.bottom<innerHeight&&h.contains(document.elementFromPoint(r.x+5,r.y+r.height/2));
 }),true,'the source label stays visible below the office header');
 if(process.env.PAWS_UI_SCREENSHOT_DIR)await p.locator('.dv-match').screenshot({path:path.join(process.env.PAWS_UI_SCREENSHOT_DIR,device.name+'-identity-shortlist.png'),scale:'css',animations:'disabled'});
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
 await p.locator('[data-all-names]').check();await occurrences.nth(1).uncheck();
 await picks.first().check();
 assert.equal(await choice.inputValue(),shortNameRoster[2].facultyId);
 await p.locator('[data-find-person]').fill('Zoe Marquez');
 assert.equal(await p.locator('[data-person-choice] option').count(),2,'search by full name without the accent');
 assert.equal(await choice.inputValue(),'');
 await p.locator('[data-find-person]').fill('Lindqvist');
 assert.equal(await choice.inputValue(),'');
 assert.equal(await picks.first().isChecked(),false);
 await choice.selectOption(id);
 assert.equal(await choice.inputValue(),id);
 await picks.first().check();
 assert.equal(await choice.inputValue(),shortNameRoster[2].facultyId);
 assert.equal(await occurrences.nth(1).isChecked(),false);
 assert.deepEqual(f.posts.map(b=>b.action),['import']);
 await p.locator('[data-desk=verify]').click();
 await card(0).getByRole('button',{name:'Change match'}).waitFor();
 assert.deepEqual(f.posts.map(b=>b.action),['import','identify']);
 assert.deepEqual(f.posts[1].items,[rows[0],rows[2]].map(r=>({sourceId:r.id,sourceVersion:r.version})));
 const saved=f.plan().tasks;
 assert.deepEqual(saved.map(t=>t.verifiedNames?.[0]?.sourceRoles||[]),[['primary'],[],['proposed'],[]]);
 assert.ok(saved.every(t=>t.status==='todo'&&t.assignments.length===0&&t.workingDoe===0&&t.confirmedSlots==null));
 await begin(0);
 assert.equal(await occurrences.count(),1,'correction is scoped to the reviewed session');
 assert.match(await p.locator('.dv-match').innerText(),/Current match: Márquez, Zoe/);
 assert.equal(await choice.inputValue(),'');
 await p.locator('[data-desk=cancel-match]').click();
 assert.equal(f.posts.length,2);
 assert.deepEqual(f.errors,[]);
 assert.ok(f.traffic.every(q=>new URL(q.url).hostname==='paws-fixture.test'));
});

for(const device of DEVICES)test(device.name+' one initial stays unchecked, ambiguous groups give hints without a single-person action',{skip:!modulePath},async t=>{
 const browser=await launch(t),f=await open(browser,device,'general',true),p=f.page;
 p.setDefaultTimeout(6000);
 f.setRows([{...source,suggestions:['A. Lindqvist','K. Baptiste, Unknown Visitor'],requiredInstructors:0}]);
 await p.locator('#dvm-working-tab').click();
 await p.locator('[data-desk=import]').click();await p.locator('[data-desk=all-courses]').check();
 await p.locator('[data-desk=post]').click();
 const task=p.locator('[data-dvm-task]');await task.waitFor();
 assert.equal(await task.locator('[data-identify]').count(),1);
 assert.match(await task.innerText(),/Source staffing: 0/);
 await task.locator('details[data-separator-clues] summary').click();
 assert.match(await task.locator('[data-separator-clues]').innerText(),/Baptiste, Kwame/);
 assert.equal(await task.locator('[data-separator-clues] button').count(),0);
 await task.locator('[data-identify]').click();
 const single=p.locator('[data-name-candidate]');
 await single.waitFor();
 assert.equal(await single.isChecked(),false);
 assert.equal(await p.locator('[data-desk=verify]').isDisabled(),true);
 await single.focus();await p.keyboard.press('Space');
 assert.equal(await single.isChecked(),true);
 assert.equal(await p.locator('[data-person-choice]').inputValue(),id);
 await p.locator('[data-name-occurrence]').uncheck();
 assert.equal(await p.locator('[data-desk=verify]').isDisabled(),true);
 await p.locator('[data-desk=cancel-match]').click();
 assert.deepEqual(f.posts.map(x=>x.action),['import']);
 assert.deepEqual(f.plan().tasks[0].assignments,[]);assert.equal(f.plan().tasks[0].workingDoe,0);
 assert.deepEqual(f.errors,[]);
});

async function openStaffing(browser,device,options={}){
 const end=options.end||source.end;
 const f=await open(browser,device,options.actor||'owner',true,options.hours??null,false,shortNameRoster,
  {...original,endTime:end+':00'});
 const p=f.page;p.setDefaultTimeout(6000);
 const names=['Avery Lindqvist','Kwame Baptiste','Nola Šimek','Zoe Márquez'];
 f.setRows([{...source,end,requiredInstructors:options.count??null,suggestions:options.groups?.flatMap(g=>g.labels)||names,
  suggestionGroups:options.groups||[{role:'primary',labels:names},{role:'finalized',labels:names}]}]);
 if(options.events)f.setEvents(options.events);
 await p.locator('#dvm-working-tab').click();
 await p.locator('[data-desk=import]').click();
 await p.locator('[data-import-course]').check();
 await p.locator('[data-desk=post]').click();
 await p.locator('[data-dvm-task]').waitFor();
 return f;
}
for(const device of DEVICES){
 test(device.name+' staffing draft opens with four editable Primary rows. Editing and resuming are not Assign', {skip:!modulePath},async t=>{
  const browser=await launch(t),f=await openStaffing(browser,device),p=f.page;
  const card=p.locator('[data-dvm-task]');
  await card.locator('[data-dvm-edit]').click();
  await p.locator('[data-dvm-save]').waitFor();
  const faculty=p.locator('[data-dvm-faculty]'),roles=p.locator('[data-dvm-role]');
  assert.equal(await faculty.count(),4);
  const values=loc=>loc.evaluateAll(nodes=>nodes.map(n=>n.value));
  assert.deepEqual(await values(faculty),[id,FIXTURE.faculty.kwame,'dddddddd-dddd-4ddd-8ddd-dddddddddddd',shortNameRoster[2].facultyId]);
  assert.deepEqual(await values(roles),Array(4).fill('Lab Primary'));
  assert.equal(await p.locator('[name=slots]').inputValue(),'');
  assert.equal(await p.locator('[name=link]').inputValue(),'0');
  await p.locator('[data-draft-preview]').first().getByText(/0\.3850/).waitFor();
  assert.ok((await p.locator('[data-preview-summary]').innerText()).includes('Confirm'));
  assert.deepEqual(f.posts.map(x=>x.action),['import']);
  assert.equal(f.plan().tasks[0].draft,undefined);assert.deepEqual(f.plan().tasks[0].assignments,[]);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  await capture(p,device.name+'-four-draft-rows');
  await p.locator('[name=slots]').fill('4');
  await roles.nth(1).fill('Lab Secondary');
  await p.locator('[data-draft-preview]').nth(1).getByText(/0\.3483/).waitFor();
  const find=p.locator('[data-find-row]').nth(2),search=p.locator('[data-picker]').nth(2);
  if(device.name==='mobile'){
    assert.ok(await search.isHidden());
    assert.ok(await p.locator('.dv-person').first().evaluate(el=>el.offsetHeight<190));
    await find.click();
    assert.equal(await search.evaluate(el=>el===document.activeElement),true);
  }
  await search.fill('Mina');
  await faculty.nth(2).selectOption(shortNameRoster[0].facultyId);
  assert.equal(await faculty.nth(2).locator('option[value="'+id+'"]:not(:disabled)').count(),0);
  await p.locator('[data-dvm-remove]').nth(3).click();
  await p.locator('[data-dvm-add]').click();
  await faculty.last().selectOption(shortNameRoster[1].facultyId);
  await roles.nth(2).fill('Lab Primary');await roles.last().fill('Lab Secondary');
  await p.clock.fastForward(1200);
  await p.locator('[data-draft-status]').getByText(/Draft saved/).waitFor();
  await p.locator('[data-dvm-close]').click();
  await p.getByRole('button',{name:'Resume draft'}).click();
  await p.locator('[data-draft-preview]').nth(3).getByText(/0\.3483/).waitFor();
  assert.deepEqual(await values(roles),['Lab Primary','Lab Secondary','Lab Primary','Lab Secondary']);
  assert.deepEqual(await values(faculty),[id,FIXTURE.faculty.kwame,shortNameRoster[0].facultyId,shortNameRoster[1].facultyId]);
  const task=f.plan().tasks[0];assert.deepEqual(task.assignments,[]);assert.equal(task.workingDoe,0);
  assert.ok(f.posts.every(c=>['import','draft'].includes(c.action)));
  assert.ok(f.previews.length>1);
  await p.locator('[data-dvm-save] button[type=submit]').click();
  await p.getByText(/All sessions are staffed/).first().waitFor();
  assert.equal(f.plan().tasks[0].workingDoe,1.466666);
  assert.equal(f.posts.filter(c=>c.action==='assign').length,1);
  assert.match(f.posts.at(-1).previewKey,/^[0-9a-f]{64}$/);
  assert.deepEqual(f.errors,[]);assert.ok(f.traffic.every(q=>new URL(q.url).hostname==='paws-fixture.test'));
 });
 test(device.name+' staffing draft shows AFC and teaching against the affected people before edit. Save rechecks', {skip:!modulePath},async t=>{
  const event={startDate:source.date,endDate:source.date,startTime:'13:10',endTime:'14:00',detail:'Never render this reason'};
  const leave={...event,kind:'afc',facultyId:id,eventKey:'leave'},
   teaching={...event,kind:'teaching',sessionId:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',facultyId:FIXTURE.faculty.kwame,eventKey:'busy'};
  const browser=await launch(t),f=await openStaffing(browser,device,{actor:'general',count:4,events:[leave,teaching]}),p=f.page;
  await p.locator('[data-queue-preview]').first().getByText(/AFC/).waitFor();
  const readings=await p.locator('[data-queue-preview]').allInnerTexts();
  assert.match(readings[0],/0\.3850/);assert.match(readings[1],/Teaching/);
  assert.doesNotMatch(await p.locator('[data-dvm-task]').innerText(),/Never render this reason/);
  assert.equal(f.plan().tasks[0].draft,undefined);
  await capture(p,device.name+'-draft-clashes');
  await p.locator('[data-dvm-edit]').click();const save=p.locator('[data-dvm-save] button[type=submit]');
  await p.locator('[data-draft-preview]').first().getByText(/AFC/).waitFor();
  assert.ok(await save.isDisabled());
  f.setEvents([]);await p.locator('[data-check-slot]').click();
  await p.locator('[data-draft-preview]').first().getByText(/No PAWS conflict/).waitFor();
  f.setEvents([leave]);await save.click();
  await p.locator('#dvm-working-content [role=alert]').waitFor();
  await p.locator('[data-draft-preview]').first().getByText(/AFC/).waitFor();
  assert.equal(f.plan().tasks[0].workingDoe,0);assert.deepEqual(f.plan().tasks[0].assignments,[]);
  assert.equal(await p.locator('[data-dvm-faculty]').count(),4);assert.deepEqual(f.errors,[]);
 });
 test(device.name+' staffing draft separates source status from role, never guesses identity or rate and preserves empty drafts', {skip:!modulePath},async t=>{
  const groups=[{role:'primary',labels:['Avery Lindqvist','M. Márquez']},
    {role:'secondary',labels:['Avery Lindqvist','Kwame Baptiste']},
    {role:'finalized',labels:['Nola Šimek','Baptiste, Kwame']}];
  const browser=await launch(t),f=await openStaffing(browser,device,{groups}),p=f.page;
  const task=p.locator('[data-dvm-task]');assert.equal(await task.locator('[data-identify]').count(),1);
  await task.locator('[data-dvm-edit]').click();await p.locator('[data-dvm-save]').waitFor();
  const roles=p.locator('[data-dvm-role]');
  assert.deepEqual(await roles.evaluateAll(ns=>ns.map(n=>n.value)),['','Lab Secondary','']);
  await p.locator('[data-draft-preview]').first().getByText(/Choose a role/).waitFor();
  assert.match(await p.locator('[data-dvm-save]').innerText(),/unresolved/i);
  for(let i=0;i<3;i++)await p.locator('[data-dvm-remove]').first().click();
  await p.locator('[data-dvm-close]').click();await p.getByRole('button',{name:'Resume draft'}).click();
  await p.locator('[data-dvm-add]').waitFor();
  assert.equal(await roles.count(),0);assert.equal(f.plan().tasks[0].workingDoe,0);
  await p.locator('[data-use-suggestions]').click();assert.equal(await roles.count(),3);
  assert.deepEqual(f.errors,[]);
 });
}

for(const device of DEVICES){
 test(device.name+' two hours with exchanged roles preserves the right DOE for each ID across draft and Assign retries',{skip:!modulePath},async t=>{
  const browser=await launch(t);
  const groups=[{role:'primary',labels:['Avery Lindqvist']},{role:'secondary',labels:['Kwame Baptiste']}];
  const f=await openStaffing(browser,device,{groups,count:2,end:'15:00'}),p=f.page;
  const second=FIXTURE.faculty.kwame, save=p.locator('[data-dvm-save] button[type=submit]');
  const snapshot=async (a,b)=>{
   const read=p.locator('[data-draft-preview]');
   await read.first().locator('b').waitFor();
   await p.locator('[data-preview-summary]').getByText(/0\.8000/).waitFor();
   for(const [fid,role,doe] of [[id,...a],[second,...b]]){
    const person=p.locator('.dv-person').filter({has:p.locator('option[value="'+fid+'"]:checked')});
    assert.equal(await person.locator('[data-dvm-role]').inputValue(),role);
    assert.equal(await person.locator('[data-draft-preview] b').innerText(),doe.toFixed(4));
   }
  };
  await p.locator('[data-dvm-edit]').click();
  await snapshot(['Lab Primary',.42],['Lab Secondary',.38]);
  assert.deepEqual(f.posts.map(x=>x.action),['import']);
  const roles=p.locator('[data-dvm-role]');
  f.lose();
  await roles.first().fill('Lab Secondary');
  await roles.last().fill('Lab Primary');
  await p.clock.fastForward(1150);
  const retry=p.locator('[data-retry-draft]');
  await retry.waitFor();
  assert.ok(await save.isDisabled());
  assert.equal(f.plan().tasks[0].workingDoe,0);
  await retry.click();await retry.waitFor({state:'hidden'});
  const drafts=f.posts.filter(x=>x.action==='draft');
  assert.equal(drafts.length,2);assert.deepEqual(drafts[0],drafts[1]);assert.equal(f.plan().revision,2);
  await p.locator('[data-dvm-close]').click();await p.getByRole('button',{name:'Resume draft'}).click();
  await snapshot(['Lab Secondary',.38],['Lab Primary',.42]);
  assert.deepEqual(f.plan().tasks[0].assignments,[]);assert.equal(f.plan().tasks[0].workingDoe,0);
  f.cooldown(14700);await save.click();
  await p.getByText(/15 seconds.*Save again without reloading/).first().waitFor();
  await snapshot(['Lab Secondary',.38],['Lab Primary',.42]);
  assert.equal(f.plan().tasks[0].workingDoe,0);
  f.cooldown(0);await p.clock.fastForward(15000);f.lose();
  await save.click();await p.locator('[data-dvm-retry]').click();
  await p.getByText(/All sessions are staffed/).first().waitFor();
  const task=f.plan().tasks[0], attempts=f.posts.filter(x=>x.action==='assign');
  assert.equal(attempts.length,3);assert.deepEqual(attempts[1],attempts[2]);assert.equal(f.plan().revision,3);
  assert.equal(task.workingDoe,.8);assert.equal(task.draft,undefined);
  assert.deepEqual(Object.fromEntries(task.assignments.map(a=>[a.facultyId,[a.teachingRole,a.doe]])),
    {[id]:['Lab Secondary',.38],[second]:['Lab Primary',.42]});
  await p.locator('[data-nav=assignments]').click();
  await p.getByRole('button',{name:'Edit assignment'}).click();
  await snapshot(['Lab Secondary',.38],['Lab Primary',.42]);
  assert.match(await p.locator('[data-preview-summary]').innerText(),/0\.0000 vs Working/);
  assert.deepEqual(f.errors,[]);
 });
 test(device.name+' zero credited hours survives a draft; changing Faculty or role needs calendar review',{skip:!modulePath},async t=>{
  const browser=await launch(t),groups=[{role:'primary',labels:['Avery Lindqvist']}];
  const f=await openStaffing(browser,device,{groups,count:1,hours:0}),p=f.page;
  await p.locator('[data-queue-preview]').getByText(/0\.0000.*0 credited h/).waitFor();
  await p.locator('[data-dvm-edit]').click();
  const preview=p.locator('[data-draft-preview]'),role=p.locator('[data-dvm-role]'),save=p.locator('[data-dvm-save] button[type=submit]');
  await preview.getByText(/0\.0000.*0 credited h/).waitFor();
  await role.fill('Lab Secondary');await preview.getByText(/Check recorded hours/).waitFor();
  assert.ok(await save.isDisabled());
  await role.fill('Lab Primary');
  await preview.getByText(/0\.0000.*0 credited h/).waitFor();
  await p.locator('[data-dvm-faculty]').selectOption(FIXTURE.faculty.kwame);
  await preview.getByText(/Check recorded hours/).waitFor();
  await p.locator('[data-dvm-close]').click();await p.getByRole('button',{name:'Resume draft'}).click();
  await preview.getByText(/Check recorded hours/).waitFor();
  assert.ok(await save.isDisabled());assert.deepEqual(f.plan().tasks[0].assignments,[]);
  assert.ok(f.posts.every(q=>['import','draft'].includes(q.action)));
  assert.deepEqual(f.errors,[]);
 });
}

for(const device of DEVICES){
 test(device.name+' saved reference-only draft still shows suggested conflict and projections without restoring removed people',{skip:!modulePath},async t=>{
  const f=await openStaffing(await launch(t),device,{count:4}),p=f.page;
  await p.locator('[data-dvm-edit]').click();
  for(let i=0;i<4;i++)await p.locator('[data-dvm-remove]').first().click();
  await p.locator('[data-dvm-close]').click();
  await p.getByRole('button',{name:'Resume draft'}).waitFor();
  const revision=f.plan().revision;
  assert.equal(await p.locator('[data-queue-preview]').count(),4);
  await p.locator('[data-queue-preview]').first().getByText(/0\.3850/).waitFor();
  await p.getByRole('button',{name:'Resume draft'}).click();
  await p.locator('[data-use-suggestions]').waitFor();
  assert.equal(await p.locator('[data-dvm-faculty]').count(),0);
  assert.ok(await p.locator('[data-dvm-save] button[type=submit]').isDisabled());
  assert.equal(f.plan().revision,revision);assert.equal(f.plan().tasks[0].workingDoe,0);
  await p.locator('[data-use-suggestions]').click();
  assert.equal(await p.locator('[data-dvm-faculty]').count(),4);
  assert.deepEqual(f.errors,[]);
 });
}
