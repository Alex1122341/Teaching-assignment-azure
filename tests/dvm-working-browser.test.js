'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createDvmWorking}=require('../server/src/teaching-assignment/dvm-working');
const {createDvmWorkingRoute}=require('../server/src/teaching-assignment/dvm-working-api');
const {createDoeCalculationService}=require('../server/src/doe/doe-calculation-service');
const {modulePath,frontend,DEVICES,launch,FIXTURE}=require('./helpers/dvm-calendar-page');
const id=FIXTURE.faculty.avery,year=FIXTURE.academicYear,course='VTMD 410';
const source={id:'dvm-synthetic-410',version:'v1',academicYear:year,course,type:'LAB',date:'2026-12-10',start:'13:00',end:'14:50',timeValid:true,topic:'Synthetic suturing lab',group:'Group 1',suggestions:['Source Suggested Three','Source Suggested Four']};
const original={...FIXTURE.pawsSessions[1],version:'p1'};
const policy={version:{policyVersionId:'test-policy',academicYear:year,status:'active',revision:1},rules:[{ruleId:'r1',ruleKey:'lab_primary',category:'teaching',activityType:'LAB',ruleLabel:'Lab Primary',priority:1,calculationMode:'per_hour',resultKind:'credit',enabled:true,reviewStatus:'approved',parameters:[{name:'rate',valueNumber:.21}],inputs:[{inputName:'hours',required:true}],selectors:[{field:'activityType',operator:'equals',valueText:'LAB'},{field:'teachingRole',operator:'equals',valueText:'Lab Primary'}]}],references:[],exceptions:[],courseMappings:[],subjectMappings:[]};
async function open(browser,device,uid='owner',desk=false,creditedHours=null){
 const reference=creditedHours===null?original:{...original,assignmentsJson:JSON.stringify([
   {facultyId:id.toUpperCase(),teachingRole:'Lab Primary',active:true,creditedHours}
 ])};
 const page=await browser.newPage(device.options);const traffic=[],errors=[];page.on('request',q=>traffic.push({url:q.url(),method:q.method()}));page.on('pageerror',e=>errors.push(e.message));
 const originalBefore=JSON.stringify(FIXTURE.pawsSessions);let plan,receipts=new Map(),fail=false,lose=false,down=false,rows=[source];const posts=[];
 if(desk)rows=[{...source,suggestions:['Lindqvist'],requiredInstructors:1}];
 const service=createDoeCalculationService({repository:{loadActivePolicy:async()=>{if(fail)throw Error('DOE unavailable');return policy;}}});
 const repo={
  list:async()=>plan?[structuredClone(plan)]:[],candidates:async()=>[original],
  transaction:async fn=>{let next=structuredClone(plan),replay=structuredClone(receipts);const result=await fn({load:async()=>next,receipt:async(u,key)=>replay.get(u+key),faculty:async()=>true,link:async()=>reference,store:async(p,u,key,intent,result)=>{next=structuredClone(p);replay.set(u+key,{intent,result:structuredClone(result)});}});plan=next;receipts=replay;return result;}
 };
 if(desk)repo.planning=async()=>({
   faculty:[{facultyId:id,preferredFirstName:'Avery',preferredLastName:'Lindqvist',active:true,teachingArea:'Large Animal'},
     {facultyId:FIXTURE.faculty.kwame,preferredFirstName:'Kwame',preferredLastName:'Baptiste',active:true,teachingArea:'Small Animal'},
     {facultyId:'dddddddd-dddd-4ddd-8ddd-dddddddddddd',preferredFirstName:'Nola',preferredLastName:'Šimek',active:true}],
   tags:[{facultyId:id,member:true,label:'Bovine'}],
   sessions:[{...original,batchEditToken:'p1',batchAssignmentReadOnly:false}]
 });
 let seq=0,active=0,historyBlocked=0;
 const editions={
  list:async()=>({seq,active,key:'a'.repeat(64),versions:seq?[{id:1,at:'2026-12-10'}]:[]}),
  command:async(actor,body)=>{
   assert.ok(actor==='owner'||(desk&&actor==='general'&&body.action==='publish'));assert.equal(body.seq,seq);
   if(body.action==='impact')return {changed:1,recalculated:1,added:0,retired:historyBlocked,historyBlocked,reviews:[],pending:0,impactKey:'a'.repeat(64)};
   if(body.action==='switch')active=body.edition;
   return {seq:++seq,active};
  }
 };
 const route=createDvmWorkingRoute({verify:async token=>({uid:token}),findUser:async()=>({baseRole:'adfa_general',active:true}),ownerUid:'owner',enabled:true,allowPlanning:desk,workflow:createDvmWorking({repository:repo,editions,checkSchedule:async()=>['clear'],
  project:async()=>({held:0,rows:[{facultyId:id,current:5,projected:5.385,working:.385,target:8}]}),read:async()=>{if(down)throw Error('Synthetic incomplete source');return {rows,checkedAt:'2026-12-10T08:00:00Z'};},calculate:service.preview})});
 const html=fs.readFileSync(path.join(frontend,'pages/teaching-assignments.html'),'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]+>/gi,'');
 await page.route('**/*',async r=>{
  const q=r.request(),url=new URL(q.url());if(url.hostname!=='paws-fixture.test')return r.abort();
  if(url.pathname==='/api/v1/dvm-working'){
   if(q.method()==='POST')posts.push(q.postDataJSON());
   const result=await route(new Request(url,{method:q.method(),headers:q.headers(),...(q.method()==='POST'?{body:q.postData()}: {})}));
   if(lose&&q.method()==='POST'&&result.status===200){lose=false;return r.abort('failed');}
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
  const req=async(query='',body)=>{const r=await fetch('/api/v1/dvm-working'+query,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+auth.currentUser?.uid,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const json=await r.json();if(!r.ok)throw Object.assign(Error(json.error.message),{status:r.status,code:json.error.code});return json;};
  window.UCVM_PAWS_DATA={currentUser:async()=>{dispatchEvent(new CustomEvent('paws-profile',{detail:{profile}}));return profile;},effectiveAccess:async()=>({allowed:true}),teachingAssignmentWriteCapabilities:async()=>({}),dashboardFaculty:async()=>[{facultyId:id,displayName:'Lindqvist, Avery'}],teachingAssignmentWorkQueue:async()=>[],teachingAssignmentPublished:async()=>null,dvmWorkingCapability:()=>req('?capability=1'),dvmWorkingState:(y,opt)=>req('?academicYear='+y+(opt?.refresh?'&refresh=1':'')),dvmWorkingCandidates:(y,s)=>req('?academicYear='+y+'&sourceId='+s),dvmWorkingCommand:b=>req('',b)};
 },{uid,id});
 for(const name of ['faculty-name','faculty-route-access','teaching-assignments'])await page.addScriptTag({path:path.join(frontend,'scripts',name+'.js')});
 await page.locator('#app').waitFor({state:'visible'});
 return {page,errors,traffic,posts,blockRetirement:()=>{historyBlocked=1;},plan:()=>plan,setFail:v=>fail=v,lose:()=>lose=true,setRows:r=>rows=r,setDown:v=>down=v,originalBefore};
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
 assert.ok((await task.innerText()).includes('Source: Primary, Finalized'));
 assert.deepEqual(f.plan().tasks[0].assignments,[]);assert.equal(f.plan().tasks[0].workingDoe,0);
 await capture(p,device.name+'-three-source-people');
 await task.locator('[data-dvm-edit]').click();
 assert.equal(await p.locator('[name=slots]').inputValue(),'3');
 assert.equal(await p.locator('[data-dvm-faculty]').count(),0);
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
  assert.ok((await task.innerText()).includes('Source: Primary, Secondary, Finalized'));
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
