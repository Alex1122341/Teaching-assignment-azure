'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const modulePath = process.env.PAWS_UI_PLAYWRIGHT_MODULE;
const frontend = path.join(__dirname, '../frontend');

async function pageFor(browser,role,splitNames=false) {
  const page = await browser.newPage({viewport:{width:1100,height:850}});
  const html = fs.readFileSync(path.join(frontend,'pages/teaching-assignments.html'),'utf8');
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]+>/gi,''));
  await page.addStyleTag({path:path.join(frontend,'styles/teaching-assignments.css')});
  await page.evaluate(({role,splitNames})=>{
    const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', future='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    const user={uid:'test-'+role}, profile={active:true,role,displayName:'Morgan, Sample'};
    const auth={currentUser:user,setPersistence:async()=>{},onAuthStateChanged(fn){queueMicrotask(()=>fn(user));}};
    window.firebase={apps:[{}],auth:Object.assign(()=>auth,{Auth:{Persistence:{LOCAL:'local'}}})};
    window.reads={};
    function waitFor(kind,year) {
      return new Promise((resolve,reject)=>(window.reads[kind]??=[]).push({year,resolve,reject}));
    }
    const cutOff=[...Array.from({length:199},(_,n)=>({facultyId:n.toString(16).padStart(8,'0')+'-0000-4000-8000-000000000000',displayName:'Account '+n})),{facultyId:id,displayName:'Taylor, Alex',rank:'Lecturer'}];
    const laterTwin={facultyId:future,displayName:'Taylor, Alex',rank:'Professor'};
    window.UCVM_PAWS_DATA={
      currentUser:async()=>profile,effectiveAccess:async()=>({allowed:true}),
      teachingAssignmentWriteCapabilities:async()=>({taFinal:true,taPublish:true}),
      dashboardFaculty:async query=>splitNames?(query.search?(query.status==='active'?[cutOff[199],laterTwin]:[]):cutOff):[{facultyId:id,displayName:'Taylor, Sample'},{facultyId:future,displayName:'Taylor, Sample',activationDate:'2028-05-01'}],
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
  },{role,splitNames});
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

test('same-year keyboard refresh and tab reselection retain the pending publication receipt',{skip:!modulePath},async t=>{
  const browser=await require(modulePath).chromium.launch({channel:'chrome',headless:true});
  t.after(()=>browser.close());
  const page=await pageFor(browser,'developer');
  await page.locator('[data-view="publish"]').click();
  await page.evaluate(()=>{
    window.publications=[];
    UCVM_PAWS_DATA.publishTeachingAssignmentRelease=payload=>new Promise(resolve=>window.publications.push({payload,resolve}));
  });
  await page.locator('#publish-button').click();
  await page.locator('#academic-year').press('Enter');
  await page.locator('[data-view="publish"]').click();
  assert.equal(await page.locator('#publish-button').isDisabled(),true);
  await page.evaluate(()=>window.publications[0].resolve({versionNumber:3}));
  await page.getByText('Release published.',{exact:true}).waitFor();
  await page.locator('[data-view="queue"]').click();
  await page.locator('[data-view="publish"]').click();
  assert.equal(await page.locator('#publish-status').innerText(),'Release published.');
  assert.equal(await page.evaluate(()=>window.publications.length),1);
});

test('a replaced two-session editor cannot overwrite the newer faculty evidence',{skip:!modulePath},async t=>{
  const browser=await require(modulePath).chromium.launch({channel:'chrome',headless:true});
  t.after(()=>browser.close());
  const page=await pageFor(browser,'developer');
  await page.evaluate(()=>{
    const a='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',b='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    let calls=0;
    UCVM_PAWS_DATA.teachingAssignmentPackage=async()=>{
      const first=++calls===1;
      const sessions=[a,b].map((id,index)=>({sessionId:id,sessionDate:'2027-09-10',topic:'Fixture '+index,
        assignments:(first?index===0:index===1)?[{facultyId:id,teachingRole:'Lecturer'}]:[]}));
      return {packageId:'P',status:'submitted_to_adfad',workingRevision:calls,revisions:[{revisionNumber:calls,sessions}]};
    };
    UCVM_PAWS_DATA.dashboardFacultyById=id=>id===a?new Promise(resolve=>{window.finishOldEvidence=resolve;}):
      Promise.resolve({faculty:{displayName:'Fixture, Current'},contractDoe:{teachingDoe:16}});
  });
  await page.locator('[data-open-package]').click();
  await page.locator('textarea[data-purpose="final"]').first().dispatchEvent('focusout');
  await page.waitForFunction(()=>typeof window.finishOldEvidence==='function');
  await page.locator('[data-open-package]').click();
  await page.locator('textarea[data-purpose="final"]').last().dispatchEvent('focusout');
  const current=page.locator('[data-evidence-for]').last();
  await current.getByText('Contract teaching target: 16.00 DOE').waitFor();
  await page.evaluate(async()=>{window.finishOldEvidence({});await new Promise(resolve=>setTimeout(resolve,0));});
  assert.match(await current.innerText(),/Contract teaching target: 16\.00 DOE/);
});

test('surname search finds an eligible instructor outside the initial directory and supports removal',{skip:!modulePath},async t=>{
  const browser=await require(modulePath).chromium.launch({channel:'chrome',headless:true});
  t.after(()=>browser.close());
  const page=await pageFor(browser,'developer');
  await page.locator('[data-open-package]').click();
  await page.evaluate(()=>{
    window.rosterQueries=[];
    UCVM_PAWS_DATA.dashboardFaculty=async query=>{
      window.rosterQueries.push(query);
      return query.status==='active'?[{facultyId:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',displayName:'Mary Jane de la Cruz',
        preferredFirstName:'Mary Jane',preferredLastName:'de la Cruz'}]:[];
    };
  });
  const name=page.locator('[data-pick-name]');
  await name.fill('de la Cruz');
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('#final-faculty-choices option')).some(row=>row.value==='de la Cruz, Mary Jane'));
  await name.fill('de la Cruz, Mary Jane');
  await page.locator('[data-add-assignee]').click();
  assert.match(await page.locator('[data-selected-instructors]').innerText(),/de la Cruz, Mary Jane/);
  assert.equal(await page.locator('textarea[data-purpose="final"]').isVisible(),false);
  await page.getByRole('button',{name:'Remove de la Cruz, Mary Jane'}).click();
  assert.equal(await page.locator('textarea[data-purpose="final"]').inputValue(),'');
  assert.deepEqual(await page.evaluate(()=>window.rosterQueries.map(r=>r.status).sort()),['active','pending']);
});

test('an exact preloaded name cannot choose the wrong instructor when its homonym is past row 200',{skip:!modulePath},async t=>{
  const browser=await require(modulePath).chromium.launch({channel:'chrome',headless:true});
  t.after(()=>browser.close());
  const page=await pageFor(browser,'developer',true);
  await page.locator('[data-open-package]').click();
  const field=page.locator('[data-pick-name]');
  await field.fill('Taylor, Alex');
  await page.locator('[data-add-assignee]').click();
  await page.waitForFunction(()=>document.querySelector('#final-faculty-choices option[value="Taylor, Alex · Professor"]'));
  assert.equal(await page.locator('textarea[data-purpose="final"]').inputValue(),'');
  assert.equal(await page.locator('#final-faculty-choices option[value="Taylor, Alex"]').count(),0);
  await page.locator('[data-workflow-action="save-final"]').click();
  assert.equal(await page.evaluate(()=>window.finalSave),undefined);
  await field.fill('Taylor, Alex · Professor');
  await page.locator('[data-add-assignee]').click();
  await page.locator('[data-workflow-action="save-final"]').click();
  const sent=await page.evaluate(()=>window.finalSave);
  assert.equal(sent.assignments[0].facultyId,'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
});

test('an instructor found by given name remains selectable past the surname result limit',{skip:!modulePath},async t=>{
  const browser=await require(modulePath).chromium.launch({channel:'chrome',headless:true});
  t.after(()=>browser.close());
  const page=await pageFor(browser,'developer');
  await page.locator('[data-open-package]').click();
  await page.evaluate(()=>{
    const last={facultyId:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',preferredFirstName:'Zadie',preferredLastName:'Lee'};
    const common=Array.from({length:200},(_,n)=>({facultyId:n.toString(16).padStart(8,'0')+'-0000-4000-8000-000000000000',
      preferredFirstName:'First '+n,preferredLastName:'Lee'}));
    UCVM_PAWS_DATA.dashboardFaculty=async ({search,status})=>status==='pending'?[]:search==='Lee'?common:
      ['Zadie','Zadie Lee','Lee, Zadie'].includes(search)?[last]:[];
  });
  const field=page.locator('[data-pick-name]');
  await field.fill('Zadie');
  await page.waitForFunction(()=>document.querySelector('#final-faculty-choices option[value="Lee, Zadie"]'));
  await field.fill('Lee, Zadie');
  await page.locator('[data-add-assignee]').click();
  await page.locator('[data-selected-instructors] li').waitFor();
  await page.locator('[data-workflow-action="save-final"]').click();
  assert.equal((await page.evaluate(()=>window.finalSave)).assignments[0].facultyId,'cccccccc-cccc-4ccc-8ccc-cccccccccccc');
});
