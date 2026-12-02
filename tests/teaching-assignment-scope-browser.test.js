'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const modulePath = process.env.PAWS_UI_PLAYWRIGHT_MODULE;
const frontend = path.join(__dirname, '../frontend');

async function pageFor(browser,role) {
  const page = await browser.newPage({viewport:{width:1100,height:850}});
  const html = fs.readFileSync(path.join(frontend,'pages/teaching-assignments.html'),'utf8');
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]+>/gi,''));
  await page.addStyleTag({path:path.join(frontend,'styles/teaching-assignments.css')});
  await page.evaluate(role=>{
    const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', future='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    const user={uid:'test-'+role}, profile={active:true,role,displayName:'Morgan, Sample'};
    const auth={currentUser:user,setPersistence:async()=>{},onAuthStateChanged(fn){queueMicrotask(()=>fn(user));}};
    window.firebase={apps:[{}],auth:Object.assign(()=>auth,{Auth:{Persistence:{LOCAL:'local'}}})};
    window.reads={};
    function waitFor(kind,year) {
      return new Promise((resolve,reject)=>(window.reads[kind]??=[]).push({year,resolve,reject}));
    }
    window.UCVM_PAWS_DATA={
      currentUser:async()=>profile,effectiveAccess:async()=>({allowed:true}),
      teachingAssignmentWriteCapabilities:async()=>({taFinal:true,taPublish:true}),
      dashboardFaculty:async()=>[{facultyId:id,displayName:'Taylor, Sample'},{facultyId:future,displayName:'Taylor, Sample',activationDate:'2028-05-01'}],
      dashboardFacultyById:async()=>({}),teachingAssignmentWorkQueue:async()=>[{packageId:'P',status:'submitted_to_adfad',groupName:'Clinical fixture'}],
      teachingAssignmentPackage:async()=>({packageId:'P',status:'submitted_to_adfad',workingRevision:1,revisions:[{revisionNumber:1,sessions:[{sessionId:id,sessionDate:'2027-09-10',courseCode:'201',topic:'Clinical fixture',assignments:[]}]}]}),
      teachingAssignmentHistory:async()=>({activities:[]}),
      teachingAssignmentPublished:q=>waitFor('published',q.academicYear),
      teachingAssignmentPublicationHistory:q=>waitFor('releases',q.academicYear),
      teachingAssignmentContributionTargets:q=>waitFor('contributions',q.academicYear),
      publishTeachingAssignmentRelease:async data=>{window.publication=data;},
      saveTeachingAssignmentFinalization:async(pkg,data)=>{window.finalSave={pkg,...data};}
    };
    window.confirm = message => { window.confirmation = message;return true; };
  },role);
  for(const name of ['faculty-name','faculty-route-access','teaching-assignments']){
    await page.addScriptTag({path:path.join(frontend,'scripts',name+'.js')});
  }
  await page.locator('#app').waitFor({state:'visible'});
  return page;
}

test('admin and contribution views discard late successes and failures and publish the applied year',{skip:!modulePath},async t=>{
  const browser=await require(modulePath).chromium.launch({channel:'chrome',headless:true});
  t.after(()=>browser.close());
  for(const [role,kind,host] of [['developer','published','published-content'],['developer','releases','release-history'],['adc','contributions','contribution-targets'],['lab','contributions','contribution-targets']]){
    const page=await pageFor(browser,role);
    if(role==='developer')await page.locator(`[data-view="${kind}"]`).click();
    await page.waitForFunction(k=>window.reads[k]?.length===1,kind);
    await page.locator('#academic-year').fill('2027-28');
    await page.locator('#academic-year').press('Enter');
    await page.locator('#academic-year').fill('2028-29');
    await page.locator('#reload-button').click();
    await page.waitForFunction(k=>window.reads[k]?.length===3,kind);
    const years=await page.evaluate(k=>window.reads[k].map(r=>r.year),kind);
    assert.deepEqual(years.slice(1),['2027-28','2028-29']);
    await page.evaluate(k=>{
      const value=k==='published'?{releaseId:'CURRENT',versionNumber:3}:k==='releases'?[{versionNumber:3,publicationNote:'CURRENT'}]:[{packageId:'P',groupName:'CURRENT'}];
      window.reads[k][2].resolve(value);
    },kind);
    await page.getByText(/CURRENT/).first().waitFor();
    const current=await page.locator('#'+host).innerText();
    await page.evaluate(k=>{window.reads[k][1].reject(Error('Obsolete'));window.reads[k][0].resolve([]);},kind);
    assert.equal(await page.locator('#'+host).innerText(),current);
    if(kind==='published'){
      await page.locator('[data-view="publish"]').click();
      await page.locator('#academic-year').fill('2029-30');
      await page.locator('#publish-button').click();
      assert.equal(await page.evaluate(()=>window.publication),undefined);
      await page.locator('#reload-button').click();
      await page.locator('#publish-button').click();
      assert.deepEqual(await page.evaluate(()=>[window.confirmation.includes('2029-30'),window.publication.academicYear]),[true,'2029-30']);
    }
    await page.close();
  }
});

test('name picker distinguishes duplicate names, enforces the start date, and sends the canonical assignment',{skip:!modulePath},async t=>{
  const browser=await require(modulePath).chromium.launch({channel:'chrome',headless:true});
  t.after(()=>browser.close());
  const page=await pageFor(browser,'developer');
  await page.locator('[data-open-package]').click();
  const options=await page.locator('#final-faculty-choices option').evaluateAll(rows=>rows.map(row=>row.value));
  assert.equal(options.length,2);assert.notEqual(options[0],options[1]);
  await page.locator('[data-pick-name]').fill(options[1]);
  await page.locator('[data-add-assignee]').click();
  assert.match(await page.locator('#toast').innerText(),/start date/);
  await page.locator('[data-pick-name]').fill(options[0]);
  await page.locator('[data-pick-role]').fill('Lecturer');
  await page.locator('[data-add-assignee]').click();
  await page.locator('[data-workflow-action="save-final"]').click();
  const sent=await page.evaluate(()=>window.finalSave);
  assert.deepEqual(sent.assignments,[{sessionId:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',facultyId:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',teachingRole:'Lecturer'}]);
});
