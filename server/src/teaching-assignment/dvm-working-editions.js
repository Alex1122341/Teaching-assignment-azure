'use strict';
const {ledgerTeachingCredit}=require('../doe/doe-calculation-service');
const {validateSessionAssignmentReplacement,validateSessionCreate}=require('../data/data-api');
const {digest:hash,canon,courseKey,workingHours,prepareDirectory,currentIdentityReview}=require('./dvm-working-planner');
const fail=message=>{throw Object.assign(Error(message),{code:'CALENDAR_REVIEW',status:409});};
const idOf=v=>String(v||'').toLowerCase();
const people=rows=>rows.map(({facultyId,teachingRole})=>({
  facultyId:idOf(facultyId),...(teachingRole==null?{}:{teachingRole})
})).sort((a,b)=>a.facultyId.localeCompare(b.facultyId));
const geometry=r=>hash([r.academicYear,r.date,r.startTime?.slice(0,5),r.endTime?.slice(0,5),r.sessionType,
  r.courseCode,r.topic||'',r.room||'',String(r.curriculumYear)]);
const versionKey=plans=>hash(plans.map(p=>[p.course,p.revision]));
const validKey=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const readPeople=row=>people(JSON.parse(row.assignmentsJson));
const staffing=row=>({date:row.date,start:row.startTime.slice(0,5),end:row.endTime.slice(0,5),course:row.courseCode});
const typeFor=value=>['LEC','LAB','SRL','Quiz/Midterm','OSCE','Exam'].find(t=>canon(t)===canon(value));

function snapshot(plans,rows,year){
  const targets=[], links=new Set(), sources=new Set();
  for(const plan of plans){
    const current=rows.filter(r=>r.academicYear===year&&canon(r.course)===plan.course);
    if(!current.length||current.length!==plan.tasks.length)fail('Refresh the course before publishing.');
    for(const task of plan.tasks){
      const {link,source,assignments}=task;
      if(task.draft||task.status!=='done'||!assignments.length||assignments.length!==task.confirmedSlots||
         !['session','course'].includes(link?.referenceKind)||link.sourceVersion!==source.version||
         !current.some(r=>r.id===source.id&&r.version===source.version))
        fail('Finish all tasks and confirm each current PAWS reference.');
      const id=idOf(link.pawsId), added=link.referenceKind==='course';
      if(validateSessionAssignmentReplacement(id,{assignments:people(assignments)}))fail('Review linked Faculty assignments.');
      if((!added&&links.has(id))||sources.has(source.id))fail('Review duplicate session links.');
      if(!added)links.add(id);
      sources.add(source.id);
      const {course,date,start,end,type,group,topic,room}=source;
      const credits=assignments.map(({facultyId,teachingRole,doe,policyVersionId,policyRevision,ruleKey})=>
        ({facultyId:idOf(facultyId),teachingRole,doe:ledgerTeachingCredit(doe),policyVersionId,policyRevision,ruleKey}));
      targets.push({id:added?null:id,courseId:added?id:null,curriculumYear:link.curriculumYear,token:link.pawsVersion,assignments:people(assignments),
        sourceId:source.id,revision:source.version,source:{course,date,start,end,type,group,topic,room},credits});
    }
  }
  if(!targets.length)fail('Post a course first.');
  return targets.sort((a,b)=>a.sourceId.localeCompare(b.sourceId));
}

function externalSession(year,target,course) {
  const s=target.source;
  const session={academicYear:year,curriculumYear:String(course.curriculumYear||target.curriculumYear||''),courseCode:course.courseCode,
    date:s.date,startTime:s.start,endTime:s.end,sessionType:typeFor(s.type),
    topic:[s.topic||s.type,s.group].filter(Boolean).join(' · '),room:s.room||null,assignments:target.assignments};
  if(validateSessionCreate(session))fail('Review the course year, date, teaching type and time before publishing a new session.');
  return session;
}
function createEditions({db,sessions,repository,fresh,recalculate,gates,ownerUid,checkSchedule,calculator,preparationEnabled=false}){
  const call=(uid,year,action,params={})=>db.query(
    'EXEC paws_api.DvmEditionCommand @FirebaseUid=@uid,@Year=@year,@Action=@action'+
    Object.keys(params).map(k=>',@'+k+'=@'+k).join(''),{uid,year,action,...params});
  const preparationCall=(uid,year,action,params={})=>db.query(
    'EXEC paws_api.DvmPreparationCommand @FirebaseUid=@uid,@Year=@year,@Action=@action'+
    Object.keys(params).map(k=>',@'+k+'=@'+k).join(''),{uid,year,action,...params});
  const receiptView=row=>({edition:Number(row.edition),status:'blocked_mapping',projectionHash:row.projectionHash,
    sessions:Number(row.sessions),instructors:Number(row.instructors),checkedAt:row.checkedAt,preparedAt:row.preparedAt});
  // Never a receiver payload: the edition owns the confirmed PAWS IDs and roles.
  // Persist only a pointer and digest of this internal, immutable projection.
  // A future agreed crosswalk/receiver must revalidate and explicitly publish.
  async function prepare(uid,body){
    const {year,edition,seq,key,commandId}=body;
    if(!preparationEnabled)fail('Lab/DVM publication preparation is not enabled.');
    if(!gates.taPublish)fail('Check release permissions before preparing a publication.');
    if(Object.keys(body).some(k=>!['action','year','edition','seq','key','commandId'].includes(k))||
       !/^\d{4}-\d{2}$/.test(year)||!Number.isSafeInteger(edition)||edition<1||
       !Number.isSafeInteger(seq)||seq<1||!validKey(key)||
       typeof commandId!=='string'||!/^([a-f0-9]{8}-)([a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(commandId))
      fail('Check publication preparation fields and select a published version.');
    const Intent=hash(['prepare',year,edition,seq,key]);
    const replay=async()=>{
      const [prior]=await preparationCall(uid,year,'receipt',{CommandId:commandId});
      if(prior&&prior.intent!==Intent)fail('Command already used for another change.');
      return prior?receiptView(prior):null;
    };
    const prior=await db.transaction(replay);if(prior)return prior;
    const source=await fresh();
    if(!Array.isArray(source?.rows)||!Number.isFinite(Date.parse(source.checkedAt)))fail('A complete source refresh is required.');
    return db.transaction(async()=>{
      const [head]=await call(uid,year,'lock',{Edition:edition});
      const saved=await replay();if(saved)return saved;
      if(head.seq!==seq||!head.snapshotJson||versionKey(await repository.list(uid,year))!==key)
        fail('Calendar or plan changed. Review the published version again.');
      const targets=JSON.parse(head.snapshotJson);
      if(!Array.isArray(targets)||!targets.length)fail('Select a populated published version.');
      const scope=new Set(targets.map(t=>canon(t.source.course)));
      const rows=source.rows.filter(r=>r.academicYear===year&&scope.has(canon(r.course)));
      const byId=new Map(rows.map(r=>[r.id,r]));
      if(rows.length!==targets.length||byId.size!==rows.length||new Set(targets.map(t=>t.sourceId)).size!==targets.length||
         targets.some(t=>byId.get(t.sourceId)?.version!==t.revision||canon(byId.get(t.sourceId)?.course)!==canon(t.source.course)))
        fail('Source changed or missing. Review and publish an updated version before preparing.');
      const projection=targets.map(t=>({sourceId:t.sourceId,sourceRevision:t.revision,
        assignments:people(t.assignments)})).sort((a,b)=>a.sourceId<b.sourceId?-1:a.sourceId>b.sourceId?1:0);
      if(projection.some(t=>!t.assignments.length))fail('Only confirmed assignments can be prepared.');
      const existing=(await preparationCall(uid,year,'list')).find(p=>Number(p.edition)===edition);
      if(existing)fail('This edition was already prepared. Reload the publication status.');
      await preparationCall(uid,year,'prepare',{Edition:edition,CommandId:commandId,Intent,
        ProjectionHash:hash([year,edition,projection]),Sessions:projection.length,
        Instructors:projection.reduce((n,t)=>n+t.assignments.length,0),CheckedAt:new Date(source.checkedAt).toISOString()});
      const receipt=await replay();
      if(!receipt)fail('Preparation could not be verified.');
      return receipt;
    });
  }
  const list=async(uid,year,plans)=>{
    const events=await call(uid,year,'list');
    const preparation=preparationEnabled?{canPrepare:!!gates.taPublish,
      preparations:(await preparationCall(uid,year,'list')).map(receiptView)}:{};
    return {seq:events[0]?.seq||0,active:events[0]?.edition||0,key:versionKey(plans),...preparation,
      canPublish:!!gates.taPublish,canActivate:!!(uid===ownerUid&&gates.taPublish&&gates.sessionBatchEdit&&gates.sessionEdit&&gates.doeRecalculate),
      versions:events.filter(e=>e.action==='publish').map(e=>({id:e.seq,at:e.recorded,name:e.name,size:Number(e.size)})),
      history:events.slice(0,30).map(e=>({seq:e.seq,action:e.action,active:e.edition,at:e.recorded}))};
  };

  async function command(uid,body){
    if(body.action==='prepare')return prepare(uid,body);
    const {year,action,seq,edition,key,commandId}=body;
    const switching=action==='switch'||action==='impact', reading=action==='version'||action==='impact';
    if(switching&&(!ownerUid||uid!==ownerUid))fail('Only the direct ADFA Owner can switch calendars.');
    const fields=['action','year','seq','edition','key','commandId',
      ...(action==='publish'?['name']:[]),...(action==='switch'?['impactKey']:[])];
    if(!['publish','switch','impact','version'].includes(action)||(!reading&&!gates.taPublish)||
       (switching&&(!gates.taPublish||!gates.sessionBatchEdit||!gates.sessionEdit||!gates.doeRecalculate))||
       !/^\d{4}-\d{2}$/.test(year)||typeof year!=='string'||!Number.isSafeInteger(seq)||seq<0||
       !Number.isSafeInteger(edition)||edition<0||!validKey(key)||
       typeof commandId!=='string'||!/^([a-f0-9]{8}-)([a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(commandId)||
       Object.keys(body).some(k=>!fields.includes(k))||
       (body.name!==undefined&&(typeof body.name!=='string'||body.name.length>80||/[\x00-\x1f]/.test(body.name))))
      fail('Check release permissions and reload the current version.');
    if(action==='switch'&&!validKey(body.impactKey))fail('Run the switch preview first.');
    const name=body.name?.trim()||'Version '+(seq+1);
    const Intent=hash([year,action,seq,edition,key,body.name??null,body.impactKey??null]);
    const replay=async()=>{
      if(reading)return null;
      const [saved]=await call(uid,year,'receipt',{CommandId:commandId});
      if(saved&&saved.intent!==Intent)fail('Command already used for another change.');
      return saved?{seq:saved.seq,active:saved.active}:null;
    };
    if(!reading){
      const prior=await db.transaction(replay);
      if(prior)return prior;
    }
    const source=action==='publish'?await fresh():null;
    return db.transaction(async()=>{
      const [head]=await call(uid,year,'lock',{Edition:edition});
      const saved=await replay();if(saved)return saved;
      if(head.seq!==seq)fail('Calendar changed in another window. Reload.');
      const state=JSON.parse(head.previousState||'{"active":0,"original":[],"tokens":{}}');
      const created=state.created||[];
      if(action==='version'){
        if(!edition||!head.snapshotJson)fail('Select a published version.');
        return {edition,rows:JSON.parse(head.snapshotJson).map(({source,sourceId,revision,credits})=>({source,sourceId,revision,credits}))};
      }
      const all=await sessions.list({academicYear:year,includeAssignmentTargets:true,includeBatchEditToken:true,includeDvmHours:true});
      const index=new Map(all.map(row=>[idOf(row.id),row]));
      const load=id=>{
        const row=index.get(id);
        if(!row||row.academicYear!==year||row.batchAssignmentReadOnly!==false||!row.batchEditToken)fail('Session requires manual review.');
        return row;
      };
      const courses=new Map();
      const activeCourse=async target=>{
        if(!courses.has(target.courseId))courses.set(target.courseId,await repository.courseLink(target.courseId,year,uid));
        const course=courses.get(target.courseId);
        if(!course||course.version!==target.token||courseKey(course.courseCode)!==courseKey(target.source.course))
          fail('The PAWS course or curriculum year changed. Review the link.');
        return course;
      };
      const calculate=calculator();
      async function checkCredits(target,row){
        const {start,end}=staffing(row);
        const hours=workingHours(row,start,end,target.assignments,true);
        for(const credit of target.credits){
          const result=await calculate({academicYear:year,facts:{academicYear:year,category:'teaching',
            activityType:row.sessionType,sessionType:row.sessionType,teachingRole:credit.teachingRole,role:credit.teachingRole,
            courseCode:row.courseCode,course:row.courseCode,curriculumStage:String(row.curriculumYear||''),
            hours:hours(credit.facultyId),shifts:1,date:row.date,topic:row.topic||'',
            facultyId:credit.facultyId,sessionId:target.id||target.sourceId,
            sourceEntityType:'dvm_working_assignment',sourceEntityId:target.sourceId}});
          if(result?.status!=='calculated'||ledgerTeachingCredit(result.resultDoe)!==ledgerTeachingCredit(credit.doe)||result.policyVersionId!==credit.policyVersionId||
             result.policyRevision!==credit.policyRevision||(result.ruleKey??null)!==(credit.ruleKey??null))
            fail('DOE or recorded hours changed. Review the assignment and publish a new version.');
        }
      }
      let Snapshot=null;
      if(action==='publish'){
        const plans=await repository.list(uid,year);
        if(versionKey(plans)!==key||edition!==state.active)fail('Plan changed. Reload before publishing.');
        const targets=snapshot(plans,source.rows,year);
        const reviewed=plans.flatMap(p=>p.tasks).filter(t=>t.verifiedNames?.length);
        if(reviewed.length){
          const directory=prepareDirectory((await repository.planning(uid,year,{currentOnly:true})).faculty);
          const incoming=new Map(source.rows.map(r=>[r.id,r]));
          if(reviewed.some(task=>currentIdentityReview(task,incoming.get(task.source.id),directory).key))
            fail('Check the reviewed Faculty and confirm the current assignments before publishing.');
        }
        const seen=new Set();
        for(const target of targets){
          if(target.courseId){
            target.session=externalSession(year,target,await activeCourse(target));
            const signature=geometry(target.session);
            if(seen.has(signature))fail('Review duplicate external groups.');
            seen.add(signature);
            await checkCredits(target,target.session);
          }else{
            const row=load(target.id);
            if(created.some(c=>c.id===target.id)||row.batchEditToken!==target.token)
              fail('Review the changed PAWS reference.');
            target.geometry=geometry(row);
            await checkCredits(target,row);
          }
        }
        Snapshot=JSON.stringify(targets);
        Object.assign(state,{published:seq+1,name,size:targets.length});
      }else{
        if(edition===state.active||edition&&!head.snapshotJson)fail('Select another published version.');
        const targets=JSON.parse(head.snapshotJson||'[]');
        const intended=new Map(targets.filter(t=>t.id).map(t=>[t.id,t]));
        const originals=new Map(state.original.map(t=>[t.id,t]));
        const changes=[], nextCreated=[], ordered=[];
        for(const id of [...new Set([...originals.keys(),...intended.keys()])].sort()){
          const row=load(id),target=intended.get(id);
          if((target&&geometry(row)!==target.geometry)||row.batchEditToken!==(state.tokens[id]??target?.token))
            fail('Calendar changed. Review assignments and swaps first.');
          if(!originals.has(id))originals.set(id,{id,assignments:readPeople(row)});
          ordered.push({id,row,target,assignments:(target||originals.get(id)).assignments});
        }
        if((created.length||targets.some(t=>t.courseId))&&!gates.sessionCreate)fail('Session creation and recovery are not enabled.');
        for(const target of targets.filter(t=>t.courseId)){
          const session=externalSession(year,target,await activeCourse(target));
          if(hash(session)!==hash(target.session))fail('The published course changed.');
          const signature=hash([target.sourceId,geometry(session)]);
          const current=created.find(c=>c.signature===signature);
          const row=current?load(current.id):session;
          if(current)nextCreated.push(current);
          if(!current&&all.some(r=>!created.some(c=>c.id===idOf(r.id))&&geometry(r)===geometry(session)))
            fail('An Original PAWS session already exists. Review the reference.');
          ordered.push({id:current?.id||null,row,target,signature,assignments:target.assignments});
        }
        for(const c of created.filter(c=>!nextCreated.includes(c)))
          ordered.unshift({id:c.id,row:load(c.id),retire:true,assignments:[]});
        const affected=[];
        for(const op of ordered){
          const {id,row,target,assignments,signature,retire}=op;
          if(id&&(signature||retire)&&state.tokens[id]!==row.batchEditToken)fail('A version-created session changed. Review before switching.');
          if(id&&validateSessionAssignmentReplacement(id,{assignments}))fail('Original PAWS assignments require review.');
          if(target)await checkCredits(target,row);
          for(const a of assignments){
            const active=await db.query('SELECT FacultyId FROM paws.Faculty WITH(HOLDLOCK) WHERE FacultyId=@id AND Active=1 AND (ActivationDate IS NULL OR ActivationDate<=@date)',{id:a.facultyId,date:row.date});
            if(!active.length)fail('Faculty eligibility changed.');
          }
          op.changed=!id||retire||hash(readPeople(row))!==hash(assignments);
          if(op.changed&&id)affected.push(id);
          if(assignments.length)changes.push({...staffing(row),sessionId:id,assignments,group:target?.source.group});
        }
        const retiring=ordered.filter(op=>op.retire).map(op=>op.id);
        const checkSwaps=async()=>{
          const [result]=await call(uid,year,'swaps',{OwnerUid:ownerUid,Snapshot:JSON.stringify(affected),
            Retiring:JSON.stringify(retiring)});
          const counts=[result?.pending,result?.historyBlocked];
          if(!counts.every(v=>/^[0-9]+$/.test(String(v))&&Number.isSafeInteger(Number(v))))
            fail('Swap Requests could not be checked.');
          return {pending:Number(result.pending),historyBlocked:Number(result.historyBlocked)};
        };
        const {pending,historyBlocked}=await checkSwaps();
        const statuses=await checkSchedule(uid,changes,[],affected);
        const reviews=changes.map((r,i)=>({course:r.course,date:r.date,start:r.start,group:r.group,status:statuses[i]||'unknown'}))
          .filter(r=>r.status!=='clear');
        const impactKey=hash([year,seq,edition,ordered.map(o=>[o.id,o.row.batchEditToken,o.assignments,o.signature,o.retire]),pending,historyBlocked,reviews]);
        if(action==='impact')return {impactKey,pending,historyBlocked,reviews,changed:ordered.filter(o=>o.changed).length,
          added:ordered.filter(o=>!o.id).length,retired:ordered.filter(o=>o.retire).length,recalculated:ordered.length};
        if(pending)fail('Review Swap Requests for the affected sessions before switching.');
        if(historyBlocked)fail('Swap history prevents removing a version-created session. Keep this calendar or select a version that retains the session.');
        if(reviews.length)fail('Resolve calendar conflicts or incomplete availability before switching.');
        if(body.impactKey!==impactKey)fail('The switch preview changed. Review it again.');
        for(const op of ordered){
          let id=op.id;
          if(!id){
            const [inserted]=await call(uid,year,'create',{OwnerUid:ownerUid,Seq:seq,Edition:edition,Snapshot:JSON.stringify(op.target.session)});
            id=idOf(inserted?.id);
            if(!id||index.has(id))fail('New session could not be verified.');
            nextCreated.push({id,signature:op.signature});
          }else if(op.changed){
            await sessions.replaceAssignments({sessionId:id,assignments:op.assignments,actorFirebaseUid:uid});
          }
          // A retained assignment can carry credited hours different from the
          // timetable interval. Verify the actual session calculation per person.
          // Original is restored under today's rule book. Verify each person's
          // actual role and numeric credit even without a frozen version target.
          let verified=!op.assignments.length;
          const verifyCalculations=op.assignments.length ? rows=>{
            const credits=op.target ? op.target.credits : op.assignments;
            const expected=new Map(credits.map(c=>[idOf(c.facultyId),c]));
            if(rows.length!==credits.length||expected.size!==credits.length)
              fail('Review the Faculty and DOE before switching.');
            for(const row of rows){
              const person=idOf(row.facultyId),credit=expected.get(person);
              if(!credit||row.calculationStatus!=='calculated'||row.roleType!==(credit.teachingRole??'').trim()||
                 !Number.isFinite(row.resultDoe)||row.resultDoe<0)
                fail('Calculated DOE differs for the assigned Faculty or role. Review before switching.');
              if(op.target&&(ledgerTeachingCredit(row.resultDoe)!==ledgerTeachingCredit(credit.doe)||
                 idOf(row.policyVersionId)!==idOf(credit.policyVersionId)||row.policyRevision!==credit.policyRevision||
                 (row.ruleKey??null)!==(credit.ruleKey??null)))
                fail('Calculated DOE differs from the published version. Review credited hours and policy before switching.');
              expected.delete(person);
            }
            verified=true;
          } : undefined;
          const result=await recalculate({sessionId:id,actor:{uid},trigger:'session_change',verifyCalculations});
          if(!verified)fail('Published DOE could not be verified. The calendar was not switched.');
          const empty=!op.assignments.length&&result.assignmentCount===0&&result.issueCodes?.[0]==='NO_RESOLVED_FACULTY_ASSIGNMENTS';
          if(!empty&&(result.status!=='calculated'||result.calculatedCount!==op.assignments.length))fail('DOE needs review. Calendar was not switched.');
          const [after]=await sessions.list({sessionId:id,includeAssignmentTargets:true,includeBatchEditToken:true});
          if(!after||idOf(after.id)!==id||after.batchAssignmentReadOnly!==false||!after.batchEditToken||
             geometry(after)!==geometry(op.row)||hash(readPeople(after))!==hash(op.assignments))fail('Assignment verification failed.');
          if(op.retire){
            await call(uid,year,'retire',{OwnerUid:ownerUid,SessionId:id,Seq:seq});
            delete state.tokens[id];
          }else state.tokens[id]=after.batchEditToken;
        }
        const finalSwaps=await checkSwaps();
        if(finalSwaps.pending||finalSwaps.historyBlocked)fail('Swap Requests changed during the switch.');
        state.created=nextCreated;
        state.original=[...originals.values()].filter(t=>intended.has(t.id));
        state.active=edition;
        delete state.published;delete state.name;delete state.size;
      }
      await call(uid,year,action,{Edition:edition,Seq:seq,CommandId:commandId,Intent,State:JSON.stringify(state),Snapshot,
        ...(switching?{OwnerUid:ownerUid}:{})});
      return {seq:seq+1,active:state.active};
    });
  }
  return {list,command};
}
// Draft review may exclude this exact active projection, never a time or group match.
function projectionSignature(year,source,course,curriculumYear){
  const session=externalSession(year,{source,curriculumYear,assignments:[]},course);
  return hash([source.id,geometry(session)]);
}
module.exports={createEditions,snapshot,projectionSignature};
