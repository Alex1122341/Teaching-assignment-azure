'use strict';
const {ledgerTeachingCredit,sumTeachingCredits}=require('../doe/doe-calculation-service');
const {createPlanner,summarize,canon,courseKey,slotKey,digest,workingHours,prepareDirectory,currentIdentityReview}=require('./dvm-working-planner');
const error=(code,message,status=409)=>Object.assign(Error(message),{code,status});
const validYear=y=>typeof y==='string'&&/^\d{4}-\d{2}$/.test(y)&&Number(y.slice(-2))===(Number(y.slice(0,4))+1)%100;
const clean=(v,max)=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=max&&!/[\x00-\x1f]/.test(v);
const uuid=v=>typeof v==='string'&&/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(v);
const time=v=>typeof v==='string'?v.slice(0,5):'';
const minutes=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v)?Number(v.slice(0,2))*60+Number(v.slice(3)):NaN;
const fingerprint=s=>JSON.stringify([s.academicYear,s.date,s.start,s.end,courseKey(s.course),canon(s.type),s.group,s.room,s.topic,s.requiredInstructors??null]);
const pending=source=>({source,status:source.timeValid&&source.type!=='Type not provided'?'todo':'source_review',assignments:[],workingDoe:0,confirmedSlots:null,link:null,reviewReason:source.timeValid&&source.type!=='Type not provided'?null:'Source metadata needs review.'});
// Only a future, explicitly trusted server adapter may supply these events.
// The current Firestore reader never maps fields or missing rows to cancellation.
function sync(plan,rows,evidence=[]){
    const current=new Map(rows.map(r=>[r.id,r]));
    for(const task of plan.tasks){
     const next=current.get(task.source.id);current.delete(task.source.id);
     if(!next){
       if(task.status==='cancelled')continue;
       const matches=Array.isArray(evidence)?evidence.filter(e=>e?.academicYear===plan.year&&canon(e.course)===plan.course&&e.sourceId===task.source.id):[];
       const event=matches.length===1?matches[0]:null;
       const consumed=new Set([...(task.consumedCancellationVersions||[]),task.cancellation?.cancellationVersion]);
       if(event&&event.previousVersion===task.source.version&&clean(event.cancellationVersion,128)&&event.cancellationVersion!==event.previousVersion&&!consumed.has(event.cancellationVersion)){
        consumed.add(event.cancellationVersion);
        task.consumedCancellationVersions=[...consumed].filter(Boolean);
        task.cancellation={sourceVersion:event.previousVersion,cancellationVersion:event.cancellationVersion,
          priorAssignments:structuredClone(task.assignments),priorWorkingDoe:task.workingDoe};
        delete task.draft;delete task.verifiedNames;delete task.identityReviewAck;
        Object.assign(task,{status:'cancelled',assignments:[],workingDoe:0,reviewReason:'Authoritative cancellation; working credits removed. Published calendar unchanged.'});
        continue;
       }
       task.status='source_review';task.reviewReason='Source row missing; cancellation not confirmed.';continue;
      }
      if(task.status==='cancelled'){
       task.status='source_review';task.reviewReason='Previously cancelled source row returned; review before reassigning.';
      }
     if(fingerprint(task.source)!==fingerprint(next)){task.status='source_review';task.reviewReason='Source details changed; review and reassign.';}
     else if(task.status==='source_review'&&task.reviewReason?.startsWith('Source row missing')){task.status='source_review';task.reviewReason='Source row returned; review before reassigning.';}
     if(task.source.version!==next.version) {
      // Keep task-scoped Identify evidence. The planner rechecks its label,
      // active identity and role on the current source; a change needs review.
      // A suggested-name edit alone never discards a confirmed assignment.
      if(task.status!=='source_review' && task.link)task.link.sourceVersion=next.version;
     }
     task.source=next;
    }
    for(const next of current.values()){
     const newTask=pending(next);
     if(plan.tasks.some(t=>t.reviewReason?.startsWith('Source row missing')&&slotKey(t.source)===slotKey(next))){
      newTask.reviewReason='Possible replacement for a missing session. Check both records before assigning.';
     }
     plan.tasks.push(newTask);
    }
}
async function apply({tx,uid,plan,task,source,reference,requiredInstructors,assignments,calculate}){
    const {year}=plan,referenceKind=reference.kind;
    if(source.type==='Type not provided'||!source.timeValid||!Number.isFinite(minutes(source.end)-minutes(source.start))||minutes(source.end)<=minutes(source.start))throw error('SOURCE_TIME_REQUIRED','Valid source time is required.');
    const link=referenceKind==='course'?await tx.courseLink(reference.id,year,uid):await tx.link(reference.id);
    if(!link||link.batchAssignmentReadOnly===true||link.version!==reference.version||courseKey(link.courseCode)!==courseKey(source.course))throw error('LINK_CHANGED','The reviewed PAWS reference changed or does not match. Review again.');
    if(referenceKind==='session'&&(link.academicYear!==year||link.date!==source.date||time(link.startTime)!==source.start||time(link.endTime)!==source.end||canon(link.sessionType)!==canon(source.type)))throw error('LINK_CHANGED','The reviewed Original PAWS session changed or does not match. Review again.');
    // A PAWS row is a reference only. Never let two distinct lab groups claim one Original PAWS link in the same plan.
    if(referenceKind==='session'&&plan.tasks.some(t=>t!==task&&(t.link?.referenceKind??'session')==='session'&&t.link?.pawsId?.toLowerCase()===link.id.toLowerCase()))throw error('LINK_IN_USE','That Original PAWS reference belongs to another source row; review distinct groups.');
    const grade=link.curriculumYear??reference.curriculumYear;
    if(referenceKind==='course'&&(!/^[1-4]$/.test(String(grade))||
       reference.curriculumYear&&String(grade)!==String(reference.curriculumYear)))
      throw error('COURSE_YEAR_REQUIRED','Confirm the curriculum year of this new session.');
    const hours=workingHours(link,source.start,source.end,assignments,assignments.length===requiredInstructors);
    const results=[];
    for(const a of assignments){
     if(!await tx.faculty(a.facultyId,source.date))throw error('FACULTY_NOT_ACTIVE','Faculty is not active on the session date.',400);
     let calc;try{calc=await calculate({academicYear:year,facts:{academicYear:year,category:'teaching',activityType:source.type,teachingRole:a.teachingRole,role:a.teachingRole,courseCode:link.courseCode,course:link.courseCode,sessionType:source.type,curriculumStage:String(grade??''),hours:hours(a.facultyId),shifts:1,date:source.date,topic:source.topic||'',facultyId:a.facultyId,sessionId:referenceKind==='session'?link.id:source.id,sourceEntityType:'dvm_working_assignment',sourceEntityId:source.id}});}
     catch(_){throw error('DOE_CALCULATION_FAILED','Working DOE could not be calculated. Nothing was saved.');}
     if(calc?.status!=='calculated'||typeof calc.resultDoe!=='number'||!Number.isFinite(calc.resultDoe)||calc.resultDoe<0||!Number.isFinite(ledgerTeachingCredit(calc.resultDoe)))throw error('DOE_CALCULATION_FAILED','Working DOE requires review. Nothing was saved.');
     results.push({...a,doe:ledgerTeachingCredit(calc.resultDoe),policyVersionId:calc.policyVersionId,policyRevision:calc.policyRevision,ruleKey:calc.ruleKey??null});
    }
    delete task.draft;
    Object.assign(task,{source,link:{referenceKind,pawsId:link.id,pawsVersion:link.version,sourceVersion:source.version,...(referenceKind==='course'?{curriculumYear:String(grade)}:{})},confirmedSlots:requiredInstructors,assignments:results,workingDoe:sumTeachingCredits(results.map(a=>a.doe)),status:results.length===requiredInstructors?'done':'todo',reviewReason:null});
}
function createDvmWorking({repository,read,calculate,editions,checkSchedule,calculator=()=>calculate,project,trustedCancellations=()=>[]}){
 if(!repository?.transaction||typeof read!=='function'||typeof calculate!=='function')throw TypeError('DVM working dependencies required');
 const confirmedCancellations=snapshot=>{
   // A live row anywhere in the full feed (including another course/year)
   // contradicts a cancellation; the source adapter must reconcile it first.
   const evidence=trustedCancellations(snapshot);
   if(!Array.isArray(evidence)||!evidence.length)return [];
   const live=new Set(snapshot.rows.map(r=>r.id));
   return evidence.filter(e=>e&&!live.has(e.sourceId));
 };
 const planner=createPlanner({repository,read,apply,sync,checkSchedule,calculator,uuid,clean,trustedCancellations:confirmedCancellations});
 // Only a year-scoped revision digest and timestamps leave this light route;
 // checking freshness does not load SQL plans, faculty, annual DOE or editions.
 const manifests=new WeakMap();
 function sourceKey(snapshot,year){
  let years=manifests.get(snapshot);if(!years){years=new Map();manifests.set(snapshot,years);}
  if(!years.has(year))years.set(year,digest(snapshot.rows.filter(r=>r.academicYear===year).map(r=>[r.id,r.version]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0)));
  return years.get(year);
 }
 async function sourceStatus(uid,year){
  if(!validYear(year))throw error('INVALID_YEAR','Invalid academic year.',400);
  try{const s=await read('poll');return {sourceAvailable:true,sourceKey:sourceKey(s,year),checkedAt:s.checkedAt};}
  catch(e){return {sourceAvailable:false,sourceKey:null,checkedAt:read.status?.().lastCompleteAt??null,
    ...(e?.code==='DVM_SOURCE_THROTTLED'?{retryAfterSeconds:Math.max(1,Math.ceil(e.retryAfterMs/1000))}:{})};}
 }
 async function get(uid,year,force=false){if(!validYear(year))throw error('INVALID_YEAR','Invalid academic year.',400);
  // Saved plans can predate the six-place ledger. Project their live display
  // from the per-person amounts; do not update a plan, receipt or edition.
  const plans=(await repository.list(uid,year)).map(plan=>({...plan,tasks:plan.tasks.map(task=>{
   if(!task.assignments.length)return task;
   const assignments=task.assignments.map(a=>({...a,doe:ledgerTeachingCredit(a.doe)}));
   if(assignments.some(a=>!Number.isFinite(a.doe)))throw error('DOE_CALCULATION_FAILED','Saved Working DOE requires review.');
   return {...task,assignments,workingDoe:sumTeachingCredits(assignments.map(a=>a.doe))};
  })}));
  const versions=editions?await editions.list(uid,year,plans):null;
  let snapshot;
  try{snapshot=await read(force===true);}catch(_){/* Keep the saved queue readable during an upstream outage. */}
  const sourceAvailable=Array.isArray(snapshot?.rows);
  const sourceRows=sourceAvailable?snapshot.rows.filter(row=>row.academicYear===year):[];
  const state={plans,versions,sourceRows,checkedAt:snapshot?.checkedAt??read.status?.().lastCompleteAt??null,sourceKey:sourceAvailable?sourceKey(snapshot,year):null,sourceAvailable};
  if(repository.planning){
   try{
    const resources=await repository.planning(uid,year);
    Object.assign(state,summarize(plans,sourceRows,resources));
   }catch(_){state.planning={unavailable:true,faculty:[],courses:[]};}
  }
  return state;
 }
 async function checkSlot(uid,body){
  const {year,course,sourceId,sourceVersion,facultyIds,reference}=body;
  if(!clean(course,128)||!clean(sourceId,500)||!clean(sourceVersion,128)||
     !Array.isArray(facultyIds)||!facultyIds.length||facultyIds.length>30||
     !facultyIds.every(uuid)||new Set(facultyIds.map(id=>id.toLowerCase())).size!==facultyIds.length||
     (reference!==null&&(!uuid(reference?.id)||!clean(reference.version,128))))
    throw error('INVALID_QUERY','Choose distinct Faculty before checking availability.',400);
  const plans=await repository.list(uid,year);
  const task=plans.find(p=>p.course===course)?.tasks.find(t=>t.source.id===sourceId);
  const {rows}=await read(false);
  const source=rows.find(row=>row.id===sourceId&&row.academicYear===year&&canon(row.course)===course);
  if(!task||!source||task.source.version!==sourceVersion||source.version!==sourceVersion)
    throw error('SOURCE_CHANGED','Refresh the course before checking availability.');
  let sessionId=null;
  if(reference){
   const links=await repository.candidates(uid,year,source);
   const selected=links.find(link=>link.id===reference.id&&link.version===reference.version);
   if(!selected)throw error('LINK_CHANGED','Review the PAWS reference first.');
   if((selected.kind||'session')==='session')sessionId=selected.id;
  }
  const changes=facultyIds.map(facultyId=>({date:source.date,start:source.start,end:source.end,sessionId,assignments:[{facultyId}]}));
  const other=plans.flatMap(p=>p.tasks).filter(t=>t.source.id!==sourceId&&t.assignments.length);
  return {statuses:await checkSchedule(uid,changes,other)};
 }
 // Let a simultaneous retry wait for its own command. Re-enter the normal
 // validation and receipt path so a changed intent cannot inherit the result.
 const assigning=new Map();
 async function command(uid,body){
  if(!['assign','assignBatch'].includes(body?.action)||!clean(body.commandId,128))return execute(uid,body);
  const key=JSON.stringify([uid,body.commandId]);
  const prior=assigning.get(key);
  if(prior){
   await prior;
   return execute(uid,body);
  }
  const pending=execute(uid,body);
  assigning.set(key,pending);
  try{return await pending;}finally{assigning.delete(key);}
 }
 async function execute(uid,body){
  if(validYear(body?.year)&&body.action==='checkSlot'&&checkSchedule)return checkSlot(uid,body);
  if(validYear(body?.year)&&body.action==='identify'&&repository.planning)return planner.identify(uid,body);
  if(validYear(body?.year)&&['import','checkBatch','assignBatch'].includes(body.action)&&repository.planning)
   return planner.execute(uid,body);
  if(validYear(body?.year)&&body?.action==='workload'&&project)
   return project(uid,body.year,await repository.list(uid,body.year));
  if(editions&&validYear(body?.year)&&['publish','switch','impact','version','prepare'].includes(body.action))return editions.command(uid,body);
  if(body?.action==='draft'){
   const {year,course,commandId,expectedRevision,sourceId,sourceVersion,slots,assignments,reference}=body;
   if(!validYear(year)||!clean(course,128)||!uuid(commandId)||!clean(sourceId,500)||!clean(sourceVersion,128)||
      !Number.isSafeInteger(expectedRevision)||typeof slots!=='string'||!/^\d{0,2}$/.test(slots)||
      !Array.isArray(assignments)||assignments.length>50||assignments.some(a=>!a||(a.facultyId!==''&&!uuid(a.facultyId))||
      typeof a.teachingRole!=='string'||a.teachingRole.length>80)||
      reference!==null&&(!uuid(reference?.id)||!clean(reference.version,128)||!['session','course'].includes(reference.kind)||reference.curriculumYear!==undefined&&!/^[1-4]$/.test(reference.curriculumYear)))
    throw error('INVALID_DRAFT','Check draft fields.',400);
   const draft={slots,reference:reference&&{id:reference.id,version:reference.version,kind:reference.kind,...(reference.curriculumYear?{curriculumYear:reference.curriculumYear}:{})},
    assignments:assignments.map(({facultyId,teachingRole})=>({facultyId,teachingRole})),sourceVersion};
   const intent=digest(['draft',year,course,sourceId,expectedRevision,draft]);
   return repository.transaction(async tx=>{
    const old=await tx.receipt(uid,commandId);
    if(old){if(old.intent!==intent)throw error('REPLAY_CONFLICT','Draft command changed.');return old.result;}
    const plan=await tx.load(year,course,uid);
    const task=plan?.tasks.find(t=>t.source.id===sourceId);
    if(!task||task.status==='cancelled'||plan.revision!==expectedRevision||task.source.version!==sourceVersion)throw error('STALE_PLAN','Reload before editing this draft.');
    task.draft=draft;
    plan.revision++;
    await tx.store(plan,uid,commandId,intent,plan,expectedRevision);
    return plan;
   });
  }
  if(!body||!validYear(body.year)||!clean(body.course,128)||!clean(body.commandId,128)||!Number.isSafeInteger(body.expectedRevision)||body.expectedRevision<0||!['post','refresh','assign'].includes(body.action))throw error('INVALID_COMMAND','Invalid working plan command.',400);
  const {year,action,commandId,expectedRevision}=body,course=canon(body.course);
  if(action!=='assign'&&Object.keys(body).some(k=>!['year','course','action','commandId','expectedRevision'].includes(k)))throw error('INVALID_COMMAND','Unexpected command fields.',400);
  let assignments=[],requiredInstructors=null;const referenceKind=body.referenceKind??'session';
  if(action==='assign'){
   if(Object.keys(body).some(k=>!['year','course','action','commandId','expectedRevision','sourceId','sourceVersion','pawsId','pawsVersion','requiredInstructors','assignments','referenceKind','curriculumYear','identityReviewKey'].includes(k))||!['session','course'].includes(referenceKind)||
    (body.identityReviewKey!==undefined&&(typeof body.identityReviewKey!=='string'||!/^[a-f0-9]{64}$/.test(body.identityReviewKey)))||
    (body.curriculumYear!==undefined&&(referenceKind!=='course'||typeof body.curriculumYear!=='string'||!/^[1-4]$/.test(body.curriculumYear)))||
    !clean(body.sourceId,500)||!clean(body.sourceVersion,128)||!uuid(body.pawsId)||!clean(body.pawsVersion,128)||!Number.isInteger(body.requiredInstructors)||body.requiredInstructors<1||body.requiredInstructors>50||!Array.isArray(body.assignments)||body.assignments.length>body.requiredInstructors)throw error('INVALID_ASSIGNMENT','Confirm a source session, reviewed PAWS link, staffing count and assignments.',400);
   requiredInstructors=body.requiredInstructors;
   assignments=body.assignments.map(a=>{if(!uuid(a?.facultyId)||!clean(a?.teachingRole,80)||Object.keys(a).some(k=>!['facultyId','teachingRole'].includes(k)))throw error('INVALID_ASSIGNMENT','Invalid Faculty or teaching role.',400);return {facultyId:a.facultyId.toLowerCase(),teachingRole:a.teachingRole};}).sort((a,b)=>a.facultyId.localeCompare(b.facultyId));
   if(new Set(assignments.map(a=>a.facultyId)).size!==assignments.length)throw error('INVALID_ASSIGNMENT','Duplicate Faculty.',400);
  }
  const intent=digest({action,year,course,expectedRevision,...(action==='assign'?{sourceId:body.sourceId,sourceVersion:body.sourceVersion,pawsId:body.pawsId.toLowerCase(),pawsVersion:body.pawsVersion,referenceKind,curriculumYear:body.curriculumYear,requiredInstructors,assignments,...(body.identityReviewKey?{identityReviewKey:body.identityReviewKey}:{})}:{})});
  // First resolve an exact committed receipt. After source I/O, check again under the same serialization lock before proceeding.
  const replay=receipt=>{if(receipt.intent!==intent)throw error('REPLAY_CONFLICT','Command replay has a different intent.');return receipt.result;};
  const prior=await repository.transaction(tx=>tx.receipt(uid,commandId));
  if(prior)return replay(prior);
  const snapshot=await read(action==='assign'?'assign':true);
  if(!Array.isArray(snapshot?.rows)||!clean(snapshot.checkedAt,128))throw error('SOURCE_UNAVAILABLE','A complete source snapshot is required.',503);
  const rows=snapshot.rows.filter(row=>row.academicYear===year&&canon(row.course)===course);
  if(rows.length>1000||new Set(rows.map(r=>r.id)).size!==rows.length)throw error('SOURCE_UNAVAILABLE','Source plan is ambiguous or too large.',503);
  return repository.transaction(async tx=>{
   const receipt=await tx.receipt(uid,commandId);if(receipt)return replay(receipt);
   const saved=await tx.load(year,course,uid);
   if((saved?.revision??0)!==expectedRevision)throw error('STALE_PLAN','Working plan changed. Refresh and retry.');
   if(action==='post'&&saved)throw error('ALREADY_POSTED','This course is already posted. Refresh the plan.');
   if(action!=='post'&&!saved)throw error('PLAN_REQUIRED','Post this course before assigning.');
   if(action==='post'&&!rows.length)throw error('SOURCE_REQUIRED','No matching source sessions.');
   const plan=saved?structuredClone(saved):{year,course,revision:0,tasks:[]};
   const current=new Map(rows.map(r=>[r.id,r]));
   if(action==='post'||action==='refresh'){
    sync(plan,rows,confirmedCancellations(snapshot));
   }else{
    const task=plan.tasks.find(t=>t.source.id===body.sourceId),source=current.get(body.sourceId);
    if(!task||task.status==='cancelled'||!source||source.version!==body.sourceVersion||task.source.version!==body.sourceVersion)throw error('SOURCE_CHANGED','Source changed or missing. Refresh and review first.');
    if(task.verifiedNames?.length||body.identityReviewKey){
     const directory=prepareDirectory((await repository.planning(uid,year,{currentOnly:true})).faculty);
     const identity=currentIdentityReview(task,source,directory);
     if((identity.key??null)!==(body.identityReviewKey??null))throw error('REVIEW_REQUIRED','Reviewed Faculty evidence changed. Reopen the session and check the individual assignments.');
     if(identity.key)task.identityReviewAck=currentIdentityReview({...task,confirmedSlots:requiredInstructors,identityReviewAck:null},source,directory).key;
    }
    await apply({tx,uid,plan,task,source,reference:{kind:referenceKind,id:body.pawsId,version:body.pawsVersion,curriculumYear:body.curriculumYear},requiredInstructors,assignments,calculate});
   }
   plan.revision++;plan.checkedAt=snapshot.checkedAt;
   await tx.store(plan,uid,commandId,intent,plan,expectedRevision);
   return plan;
  });
 }
 async function candidates(uid,year,sourceId){
  if(!validYear(year)||!clean(sourceId,500))throw error('INVALID_QUERY','Invalid source session.',400);
  const snapshot=await read(false),source=snapshot.rows.find(r=>r.academicYear===year&&r.id===sourceId);
  if(!source)throw error('SOURCE_CHANGED','Source session is no longer present.');
  return {source,links:await repository.candidates(uid,year,source)};
 }
 return {get,command,candidates,sourceStatus};
}
module.exports={createDvmWorking};
