'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {assetSourcePath} = require('../tools/build/frontend-paths');
const modulePath = process.env.PAWS_UI_PLAYWRIGHT_MODULE;
const origin = 'https://paws.invalid';
async function dashboard(page, role) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(role => {
    const user = {uid:'demo'};
    const auth = () => ({currentUser:user,setPersistence:async()=>{},onAuthStateChanged(fn){queueMicrotask(()=>fn(user));}});
    auth.Auth = {Persistence:{LOCAL:'local'}};
    window.firebase = {apps:[{}],auth};
    const person = {facultyId:'one',preferredFirstName:'Alex',preferredLastName:'Example',rank:'Professor',stream:'Teaching',active:true};
    const year = '2026-27';
    const afcRecords = [{startDate:'2026-01-01',endDate:'2026-01-03',active:false,reason:'Earlier'},
      {startDate:'2026-04-02',endDate:'2026-04-04',reason:'Later',documentId:'11111111-1111-4111-8111-111111111111'}];
    const roles = [{roleType:'Chair',courseOrSubjectOrRotation:'MED',courseName:'Animal Care',
      facultyId:'one',roleAssignmentId:'r1',doeMappedValue:5,doeOverrideValue:4,
      validityPeriods:[{startDate:'2026-01-01',endDate:'2026-01-31'},{startDate:'2026-03-01'}]}];
    const api = {
      currentUser:async()=>({active:true,role,facultyId:'one'}),
      dashboardSummary:async()=>({academicYear:year}),
      dashboardFaculty:async()=>[person],
      dashboardFacultyById:async()=>({faculty:person,roles,afcRecords,academicYear:year,contractDoe:{teachingDoe:40},professionalProfile:{teachingArea:'Surgery'}}),
      refreshFacultyAdminWriteCapabilities:async()=>false,
      afcSpecialLeaveEnabled:()=>role!=='faculty',
      specialLeaveEvaluation:async()=>({academicYear:year,originalDoe:{teaching:40},deductionDoe:{teaching:5},effectiveDoe:{teaching:35},flags:[]}),
      doeWorksheet:async()=>({academicYear:year,target:{overrideDoe:30},status:'calculated',lines:[],totals:{rawSupervisionDoe:0}}),
      dashboardTeachingSummary:async()=>[],doeWorksheets:async()=>[{facultyId:'one',status:'calculated',assignedTeachingDoe:25,remainingDoe:5,effectiveTargetDoe:30}],dashboardAfcRecords:async()=>afcRecords,dashboardRoles:async()=>roles
    };
    window.UCVM_PAWS_DATA = new Proxy(api,{get:(obj,key)=>obj[key] ?? (String(key).endsWith('Enabled') ? ()=>false : undefined)});
  },role);
  await page.route('**/*', route=>{
    const url = new URL(route.request().url());
    const name = url.pathname.slice(1);
    if(url.origin!==origin || ['paws-data-client.js','session-guard.js','effective-access-guard.js','paws-auth-continuity.js','developer-support.js'].includes(name))
      return route.fulfill({contentType:'application/javascript',body:''});
    if(!/^[\w.-]+\.(html|js|css)$/.test(name)) return route.abort();
    const path = assetSourcePath(process.cwd(),name);
    return fs.existsSync(path) ? route.fulfill({path}) : route.abort();
  });
  await page.goto(origin+'/faculty-admin.html');
  if(errors.length) assert.fail(errors.join(', '));
  if(role!=='faculty') await page.locator('.person-select').click();
  await page.locator('.profile-name').waitFor();
  return errors;
}
for (const role of ['adfa_general','faculty','developer']) {
  for (const width of [390,1440]) test('Dashboard '+role+' '+width,{skip:!modulePath},async t=>{
    const browser=await require(modulePath).chromium.launch({headless:true,...(process.env.PAWS_UI_BROWSER_PATH?{executablePath:process.env.PAWS_UI_BROWSER_PATH}:{channel:'chrome'})});
    t.after(()=>browser.close());
    const page=await browser.newPage({viewport:{width,height:900}});
    page.setDefaultTimeout(3000);
    const errors=await dashboard(page,role);
    const visible=selector=>page.locator(selector).isVisible();
    if(role==='developer'){
      assert.ok(await visible('.dashboard-metrics'));
      assert.ok(await visible('[data-tab="doe-overview"]'));
      assert.ok(await visible('.doe-workload-contract'));
    } else {
      await page.locator('.profile-assigned').waitFor();
      assert.match(await page.locator('.badges').innerText(),/Professor \(Teaching\)/);
      assert.match(await page.locator('.profile-assigned').innerText(),/Trainee Actual/i);
      assert.ok(!await visible('.dashboard-metrics'));
      assert.equal(await page.locator('.p4-doe-worksheet').count(),0);
      assert.equal(await page.locator('.paws-navigation-section h2').filter({hasText:'Settings'}).count(),1);
      assert.equal(await page.locator('.paws-navigation-section button[title="Reports"]').evaluate(node=>node.hidden),role==='faculty');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert.ok(!await visible('#faculty-create-btn'));
      assert.equal(await visible('[data-leave-as-of]'),role!=='faculty');
      if(role!=='faculty'){
        assert.match(await page.locator('.profile-doe').innerText(),/35\.00%/);
        await page.selectOption('#filter-rank','Professor (Teaching)');
        assert.equal(await page.locator('.person-select').count(),1);
      }
      if(process.env.PAWS_SHOTS) await page.screenshot({path:process.env.PAWS_SHOTS+'/profile-'+role+width+'.png',fullPage:true});
      await page.locator('[data-tab="availability"]').click();
      assert.equal(await visible('#afc-records-tab'),role!=='faculty');
      assert.ok(await visible('[data-tab="other-work"]'));
      const self = role==='faculty';
      await page.getByRole('button',{name:self?'Absence from Campus Records':'Selected faculty records',exact:true}).click();
      const records = page.locator('#personal-afc-view');
      await records.locator('[data-afc-document]').waitFor();
      assert.equal(await records.locator('tbody tr').count(),2);
      assert.match(await records.locator('tbody tr').first().innerText(),/Later/);
      await records.locator('[data-start-sort]').click();
      assert.match(await records.locator('tbody tr').first().innerText(),/Withdrawn/);
      assert.equal(await records.locator('#faculty-afc-originals').count(),self?0:1);
      assert.equal(await records.locator('[data-afc-edit],[data-afc-cancel]').count(),0);
      if(!self){
        await page.locator('#afc-records-tab').click();
        await page.locator('#afc-records-body [data-start]').first().waitFor();
        assert.equal(await page.locator('#afc-records-body tr').first().locator('td').count(),7);
      }
      await page.locator('button').filter({hasText:/^Teaching Assignments$/}).click();
      await page.getByRole('button',{name:'Roles and Courses',exact:true}).click();
      const courses=page.locator('#personal-teaching-view');
      assert.match(await courses.innerText(),/MED · Animal Care/);
      assert.equal(await page.locator('[data-personal-teaching]').count(),1);
      assert.equal(await courses.locator('[data-role-period-edit]').count(),0);
      assert.equal(await page.getByRole('button',{name:'DOE Review',exact:true}).count(),role!=='faculty'?1:0);
      if(role!=='faculty'){
        await page.locator('[data-tab="roles"]').click();
        const roles = page.locator('#roles-view');
        await roles.locator('[data-start-sort]').click();
        assert.match(await roles.locator('tbody tr').first().innerText(),/2026-01-01/);
        assert.equal(await roles.getByText(/Absolute override/).count(),1);
        await page.getByRole('button',{name:'DOE Review',exact:true}).click();
        assert.ok(await visible('#doe-list-view'));
        await page.locator('[data-doe-view]').click();
        await page.getByText('Office review worksheet',{exact:true}).click();
        assert.ok(await visible('.p4-doe-worksheet'));
      }
    }
    assert.deepEqual(errors,[]);
  });
}
