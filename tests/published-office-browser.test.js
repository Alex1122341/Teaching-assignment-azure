'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createPublishedOfficeGuard,ROLE}=require('../server/src/published-office/published-office-api');
const modulePath=process.env.PAWS_UI_PLAYWRIGHT_MODULE;
const frontend=path.join(__dirname,'../frontend');
function syntheticRelease(academicYear,tag){
 const releaseId='synthetic-'+tag;
 const entry=(roleType,scope)=>({roleType,scope,facultyName:'Sample, '+tag,status:'active',startDate:null,endDate:null});
 return {academicYear,releaseId,releaseVersion:1,sessions:[{courseCode:tag,courseName:'Published Course',topic:tag+' PUBLISHED',sessionDate:academicYear.slice(0,4)+'-09-01',sessionType:'LAB',startTime:'09:00',endTime:'10:00',room:'Fixture',instructors:[{facultyName:'Instructor, Sample',teachingRole:'Instructor'}]}],directory:{releaseId,sourceReceiptSha256:'a'.repeat(64),hiccCcCount:2,viscCount:1,hiccCc:[entry('HICC',tag+' HICC'),entry('Course Coordinator',tag+' CC')],visc:[entry('VISC',tag+' VISC')]}};
}
test('published-only office page switches two years without requesting working, then clears on access loss',{skip:!modulePath},async t=>{
 const {chromium}=require(modulePath),browser=await chromium.launch({channel:process.env.PAWS_UI_BROWSER_CHANNEL||'chrome',headless:true});t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:1366,height:850}}),errors=[],calls=[];
 page.on('pageerror',e=>errors.push(e.message));
 const releases=new Map([['2026-27',syntheticRelease('2026-27','ALPHA')],['2027-28',syntheticRelease('2027-28','BETA')]]);
  const beta=releases.get('2027-28');
 beta.sessions.push({...beta.sessions[0],courseCode:'BETA-LEC',topic:'BETA OVERLAP',sessionType:'LEC',startTime:'09:30',endTime:'10:30'});
 beta.sessions.push({...beta.sessions[0],courseCode:'BETA-WEEKEND',topic:'BETA WEEKEND',sessionDate:'2027-09-04'});
 beta.sessions.push({...beta.sessions[0],courseCode:'BETA-UNKNOWN',topic:'BETA UNKNOWN TIME',startTime:null,endTime:null});
 let profile={firebaseUid:'synthetic-office-user',baseRole:ROLE,facultyId:null,active:true,mustChangePassword:false,version:'0000000000000001'};
 const guard=createPublishedOfficeGuard({verifyToken:async token=>{if(token!=='synthetic-token')throw Error();return {uid:profile.firebaseUid};},findProfile:async()=>profile,repository:{listYears:async()=>[...releases.values()].map(x=>({academicYear:x.academicYear,releaseVersion:x.releaseVersion,directoryAvailable:!!x.directory})),getRelease:async ({academicYear})=>releases.get(academicYear)||null}});
 await page.exposeFunction('fixtureApi',async p=>{
  calls.push(p);
  const result=await guard(new Request('http://127.0.0.1'+p,{headers:{authorization:'Bearer synthetic-token'}}),async()=>{throw Error('Legacy route attempted');});
  if(result.status!==200)throw Error('Denied '+result.status);
  return result.jsonBody;
 });
 const source=fs.readFileSync(path.join(frontend,'pages/published-office-timetable.html'),'utf8');
 async function loadPage(){
  await page.goto('about:blank');
  await page.setContent(source.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]+>/gi,''));
  for(const style of ['timetable.css','leadership-directory.css','workspace.css','published-office-timetable.css'])await page.addStyleTag({path:path.join(frontend,'styles',style)});
  await page.evaluate(()=>{
   const user={uid:'synthetic-office-user'},auth={currentUser:user,onAuthStateChanged(cb){queueMicrotask(()=>cb(user));}};
   window.UCVM={init:()=>({auth})};
   window.UCVM_PAWS_DATA={currentUser:async()=> (await window.fixtureApi('/api/v1/me')).profile,publishedOfficeYears:()=>window.fixtureApi('/api/v1/published-office/years'),publishedOfficeTimetable:y=>window.fixtureApi('/api/v1/published-office/timetable?academicYear='+y)};
  });
  await page.addScriptTag({path:path.join(frontend,'scripts/workspace-navigation.js')});
  await page.addScriptTag({path:path.join(frontend,'scripts/published-office-timetable.js')});
  await page.getByText('ALPHA PUBLISHED',{exact:false}).first().waitFor();
 }
 await loadPage();
  assert.equal(await page.locator('#office-year option').count(),2);
 assert.equal(await page.locator('.tg-wrap').count(),1);
 assert.equal(await page.locator('.tg-day-head').count(),5);
 assert.equal(await page.locator('.tg-block.tg-type-lab').count(),1);
 assert.equal(await page.locator('#paws-navigation .paws-navigation-label').count(),3);
 assert.equal(await page.getByRole('button',{name:/Availability|Admin tools|Tasks|Teaching Assignments|Faculty Dashboard|Developer support|DOE|Approval/}).count(),0);
 await page.locator('.tg-block').click();
 assert.equal(await page.locator('#office-session-dialog').isVisible(),true);
 assert.match(await page.locator('#office-session-details').innerText(),/Instructor, Sample/);
 await page.getByRole('button',{name:'Close session details'}).click();
 for(const [name,selector] of [['Day','.tg-wrap.day-single'],['Month','.cal-grid'],['List','.schedule-list'],['Week','.tg-wrap']]){
  await page.getByRole('button',{name,exact:true}).click();
  assert.equal(await page.locator(selector).count(),1);
  await page.getByText('ALPHA PUBLISHED',{exact:false}).first().waitFor();
 }
 await page.getByRole('button',{name:'HICC–CC List'}).click();
 assert.equal(await page.locator('#office-directory-dialog').isVisible(),true);
 assert.match(await page.locator('#office-hicc').innerText(),/ALPHA HICC/);
 await page.getByRole('button',{name:'Close list'}).click();
 await page.getByRole('button',{name:'VISC List'}).click();
 assert.match(await page.locator('#office-visc').innerText(),/ALPHA VISC/);
 await page.getByRole('button',{name:'Close list'}).click();
 assert.match(await page.locator('#office-hicc').innerText(),/ALPHA HICC/);
 assert.match(await page.locator('#office-visc').innerText(),/ALPHA VISC/);
 await page.getByLabel('Published academic year').selectOption('2027-28');
 await page.getByText('BETA PUBLISHED',{exact:false}).first().waitFor();
  assert.match(await page.locator('#office-hicc').innerText(),/BETA CC/);
 assert.equal(await page.locator('.tg-day-head').count(),7);
 assert.equal(await page.locator('.tg-block').count(),3);
 assert.equal(await page.locator('.office-unpositioned button').count(),1);
 const widths=await page.locator('.tg-block').evaluateAll(nodes=>nodes.map(n=>n.style.width));
 assert.equal(widths.filter(w=>w==='calc(50% - 4px)').length,2);
 await page.locator('#filter-course').selectOption('BETA-LEC');
 assert.equal(await page.locator('.tg-block').count(),1);
 await page.locator('#reset-filters').click();
 await page.locator('#office-type-details summary').click();
 await page.getByLabel('LAB',{exact:true}).uncheck();
 assert.equal(await page.locator('.tg-block').count(),1);
 await page.locator('#office-type-details summary').click();
 await page.locator('#reset-filters').click();
 await page.locator('#filter-month').selectOption('2027-10');
 await page.getByText('No matching published sessions.').waitFor();
 await page.locator('#filter-month').selectOption('2027-09');
 await page.getByText('BETA PUBLISHED',{exact:false}).first().waitFor();
 await page.getByRole('button',{name:'Next period'}).click();
 await page.getByText('No matching published sessions.').waitFor();
 await page.getByRole('button',{name:'Previous period'}).click();
 await page.getByText('BETA PUBLISHED',{exact:false}).first().waitFor();
 assert.match(await page.locator('#office-visc').innerText(),/BETA VISC/);
 assert.doesNotMatch(await page.locator('#office-content').innerText(),/ALPHA|WORKING|DOE|APPROVAL/i);
 assert.equal(await page.getByRole('button',{name:/^(edit|submit|approve|publish|manage user)/i}).count(),0);
 await page.getByLabel('Search published sessions').fill('not found');
 await page.getByText('No matching published sessions.').waitFor();
 await page.getByLabel('Search published sessions').fill('');
 await page.getByText('BETA PUBLISHED',{exact:false}).first().waitFor();
 if(process.env.PAWS_OFFICE_SCREENSHOT_DIR){fs.mkdirSync(process.env.PAWS_OFFICE_SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:path.join(process.env.PAWS_OFFICE_SCREENSHOT_DIR,'published-office-desktop.png'),fullPage:true});}
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no mobile page overflow');
 if(process.env.PAWS_OFFICE_SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.PAWS_OFFICE_SCREENSHOT_DIR,'published-office-mobile.png'),fullPage:true});
 const missing=syntheticRelease('2027-28','BETA');missing.directory=null;releases.set('2027-28',missing);
 await page.getByRole('button',{name:'Refresh'}).click();
 await page.getByText('Published timetable loaded; the corresponding published directory is unavailable.').waitFor();
 assert.doesNotMatch(await page.locator('#office-hicc').innerText(),/ALPHA|BETA HICC/);
 assert.doesNotMatch(await page.locator('#office-visc').innerText(),/ALPHA|BETA VISC/);
 // Rebuild the document with the same synthetic identity; no data from the old page persists.
 await loadPage();
 assert.match(await page.locator('#office-hicc').innerText(),/ALPHA HICC/);
 profile={...profile,active:false};
 await page.evaluate(()=>window.dispatchEvent(new Event('paws-access-invalidated')));
 assert.equal(await page.locator('#office-content').isVisible(),false);
 assert.equal(await page.locator('#calendar-body .tg-block,#calendar-body .cal-event,#calendar-body tr').count(),0);
 assert.equal(await page.locator('#office-year option').count(),0);
 assert.ok(calls.every(p=>/^\/api\/v1\/(me$|published-office\/(years$|timetable\?academicYear=202[67]-\d{2}$))/.test(p)));
 assert.deepEqual(errors,[]);
});
