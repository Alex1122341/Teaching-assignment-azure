'use strict';
const { repositoryPath } = require('../tools/build/frontend-paths');
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const API_ORIGIN=require('../frontend/scripts/paws-api-origin.js').apiOrigin;
const {createPawsDataClient}=require('../frontend/scripts/paws-data-client.js');

test('PAWS client is fixed to VetMed-Ops mode and exposes no backend selector or legacy write capability',()=>{
  const source=fs.readFileSync(repositoryPath(process.cwd(), 'paws-data-client.js'),'utf8');
  const client=createPawsDataClient({fetchImpl:async()=>({ok:true,json:async()=>({})}),tokenProvider:async()=>'t'});
  assert.equal(client.sessionBackend(),'vetmed-ops');
  assert.equal(client.sessionWritesEnabled(),false);
  assert.doesNotMatch(source,/firestore/i);
  assert.doesNotMatch(source,/UCVM_PAWS_SESSION_BACKEND|backend\s*:\s*['\"]/i);
});

test('P4 DOE methods use the authenticated University API and send assignment facts without calculated DOE',async()=>{
  const calls=[];
  const client=createPawsDataClient({tokenProvider:async()=>'doe-token',fetchImpl:async(url,init)=>{
    calls.push({url,init});
    return {ok:true,json:async()=>({writeCapabilities:{doeAdmin:true,doeManualAssignment:false,doePolicyPublish:false,doeRecalculate:false},policy:{version:{policyVersionId:'p1'}},preview:{resultDoe:12,ruleKey:'hicc-course-unit'},worksheet:{status:'calculated'},worksheets:[{facultyId:'f1'}],assignment:{assignmentFactId:'a1',resultDoe:12},target:{effectiveTargetDoe:25}})};
  }});
  assert.deepEqual(await client.refreshDoeWriteCapabilities(),{doeAdmin:true,doeManualAssignment:false,doePolicyPublish:false,doeRecalculate:false});
  assert.equal(client.doeAdminWriteEnabled(),true);
  assert.equal((await client.doeActivePolicy({academicYear:'2026-27'})).version.policyVersionId,'p1');
  assert.equal((await client.doePreview({academicYear:'2026-27',facts:{category:'hicc',roleType:'HICC',courseCode:'VTMD 204',doeCredit:99,resultDoe:99}})).resultDoe,12);
  await client.doeWorkflowPreview({sessionId:'11111111-1111-4111-8111-111111111111',outgoingFacultyId:'22222222-2222-4222-8222-222222222222',incomingFacultyId:'33333333-3333-4333-8333-333333333333'});
  assert.equal((await client.doeWorksheet({facultyId:'f/1',academicYear:'2026-27'})).status,'calculated');
  assert.deepEqual(await client.doeWorksheets({academicYear:'2026-27'}),[{facultyId:'f1'}]);
  const facts={category:'hicc',roleType:'HICC',activityType:'HICC',courseCode:'VTMD 204',scopeText:'VTMD 204',doeCredit:99,resultDoe:99};
  await client.saveDoeAssignment({academicYear:'2026-27',facultyId:'f1',facts,notes:'basis'});
  await client.updateDoeAssignment('a/1',{academicYear:'2026-27',facultyId:'f1',expectedRevision:2,facts,notes:'updated'});
  await client.deactivateDoeAssignment('a/1',{academicYear:'2026-27',facultyId:'f1',expectedRevision:3});
  await client.saveDoeTargetOverride('f/1',{academicYear:'2026-27',override:{value:25,reason:'RSL'}});
  assert.equal(calls[0].url,API_ORIGIN+'/api/v1/doe/write-capabilities');
  assert.equal(calls[1].url,API_ORIGIN+'/api/v1/doe/policy?academicYear=2026-27');
  assert.equal(calls[3].url,API_ORIGIN+'/api/v1/doe/workflow-preview');
  assert.deepEqual(JSON.parse(calls[3].init.body),{sessionId:'11111111-1111-4111-8111-111111111111',outgoingFacultyId:'22222222-2222-4222-8222-222222222222',incomingFacultyId:'33333333-3333-4333-8333-333333333333'});
  assert.match(calls[4].url,/facultyId=f%2F1/);
  assert.equal(calls[6].init.method,'POST');
  assert.equal(calls[7].init.method,'PATCH');
  assert.equal(calls[8].init.method,'DELETE');
  assert.equal(calls[9].init.method,'PUT');
  const body=JSON.parse(calls[6].init.body);
  assert.equal(body.facts.category,'hicc');
  assert.equal(Object.hasOwn(body.facts,'doeCredit'),false);
  assert.equal(Object.hasOwn(body.facts,'resultDoe'),false);
  assert.equal(calls[6].init.headers.Authorization,'Bearer doe-token');
});

test('P4 Rule Book lifecycle methods use narrow authenticated API routes and revision preconditions',async()=>{
  const calls=[];
  const client=createPawsDataClient({tokenProvider:async()=>'policy-token',fetchImpl:async(url,init)=>{calls.push({url,init});return{ok:true,json:async()=>({policy:{version:{policyVersionId:'p1',revision:2}},history:[],validation:{valid:true},impact:{},publication:{},recalculation:{}})}}});
  await client.doePolicyVersion({policyVersionId:'p/1'});
  await client.doePolicyHistory({academicYear:'2026-27'});
  await client.createDoePolicyDraft({academicYear:'2026-27'});
  await client.copyDoePolicy({sourcePolicyVersionId:'p1',academicYear:'2027-28'});
  await client.saveDoePolicyDraft('p/1',{expectedRevision:1,patch:{rules:[]}});
  await client.validateDoePolicyDraft('p/1',{expectedRevision:2});
  await client.previewDoePolicyImpact('p/1',{expectedRevision:2});
  await client.publishDoePolicyDraft('p/1',{expectedRevision:2});
  await client.archiveDoePolicy('p/1',{expectedRevision:3});
  await client.recalculateDoe({academicYear:'2026-27',limit:25});
  assert.match(calls[0].url,/\/api\/v1\/doe\/policy-version\?policyVersionId=p%2F1$/);
  assert.match(calls[1].url,/\/api\/v1\/doe\/history\?academicYear=2026-27$/);
  assert.deepEqual(calls.slice(2).map(call=>call.init.method),['POST','POST','PUT','POST','POST','POST','POST','POST']);
  assert.equal(JSON.parse(calls[4].init.body).expectedRevision,1);
  assert.equal(JSON.parse(calls[5].init.body).expectedRevision,2);
  assert.equal(JSON.parse(calls[6].init.body).expectedRevision,2);
  assert.equal(JSON.parse(calls[7].init.body).expectedRevision,2);
  assert.equal(JSON.parse(calls[8].init.body).expectedRevision,3);
  assert.equal(calls.every(call=>call.init.credentials==='omit'&&call.init.headers.Authorization==='Bearer policy-token'),true);
});

test('current user and sessions use the University-origin bearer GET requests',async()=>{
  const calls=[];
  const origin=API_ORIGIN;
  const client=createPawsDataClient({
    tokenProvider:async()=>'firebase-id-token',
    fetchImpl:async(url,init)=>{
      calls.push({url,init});
      if(url===origin+'/api/v1/me')return{ok:true,json:async()=>({profile:{role:'viewer'}})};
      return{ok:true,json:async()=>({sessions:[{id:'1'}]})};
    }
  });
  assert.equal((await client.currentUser()).role,'viewer');
  assert.deepEqual(await client.listSessions({start:'2026-09-01',end:'2026-09-08'}),[{id:'1'}]);
  assert.equal(calls[0].url,origin+'/api/v1/me');
  assert.match(calls[1].url,new RegExp('^'+origin.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\/api\\/v1\\/sessions\\?'));
  for(const call of calls){
    assert.equal(call.init.method,'GET');
    assert.equal(call.init.headers.Authorization,'Bearer firebase-id-token');
    assert.equal(call.init.credentials,'omit');
  }
});

test('missing token and API failures fail closed without alternate data source',async()=>{
  let called=false;
  const noToken=createPawsDataClient({tokenProvider:async()=>'',fetchImpl:async()=>{called=true;throw new Error('should not call')}});
  await assert.rejects(noToken.currentUser(),e=>e.code==='UNAUTHENTICATED');
  assert.equal(called,false);

  const failed=createPawsDataClient({
    tokenProvider:async()=>'x',
    fetchImpl:async()=>({ok:false,status:403,json:async()=>({error:{code:'PROFILE_REQUIRED',message:'No SQL profile'}})})
  });
  await assert.rejects(failed.listSessions(),e=>e.code==='PROFILE_REQUIRED'&&e.status===403);
});

test('Dashboard summary uses the bearer GET endpoint and returns a deterministic summary object',async()=>{
  const calls=[];
  const client=createPawsDataClient({
    tokenProvider:async()=>'dashboard-token',
    fetchImpl:async(url,init)=>{calls.push({url,init});return{ok:true,json:async()=>({summary:{activeFacultyCount:120,hiccCount:64,viscCount:35}})}}
  });
  assert.deepEqual(await client.dashboardSummary(),{activeFacultyCount:120,hiccCount:64,viscCount:35});
  assert.equal(calls[0].url,`${API_ORIGIN}/api/v1/dashboard/summary`);
  assert.equal(calls[0].init.method,'GET');
  assert.equal(calls[0].init.headers.Authorization,'Bearer dashboard-token');
  assert.equal(calls[0].init.credentials,'omit');
});

test('Dashboard summary omits blank academic year and query-encodes a supplied year',async()=>{
  const urls=[];
  const client=createPawsDataClient({
    tokenProvider:async()=>'t',
    fetchImpl:async url=>{urls.push(url);return{ok:true,json:async()=>({})}}
  });
  assert.deepEqual(await client.dashboardSummary({academicYear:'  '}),{});
  assert.deepEqual(await client.dashboardSummary({academicYear:'2026-27'}),{});
  assert.equal(urls[0],`${API_ORIGIN}/api/v1/dashboard/summary`);
  assert.equal(urls[1],`${API_ORIGIN}/api/v1/dashboard/summary?academicYear=2026-27`);
});

test('Dashboard faculty query safely encodes reserved search characters and returns only the roster array',async()=>{
  let request;
  const client=createPawsDataClient({
    tokenProvider:async()=>'t',
    fetchImpl:async(url,init)=>{request={url,init};return{ok:true,json:async()=>({faculty:[{facultyId:'F1'}],ignored:true})}}
  });
  assert.deepEqual(await client.dashboardFaculty({academicYear:'2026-27',search:'A% &= B',limit:25}),[{facultyId:'F1'}]);
  assert.equal(request.url,`${API_ORIGIN}/api/v1/dashboard/faculty?academicYear=2026-27&search=A%25+%26%3D+B&limit=25`);
  assert.equal(request.init.method,'GET');
});

test('Dashboard faculty returns an empty roster when the response shape is missing',async()=>{
  const client=createPawsDataClient({tokenProvider:async()=>'t',fetchImpl:async()=>({ok:true,json:async()=>({faculty:null})})});
  assert.deepEqual(await client.dashboardFaculty(),[]);
});

test('Dashboard detail requires a faculty id, encodes the path segment, and preserves the complete body',async()=>{
  let url='';
  const response={faculty:{facultyId:'F/1 ?'},roles:[],afcRecords:[],teachingAssignments:[],academicYear:'2026/27'};
  const client=createPawsDataClient({tokenProvider:async()=>'t',fetchImpl:async value=>{url=value;return{ok:true,json:async()=>response}}});
  await assert.rejects(client.dashboardFacultyById('  '),/facultyId is required/i);
  assert.equal(await client.dashboardFacultyById('F/1 ?',{academicYear:'2026/27'}),response);
  assert.equal(url,`${API_ORIGIN}/api/v1/dashboard/faculty/F%2F1%20%3F?academicYear=2026%2F27`);
});

test('Dashboard methods preserve API status, code, and server message without a fallback',async()=>{
  // B2A1: 401 now triggers one forced token refresh + retry; a second 401 becomes SESSION_REAUTH_REQUIRED.
  for(const [status,code] of [[400,'INVALID_ACADEMIC_YEAR'],[403,'ROLE_DENIED'],[404,'FACULTY_NOT_FOUND'],[503,'SQL_UNAVAILABLE']]){
    const client=createPawsDataClient({
      tokenProvider:async()=>'t',
      fetchImpl:async()=>({ok:false,status,json:async()=>({error:{code,message:`failure ${status}`}})})
    });
    await assert.rejects(client.dashboardSummary(),error=>error.status===status&&error.code===code&&error.message===`failure ${status}`);
  }
  // 401 path: first 401 -> refresh -> second 401 -> SESSION_REAUTH_REQUIRED (status preserved).
  let calls=0;
  const client401=createPawsDataClient({
    tokenProvider:async(opts)=>(opts&&opts.forceRefresh?'refreshed':'normal'),
    fetchImpl:async()=>{calls++;return{ok:false,status:401,json:async()=>({error:{code:'UNAUTHENTICATED',message:'failure 401'}})};}
  });
  await assert.rejects(client401.dashboardSummary(),error=>error.status===401&&error.code==='SESSION_REAUTH_REQUIRED');
  assert.equal(calls,2,'exactly two attempts for double-401');
});

test('Dashboard aggregate methods use lazy read-only endpoints and preserve response shapes',async()=>{
  const calls=[];
  const client=createPawsDataClient({
    tokenProvider:async()=>'t',
    fetchImpl:async(url,init)=>{
      calls.push({url,init});
      if(url.includes('/teaching-summary'))return{ok:true,json:async()=>({teachingSummary:[{facultyId:'f1',recordedDoeTotal:3}]})};
      if(url.includes('/roles'))return{ok:true,json:async()=>({roles:[{roleType:'VISC'}]})};
      return{ok:true,json:async()=>({doeOverview:{partial:true}})};
    }
  });
  assert.deepEqual(await client.dashboardTeachingSummary({academicYear:'2026-27'}),[{facultyId:'f1',recordedDoeTotal:3}]);
  assert.deepEqual(await client.dashboardRoles({academicYear:'2026-27'}),[{roleType:'VISC'}]);
  assert.deepEqual(await client.dashboardDoeOverview({academicYear:'2026-27'}),{partial:true});
  assert.deepEqual(calls.map(call=>call.url),[
    `${API_ORIGIN}/api/v1/dashboard/teaching-summary?academicYear=2026-27`,
    `${API_ORIGIN}/api/v1/dashboard/roles?academicYear=2026-27`,
    `${API_ORIGIN}/api/v1/dashboard/doe-overview?academicYear=2026-27`
  ]);
  for(const call of calls){
    assert.equal(call.init.method,'GET');
    assert.equal(call.init.credentials,'omit');
    assert.equal(call.init.headers.Authorization,'Bearer t');
  }
});

test('Dashboard client exposes explicit AFC methods without Firestore fallback',()=>{
  const source=fs.readFileSync(repositoryPath(process.cwd(), 'paws-data-client.js'),'utf8');
  const client=createPawsDataClient({tokenProvider:async()=>'t',fetchImpl:async()=>({ok:true,json:async()=>({})})});
  assert.deepEqual(Object.keys(client).sort(),[
    'effectiveAccess','accessCatalog','accessAccounts','previewAccountAccess','commitAccountAccess','accountAccessHistory','leadershipAccessCatalog','leadershipAccessHistory','previewLeadershipAccess','commitLeadershipAccess','collaborationGroups','saveCollaborationGroup','saveCollaborationMembers','announcements','publishAnnouncement','legacyAccessHistory',
    'facultyAvailability','facultyAvailabilityRoster','facultyAvailabilityQuery','facultyAvailabilityPage','facultyAvailabilityExport',
    'facultyAvailabilityCommon','facultyAvailabilityCommonDetail','dashboardTrainees','exportDashboardTrainees','reportCatalog','reportQuery','reportPage','reportExport',
    'changeHistory','changeHistoryPage','changeHistoryExport','dvmCalendar','dvmWorkingCapability','dvmWorkingSourceStatus','dvmWorkingState','dvmWorkingCandidates','dvmWorkingCommand','schedulingTasks','reviewSchedulingTask',
    'listCalendarActivities','calendarActivityCapabilities','stageCalendarActivityImport','getCalendarActivityImport','previewCalendarActivityImport','commitCalendarActivityImport','resolveCalendarActivityTime',
    'afcFormCapabilities','listAfcForms','uploadAfcForm','uploadAfcFormWithHyperlinkRemoval','linkAfcBatchPdf','getAfcFormDocument','cccReplacementCapabilities','cccReplacementTemplate','stageCccReplacement','getCccReplacement','previewCccReplacement','commitCccReplacement','cccSchedule','leadershipDirectory','viscTags','afcCancelWriteEnabled','afcEditWriteEnabled','afcSpecialLeaveEnabled','specialLeaveSource','specialLeaveEvaluation','updateDashboardAfcSpecialLeave','updateDashboardAfcRecordDates','submitAfcDateChange','changeApprovedAfcDates','cancelDashboardAfcRecord','refreshAfcRecordWriteCapabilities','addTeachingAssignmentContribution','afcBatchWriteEnabled','afcSingleWriteEnabled','afcWriteCapabilities','approveAfcRequest','archiveDoePolicy','copyDoePolicy','createApprovedAfcArtifact','createDashboardAfcManualBatch','createDashboardAfcRecord','createDashboardFaculty','createDoePolicyDraft','createSession','createSessionBatch','currentUser','dashboardAfcRecords','dashboardDoeOverview','dashboardFaculty','dashboardFacultyById','dashboardRoles','dashboardSummary','dashboardTeachingSummary','deactivateDashboardFaculty','deactivateDoeAssignment','deactivateManualDoeAssignment','doeActivePolicy','doeAdminWriteEnabled','doeManualAssignmentWriteEnabled','doePolicyHistory','doePolicyPublishEnabled','doePolicyVersion','doePreview','doeRecalculateEnabled','doeWorkflowPreview','doeWorksheet','doeWorksheets','facultyAdminWriteEnabled','finalSubmitTeachingAssignment','getApprovedAfcArtifact','listAfcRequests','listSessions','sessionTeachingScope','manualDoeScopeSuggestions','patchSession','patchSessionBatch','previewDoePolicyImpact','publishDoePolicyDraft','publishTeachingAssignmentRelease','recalculateDoe','recommendAfcRequest','refreshDoeWriteCapabilities','refreshFacultyAdminWriteCapabilities','refreshWriteCapabilities','rejectAfcRequest','replaceSessionAssignments','restoreDashboardFaculty','reviewTeachingAssignment','saveDoeAssignment','saveDoePolicyDraft','saveDoeTargetOverride','saveManualDoeAssignment','saveTeachingAssignmentDraft','saveTeachingAssignmentFinalization','sessionBackend','sessionCreateEnabled','sessionEditEnabled','sessionBatchEditEnabled','sessionWritesEnabled','submitAfcRequest','submitTeachingAssignment','teachingAssignmentContributionTargets','teachingAssignmentHistory','teachingAssignmentPackage','teachingAssignmentPublicationHistory','teachingAssignmentPublished','teachingAssignmentWorkQueue','teachingAssignmentWriteCapabilities','updateDashboardFaculty','updateRolePeriods','updateDoeAssignment','validateDoePolicyDraft','withdrawAfcRequest','swapFacultyPreview','swapCapabilities','swapContext','swapQueue','swapDetail','createSwap','reviseSwap','decideSwap','withdrawSwap'
  ].sort());
  assert.doesNotMatch(source,/firestore/i);
});

test('AFC write capabilities use an authenticated read-only GET and accept only explicit booleans',async()=>{
  const calls=[];
  const client=createPawsDataClient({
    tokenProvider:async()=>'capability-token',
    fetchImpl:async(url,init)=>{calls.push({url,init});return{ok:true,json:async()=>({writeCapabilities:{requestLifecycle:true,decisions:'true',approvedArtifactCreation:false}})}}
  });
  assert.deepEqual(await client.afcWriteCapabilities(),{requestLifecycle:true,decisions:false,approvedArtifactCreation:false,dateChange:false});
  assert.equal(calls[0].url,`${API_ORIGIN}/api/v1/afc-requests/write-capabilities`);
  assert.equal(calls[0].init.method,'GET');
  assert.equal(calls[0].init.credentials,'omit');
  assert.equal(calls[0].init.headers.Authorization,'Bearer capability-token');
});

test('session create capabilities are fetched explicitly and legacy Firestore writes stay disabled',async()=>{
  const client=createPawsDataClient({tokenProvider:async()=>'token',fetchImpl:async()=>({ok:true,json:async()=>({writeCapabilities:{sessionEdit:true,sessionCreate:true,afcSingle:true,afcBatch:'true'}})})});
  assert.equal(client.sessionWritesEnabled(),false);
  assert.equal(client.sessionCreateEnabled(),false);
  const capabilities=await client.refreshWriteCapabilities();
  assert.deepEqual(capabilities,{sessionEdit:true,sessionBatchEdit:false,sessionCreate:true,afcSingle:true,afcBatch:false,requestLifecycle:false,decisions:false,approvedArtifactCreation:false,dateChange:false});
  assert.equal(client.sessionEditEnabled(),true);
  assert.equal(client.sessionCreateEnabled(),true);
  assert.equal(client.sessionWritesEnabled(),false);
  assert.equal(client.afcSingleWriteEnabled(),true);
  assert.equal(client.afcBatchWriteEnabled(),false);
});

test('session create, batch and assignment client methods use narrow API routes and allowlists',async()=>{
  const calls=[];const client=createPawsDataClient({tokenProvider:async()=>'token',fetchImpl:async(url,init)=>{calls.push({url,init});return{ok:true,json:async()=>({session:{id:'s'},sessions:[{id:'s'}]})}}});
  await client.createSession({academicYear:'2026-27',courseCode:'315',actorFirebaseUid:'forged'});
  await client.createSessionBatch({requestId:'request',sessions:[{date:'2026-10-06',doeCredit:9}]});
  await client.replaceSessionAssignments('session/1',[{facultyId:'faculty-1',teachingRole:'Lecture',displayName:'forged'}]);
  assert.deepEqual(calls.map(call=>[new URL(call.url).pathname,call.init.method]),[
    ['/api/v1/sessions','POST'],['/api/v1/sessions/batch','POST'],['/api/v1/sessions/session%2F1/assignments','PATCH']
  ]);
  assert.deepEqual(JSON.parse(calls[0].init.body),{academicYear:'2026-27',courseCode:'315'});
  assert.deepEqual(JSON.parse(calls[1].init.body),{requestId:'request',sessions:[{date:'2026-10-06'}]});
  assert.deepEqual(JSON.parse(calls[2].init.body),{assignments:[{facultyId:'faculty-1',teachingRole:'Lecture'}]});
});

test('existing-session scalar edits use the authenticated University API PATCH route',async()=>{
  const calls=[];
  const client=createPawsDataClient({
    tokenProvider:async()=>'session-edit-token',
    fetchImpl:async(url,init)=>{calls.push({url,init});return{ok:true,json:async()=>({session:{id:'s1',topic:'Updated'}})}}
  });
  assert.equal(client.sessionEditEnabled(),false);
  assert.equal(client.afcSingleWriteEnabled(),false);
  assert.equal(client.afcBatchWriteEnabled(),false);
  assert.deepEqual(await client.patchSession('session/1',{topic:'Updated',room:'VET 123'}),{id:'s1',topic:'Updated'});
  assert.equal(calls[0].url,`${API_ORIGIN}/api/v1/sessions/session%2F1`);
  assert.equal(calls[0].init.method,'PATCH');
  assert.equal(calls[0].init.credentials,'omit');
  assert.equal(calls[0].init.headers.Authorization,'Bearer session-edit-token');
  assert.deepEqual(JSON.parse(calls[0].init.body),{topic:'Updated',room:'VET 123'});
});

test('session writes preserve server DOE status so the UI can disclose Needs Review',async()=>{
  const client=createPawsDataClient({tokenProvider:async()=>'token',fetchImpl:async()=>({ok:true,json:async()=>({session:{id:'s1'},doe:{status:'needs_review',issueCodes:['COURSE_MAPPING_REQUIRED']}})})});
  const saved=await client.patchSession('s1',{topic:'Updated'});
  assert.deepEqual(saved.doeRecalculation,{status:'needs_review',issueCodes:['COURSE_MAPPING_REQUIRED']});
});

test('session PATCH replays once only after explicit 401 and never on other failures', async () => {
  const requests = [];
  const tokenOptions = [];
  const client = createPawsDataClient({
    tokenProvider: async options => { tokenOptions.push(options?.forceRefresh === true); return options?.forceRefresh ? 'fresh' : 'initial'; },
    fetchImpl: async (url, init) => {
      requests.push({ url, init });
      return requests.length === 1
        ? { ok: false, status: 401, json: async () => ({ error: { code: 'UNAUTHENTICATED' } }) }
        : { ok: true, status: 200, json: async () => ({ session: { id: 's1' } }) };
    }
  });
  await client.patchSession('s1', { topic: 'Updated' });
  assert.deepEqual(tokenOptions, [false, true]);
  assert.equal(requests.length, 2);
  assert.deepEqual(requests.map(request => JSON.parse(request.init.body)), [{ topic: 'Updated' }, { topic: 'Updated' }]);

  for (const status of [403, 409, 500, 503]) {
    let calls = 0, tokens = 0;
    const failing = createPawsDataClient({
      tokenProvider: async options => { tokens++; return options?.forceRefresh ? 'fresh' : 'initial'; },
      fetchImpl: async () => { calls++; return { ok: false, status, json: async () => ({ error: { code: 'NO_REPLAY' } }) }; }
    });
    await assert.rejects(failing.patchSession('s1', { topic: 'Updated' }), error => error.code === 'NO_REPLAY');
    assert.equal(calls, 1, `PATCH must not replay after ${status}`);
    assert.equal(tokens, 1, `PATCH must not force-refresh after ${status}`);
  }
});

test('B1 client uses explicit AFC GET and POST methods with business fields only', async () => {
  const calls = [];
  const client = createPawsDataClient({
    tokenProvider: async () => 't',
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return { ok: true, json: async () => ({ afcRecords: [], afcRecord: { afcRecordId: 'a1' } }) };
    }
  });
  await client.dashboardAfcRecords({ search: 'Ada', reason: 'vacation', active: true, limit: 25 });
  await client.createDashboardAfcRecord({ facultyId: 'f1', startDate: '2026-10-01', endDate: '2026-10-01', reasonCode: 'vacation', notes: '' });
  assert.equal(calls[0].init.method, 'GET');
  assert.match(calls[0].url, /dashboard\/afc-records\?search=Ada&reason=vacation&active=true&limit=25$/);
  assert.equal(calls[1].init.method, 'POST');
  assert.equal(calls[1].init.headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(calls[1].init.body), { facultyId: 'f1', startDate: '2026-10-01', endDate: '2026-10-01', reasonCode: 'vacation', notes: '' });
});

test('batch PDF linking sends a stable document request key and returns the exact saved row receipt', async () => {
  const calls = [];
  const receipt = { afcRecordId: 'saved-row', facultyId: 'faculty', documentId: 'pdf', idempotentReplay: true };
  const client = createPawsDataClient({
    tokenProvider: async () => 't',
    fetchImpl: async (url, init) => { calls.push({ url, init }); return { ok: true, json: async () => receipt }; }
  });
  for (const requestId of [undefined, 'explicit-key']) {
    assert.deepEqual(await client.linkAfcBatchPdf({ ...receipt, requestId }), receipt);
    const { url, init } = calls.at(-1);
    assert.equal(url, API_ORIGIN + '/api/v1/dashboard/afc-records/saved-row/document');
    assert.equal(init.method, 'POST');
    assert.equal(init.headers.Authorization, 'Bearer t');
    assert.deepEqual(JSON.parse(init.body), { facultyId: 'faculty', documentId: 'pdf', requestId: requestId ?? 'pdf' });
  }
});

test('a missing server-confirmed batch ID remains missing for receipt verification', async () => {
  const client = createPawsDataClient({ tokenProvider: async () => 't', fetchImpl: async () => ({
    ok: true, json: async () => ({ rows: [] })
  }) });
  const result = await client.createDashboardAfcManualBatch({ requestId: 'sent-only', rows: [] });
  assert.equal(result.requestId, null);
});

test('AFC multi-input client sends exact purposes only to the authenticated SQL batch route', async () => {
  const calls = [];
  const client = createPawsDataClient({
    tokenProvider: async () => 't',
    fetchImpl: async (url, init) => { calls.push({ url, init }); return { ok: true, json: async () => ({ requestId: 'r1', rows: [{ rowIndex: 0 }] }) }; }
  });
  const purpose = ' CCC   Day ';
  const result = await client.createDashboardAfcManualBatch({ requestId: 'r1', rows: [{ facultyId: 'f1', startDate: '2026-10-01', endDate: '2026-10-02', purpose, actorName: 'ignored' }] });
  assert.deepEqual(result, { requestId: 'r1', idempotentReplay: false, rows: [{ rowIndex: 0 }] });
  assert.equal(calls[0].url, API_ORIGIN + '/api/v1/dashboard/afc-records/batch');
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.credentials, 'omit');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer t');
  assert.deepEqual(JSON.parse(calls[0].init.body), { requestId: 'r1', rows: [{ facultyId: 'f1', startDate: '2026-10-01', endDate: '2026-10-02', purpose }] });
});


test('P3B3 AFC request and decision methods use the University API with bounded payloads',async()=>{
  const calls=[];
  const client=createPawsDataClient({
    tokenProvider:async()=>'afc-token',
    fetchImpl:async(url,init)=>{
      calls.push({url,init});
      return{ok:true,json:async()=>({
        afcRequests:[{afcRequestId:'r1',status:'pending_report_to'}],
        afcRequest:{afcRequestId:'r1',status:'approved'}
      })};
    }
  });
  assert.deepEqual(await client.listAfcRequests(),[{afcRequestId:'r1',status:'pending_report_to'}]);
  const signature={mode:'typed',name:'Test User',uid:'firebase-uid',signedAt:'2026-10-04T12:00:00Z',fingerprint:'a'.repeat(64)};
  const submitted=await client.submitAfcRequest({
    startDate:'2026-11-02',endDate:'2026-11-04',reason:'vacation',
    purposeDestination:'',coverage:'Coverage plan',contactAddress:'Calgary',
    contactPhone:'403-555-0100',termsAccepted:true,termsVersion:'ucvm-afc-terms-page2-v1',
    termsSource:'absence-from-campus-app.pdf#page=2',applicantSignature:signature,
    facultyId:'client-controlled',requesterUid:'client-controlled',status:'approved',workDays:99
  });
  assert.equal(submitted.status,'approved');
  await client.withdrawAfcRequest('r/1');
  await client.recommendAfcRequest('r/1',{signature,actorRole:'administrator'});
  await client.rejectAfcRequest('r/1',{signature,rejectionReason:'Incomplete',facultyId:'F1'});
  await client.approveAfcRequest('r/1',{signature,status:'approved'});

  assert.deepEqual(calls.map(x=>[x.init.method,x.url]),[
    ['GET',`${API_ORIGIN}/api/v1/afc-requests`],
    ['POST',`${API_ORIGIN}/api/v1/afc-requests`],
    ['POST',`${API_ORIGIN}/api/v1/afc-requests/r%2F1/withdraw`],
    ['POST',`${API_ORIGIN}/api/v1/afc-requests/r%2F1/recommend`],
    ['POST',`${API_ORIGIN}/api/v1/afc-requests/r%2F1/reject`],
    ['POST',`${API_ORIGIN}/api/v1/afc-requests/r%2F1/approve`]
  ]);
  assert.deepEqual(JSON.parse(calls[1].init.body),{
    startDate:'2026-11-02',endDate:'2026-11-04',reason:'vacation',
    purposeDestination:'',coverage:'Coverage plan',contactAddress:'Calgary',
    contactPhone:'403-555-0100',termsAccepted:true,termsVersion:'ucvm-afc-terms-page2-v1',
    termsSource:'absence-from-campus-app.pdf#page=2',applicantSignature:signature
  });
  assert.equal(calls[2].init.body,undefined);
  assert.deepEqual(JSON.parse(calls[3].init.body),{signature});
  assert.deepEqual(JSON.parse(calls[4].init.body),{signature,rejectionReason:'Incomplete'});
  assert.deepEqual(JSON.parse(calls[5].init.body),{signature});
  for(const {init} of calls){
    assert.equal(init.credentials,'omit');
    assert.equal(init.headers.Authorization,'Bearer afc-token');
  }
});

test('P3B3 AFC POST retries once only after explicit 401 and never after other failures',async()=>{
  let tokenCalls=0,fetchCalls=0;
  const retried=createPawsDataClient({
    tokenProvider:async options=>{tokenCalls++;return options?.forceRefresh?'fresh-token':'old-token'},
    fetchImpl:async(_url,init)=>{
      fetchCalls++;
      if(fetchCalls===1)return{ok:false,status:401,json:async()=>({error:{code:'UNAUTHENTICATED'}})};
      assert.equal(init.headers.Authorization,'Bearer fresh-token');
      return{ok:true,json:async()=>({afcRequest:{afcRequestId:'r1'}})};
    }
  });
  assert.equal((await retried.submitAfcRequest({startDate:'2026-11-02'})).afcRequestId,'r1');
  assert.equal(fetchCalls,2);
  assert.equal(tokenCalls,2);

  for(const status of [403,404,503]){
    fetchCalls=0;tokenCalls=0;
    const noReplay=createPawsDataClient({
      tokenProvider:async options=>{tokenCalls++;return options?.forceRefresh?'fresh-token':'old-token'},
      fetchImpl:async()=>{fetchCalls++;return{ok:false,status,json:async()=>({error:{code:'FAIL'}})}}
    });
    await assert.rejects(noReplay.submitAfcRequest({startDate:'2026-11-02'}),error=>error.status===status);
    assert.equal(fetchCalls,1);
    assert.equal(tokenCalls,1);
  }

  fetchCalls=0;tokenCalls=0;
  const transport=createPawsDataClient({
    tokenProvider:async options=>{tokenCalls++;return options?.forceRefresh?'fresh-token':'old-token'},
    fetchImpl:async()=>{fetchCalls++;throw Error('offline')}
  });
  await assert.rejects(transport.submitAfcRequest({startDate:'2026-11-02'}),/offline/);
  assert.equal(fetchCalls,1);
  assert.equal(tokenCalls,1);
});

function binaryResponse(bytes,{status=200,contentType='application/pdf',contentDisposition='attachment; filename="afc-approved-11111111-2222-4333-8444-555555555555.pdf"'}={}){
  return{
    ok:status>=200&&status<300,
    status,
    headers:{get(name){return name.toLowerCase()==='content-type'?contentType:name.toLowerCase()==='content-disposition'?contentDisposition:null}},
    async arrayBuffer(){return Uint8Array.from(bytes).buffer},
    async json(){throw Error('Successful PDF responses must not be parsed as JSON')}
  };
}

test('P3B4 approved-artifact GET and POST preserve exact PDF bytes and response metadata',async()=>{
  const calls=[],pdf=[0x25,0x50,0x44,0x46,0x00,0xff,0x0a];
  const client=createPawsDataClient({
    tokenProvider:async()=>'artifact-token',
    fetchImpl:async(url,init)=>{calls.push({url,init});return binaryResponse(pdf)}
  });
  const existing=await client.getApprovedAfcArtifact('11111111-2222-4333-8444-555555555555');
  const created=await client.createApprovedAfcArtifact('11111111-2222-4333-8444-555555555555');
  assert.deepEqual(Array.from(existing.bytes),pdf);
  assert.deepEqual(Array.from(created.bytes),pdf);
  assert.equal(existing.contentType,'application/pdf');
  assert.equal(existing.contentDisposition,'attachment; filename="afc-approved-11111111-2222-4333-8444-555555555555.pdf"');
  assert.deepEqual(calls.map(({url,init})=>[url,init.method]),[
    [`${API_ORIGIN}/api/v1/afc-requests/11111111-2222-4333-8444-555555555555/approved-artifact`,'GET'],
    [`${API_ORIGIN}/api/v1/afc-requests/11111111-2222-4333-8444-555555555555/approved-artifact`,'POST']
  ]);
  for(const {init} of calls){
    assert.equal(init.headers.Authorization,'Bearer artifact-token');
    assert.equal(init.headers.Accept,'application/pdf');
    assert.equal(init.credentials,'omit');
    assert.equal(init.body,undefined,'artifact POST has an empty body');
    assert.equal(init.headers['Content-Type'],undefined);
  }
});

test('P3B4 artifact calls force-refresh and replay exactly once only after HTTP 401',async()=>{
  for(const method of ['getApprovedAfcArtifact','createApprovedAfcArtifact']){
    const tokens=[],requests=[];
    const client=createPawsDataClient({
      tokenProvider:async options=>{tokens.push(options?.forceRefresh===true);return options?.forceRefresh?'fresh-token':'initial-token'},
      fetchImpl:async(_url,init)=>{
        requests.push(init);
        if(requests.length===1)return{ok:false,status:401,async json(){return{error:{code:'UNAUTHENTICATED',message:'refresh required'}}}};
        return binaryResponse([1,2,3]);
      }
    });
    const result=await client[method]('11111111-2222-4333-8444-555555555555');
    assert.deepEqual(Array.from(result.bytes),[1,2,3]);
    assert.deepEqual(tokens,[false,true]);
    assert.equal(requests.length,2);
    assert.equal(requests[1].method,method==='getApprovedAfcArtifact'?'GET':'POST');
    assert.equal(requests[1].headers.Authorization,'Bearer fresh-token');
    assert.equal(requests[1].body,undefined);
  }
});

test('P3B4 artifact POST parses fixed JSON errors and never replays non-401 or transport failures',async()=>{
  for(const [status,code] of [[403,'ROLE_DENIED'],[404,'REQUEST_NOT_FOUND'],[409,'ARTIFACT_CONFLICT'],[500,'SQL_UNAVAILABLE'],[503,'SQL_UNAVAILABLE']]){
    let tokenCalls=0,fetchCalls=0;
    const client=createPawsDataClient({
      tokenProvider:async()=>{tokenCalls++;return't'},
      fetchImpl:async()=>{fetchCalls++;return{ok:false,status,async json(){return{error:{code,message:'bounded failure'}}}}}
    });
    await assert.rejects(client.createApprovedAfcArtifact('11111111-2222-4333-8444-555555555555'),error=>
      error.status===status&&error.code===code&&error.message==='bounded failure');
    assert.equal(fetchCalls,1,`${status} is not replayed`);
    assert.equal(tokenCalls,1,`${status} does not force-refresh`);
  }
  let transportCalls=0,transportTokens=0;
  const transport=createPawsDataClient({
    tokenProvider:async()=>{transportTokens++;return't'},
    fetchImpl:async()=>{transportCalls++;throw Error('network unavailable')}
  });
  await assert.rejects(transport.createApprovedAfcArtifact('11111111-2222-4333-8444-555555555555'),/network unavailable/);
  assert.equal(transportCalls,1);
  assert.equal(transportTokens,1);
});

test('Other Office uses the canonical client methods and no separate published-office routes',async()=>{
 const calls=[];const client=createPawsDataClient({tokenProvider:async()=>'fixture-token',fetchImpl:async(url,init)=>{calls.push({url,init});return {ok:true,json:async()=>({sessions:[]})};}});await client.listSessions({start:'2026-09-01',end:'2026-09-02'});await client.leadershipDirectory('2026-27');assert.deepEqual(calls.map(x=>[new URL(x.url).pathname,x.init.method]),[['/api/v1/sessions','GET'],['/api/v1/dashboard/leadership-directory','GET']]);assert.equal(client.publishedOfficeYears,undefined);assert.equal(client.publishedOfficeTimetable,undefined);
});

test('session teaching metadata stays associated with its response rather than the last completed request',async()=>{
  const firstScope={currentAcademicYear:'2026-27',hicc:{available:true,periodsByYear:{'2026-27':[]}}};
  const secondScope={currentAcademicYear:'2026-27',hicc:{available:true,periodsByYear:{'2025-26':[]}}};
  const client=createPawsDataClient({tokenProvider:async()=>'t',fetchImpl:async url=>{
    const start=new URL(url).searchParams.get('start');
    return {ok:true,json:async()=>({sessions:[{id:start||'office'}],...(start?{teachingScope:start==='2026-09-01'?firstScope:secondScope}:{})})};
  }});
  const [a,b]=await Promise.all([client.listSessions({start:'2026-09-01',end:'2026-09-02'}),client.listSessions({start:'2025-09-01',end:'2025-09-02'})]);
  const office=await client.listSessions();
  assert.deepEqual(client.sessionTeachingScope(a),firstScope);
  assert.deepEqual(client.sessionTeachingScope(b),secondScope);
  assert.equal(client.sessionTeachingScope(office),null);
  assert.equal(client.sessionTeachingScope(),null);
});

test('VISC tags use a separate authenticated read and versioned update',async()=>{
 const calls=[];
 const client=createPawsDataClient({tokenProvider:async()=>'fixture',fetchImpl:async(url,init)=>{
  calls.push({url,init});return {ok:true,json:async()=>({rows:[]})};
 }});
 const change={tag:'sample',facultyId:'example',version:'0102030405060708',active:false};
 await client.viscTags('2026-27');
 await client.viscTags('2026-27',change);
 assert.deepEqual(calls.map(c=>c.init.method),['GET','POST']);
 for(const {url,init} of calls){
  assert.equal(new URL(url).pathname,'/api/v1/dashboard/visc-tags');
  assert.equal(new URL(url).searchParams.get('academicYear'),'2026-27');
  assert.equal(init.headers.Authorization,'Bearer fixture');
 }
 assert.deepEqual(JSON.parse(calls[1].init.body),change);
});
