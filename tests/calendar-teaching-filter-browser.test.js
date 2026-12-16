'use strict';
// PR 1 (Calendar P0, B01/B02) in the real index page, with synthetic people
// and courses only. /api/v1/me and /api/v1/sessions are answered by the real
// server data API; the session repository and HICC responsibility reader are
// synthetic. Runs when PAWS_UI_PLAYWRIGHT_MODULE points at Playwright (as the
// other browser tests do); PAWS_UI_BROWSER_PATH may name a Chromium binary.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { createDataApi } = require('../server/src/data/data-api');
const { createCalendarActivityApi } = require('../server/src/calendar/calendar-activity-api');
const modulePath = process.env.PAWS_UI_PLAYWRIGHT_MODULE, frontend = path.join(__dirname, '../frontend');
const token = 'synthetic-only-token';
const ME = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', OTHER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', THIRD = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const session = (id, courseCode, topic, date, startTime, assignees, extra = {}) => ({ id, academicYear: '2026-27', curriculumYear: 2, courseCode, courseName: 'Synthetic ' + courseCode, topic, sessionType: 'LEC', date, startTime, endTime: startTime.replace(/^(\d\d)/, h => String(Number(h) + 1).padStart(2, '0')), room: 'Room 1', instructorNames: assignees.map(a => a.name).join('; '), assignees, ...extra });
const SESSIONS = [
  session('mine', 'VTMD 306', 'Taught by me', '2026-12-08', '09:00:00', [{ id: ME, name: 'Lindqvist, Avery' }]),
  session('shared', 'VTMD 306', 'Two instructors including me', '2026-12-09', '13:00:00', [{ id: OTHER, name: 'Baptiste, Kwame' }, { id: ME, name: 'Lindqvist, Avery' }]),
  session('hicc-course', 'VTMD 410', 'My HICC course, someone else teaches', '2026-12-10', '10:00:00', [{ id: OTHER, name: 'Baptiste, Kwame' }]),
  session('other', 'VTMD 205', 'Not mine, not HICC', '2026-12-11', '11:00:00', [{ id: THIRD, name: 'Petrov, Rowan' }]),
  session('previous', 'VTMD 205', 'Historical course', '2025-12-10', '11:00:00', [{ id: THIRD, name: 'Petrov, Rowan' }], {academicYear:'2025-26'})
];
const PROFILES = {
  'calendar-faculty': { firebaseUid: 'calendar-faculty', email: 'faculty@example.test', displayName: 'Lindqvist, Avery', baseRole: 'faculty', facultyId: ME, active: true, mustChangePassword: false, version: '0000000000000001' },
  // Preferred and recorded names differ: matching must not use names at all.
  'calendar-renamed': { firebaseUid: 'calendar-renamed', email: 'renamed@example.test', displayName: 'Lindqvist-Ng, Ave', baseRole: 'faculty', facultyId: ME, active: true, mustChangePassword: false, version: '0000000000000001' },
  'calendar-no-teaching': { firebaseUid: 'calendar-no-teaching', email: 'none@example.test', displayName: 'Mbeki, Clara', baseRole: 'faculty', facultyId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', active: true, mustChangePassword: false, version: '0000000000000001' },
  'afc-general': { firebaseUid: 'afc-general', email: 'general@example.test', displayName: 'Office', baseRole: 'adfa_general', facultyId: null, active: true, mustChangePassword: false, version: '0000000000000001' },
  'calendar-developer': { firebaseUid: 'calendar-developer', email: 'dev@example.test', displayName: 'Developer, Synthetic', baseRole: 'developer', facultyId: null, active: true, mustChangePassword: false, version: '0000000000000001' }
};
const HICC = { 'calendar-faculty': { '2026-27': [{ kind: 'hicc', startDate: '2026-05-01', endExclusive: '2027-05-01', courses: [{ courseId: 'c-410', courseCode: 'VTMD 410' }] }] } };
HICC['calendar-renamed'] = HICC['calendar-faculty'];

function apiFor(uid, support) {
  return createDataApi({
    verifyToken: async t => { if (t !== token) throw Error('invalid'); return { uid }; },
    findUser: async who => PROFILES[who],
    listSessions: async ({ viewerFacultyId }) => SESSIONS.map(({ assignees, ...row }) => ({ ...row, ...(viewerFacultyId ? { isMyTeaching: assignees.some(a => a.id === viewerFacultyId) } : {}) })),
    listTeachingResponsibilities: async (who, year) => (HICC[who] || {})[year] || [],
    clock: () => Date.parse('2026-12-09T19:00:00Z')
  });
}

const sdk = uid => `(()=>{if(window.firebase)return;const user={uid:'${uid}',email:'synthetic@ucalgary.ca',getIdToken:async()=> '${token}'};const listeners=new Set();const auth={currentUser:user,setPersistence:async()=>{},onAuthStateChanged(cb){listeners.add(cb);queueMicrotask(()=>cb(auth.currentUser));return()=>listeners.delete(cb);},async signOut(){this.currentUser=null;for(const cb of listeners)cb(null);}};const db={enablePersistence:async()=>{},collection(){return {doc(){return {onSnapshot(_next,error){queueMicrotask(()=>error?.({code:'permission-denied'}));return()=>{};}};}};}};const authFn=Object.assign(()=>auth,{Auth:{Persistence:{LOCAL:'local'}}});window.firebase={apps:[{}],auth:authFn,firestore:()=>db,initializeApp(){}};})();`;

async function openCalendar(browser, uid, { support = null, afc } = {}) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [], calls = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.setFixedTime(new Date('2026-12-09T19:00:00Z'));
  const api = apiFor(uid, support);
  const activityApi = createCalendarActivityApi({
    verifyToken: async t => { if(t!==token) throw Error('invalid'); return {uid}; },
    findUser: async who => PROFILES[who],
    repository: {list: async ({actorFirebaseUid,start,end}) => ({activities: actorFirebaseUid===uid && PROFILES[uid].facultyId===ME && start<='2026-12-09' && end>'2026-12-09' ? [{activityId:'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',facultyKey:'ffffffff-ffff-4fff-8fff-ffffffffffff',facultyDisplayName:'Lindqvist, Avery',category:'ccc',label:'Synthetic personal CCC',startDate:'2026-12-09',endDate:'2026-12-09',timeEvidence:[{date:'2026-12-09',startTime:'08:30',endTime:'09:30'}]}] : [],nextCursor:null})}
  });
  await page.route('**/*', async route => {
    const req = route.request(), url = new URL(req.url());
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS' };
    if (url.pathname.startsWith('/api/')) {
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
      calls.push(url.pathname + url.search);
      const auth = String(req.headers().authorization || '').replace(/^Bearer /, '');
      let result;
      if (url.pathname === '/api/v1/me') { result = await api.currentUser(auth); if (support && result.status === 200) result.body.support = support; }
      else if (url.pathname === '/api/v1/sessions') result = await api.sessions(auth, { start: url.searchParams.get('start'), end: url.searchParams.get('end') });
      else if (url.pathname === '/api/v1/calendar-activities') result = await activityApi.list(auth, Object.fromEntries(url.searchParams));
      else if (url.pathname === '/api/v1/calendar-activities/capabilities') result = await activityApi.capabilities(auth);
      else if (url.pathname === '/api/v1/access/self') result = { status: 200, body: { access: { authority: 'University SQL', allowed: true, status: 'ready', role: PROFILES[uid].baseRole, facultyId: PROFILES[uid].facultyId, version: '0000000000000001', effectiveRoles: [PROFILES[uid].baseRole], responsibilities: [], scopeVersion: null, academicYear: null } } };
      // Empty, well-formed answers for the panels the index loads beside the Calendar.
      else if (url.pathname === '/api/v1/scheduling-tasks') result = { status: 200, body: { tasks: [], total: 0, nextCursor: null, filters: { faculty: [], courses: [] } } };
      else if (url.pathname === '/api/v1/swaps/queue') result = { status: 200, body: { requests: [] } };
      else if (afc && url.pathname.startsWith('/api/v1/afc-requests')) {
        if (url.pathname.endsWith('/approved-artifact')) return route.fulfill({ headers, contentType:'application/pdf', body:'%PDF-1.4 synthetic' });
        if (req.method()==='POST') afc.posts.push({path:url.pathname,body:req.postDataJSON()});
        result={status:200,body:{afcRequest:afc.rows[0],afcRequests:afc.rows,writeCapabilities:{requestLifecycle:true,decisions:true,dateChange:true,approvedArtifactCreation:true}}};
      }
      else if (url.pathname === '/api/v1/afc-requests') result = { status: 200, body: { afcRequests: [] } };
      else if (url.pathname === '/api/v1/access/announcements') result = { status: 200, body: { messages: [] } };
      else result = { status: 404, body: { error: { code: 'NOT_FOUND', message: 'Not part of this synthetic fixture.' } } };
      return route.fulfill({ status: result.status, headers, contentType: 'application/json', body: JSON.stringify(result.body) });
    }
    if (url.hostname === 'www.gstatic.com') return route.fulfill({ contentType: 'text/javascript', body: sdk(uid) });
    if (url.hostname !== 'paws-fixture.test') return route.abort();
    const name = url.pathname.split('/').pop() || 'index.html', ext = path.extname(name), folder = { '.html': 'pages', '.js': 'scripts', '.css': 'styles', '.pdf': 'assets' }[ext];
    if (!folder) return route.fulfill({ status: 404, body: '' });
    const file = path.join(frontend, folder, name); if (!fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ path: file, contentType: { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.pdf': 'application/pdf' }[ext] });
  });
  await page.goto('https://paws-fixture.test/index.html');
  // The Tasks drawer opens beside the Calendar on desktop; close it so the view controls are reachable.
  const closeTasks = page.locator('#workspace-tasks [data-close]');
  await closeTasks.waitFor({ timeout: 10000 });
  if (await closeTasks.isVisible()) await closeTasks.click();
  return { page, errors, calls };
}
const topics = async page => (await page.locator('#calendar-body').innerText());
const visible = async (page, text) => (await topics(page)).includes(text);

test('Faculty see All Teaching by default, switch to My Teaching and HICC Teaching, and Reset restores All Teaching', { skip: !modulePath }, async t => {
  const { chromium } = require(modulePath);
  const browser = await chromium.launch({ ...(process.env.PAWS_UI_BROWSER_PATH ? { executablePath: process.env.PAWS_UI_BROWSER_PATH } : { channel: process.env.PAWS_UI_BROWSER_CHANNEL || 'chrome' }), headless: true });
  t.after(() => browser.close());
  const { page, errors } = await openCalendar(browser, 'calendar-faculty');
  await page.locator('#cal-week-btn').click();
  await page.locator('#calendar-body').getByText('Not mine, not HICC').first().waitFor();
  assert.equal(await page.locator('html').getAttribute('data-paws-presentation'), 'standard');
  assert.equal(await page.locator('#teaching-filter-item').isVisible(), true);
  assert.equal(await page.locator('[data-teaching-filter="all"]').getAttribute('aria-checked'), 'true');
  for (const topic of ['Taught by me', 'Two instructors including me', 'My HICC course, someone else teaches', 'Not mine, not HICC']) assert.ok(await visible(page, topic), 'All Teaching: ' + topic);
  assert.equal(await page.locator('[data-teaching-filter="visc"]').count(), 0, 'VISC Teaching is reserved, not active');

  await page.locator('[data-teaching-filter="mine"]').click();
  assert.ok(await visible(page, 'Taught by me') && await visible(page, 'Two instructors including me'));
  assert.ok(!(await visible(page, 'My HICC course, someone else teaches')) && !(await visible(page, 'Not mine, not HICC')));
  // The selected mode survives a view change.
  await page.locator('#cal-day-btn').click();
  await page.locator('#calendar-body').getByText('Two instructors including me').first().waitFor();
  assert.ok(await visible(page, 'Two instructors including me'), 'Day view (Wed 9 Dec) keeps My Teaching');
  for (const view of ['list', 'month', 'week']) {
    await page.locator(`#cal-${view}-btn`).click();
    await page.locator('#calendar-body').getByText('Taught by me').first().waitFor();
    assert.ok(!(await visible(page, 'Not mine, not HICC')), view + ' keeps My Teaching');
  }
  // Calendar export follows the selected Teaching Filter.
  await page.locator('#export-calendar').click();
  assert.match(await page.locator('#modal').innerText(), /Teaching Filter filters/);
  await page.locator('input[name="scope"][value="all"]').check();
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#export-form button[type="submit"]').click()]);
  const ics = fs.readFileSync(await download.path(), 'utf8');
  assert.match(ics, /Taught by me/); assert.match(ics, /Two instructors including me/);
  assert.doesNotMatch(ics, /Not mine, not HICC/); assert.doesNotMatch(ics, /someone else teaches/);
  await page.locator('[data-teaching-filter="hicc"]').click();
  assert.ok(await visible(page, 'My HICC course, someone else teaches'));
  assert.ok(!(await visible(page, 'Taught by me')), 'HICC Teaching is the HICC course, not personal teaching');
  // Search keeps working with the Teaching Filter.
  await page.locator('#search-input').fill('VTMD 205'); await page.locator('#search-input').press('Enter');
  assert.ok(!(await visible(page, 'My HICC course, someone else teaches')));
  await page.locator('#reset-filters').click();
  assert.equal(await page.locator('[data-teaching-filter="all"]').getAttribute('aria-checked'), 'true');
  await page.locator('#cal-week-btn').click();
  await page.locator('#calendar-body').getByText('Not mine, not HICC').first().waitFor({ timeout: 4000 }).catch(() => {});
  assert.equal(await page.locator('#my-teaching-btn').innerText(), 'Teaching Schedule');
  assert.deepEqual(errors, []);
});

test('a Faculty member with no teaching still sees the timetable; HICC Teaching explains there are no HICC courses', { skip: !modulePath }, async t => {
  const { chromium } = require(modulePath);
  const browser = await chromium.launch({ ...(process.env.PAWS_UI_BROWSER_PATH ? { executablePath: process.env.PAWS_UI_BROWSER_PATH } : { channel: process.env.PAWS_UI_BROWSER_CHANNEL || 'chrome' }), headless: true });
  t.after(() => browser.close());
  const { page, errors } = await openCalendar(browser, 'calendar-no-teaching');
  await page.locator('#cal-week-btn').click();
  await page.locator('#calendar-body').getByText('Taught by me').first().waitFor();
  assert.ok(await visible(page, 'Not mine, not HICC'));
  assert.equal(await page.locator('[data-teaching-filter="hicc"]').isDisabled(), true);
  assert.match(await page.locator('#teaching-filter-note').innerText(), /No HICC courses assigned for this academic year\./);
  await page.locator('[data-teaching-filter="mine"]').click();
  assert.ok(!(await visible(page, 'Taught by me')) && !(await visible(page, 'Not mine, not HICC')), 'no personal sessions, by canonical ID');
  await page.locator('[data-teaching-filter="all"]').click();
  assert.ok(await visible(page, 'Not mine, not HICC'));
  assert.deepEqual(errors, []);
});

test('My Teaching uses the canonical FacultyId even when the preferred name differs from the recorded name', { skip: !modulePath }, async t => {
  const { chromium } = require(modulePath);
  const browser = await chromium.launch({ ...(process.env.PAWS_UI_BROWSER_PATH ? { executablePath: process.env.PAWS_UI_BROWSER_PATH } : { channel: process.env.PAWS_UI_BROWSER_CHANNEL || 'chrome' }), headless: true });
  t.after(() => browser.close());
  const { page, errors } = await openCalendar(browser, 'calendar-renamed');
  await page.locator('#cal-week-btn').click();
  await page.locator('#calendar-body').getByText('Taught by me').first().waitFor();
  await page.locator('[data-teaching-filter="mine"]').click();
  assert.ok(await visible(page, 'Taught by me') && await visible(page, 'Two instructors including me'));
  assert.ok(!(await visible(page, 'Not mine, not HICC')));
  assert.deepEqual(errors, []);
});

test('Developer keeps the original Calendar; Developer Support impersonating Faculty gets the Faculty interface', { skip: !modulePath }, async t => {
  const { chromium } = require(modulePath);
  const browser = await chromium.launch({ ...(process.env.PAWS_UI_BROWSER_PATH ? { executablePath: process.env.PAWS_UI_BROWSER_PATH } : { channel: process.env.PAWS_UI_BROWSER_CHANNEL || 'chrome' }), headless: true });
  t.after(() => browser.close());
  const dev = await openCalendar(browser, 'calendar-developer');
  await dev.page.locator('#cal-week-btn').click();
  await dev.page.locator('#calendar-body').getByText('Not mine, not HICC').first().waitFor();
  assert.equal(await dev.page.locator('html').getAttribute('data-paws-presentation'), 'developer');
  assert.equal(await dev.page.locator('#teaching-filter-item').isVisible(), false, 'no Teaching Filter for the Developer');
  assert.equal(await dev.page.locator('#reset-filters').innerText(), 'Reset');
  await dev.page.locator('#export-calendar').click();
  assert.match(await dev.page.locator('#modal').innerText(), /My Timetable filters/, 'Developer export wording unchanged');
  await dev.page.locator('#export-cancel').click();
  await dev.page.locator('#afc-request-btn').click();
  await dev.page.locator('#afc-sql-refresh').waitFor();
  assert.equal(await dev.page.locator('#afc-panel-title').innerText(),'AFC Request');
  assert.equal(await dev.page.locator('[data-afc-view]').count(),0);
  await dev.page.locator('#afc-panel-close').click();
  assert.deepEqual(dev.errors, []);
  // Support: /api/v1/me returns the target Faculty account and a support record.
  const supported = await openCalendar(browser, 'calendar-faculty', { support: { id: 'ctx-1', actorName: 'Developer, Synthetic', targetName: 'Lindqvist, Avery', targetRole: 'faculty', expiresAtUtc: '2026-12-09T19:30:00Z' } });
  await supported.page.locator('#cal-week-btn').click();
  await supported.page.locator('#calendar-body').getByText('Taught by me').first().waitFor();
  assert.equal(await supported.page.locator('html').getAttribute('data-paws-presentation'), 'standard');
  assert.equal(await supported.page.locator('#teaching-filter-item').isVisible(), true);
  await supported.page.locator('[data-teaching-filter="mine"]').click();
  assert.ok(!(await visible(supported.page, 'Not mine, not HICC')), 'scope follows the target Faculty identity');
  assert.deepEqual(supported.errors, []);
});

test('Faculty calendar keeps its own working activity and never requests administrator mapping in any teaching mode', {skip:!modulePath},async t=>{
  const {chromium}=require(modulePath);
  const browser=await chromium.launch({...(process.env.PAWS_UI_BROWSER_PATH?{executablePath:process.env.PAWS_UI_BROWSER_PATH}:{channel:process.env.PAWS_UI_BROWSER_CHANNEL||'chrome'}),headless:true});
  t.after(()=>browser.close());
  const {page,errors,calls}=await openCalendar(browser,'calendar-faculty');
  await page.locator('#cal-week-btn').click();
  await page.locator('#calendar-body').getByText('Not mine, not HICC').first().waitFor();
  const work=page.locator('#activity-type-filter [data-type-key][value="work:ccc"]');
  if(!await work.isChecked()){await page.locator('#activity-type-filter summary').click();await work.check();await page.locator('#activity-type-filter summary').click();}
  for(const mode of ['all','mine','hicc']){
    await page.locator('[data-teaching-filter="'+mode+'"]').click();
    await page.locator('#calendar-body').getByText('Synthetic personal CCC').first().waitFor({timeout:10000});
    assert.equal(await page.locator('#working-activities-lane .activity-error').count(),0,mode);
  }
  assert.ok(calls.some(p=>p.startsWith('/api/v1/calendar-activities?')));
  assert.ok(!calls.some(p=>p.includes('includeFacultyKeys=true')),'personal activities must never request admin-only mapping');
  assert.deepEqual(errors,[]);
});

test('changing List academic years from cached data refreshes the HICC filter availability and note', {skip:!modulePath},async t=>{
  const {chromium}=require(modulePath);
  const browser=await chromium.launch({...(process.env.PAWS_UI_BROWSER_PATH?{executablePath:process.env.PAWS_UI_BROWSER_PATH}:{channel:process.env.PAWS_UI_BROWSER_CHANNEL||'chrome'}),headless:true});
  t.after(()=>browser.close());
  const {page,errors}=await openCalendar(browser,'calendar-faculty');
  await page.locator('#cal-list-btn').click();
  await page.locator('#list-academic-year').selectOption('2026-27');
  await page.locator('#calendar-body').getByText('My HICC course, someone else teaches').first().waitFor();
  const hicc=page.locator('[data-teaching-filter="hicc"]');
  assert.equal(await hicc.isDisabled(),false);
  await page.locator('#list-academic-year').selectOption('2025-26');
  await page.locator('#calendar-body').getByText('Historical course').first().waitFor();
  assert.equal(await hicc.isDisabled(),true);
  assert.match(await page.locator('#teaching-filter-note').innerText(),/No HICC courses assigned/);
  await page.locator('#list-academic-year').selectOption('2026-27');
  assert.equal(await hicc.isDisabled(),false);
  assert.equal(await page.locator('#teaching-filter-note').innerText(),'');
  await hicc.click();
  await page.locator('#calendar-body').getByText('My HICC course, someone else teaches').first().waitFor();
  assert.ok(!(await visible(page,'Taught by me')));
  assert.deepEqual(errors,[]);
});

for (const [uid,width] of [['calendar-faculty',390],['afc-general',1440]]) {
  test('AFC panel via timetable navigation '+uid, {skip:!modulePath}, async t=>{
    const browser=await require(modulePath).chromium.launch(process.env.PAWS_UI_BROWSER_PATH
      ? {executablePath:process.env.PAWS_UI_BROWSER_PATH} : {channel:process.env.PAWS_UI_BROWSER_CHANNEL||'chrome'});
    t.after(()=>browser.close());
    const general=uid==='afc-general';
    const row={afcRequestId:ME,facultyName:'Lindqvist, Avery',requesterFirebaseUid:'calendar-faculty',reportToFirebaseUid:'ad',
      status:'approved',startDate:'2027-02-01',endDate:'2027-02-05',workDays:5,reason:'vacation',versionToken:'0000000000000001'};
    const afc={posts:[],rows:[row,{...row,afcRequestId:OTHER,status:'pending_admin'},
      {...row,afcRequestId:THIRD,status:'pending_report_to',facultyName:'Other',requesterFirebaseUid:'peer',reportToFirebaseUid:'calendar-faculty'}]};
    const {page,errors}=await openCalendar(browser,uid,{afc});
    page.setDefaultTimeout(4000);
    await page.setViewportSize({width,height:850});
    const menu=page.locator('.paws-navigation-toggle');
    if(await menu.isVisible())await menu.click();
    await page.click('#afc-request-btn');
    await page.waitForSelector('[data-afc-view="history"]');
    assert.equal(await page.locator('#afc-panel h2:visible').count(),1);
    assert.equal(await page.locator('[data-afc-action="recommend"]').count(),general?0:1);
    assert.equal(await page.locator('[data-afc-action="approve"]').count(),general?1:0);
    assert.equal(await page.locator('[data-afc-withdraw]').count(),general?0:1);
    await page.fill('[data-filter=name]','other');
    assert.equal(await page.locator('.afc-card:visible').count(),1);
    await page.click('[data-clear-filters]');
    await page.click('[data-afc-view=history]');
    await page.fill('[data-filter=from]','2027-02-06');
    assert.equal(await page.locator('.afc-card:visible').count(),0);
    await page.fill('[data-filter=from]','2027-02-05');
    assert.equal(await page.locator('.afc-card:visible').count(),1);
    const fits=()=>page.locator('#afc-panel-content').evaluate(el=>el.scrollWidth<=el.clientWidth);
    assert.ok(await fits());
    if(process.env.AFC_SCREENSHOTS)await page.screenshot({path:'../afc-'+width+'.png'});
    const [download]=await Promise.all([page.waitForEvent('download'),page.click('[data-afc-download]')]);
    assert.equal(download.suggestedFilename(),'afc-approved-'+ME+'.pdf');
    if(general){
      await page.click('[data-afc-office-dates]');
      await page.fill('[data-afc-office-end]','2027-02-08');
      await page.click('[data-afc-office-save]');
      await page.waitForSelector('[data-afc-office-save]',{state:'detached'});
      assert.equal(afc.posts[0].path,'/api/v1/afc-requests/'+ME+'/dates');
      assert.equal(afc.posts[0].body.expectedVersion,row.versionToken);
    }else{
      await page.click('[data-afc-change-dates]');
      assert.ok(await fits());
      await page.fill('[name=endDate]','2027-02-08');
      await page.fill('[name=contactAddress]','Office');
      await page.fill('[name=contactPhone]','000');
      await page.check('[name=termsAccepted]');
      await page.click('#afc-sql-sign');
      await page.keyboard.press('Escape');
      for(const mode of ['typed','drawn','uploaded']){
        await page.click('#afc-sql-sign');
        await page.click('[data-mode='+mode+']');
        if(mode==='drawn'){
          const box=await page.locator('.ucvm-signature-canvas').boundingBox();
          await page.mouse.move(box.x+10,box.y+12);await page.mouse.down();
          await page.mouse.move(box.x+45,box.y+30);await page.mouse.up();
        }
        if(mode==='uploaded'){
          const buffer=await page.locator('[data-mode=typed]').screenshot();
          await page.setInputFiles('#ucvm-signature-file',{name:'test.png',mimeType:'image/png',buffer});
        }
        await page.check('#ucvm-signature-attest');
        await page.click('[data-sign]');
        await page.waitForSelector('.ucvm-signature-layer',{state:'detached'});
        assert.equal(await page.textContent('#afc-sql-signature-status'),'Signature ready');
      }
      await page.click('#afc-sql-form [type=submit]');
      await page.getByText('Date change submitted',{exact:false}).waitFor();
      assert.equal(afc.posts[0].path,'/api/v1/afc-requests/'+ME+'/date-change');
      const evidence=afc.posts[0].body.applicantSignature;
      assert.equal(evidence.mode,'uploaded');
      assert.equal(evidence.uid,uid);
      assert.match(evidence.fingerprint,/^[a-f0-9]{64}$/);
      assert.ok(evidence.attested&&evidence.signedAt&&evidence.imageDataUrl);
    }
    assert.equal(afc.posts.length,1);
    assert.deepEqual(errors,[]);
  });
}
