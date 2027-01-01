'use strict';
// This file is intentionally outside *.test.js. Only the labelled PR runner
// starts it. Both endpoints are fixed to the same disposable loopback port.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes,randomUUID } = require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const sql = require('mssql');
const {createSqlConnection} = require('../src/data/sql-connection');
const {createSqlSessionRepository} = require('../src/data/sql-session-repository');
const {createSqlDvmWorkingRepository} = require('../src/data/sql-dvm-working-repository');
const {createSqlFacultyAvailabilityRepository} = require('../src/data/sql-faculty-availability-repository');
const {createSqlDoeEngineRepository} = require('../src/data/sql-doe-engine-repository');
const {createSqlDoeAssignmentRepository} = require('../src/data/sql-doe-assignment-repository');
const {createDoeCalculationService} = require('../src/doe/doe-calculation-service');
const {createDoeSessionService} = require('../src/doe/doe-session-service');
const {createDvmWorking} = require('../src/teaching-assignment/dvm-working');
const {createEditions} = require('../src/teaching-assignment/dvm-working-editions');
const {createScheduleCheck} = require('../src/teaching-assignment/dvm-working-checks');

const year='2026-27',owner='dvm-test-owner',planner='dvm-test-planner';
const oldFaculty=randomUUID(),newFaculty=randomUUID(),oldSession=randomUUID(),retainedSession=randomUUID(),swap=randomUUID(),away=randomUUID();
const connect=(user,password)=>createSqlConnection({sql,requestTimeoutMs:45000,config:{
  server:'127.0.0.1',port:14340,database:'VetMed-Ops',user,password,
  options:{encrypt:true,trustServerCertificate:true},pool:{min:0,max:3}
}});

async function prepare(t) {
  const {GITHUB_ACTIONS,GITHUB_EVENT_NAME,RUNNER_ENVIRONMENT,RUNNER_OS,PAWS_DVM_BUSINESS_MARKER:marker,PAWS_SQL_TEST_PASSWORD:secret}=process.env;
  if(GITHUB_ACTIONS!=='true'||GITHUB_EVENT_NAME!=='pull_request'||RUNNER_ENVIRONMENT!=='github-hosted'||RUNNER_OS!=='Linux'||process.env.DOCKER_HOST||process.env.DOCKER_CONTEXT||
     !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(marker||'')||
     !/^Synthetic-[a-f0-9-]{36}!Aa1$/.test(secret||'')) throw Error('Disposable PR runner required.');
  const setup=connect('sa',secret);
  t.after(()=>setup.close());
  const proof=await setup.query("SELECT 1 ok FROM dbo.DvmBusinessTest WHERE Marker=@marker AND DB_NAME()=N'VetMed-Ops'",{marker});
  assert.equal(proof.length,1,'Unique marker must exist before any fixture writes');
  const password=randomBytes(24).toString('hex')+'!Aa1';
  console.log('::add-mask::'+password);
  await setup.query("CREATE LOGIN dvm_business_fixture WITH PASSWORD='"+password+"'");
  // Dedicated restricted fixture. No admin DML on Session, raw plan access,
  // account administration or policy editing through the tested connection.
  // Column and procedure grants below are isolated fixture prerequisites only.
  // This verifies business behavior, not the currently installed production principal.
  await setup.query(`
    CREATE USER dvm_business_fixture FOR LOGIN dvm_business_fixture;
    ALTER ROLE paws_runtime_read ADD MEMBER dvm_business_fixture;
    ALTER ROLE paws_runtime_dvm_working ADD MEMBER dvm_business_fixture;
    ALTER ROLE paws_runtime_doe_recalculate ADD MEMBER dvm_business_fixture;
    GRANT SELECT ON OBJECT::paws.Session(SessionId,AcademicYear,CurriculumYear,CourseCode,SessionType,Topic,SessionDate,StartTime,EndTime) TO dvm_business_fixture;
    GRANT SELECT ON OBJECT::paws.SessionAssignment(SourceFacultyName) TO dvm_business_fixture;
    GRANT SELECT ON OBJECT::paws.TeachingAssignmentPublicationState(AcademicYear,CurrentReleaseId) TO dvm_business_fixture;
    GRANT EXECUTE ON OBJECT::paws_api.ReplaceCalendarSessionAssignments TO dvm_business_fixture;
    GRANT SELECT ON OBJECT::paws.DoePolicyVersion(PolicyVersionId,AcademicYear,VersionLabel,SourceReference,Status,Revision,UpdatedBy,
        ValidatedRevision,ValidatedChecksum,ImpactRevision,ImpactChecksum,CreatedAtUtc,UpdatedAtUtc) TO dvm_business_fixture;
    GRANT INSERT ON OBJECT::paws.DoeAssignmentFact TO dvm_business_fixture;
    GRANT UPDATE (Category,RoleType,ActivityType,ScopeText,CourseCode,SessionId,CurrentCalculationId,Revision,Active,UpdatedBy,UpdatedAtUtc)
      ON OBJECT::paws.DoeAssignmentFact TO dvm_business_fixture;
    DECLARE @batch uniqueidentifier=NEWID(),@course uniqueidentifier=NEWID();
    INSERT staging.ImportBatch(ImportBatchId,StartedAtUtc,Status,SourceManifestSha256,ImporterVersion,ValidationSummaryJson)
      VALUES(@batch,SYSUTCDATETIME(),N'synthetic',REPLICATE('D',64),N'edition-test',N'{}');
    INSERT paws.Faculty(FacultyId,RecordType,DisplayName,PreferredFirstName,PreferredLastName,Active,SourceImportBatchId)
      VALUES(@first,N'faculty',N'Fixture, Alpha',N'Alpha',N'Fixture',1,@batch),
            (@second,N'faculty',N'Fixture, Beta',N'Beta',N'Fixture',1,@batch);
    INSERT paws.UserProfile(FirebaseUid,Email,DisplayName,BaseRole,Active,MustChangePassword)
      VALUES(@owner,N'fixture-owner@example.test',N'Fixture, Owner',N'adfa_general',1,0),
            (@planner,N'fixture-planner@example.test',N'Fixture, Planner',N'adfa_general',1,0);
    INSERT paws.Course(CourseId,CourseCode,CourseName,SourceImportBatchId)
      VALUES(@course,N'410',N'Synthetic course',@batch);
    INSERT paws.Session(SessionId,AcademicYear,CurriculumYear,CourseId,CourseCode,CourseName,Topic,SessionType,SessionDate,StartTime,EndTime,Room,SourceImportBatchId)
      VALUES(@session,N'2026-27',N'2',@course,N'410',N'Synthetic course',N'Lab A',N'LAB','2026-12-10','09:00','10:00',N'A',@batch),
            (@retained,N'2026-27',N'2',@course,N'410',N'Synthetic course',N'Lab C',N'LAB','2026-12-10','13:00','14:00',N'C',@batch);
    INSERT paws.SessionAssignment(SessionAssignmentId,SessionId,FacultyId,FacultyResolutionStatus,TeachingRole,CreditedHours,SourceImportBatchId,SourceRow)
      VALUES(NEWID(),@session,@first,N'resolved',N'Lab Primary',NULL,@batch,1),
            (NEWID(),@retained,@second,N'resolved',N'Lab Primary',2,@batch,2);
    UPDATE paws.DoePolicyVersion SET Active=1,Status=N'active',Revision=1
     WHERE PolicyVersionId='A607A73D-ED99-40E4-A9D3-81DDF6D1E327' AND AcademicYear='2026-27' AND Status=N'draft';
    IF @@ROWCOUNT<>1 THROW 58690,'Expected exactly the synthetic 026 policy seed.',1;
  `,{first:oldFaculty,second:newFaculty,session:oldSession,retained:retainedSession,owner,planner});
  const db=connect('dvm_business_fixture',password);
  t.after(()=>db.close());
  const [permissions]=await db.query(`SELECT IS_MEMBER('db_owner') dbOwner,
    HAS_PERMS_BY_NAME('paws.Session','OBJECT','DELETE') directDelete,
    HAS_PERMS_BY_NAME('paws.DoePolicyVersion','OBJECT','UPDATE') policyWrite`);
  assert.equal(permissions.dbOwner,0);
  assert.equal(permissions.directDelete,0);
  assert.equal(permissions.policyWrite,0);
  await assert.rejects(db.query('SELECT StateJson FROM paws.DvmWorkingPlan'),/permission/i);
  await assert.rejects(db.query('SELECT SnapshotJson FROM paws.DvmEdition'),/permission/i);
  await assert.rejects(db.query('SELECT StateJson FROM paws.DvmEditionEvent'),/permission/i);
  await assert.rejects(db.query('SELECT ProjectionHash FROM paws.DvmPublicationPreparation'),/permission/i);
  await assert.rejects(db.query('DELETE FROM paws.DvmPublicationPreparation'),/permission/i);
  // SQL's current direct-Owner assertion compares a trusted server-supplied UID.
  // This negative test does not establish security against forged caller UIDs.
  await assert.rejects(db.transaction(()=>db.query("EXEC paws_api.DvmEditionCommand @FirebaseUid=@planner,@OwnerUid=@owner,@Year=@year,@Action='swaps',@Snapshot=N'[]'",{planner,owner,year})),/Direct Owner required/i);
  return {db,setup};
}

test('Lab/DVM editions on PAWS business tables, guarded procedures and annual DOE rules',async t=>{
  const {db,setup}=await prepare(t);
  const originalFetch=globalThis.fetch;
  let externalAttempts=0;
  globalThis.fetch=async()=>{externalAttempts++;throw Error('External traffic forbidden in the business fixture');};
  t.after(()=>{globalThis.fetch=originalFetch;assert.equal(externalAttempts,0);});
  const sessions=createSqlSessionRepository(db);
  const repository=createSqlDvmWorkingRepository(db,sessions,{editionsEnabled:true});
  const policy=createSqlDoeEngineRepository(db);
  const calculation=createDoeCalculationService({repository:policy});
  const doe=createDoeSessionService({repository:createSqlDoeAssignmentRepository(db),calculationService:calculation});
  const checkSchedule=createScheduleCheck(createSqlFacultyAvailabilityRepository(db));
  const row={academicYear:year,course:'VTMD 410',type:'LAB',date:'2026-12-10',timeValid:true,
    requiredInstructors:1,version:'v1',suggestions:['Beta Fixture']};
  const rows=[{...row,id:'linked',topic:'Lab A',group:'A',start:'09:00',end:'10:00',room:'A'},
    {...row,id:'added',topic:'Lab B',group:'B',start:'10:30',end:'11:30',room:'B',
     suggestions:['B. Fixture'],suggestionGroups:[{role:'primary',labels:['B. Fixture']}]},
    {...row,id:'retained',topic:'Lab C',group:'C',start:'13:00',end:'14:00',room:'C'}];
  const read=async()=>({rows,checkedAt:'2026-12-01T10:00:00Z'});
  const calculator=()=>{
    let bundle;
    return async({academicYear,facts})=>{
      bundle ||= await policy.loadActivePolicy(academicYear);
      return calculation.previewWithPolicy({policyBundle:bundle,academicYear,facts});
    };
  };
  const gates={sessionBatchEdit:true,sessionEdit:true,sessionCreate:true,doeRecalculate:true,taPublish:true};
  let injectFailure=false;
  const editions=createEditions({db,sessions,repository,ownerUid:owner,fresh:read,calculator,checkSchedule,gates,preparationEnabled:true,
    recalculate:async args=>{
      const result=await doe.recalculate(args);
      if(injectFailure&&![oldSession,retainedSession].includes(args.sessionId.toLowerCase()))throw Error('synthetic failure after new-session DOE');
      return result;
    }});
  const flow=createDvmWorking({repository,read,calculate:calculation.preview,calculator,checkSchedule,editions});
  const visible=async who=>(await sessions.list({academicYear:year,viewerCurrentYear:year,viewerFacultyId:who}))
    .filter(r=>r.isMyTeaching).map(r=>r.startTime.slice(0,5)).sort();
  const ledger=async()=> (await setup.query(`
    SELECT LOWER(CONVERT(varchar(36),f.FacultyId)) person,COUNT(*) lessons,SUM(c.ResultDoe) credit
    FROM paws.DoeAssignmentFact f JOIN paws.DoeCalculationRecord c ON c.CalculationId=f.CurrentCalculationId
    WHERE f.Active=1 AND f.AcademicYear=@year AND f.SourceEntityType=N'session_assignment'
    GROUP BY f.FacultyId`,{year})).map(r=>[r.person,r.lessons,Number(r.credit)]).sort((a,b)=>a[0].localeCompare(b[0]));
  // Assignment row IDs can change. Check the actual current facts by session,
  // person and role, plus the rule and credit, before and after a round trip.
  const byRole=async()=> (await setup.query(`
    SELECT LOWER(CONVERT(varchar(36),f.SessionId)) sessionId,
           LOWER(CONVERT(varchar(36),f.FacultyId)) person,f.RoleType roleType,
           sa.TeachingRole teachingRole,sa.CreditedHours hours,c.RuleKey ruleKey,
           c.PolicyVersionId policy,c.ResultDoe credit
    FROM paws.DoeAssignmentFact f
    JOIN paws.DoeCalculationRecord c ON c.CalculationId=f.CurrentCalculationId
    LEFT JOIN paws.SessionAssignment sa ON sa.SessionAssignmentId=f.SessionAssignmentId
      AND sa.SessionId=f.SessionId AND sa.FacultyId=f.FacultyId
    WHERE f.Active=1 AND f.AcademicYear=@year AND f.SourceEntityType=N'session_assignment'
    ORDER BY f.SessionId,f.FacultyId,f.RoleType`,{year})).map(row=>{
      assert.equal(row.teachingRole,row.roleType);
      assert.ok(row.ruleKey&&row.policy);
      return {...row,credit:Number(row.credit)};
    });
  // Use real SQL queries over this disposable schema, not precomputed Dashboard
  // response stubs. No data or actions target an institutional database.
  const dashboard=require('../src/data/sql-dashboard-repository').createSqlDashboardRepository(setup);
  const worksheets=require('../src/data/sql-doe-worksheet-repository').createSqlDoeWorksheetRepository(setup);
  async function verifyReadSurfaces(expectedByFaculty){
    const expected=expectedByFaculty.reduce((sum,[,amount])=>sum+amount,0);
    const args={academicYear:year},overview=await dashboard.doeOverview(args),summary=await dashboard.teachingSummary(args);
    assert.equal(overview.teachingDoe,expected);
    assert.equal(overview.teachingMissingCount,0);
    for(const [facultyId,amount] of expectedByFaculty){
      const row=summary.find(r=>r.facultyId.toLowerCase()===facultyId);
      assert.equal(row.assignedTeachingDoe,amount);
      assert.equal(row.teachingMissingCount,0);
      const source=await worksheets.getFacultyWorksheetSource(facultyId,year);
      const lines=source.lines.filter(l=>l.category==='teaching');
      assert.equal(new Set(lines.map(l=>l.sourceEntityId)).size,lines.length);
      assert.equal(lines.reduce((n,l)=>n+l.resultDoe,0),amount);
      const detail=await dashboard.facultyById({...args,facultyId});
      assert.equal(detail.teachingAssignments.reduce((n,a)=>n+a.effectiveDoeCredit,0),amount);
      assert.ok(detail.teachingAssignments.every(a=>a.doeSource==='annual_ledger'));
    }
    assert.equal((await dashboard.doeOverview({academicYear:'2027-28'})).teachingLineCount,0);
  }
  let originalFacts;
  const checkOriginal=async()=>{
    assert.deepEqual(await visible(oldFaculty),['09:00']);
    assert.deepEqual(await visible(newFaculty),['13:00']);
    assert.equal((await sessions.list({academicYear:year})).length,2);
    assert.deepEqual(await ledger(),[[oldFaculty,1,.21],[newFaculty,1,.42]].sort((a,b)=>a[0].localeCompare(b[0])));
    assert.deepEqual(await repository.managed(owner,year),[]);
    assert.deepEqual(await byRole(),originalFacts);
  };
  const command=async(action,edition,extra={},uid=owner)=>{
    const {seq,key}=await editions.list(uid,year,await repository.list(uid,year));
    return flow.command(uid,{year,action,edition,seq,key,commandId:randomUUID(),...extra});
  };
  // Start from a real legacy value, then promote that specific assignment in
  // one connection while a second connection reads its worksheet. With one
  // assignment-led join there is one row before, during and after promotion.
  await setup.query('UPDATE paws.SessionAssignment SET DoeCredit=.60 WHERE SessionId=@s',{s:oldSession});
  const oneCredit=async(repo)=>{
    const src=await repo.getFacultyWorksheetSource(oldFaculty,year);
    const values=src.lines.filter(l=>l.category==='teaching').map(l=>l.resultDoe);
    assert.equal(values.length,1,'exactly one row per assignment during promotion');return values[0];
  };
  assert.equal(await oneCredit(worksheets),.60);
  let written,release,reading;
  const staged=new Promise(resolve=>{written=resolve;}),gate=new Promise(resolve=>{release=resolve;});
  const started=new Promise(resolve=>{reading=resolve;});
  const writer=db.transaction(async()=>{
    const result=await doe.recalculate({sessionId:oldSession,actor:{uid:owner}});
    assert.equal(result.status,'calculated');written();await gate;
  });
  const racing=require('../src/data/sql-doe-worksheet-repository').createSqlDoeWorksheetRepository({
    query:(sql,p)=>{const result=setup.query(sql,p);if(sql.includes('FROM paws.SessionAssignment AS sa'))reading();return result;}
  });
  try{
    await Promise.race([staged,writer]);
    const reader=oneCredit(racing);
    try{await Promise.race([started,reader]);}finally{release();}
    await writer;const during=await reader;assert.ok(during===.60||during===.21);
    assert.equal(await oneCredit(worksheets),.21);
  }finally{release();await writer;}
  // Restore the original fixture precondition: SQL 019 deliberately prevents
  // removing assignments with legacy financial evidence during the next switch.
  await setup.query('UPDATE paws.SessionAssignment SET DoeCredit=NULL WHERE SessionId=@s',{s:oldSession});
  t.diagnostic('PASS one session credit across concurrent promotion, no lost or double-counted line');
  assert.equal((await doe.recalculate({sessionId:retainedSession,actor:{uid:owner}})).status,'calculated');
  originalFacts=await byRole();
  assert.equal(originalFacts.length,2);
  await checkOriginal();
  await assert.rejects(repository.list('unregistered',year),/authorized/);
  const summary=await flow.get(planner,year);
  assert.ok(!summary.planning.unavailable,'Planning directory and references must load through the restricted runtime');
  assert.equal(summary.planning.courses.length,1);
  const request={year,action:'import',commandId:randomUUID(),courses:summary.planning.courses};
  const post=await flow.command(planner,request);
  assert.deepEqual(await flow.command(planner,request),post);
  const [unreviewed]=(await flow.get(planner,year)).plans;
  const addedTask=unreviewed.tasks.find(t=>t.source.id==='added');
  const suggestion=addedTask.proposal.people[0];
  assert.equal(suggestion.facultyId,null);
  assert.equal(addedTask.proposal.ready,false);
  assert.deepEqual(suggestion.sourceNames[0].candidates,[
    {facultyId:newFaculty,reason:'initial'},{facultyId:oldFaculty,reason:'surname'}
  ]);
  const identify={action:'identify',year,course:row.course,raw:'B. Fixture',facultyId:newFaculty,
    expectedRevision:unreviewed.revision,commandId:randomUUID(),items:[{sourceId:'added',sourceVersion:'v1'}]};
  // The second session has a different source label. The first must not leak through.
  await assert.rejects(flow.command(planner,{...identify,commandId:randomUUID(),
    items:[...identify.items,{sourceId:'linked',sourceVersion:'v1'}]}),{code:'REVIEW_REQUIRED'});
  const [unchanged]=await repository.list(planner,year);
  assert.equal(unchanged.revision,unreviewed.revision);
  assert.ok(unchanged.tasks.every(t=>!t.verifiedNames?.length));
  const checked=await flow.command(planner,identify);
  assert.deepEqual(await flow.command(planner,identify),checked,'lost response uses the original receipt');
  await assert.rejects(flow.command(planner,{...identify,facultyId:oldFaculty}),{code:'REPLAY_CONFLICT'});
  const [plan]=(await flow.get(planner,year)).plans;
  assert.equal(plan.revision,unreviewed.revision+1);
  const verified=plan.tasks.find(t=>t.source.id==='added');
  assert.deepEqual(verified.verifiedNames,[{raw:'B. Fixture',facultyId:newFaculty,reviewedVersion:'v1',sourceRoles:['primary']}]);
  assert.equal(verified.proposal.people[0].facultyId,newFaculty);
  assert.equal(verified.proposal.ready,true);
  assert.deepEqual(await byRole(),originalFacts);
  t.diagnostic('PASS restricted SQL shortlist, failed multi-row Identify, scoped replay and no assignment or DOE on Identify');
  assert.equal(plan.tasks.length,3);
  assert.ok(plan.tasks.every(task=>task.status==='todo'&&!task.assignments.length&&task.workingDoe===0));
  const items=plan.tasks.map(task=>({course:plan.course,sourceId:task.source.id,sourceVersion:task.source.version,
    expectedRevision:plan.revision,reference:task.proposal.link,requiredInstructors:1,teachingRole:'Lab Primary',mode:'matched'}));
  assert.deepEqual(items.map(i=>i.reference?.kind).sort(),['course','session','session']);
  // Exercise the exact draft read path under the existing restricted caller.
  // The planner can review a person without a new role, table or permission.
  const draftItems=items.map(({course,sourceId,sourceVersion,expectedRevision,reference})=>({
    course,sourceId,sourceVersion,expectedRevision,reference,slots:'1',
    assignments:[{facultyId:newFaculty,teachingRole:'Lab Primary'}]
  }));
  const checkDrafts=items=>flow.command(planner,{year,action:'previewDraft',items});
  const draftBefore=await repository.list(planner,year);
  const draftRows=(await checkDrafts(draftItems)).rows;
  assert.deepEqual(draftRows.map(r=>r.total).sort(),[.21,.21,.42]);
  assert.ok(draftRows.every(r=>r.key&&r.people[0].availability==='clear'));
  const prior=draftRows.find(r=>r.sourceId==='linked');
  assert.equal(prior.delta,0);assert.equal(prior.people[0].delta,.21);
  assert.deepEqual(prior.removed,[{facultyId:oldFaculty,previous:.21,delta:-.21}]);
  const retainedPreview=draftRows.find(r=>r.sourceId==='retained');
  assert.equal(retainedPreview.people[0].hours,2);assert.equal(retainedPreview.delta,0);
  assert.deepEqual(await repository.list(planner,year),draftBefore);await checkOriginal();
  t.diagnostic('PASS restricted read-only draft: per-person comparison, recorded hours and no Working or ledger changes');
  const preview=await flow.command(planner,{year,action:'checkBatch',items});
  assert.deepEqual(preview.rows.map(r=>r.availability),['clear','clear','clear']);
  assert.equal(preview.total,.84);
  assert.deepEqual(preview.rows.map(r=>r.doe).sort(),[.21,.21,.42]);
  const commit={year,action:'assignBatch',items,previewKey:preview.key,commandId:randomUUID()};
  const saved=await flow.command(planner,commit);
  assert.deepEqual(await flow.command(planner,commit),saved);
  await checkOriginal();
  const published=await command('publish',0,{name:'Synthetic teaching timetable'},planner);
  assert.deepEqual(published,{seq:1,active:0});
  await checkOriginal();
  t.diagnostic('PASS import, batch replay, local version and unchanged Original PAWS timetable');
  assert.deepEqual((await editions.list(planner,year,[])).preparations,[]);
  const state=await editions.list(planner,year,await repository.list(planner,year));
  const prepareCommand={year,action:'prepare',edition:1,seq:state.seq,key:state.key,commandId:randomUUID()};
  const prepared=await flow.command(planner,prepareCommand);
  assert.equal(prepared.status,'blocked_mapping');assert.equal(prepared.sessions,3);assert.equal(prepared.instructors,3);
  assert.match(prepared.projectionHash,/^[a-f0-9]{64}$/);
  assert.deepEqual(await flow.command(planner,prepareCommand),prepared);
  await assert.rejects(flow.command(planner,{...prepareCommand,edition:2}),/another change/);
  await assert.rejects(flow.command('unregistered',prepareCommand),/authorized/);
  await checkOriginal();
  const [preparations]=await setup.query('SELECT COUNT(*) count FROM paws.DvmPublicationPreparation');
  assert.equal(preparations.count,1);
  const rollbackPrep=fs.readFileSync(path.join(__dirname,'../../database/azure-sql/rollback_087_dvm_publication_preparation.sql'),'utf8');
  await assert.rejects(setup.query(rollbackPrep),/Retain publication preparation history/i);
  t.diagnostic('PASS local preparation pointer, restricted SQL access, replay, rollback refusal and unchanged Original');
  await assert.rejects(command('impact',1,{},planner),/Owner/);
  await setup.query(`INSERT paws.SwapRequest(RequestId,SessionId,CreatorUid,CreatorRole,Revision,Status,SnapshotJson,
    SnapshotToken,ChangesJson,NotifyReplacement,Note,NeedsAdc,NeedsLab,NeedsVisc)
    VALUES(@swap,@session,@owner,N'adfa_general',1,N'pending',N'{}',REPLICATE('0',64),N'{}',0,N'fixture',0,0,0)`,
    {swap,session:oldSession,owner});
  const blocked=await command('impact',1);
  assert.equal(blocked.pending,1);
  await assert.rejects(command('switch',1,{impactKey:blocked.impactKey}),/Swap Requests/);
  await checkOriginal();
  await setup.query("UPDATE paws.SwapRequest SET Status=N'withdrawn' WHERE RequestId=@swap",{swap});
  await setup.query(`INSERT paws.AfcRecord(AfcRecordId,FacultyId,StartDate,EndDate,Purpose,Active,SourceImportBatchId,SourceRow)
    SELECT @away,@faculty,'2026-12-10','2026-12-10',N'Vacation',1,SourceImportBatchId,9 FROM paws.Session WHERE SessionId=@session`,
    {away,faculty:newFaculty,session:oldSession});
  const workingPlan=(await repository.list(planner,year))[0];
  const proposed={...draftItems.find(i=>i.sourceId==='added'),expectedRevision:workingPlan.revision};
  const asAssignment=(item,previewKey)=>({action:'assign',commandId:randomUUID(),year,course:item.course,
    expectedRevision:item.expectedRevision,sourceId:item.sourceId,sourceVersion:item.sourceVersion,
    referenceKind:item.reference.kind,pawsId:item.reference.id,pawsVersion:item.reference.version,
    requiredInstructors:1,assignments:item.assignments,previewKey});
  const [clash]=(await checkDrafts([proposed])).rows;
  assert.equal(clash.key,null);assert.equal(clash.people[0].availability,'unavailable');
  assert.deepEqual(clash.people[0].reasons,['afc']);
  await assert.rejects(flow.command(planner,asAssignment(proposed,'a'.repeat(64))),{code:'REVIEW_REQUIRED'});
  assert.deepEqual((await repository.list(planner,year))[0],workingPlan);
  t.diagnostic('PASS real AFC denial on draft and explicit save with Working unchanged');
  const awayImpact=await command('impact',1);
  assert.equal(awayImpact.reviews.length,3);
  assert.ok(awayImpact.reviews.every(r=>r.status==='unavailable'));
  await assert.rejects(command('switch',1,{impactKey:awayImpact.impactKey}),/calendar conflicts/);
  await checkOriginal();
  await setup.query('UPDATE paws.AfcRecord SET Active=0 WHERE AfcRecordId=@away',{away});
  const impact=await command('impact',1);
  assert.equal(impact.pending,0);
  assert.deepEqual(impact.reviews,[]);
  assert.equal(impact.added,1);
  const {key}=await editions.list(owner,year,await repository.list(owner,year));
  const activate={year,action:'switch',seq:1,edition:1,commandId:randomUUID(),key,impactKey:impact.impactKey};
  injectFailure=true;
  await assert.rejects(flow.command(owner,activate),/synthetic failure after new-session DOE/);
  await checkOriginal();
  assert.equal((await editions.list(owner,year,[])).seq,1);
  t.diagnostic('PASS planner denied, blocking swap and AFC, rollback after real SQL DOE persistence');
  injectFailure=false;
  const active=await flow.command(owner,activate);
  assert.deepEqual(active,{seq:2,active:1});
  assert.deepEqual(await flow.command(owner,activate),active);
  assert.deepEqual(await visible(oldFaculty),[]);
  assert.deepEqual(await visible(newFaculty),['09:00','10:30','13:00']);
  assert.deepEqual(await ledger(),[[newFaculty,3,.84]]);
  const [retained]=await setup.query('SELECT CreditedHours hours FROM paws.SessionAssignment WHERE SessionId=@session',{session:retainedSession});
  assert.equal(Number(retained.hours),2);
  assert.equal((await repository.managed(owner,year)).length,1);
  const activeFacts=await byRole();
  assert.equal(activeFacts.length,3);
  for(const fact of activeFacts){
    assert.equal(fact.person,newFaculty);
    assert.equal(fact.roleType,'Lab Primary');
    assert.equal(fact.credit,fact.sessionId===retainedSession ? .42 : .21);
  }
  await verifyReadSurfaces([[oldFaculty,0],[newFaculty,.84]]);
  const restore=await command('impact',0);
  assert.equal(restore.retired,1);
  assert.deepEqual(restore.reviews,[]);
  assert.deepEqual(await command('switch',0,{impactKey:restore.impactKey}),{seq:3,active:0});
  await checkOriginal();
  await verifyReadSurfaces([[oldFaculty,.21],[newFaculty,.42]]);
  const [receipt]=await setup.query(`SELECT
    (SELECT COUNT(*) FROM paws.DvmEditionProjection WHERE RetiredUtc IS NOT NULL) retired,
    (SELECT COUNT(*) FROM paws.DvmEdition) versions,
    (SELECT COUNT(*) FROM paws.DvmEditionEvent) events,
    (SELECT COUNT(*) FROM paws.SwapRequest WHERE RequestId=@swap AND Status=N'withdrawn') swaps`,{swap});
  assert.deepEqual(receipt,{retired:1,versions:1,events:3,swaps:1});
  // This rollback is executed verbatim only on the marked disposable database.
  // Even after the Original edition is restored, history must not be dropped.
  const rollback=fs.readFileSync(path.join(__dirname,'../../database/azure-sql/rollback_086_dvm_editions.sql'),'utf8');
  await assert.rejects(setup.query(rollback),/Retain edition history/i);
  const [history]=await setup.query('SELECT (SELECT COUNT(*) FROM paws.DvmEdition) versions,(SELECT COUNT(*) FROM paws.DvmEditionEvent) events');
  assert.deepEqual(history,{versions:1,events:3});
  // New projections with even closed requests must never be discarded.
  const reapply=await command('impact',1);
  await command('switch',1,{impactKey:reapply.impactKey});
  const [managed]=await repository.managed(owner,year);
  const clean=await command('impact',0);
  assert.equal(clean.historyBlocked,0);
  const projectedFacts=await byRole();
  for(const status of ['withdrawn','rejected','pending']){
    await setup.query(`INSERT paws.SwapRequest(RequestId,SessionId,CreatorUid,CreatorRole,Revision,Status,SnapshotJson,
      SnapshotToken,ChangesJson,NotifyReplacement,Note,NeedsAdc,NeedsLab,NeedsVisc)
      VALUES(NEWID(),@managed,@owner,N'adfa_general',1,@status,N'{}',REPLICATE('0',64),N'{}',0,N'fixture',0,0,0)`,
      {managed,owner,status});
    const blocked=await command('impact',0);
    assert.equal(blocked.historyBlocked,1);
    assert.equal(blocked.pending,status==='pending'?1:0);
    for(const preview of [clean,blocked]){
      await assert.rejects(command('switch',0,{impactKey:preview.impactKey}),/swap history|Swap Requests/i);
    }
    assert.deepEqual(await byRole(),projectedFacts);
    assert.deepEqual(await repository.managed(owner,year),[managed]);
    assert.equal((await editions.list(owner,year,[])).seq,4);
  }
  const [ownPreview]=(await checkDrafts([proposed])).rows;
  assert.equal(ownPreview.people[0].availability,'clear');assert.equal(ownPreview.delta,0);
  assert.equal(ownPreview.baseline,'working');assert.ok(ownPreview.key);
  const draftPlan=await flow.command(planner,{...proposed,year,action:'draft',commandId:randomUUID()});
  assert.equal(draftPlan.tasks.find(task=>task.source.id==='added').workingDoe,.21);
  const resume={...proposed,expectedRevision:draftPlan.revision};
  const [checkedDraft]=(await checkDrafts([resume])).rows;
  const saveDraftAssignment=asAssignment(resume,checkedDraft.key);
  const fault={...repository,transaction:fn=>repository.transaction(tx=>fn({...tx,
    store:async(...args)=>{await tx.store(...args);throw Error('Synthetic failure after draft confirmation');}}))};
  const failedSave=createDvmWorking({repository:fault,read,calculate:calculation.preview,calculator,checkSchedule});
  await assert.rejects(failedSave.command(planner,saveDraftAssignment),/Synthetic failure after draft confirmation/);
  assert.deepEqual((await repository.list(planner,year))[0],draftPlan);
  const confirmed=await flow.command(planner,saveDraftAssignment);
  assert.deepEqual(await flow.command(planner,saveDraftAssignment),confirmed);
  assert.equal(confirmed.revision,draftPlan.revision+1);
  assert.equal(confirmed.tasks.find(task=>task.source.id==='added').draft,undefined);
  assert.deepEqual(await byRole(),projectedFacts);
  t.diagnostic('PASS exact active projection, draft resume, transaction rollback, lost response replay and unchanged calendar');
  // Cancellation handling is not connected to Firestore. Prove the future
  // trusted server adapter seam with a fictional versioned event on the same
  // disposable working-plan transaction, leaving the active annual ledger alone.
  const beforeCancel=(await repository.list(planner,year))[0];
  const event={academicYear:year,course:beforeCancel.course,sourceId:'added',previousVersion:'v1',cancellationVersion:'v2'};
  const cancelRead=async()=>({rows:rows.filter(r=>r.id!=='added'),checkedAt:'2026-12-02T10:00:00Z'});
  const cancelOptions={read:cancelRead,calculate:calculation.preview,calculator,checkSchedule,
    trustedCancellations:()=>[event]};
  const cancellationCommand={year,course:beforeCancel.course,action:'refresh',expectedRevision:beforeCancel.revision,commandId:randomUUID()};
  const failingRepo={...repository,transaction:fn=>repository.transaction(tx=>fn({...tx,
    store:async(...args)=>{await tx.store(...args);throw Error('Injected after real cancellation receipt write');}}))};
  await assert.rejects(createDvmWorking({...cancelOptions,repository:failingRepo}).command(planner,cancellationCommand),/Injected after real cancellation/);
  assert.deepEqual((await repository.list(planner,year))[0],beforeCancel);
  const trustedFlow=createDvmWorking({...cancelOptions,repository});
  const cancelled=await trustedFlow.command(planner,cancellationCommand);
  const cancelledTask=cancelled.tasks.find(task=>task.source.id==='added');
  assert.equal(cancelledTask.status,'cancelled');assert.equal(cancelledTask.workingDoe,0);
  assert.deepEqual(cancelledTask.assignments,[]);assert.equal(cancelledTask.cancellation.priorWorkingDoe,.21);
  assert.deepEqual(await trustedFlow.command(planner,cancellationCommand),cancelled);
  assert.equal(Number(cancelled.tasks.filter(t=>t.source.id!=='added').reduce((n,t)=>n+t.workingDoe,0).toFixed(6)),.63);
  assert.deepEqual(await byRole(),projectedFacts);
  assert.equal((await editions.list(owner,year,[])).seq,4);
  t.diagnostic('PASS trusted cancellation and idempotent Working reversal, real SQL rollback and unchanged active ledger');


  // A net-zero role exchange can still put the wrong credit on both people.
  // Check each FacultyId, the saved draft, committed receipt and annual ledger.
  const pair={...row,id:'two-hours',date:'2026-12-11',topic:'Role exchange',group:'D',
    start:'09:00',end:'11:00',requiredInstructors:2,suggestions:['Alpha Fixture','Beta Fixture']};
  const pairRead=async()=>({rows:[...(await cancelRead()).rows,pair],checkedAt:'2026-12-03T10:00:00Z'});
  const pairFlow=createDvmWorking({repository,read:pairRead,calculate:calculation.preview,calculator,checkSchedule});
  const send=body=>pairFlow.command(planner,{year,...body});
  const imported=await send({course:cancelled.course,action:'refresh',expectedRevision:cancelled.revision,commandId:randomUUID()});
  const firstRoles=[{facultyId:oldFaculty,teachingRole:'Lab Primary'},{facultyId:newFaculty,teachingRole:'Lab Secondary'}];
  const reversed=firstRoles.map((a,i)=>({...a,teachingRole:firstRoles[1-i].teachingRole}));
  const keyed=rows=>Object.fromEntries(rows.map(a=>[a.facultyId,[a.teachingRole,a.doe]]));
  const expected=(first,second)=>({[oldFaculty]:first,[newFaculty]:second});
  const firstExpected=expected(['Lab Primary',.42],['Lab Secondary',.38]);
  const lastExpected=expected(['Lab Secondary',.38],['Lab Primary',.42]);
  const pairTask=state=>state.tasks.find(task=>task.source.id===pair.id);
  const previewPair=async(current,assignments,amounts)=>{
    const item={course:current.course,expectedRevision:current.revision,sourceId:pair.id,
      sourceVersion:pair.version,reference:proposed.reference,slots:'2',assignments};
    const [priced]=(await send({action:'previewDraft',items:[item]})).rows;
    assert.ok(priced.key);assert.equal(priced.total,.8);assert.deepEqual(keyed(priced.people),amounts);
    return {item,priced,body:{...asAssignment(item,priced.key),requiredInstructors:2}};
  };
  const beforePair=await previewPair(imported,firstRoles,firstExpected);
  assert.equal(pairTask((await repository.list(planner,year))[0]).workingDoe,0);
  const afterPair=await send(beforePair.body);
  assert.deepEqual(keyed(pairTask(afterPair).assignments),firstExpected);
  const during=await previewPair(afterPair,reversed,lastExpected);
  assert.equal(during.priced.delta,0);
  assert.deepEqual(Object.fromEntries(during.priced.people.map(p=>[p.facultyId,p.delta])),expected(-.04,.04));
  await send({action:'draft',...during.item,commandId:randomUUID()});
  const [reopened]=await repository.list(planner,year);
  assert.deepEqual(pairTask(reopened).draft.assignments,reversed);
  assert.deepEqual(keyed(pairTask(reopened).assignments),firstExpected);
  const {body:confirmPair}=await previewPair(reopened,pairTask(reopened).draft.assignments,lastExpected);
  const applied=await send(confirmPair);
  assert.deepEqual(await send(confirmPair),applied);
  const [reloaded]=await repository.list(planner,year);
  assert.deepEqual(keyed(pairTask(reloaded).assignments),lastExpected);
  assert.equal(pairTask(reloaded).workingDoe,.8);assert.equal(reloaded.revision,reopened.revision+1);
  assert.deepEqual(await byRole(),projectedFacts);
  assert.equal((await editions.list(owner,year,[])).seq,4);
  t.diagnostic('PASS SQL draft/reopen, swapped per-person roles and deltas at 0.80 total, retry and unchanged annual ledger');

  // Augment only this disposable fixture's synthetic 026 policy. The
  // institutional current policy is never queried or altered by these tests.
  const lecture=randomUUID(),osce=randomUUID(),exam=randomUUID(),srl=randomUUID(),otherYear=randomUUID();
  await setup.query(`
    DECLARE @policy uniqueidentifier='A607A73D-ED99-40E4-A9D3-81DDF6D1E327',@rule uniqueidentifier=NEWID();
    INSERT paws.DoePolicyRule(RuleId,PolicyVersionId,AcademicYear,RuleKey,Category,ActivityType,RuleLabel,Priority,CalculationMode,ReferenceId,Enabled,ReviewStatus)
    SELECT @rule,@policy,@year,N'fixture_osce_zero',N'teaching',N'OSCE',N'Fixture explicit OSCE zero',150,N'fixed',ReferenceId,1,N'approved'
    FROM paws.DoePolicyRule WHERE PolicyVersionId=@policy AND RuleKey=N'teaching_lecture_2026_27';
    INSERT paws.DoeRuleSelector(SelectorId,RuleId,FieldName,Operator,ValueType,ValueText)
      VALUES(NEWID(),@rule,N'sessionType',N'equals',N'text',N'OSCE');
    INSERT paws.DoeRuleParameter(ParameterId,RuleId,Name,ValueNumber) VALUES(NEWID(),@rule,N'fixed',0);
    INSERT paws.Session(SessionId,AcademicYear,CurriculumYear,CourseId,CourseCode,CourseName,Topic,SessionType,SessionDate,StartTime,EndTime,Room,SourceImportBatchId)
    SELECT i.id,i.yr,'2',s.CourseId,s.CourseCode,s.CourseName,N'Authority exercise',i.typ,'2026-12-11','09:00','11:00','X',s.SourceImportBatchId
    FROM paws.Session s CROSS JOIN (VALUES(@lecture,@year,'LEC'),(@osce,@year,'OSCE'),(@exam,@year,'Quiz/Midterm'),(@srl,@year,'SRL'),(@otherYear,'2027-28','LEC')) i(id,yr,typ)
    WHERE s.SessionId=@existing;
    INSERT paws.SessionAssignment(SessionAssignmentId,SessionId,FacultyId,FacultyResolutionStatus,TeachingRole,CreditedHours,DoeCredit,SourceImportBatchId,SourceRow)
    SELECT NEWID(),s.SessionId,@faculty,'resolved',i.role,2,i.credit,s.SourceImportBatchId,7 FROM paws.Session s
    JOIN (VALUES(@lecture,N'  Lecture  ',NULL),(@osce,NULL,NULL),(@exam,NULL,.13),(@srl,N'SRL',NULL),(@otherYear,N'Lecture',NULL)) i(id,role,credit) ON i.id=s.SessionId;
  `,{year,lecture,osce,exam,srl,otherYear,existing:oldSession,faculty:oldFaculty});
  for(const id of [lecture,osce,srl])assert.equal((await doe.recalculate({sessionId:id,actor:{uid:owner}})).status,'calculated');
  const checkFaculty=async(total)=>{
    const args={academicYear:year,facultyId:oldFaculty},view=await dashboard.facultyById(args);
    const values=new Map(view.teachingAssignments.map(a=>[a.sessionId.toLowerCase(),a.effectiveDoeCredit]));
    assert.deepEqual([...values.entries()].sort(),[[lecture,.60],[osce,0],[exam,.13],[srl,total===1.33?.60:null]].sort());
    const own=(await dashboard.teachingSummary(args)).find(r=>r.facultyId.toLowerCase()===oldFaculty);
    assert.equal(own.assignedTeachingDoe,total);assert.equal(own.teachingMissingCount,total===1.33?0:1);
    const ov=await dashboard.doeOverview(args);assert.equal(ov.teachingDoe,Number((total+.84).toFixed(6)));
    const src=await worksheets.getFacultyWorksheetSource(oldFaculty,year);
    assert.deepEqual(src.lines.filter(l=>l.category==='teaching').map(l=>[l.sessionId.toLowerCase(),l.resultDoe]).sort(),[...values.entries()].sort());
  };
  await checkFaculty(1.33);
  const future=await dashboard.facultyById({academicYear:'2027-28',facultyId:oldFaculty});
  assert.equal(future.teachingAssignments.length,1);assert.equal(future.teachingAssignments[0].effectiveDoeCredit,null);
  for(const [col,val] of [['RoleType','Lecture'],['CourseCode','wrong course'],['ActivityType','OSCE']]){
    // All identifiers are literals drawn exclusively from this fixed test list.
    const [before]=await setup.query('SELECT '+col+' original FROM paws.DoeAssignmentFact WHERE SessionId=@s AND Active=1',{s:srl});
    await setup.query('UPDATE paws.DoeAssignmentFact SET '+col+'=@v WHERE SessionId=@s AND Active=1',{s:srl,v:val});
    await checkFaculty(.73);
    await setup.query('UPDATE paws.DoeAssignmentFact SET '+col+'=@v WHERE SessionId=@s AND Active=1',{s:srl,v:before.original});
  }
  t.diagnostic('PASS real SQL across readers: two-hour Lecture/SRL .60, null-role OSCE zero, retained exam .13, year/course/role/type isolation');
  t.diagnostic('PASS Original per-role credit readback, retirement history and stale preview refusal');
  t.diagnostic('PASS idempotent switch, Faculty-scoped live reads, recorded two-hour assignment credited 0.42, version-created row retired, Original restored');
});
