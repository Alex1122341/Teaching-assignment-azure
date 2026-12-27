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
async function open(browser,device,uid='owner'){
 const page=await browser.newPage(device.options);const traffic=[],errors=[];page.on('request',q=>traffic.push({url:q.url(),method:q.method()}));page.on('pageerror',e=>errors.push(e.message));
 const originalBefore=JSON.stringify(FIXTURE.pawsSessions);let plan,receipts=new Map(),fail=false,lose=false,down=false,rows=[source];const posts=[];
 const service=createDoeCalculationService({repository:{loadActivePolicy:async()=>{if(fail)throw Error('DOE unavailable');return policy;}}});
 const repo={
  list:async()=>plan?[structuredClone(plan)]:[],candidates:async()=>[original],
  transaction:async fn=>{let next=structuredClone(plan),replay=structuredClone(receipts);const result=await fn({load:async()=>next,receipt:async(u,key)=>replay.get(u+key),faculty:async()=>true,link:async()=>original,store:async(p,u,key,intent,result)=>{next=structuredClone(p);replay.set(u+key,{intent,result:structuredClone(result)});}});plan=next;receipts=replay;return result;}
 };
 let seq=0,active=0;
 const editions={
  list:async()=>({seq,active,key:'a'.repeat(64),versions:seq?[{id:1,at:'2026-12-10'}]:[]}),
  command:async(actor,body)=>{
   assert.equal(actor,'owner');assert.equal(body.seq,seq);
   if(body.action==='switch')active=body.edition;
   return {seq:++seq,active};
  }
 };
 const route=createDvmWorkingRoute({verify:async token=>({uid:token}),findUser:async()=>({baseRole:'adfa_general',active:true}),ownerUid:'owner',enabled:true,workflow:createDvmWorking({repository:repo,editions,read:async()=>{if(down)throw Error('Synthetic incomplete source');return {rows,checkedAt:'2026-12-10T08:00:00Z'};},calculate:service.preview})});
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
 await page.evaluate(({uid,id})=>{
  const user={uid},profile={active:true,role:'adfa_general',displayName:'Owner, Test'},auth={currentUser:user,setPersistence:async()=>{},onAuthStateChanged(fn){queueMicrotask(()=>fn(user));}};
  window.firebase={apps:[{}],auth:Object.assign(()=>auth,{Auth:{Persistence:{LOCAL:'local'}}})};
  const req=async(query='',body)=>{const r=await fetch('/api/v1/dvm-working'+query,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+uid,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const json=await r.json();if(!r.ok)throw Object.assign(Error(json.error.message),{status:r.status,code:json.error.code});return json;};
  window.UCVM_PAWS_DATA={currentUser:async()=>profile,effectiveAccess:async()=>({allowed:true}),teachingAssignmentWriteCapabilities:async()=>({}),dashboardFaculty:async()=>[{facultyId:id,displayName:'Lindqvist, Avery'}],teachingAssignmentWorkQueue:async()=>[],dvmWorkingCapability:()=>req('?capability=1'),dvmWorkingState:(y,opt)=>req('?academicYear='+y+(opt?.refresh?'&refresh=1':'')),dvmWorkingCandidates:(y,s)=>req('?academicYear='+y+'&sourceId='+s),dvmWorkingCommand:b=>req('',b)};
 },{uid,id});
 for(const name of ['faculty-name','faculty-route-access','teaching-assignments'])await page.addScriptTag({path:path.join(frontend,'scripts',name+'.js')});
 await page.locator('#app').waitFor({state:'visible'});
 return {page,errors,traffic,posts,plan:()=>plan,setFail:v=>fail=v,lose:()=>lose=true,setRows:r=>rows=r,setDown:v=>down=v,originalBefore};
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
