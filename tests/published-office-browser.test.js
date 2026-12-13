'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createPublishedOfficeGuard,ROLE}=require('../server/src/published-office/published-office-api');
const modulePath=process.env.PAWS_UI_PLAYWRIGHT_MODULE,frontend=path.join(__dirname,'../frontend');
const fixtureUid='office-index-fixture',fixtureToken='synthetic-only-token';
const sessions=[
 {id:'lec-fixture',academicYear:'2026-27',curriculumYear:2,courseCode:'306',courseName:'Fixture course',topic:'Canonical lecture',sessionType:'LEC',date:'2026-12-08',startTime:'09:00',endTime:'11:00',room:'Fixture room',instructorNames:'Instructor, Sample'},
 {id:'lab-fixture',academicYear:'2026-27',curriculumYear:2,courseCode:'306',courseName:'Fixture course',topic:'Canonical lab',sessionType:'LAB',date:'2026-12-09',startTime:'09:00',endTime:'11:00',room:'Fixture room',instructorNames:'Instructor, Sample'},
 {id:'next-year',academicYear:'2027-28',curriculumYear:2,courseCode:'306',courseName:'Fixture course',topic:'Next academic year',sessionType:'LEC',date:'2027-09-01',startTime:'09:00',endTime:'11:00',room:'Fixture room',instructorNames:'Instructor, Sample'}
];
sessions.push(
 {...sessions[0],id:'fall-end',date:'2026-12-14',topic:'Fall closing lecture'},
 {...sessions[0],id:'winter-start',date:'2027-01-04',topic:'Winter opening lecture'}
);
const sdk="(()=>{if(window.firebase)return;const user={uid:'office-index-fixture',email:'synthetic@ucalgary.ca',getIdToken:async()=> 'synthetic-only-token'};const listeners=new Set();const auth={currentUser:user,setPersistence:async()=>{},onAuthStateChanged(cb){listeners.add(cb);queueMicrotask(()=>cb(auth.currentUser));return()=>listeners.delete(cb);},async signOut(){this.currentUser=null;for(const cb of listeners)cb(null);}};const db={enablePersistence:async()=>{},collection(){return {doc(){return {onSnapshot(_next,error){queueMicrotask(()=>error?.({code:'permission-denied'}));return()=>{};}};}};}};const authFn=Object.assign(()=>auth,{Auth:{Persistence:{LOCAL:'local'}}});window.firebase={apps:[{}],auth:authFn,firestore:()=>db,initializeApp(){}};})();";
test('Other Office logs into the actual index, shares Calendar and leadership components, and never loads forbidden modules',{skip:!modulePath},async t=>{
 const {chromium}=require(modulePath),browser=await chromium.launch({channel:process.env.PAWS_UI_BROWSER_CHANNEL||'chrome',headless:true});t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[],calls=[],denied=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.clock.setFixedTime(new Date('2026-12-09T19:00:00Z'));
 const profile={firebaseUid:fixtureUid,baseRole:ROLE,active:true,mustChangePassword:false,facultyId:null,version:'0000000000000001'};
 const guard=createPublishedOfficeGuard({verifyToken:async t=>{if(t!==fixtureToken)throw Error('invalid');return {uid:fixtureUid};},findProfile:async()=>profile,listSessions:async r=>sessions.filter(s=>!r.start||s.date>=r.start&&s.date<r.end),listDirectory:async ({academicYear})=>['HICC','Course Coordinator','VISC'].map((roleType,i)=>({roleType,recordedScope:['306','304','Clinical subject'][i],facultyName:'Directory, '+roleType,effectiveDate:'2026-05-01',expirationDate:null,facultyKey:'synthetic-'+i})),today:()=> '2026-12-09'});
 await page.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url());
  if(url.pathname.startsWith('/api/v1/')){
   const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type,accept','Access-Control-Allow-Methods':'GET,OPTIONS'};
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
   calls.push([req.method(),url.pathname]);
   const result=await guard(new Request(req.url(),{method:req.method(),headers:req.headers()}),async()=>({status:401,jsonBody:{error:{code:'UNAUTHENTICATED'}}}));
   if(result.status!==200)denied.push([url.pathname,result.status]);
   return route.fulfill({status:result.status,headers,contentType:'application/json',body:JSON.stringify(result.jsonBody)});
  }
  if(url.hostname==='www.gstatic.com')return route.fulfill({contentType:'text/javascript',body:sdk});
  if(url.hostname!=='paws-fixture.test')return route.abort();
  const name=url.pathname.split('/').pop()||'index.html',ext=path.extname(name),folder={'.html':'pages','.js':'scripts','.css':'styles','.pdf':'assets'}[ext];
  if(!folder)return route.fulfill({status:404,body:''});
  const file=path.join(frontend,folder,name);if(!fs.existsSync(file))return route.fulfill({status:404,body:''});
  return route.fulfill({path:file,contentType:{'.html':'text/html','.js':'text/javascript','.css':'text/css','.pdf':'application/pdf'}[ext]});
 });
 await page.goto('https://paws-fixture.test/index.html');
 await page.locator('.tg-block').filter({hasText:'Canonical lecture'}).waitFor();
 await page.locator('.tg-block').filter({hasText:'Canonical lab'}).waitFor();
 assert.equal(new URL(page.url()).pathname,'/index.html');assert.equal(await page.locator('#account-toggle').innerText(),'Other Office');
 for(const id of ['availability-lookup-btn','cal-admin-menu','workspace-tasks','faculty-dashboard-btn','teaching-assignments-btn','ccc-schedule-btn','swap-inbox-btn','afc-request-btn','my-teaching-btn','my-timetable-btn','my-change-history-btn','cal-changes-btn','compact-export-bar','developer-support-toggle']){
  assert.equal(await page.locator('#'+id).isVisible(),false,id);
 }
 assert.equal(await page.locator('#activity-type-filter input[value^="work:"]').count(),0);
 assert.equal(await page.locator('.test-banner').isVisible(),false);
 assert.equal(await page.locator('#hicc-cc-list-btn').isVisible(),true);assert.equal(await page.locator('#visc-list-btn').isVisible(),true);
 await page.locator('.tg-block').filter({hasText:'Canonical lecture'}).click();
 assert.match(await page.locator('#modal').innerText(),/Instructor, Sample/);
 assert.equal(await page.locator('#detail-swap,#detail-edit,#detail-assignments').count(),0);await page.locator('#detail-close').click();
 await page.locator('.tg-block').filter({hasText:'Canonical lab'}).click();
 assert.equal(await page.locator('#modal [data-lab-action]').count(),0);await page.locator('#detail-close').click();
 await page.locator('#hicc-cc-list-btn').click();await page.locator('#leadership-directory-body').getByText('Directory, HICC',{exact:false}).first().waitFor();
 await page.locator('#leadership-directory-close').click();
 await page.locator('#visc-list-btn').click();await page.locator('#leadership-directory-body').getByText('Directory, VISC',{exact:false}).first().waitFor();
 await page.locator('#leadership-directory-close').click();
 await page.locator('#cal-list-btn').click();await page.locator('#calendar-body').getByText('Canonical lecture').first().waitFor();
 await page.locator('#list-academic-year').selectOption('2027-28');await page.locator('#calendar-body').getByText('Next academic year').waitFor();
 await page.locator('#cal-week-btn').click();await page.locator('.tg-block').filter({hasText:'Canonical lecture'}).waitFor();
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:900});
  const next=page.locator('#cal-next'),prev=page.locator('#cal-prev');
  const lecture=topic=>page.locator('.tg-block').filter({hasText:topic}).waitFor({timeout:4000});
  await next.click();
  await lecture('Fall closing lecture');
  await next.click();
  await lecture('Winter opening lecture');
  assert.match(await page.locator('#cal-label').innerText(),/Winter Week 1 .*Jan.*4/);
  assert.equal(await page.locator('[data-semester].active').getAttribute('data-semester'),'winter');
  assert.equal(await page.locator('#week-mobile-select').inputValue(),'1');
  await prev.click();
  await lecture('Fall closing lecture');
  assert.match(await page.locator('#cal-label').innerText(),/Fall Week 17 .*Dec.*14/);
  assert.equal(await page.locator('[data-week][aria-pressed=true]').getAttribute('data-week'),'17');
  await prev.click();
  await lecture('Canonical lecture');
 }
 await page.setViewportSize({width:1440,height:1000});
 assert.ok(calls.some(([m,p])=>m==='GET'&&p==='/api/v1/sessions'));assert.ok(calls.some(([,p])=>p==='/api/v1/dashboard/leadership-directory'));
 assert.ok(calls.every(([m,p])=>m==='GET'&&['/api/v1/me','/api/v1/access/self','/api/v1/sessions','/api/v1/dashboard/leadership-directory'].includes(p)),JSON.stringify(calls));assert.deepEqual(denied,[]);assert.deepEqual(errors,[]);
 if(process.env.PAWS_OFFICE_SCREENSHOT_DIR){fs.mkdirSync(process.env.PAWS_OFFICE_SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:path.join(process.env.PAWS_OFFICE_SCREENSHOT_DIR,'other-office-index-desktop.png')});await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(process.env.PAWS_OFFICE_SCREENSHOT_DIR,'other-office-index-mobile.png')});}
 await page.evaluate(()=>window.UCVM_EFFECTIVE_ACCESS.guard.invalidate('changed'));await page.getByText('Your access has changed',{exact:true}).waitFor();assert.equal(await page.locator('.tg-block').count(),0);
});
