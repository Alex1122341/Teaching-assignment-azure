'use strict';
const {createHash}=require('node:crypto');
const error=(code,message,status=409)=>Object.assign(Error(message),{code,status});
const validYear=y=>typeof y==='string'&&/^\d{4}-\d{2}$/.test(y)&&Number(y.slice(-2))===(Number(y.slice(0,4))+1)%100;
const clean=(v,max)=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=max&&!/[\x00-\x1f]/.test(v);
const canon=v=>String(v||'').trim().replace(/\s+/g,' ').toUpperCase();
const courseKey=v=>canon(v).replace(/^VTMD\s+(?=\d)/,'');
const uuid=v=>typeof v==='string'&&/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(v);
const time=v=>typeof v==='string'?v.slice(0,5):'';
const minutes=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v)?Number(v.slice(0,2))*60+Number(v.slice(3)):NaN;
const fingerprint=s=>JSON.stringify([s.academicYear,s.date,s.start,s.end,courseKey(s.course),canon(s.type),s.group,s.room,s.topic,s.requiredInstructors??null]);
const pending=source=>({source,status:source.timeValid&&source.type!=='Type not provided'?'todo':'source_review',assignments:[],workingDoe:0,confirmedSlots:null,link:null,reviewReason:source.timeValid&&source.type!=='Type not provided'?null:'Source metadata needs review.'});
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
function createDvmWorking({repository,read,calculate,editions}){
 if(!repository?.transaction||typeof read!=='function'||typeof calculate!=='function')throw TypeError('DVM working dependencies required');
 async function get(uid,year,force=false){if(!validYear(year))throw error('INVALID_YEAR','Invalid academic year.',400);
  const plans=await repository.list(uid,year);
  const versions=editions?await editions.list(uid,year,plans):null;
  try{const snapshot=await read(force===true);return {plans,versions,sourceRows:snapshot.rows.filter(row=>row.academicYear===year),checkedAt:snapshot.checkedAt,sourceAvailable:true};}
  catch(_){return {plans,versions,sourceRows:[],checkedAt:null,sourceAvailable:false};}
 }
 async function command(uid,body){
  if(editions&&validYear(body?.year)&&['publish','switch'].includes(body.action))return editions.command(uid,body);
  if(body?.action==='draft'){
   const {year,course,commandId,expectedRevision,sourceId,sourceVersion,slots,assignments,reference}=body;
   if(!validYear(year)||!clean(course,128)||!uuid(commandId)||!clean(sourceId,500)||!clean(sourceVersion,128)||
      !Number.isSafeInteger(expectedRevision)||typeof slots!=='string'||!/^\d{0,2}$/.test(slots)||
      !Array.isArray(assignments)||assignments.length>50||assignments.some(a=>!a||(a.facultyId!==''&&!uuid(a.facultyId))||
      typeof a.teachingRole!=='string'||a.teachingRole.length>80)||
      reference!==null&&(!uuid(reference?.id)||!clean(reference.version,128)||!['session','course'].includes(reference.kind)))
    throw error('INVALID_DRAFT','Check draft fields.',400);
   const draft={slots,reference:reference&&{id:reference.id,version:reference.version,kind:reference.kind},
    assignments:assignments.map(({facultyId,teachingRole})=>({facultyId,teachingRole})),sourceVersion};
   const intent=digest(['draft',year,course,sourceId,expectedRevision,draft]);
   return repository.transaction(async tx=>{
    const old=await tx.receipt(uid,commandId);
    if(old){if(old.intent!==intent)throw error('REPLAY_CONFLICT','Draft command changed.');return old.result;}
    const plan=await tx.load(year,course,uid);
    const task=plan?.tasks.find(t=>t.source.id===sourceId);
    if(!task||plan.revision!==expectedRevision||task.source.version!==sourceVersion)throw error('STALE_PLAN','Reload before editing this draft.');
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
   if(Object.keys(body).some(k=>!['year','course','action','commandId','expectedRevision','sourceId','sourceVersion','pawsId','pawsVersion','requiredInstructors','assignments','referenceKind'].includes(k))||!['session','course'].includes(referenceKind)||
    !clean(body.sourceId,500)||!clean(body.sourceVersion,128)||!uuid(body.pawsId)||!clean(body.pawsVersion,128)||!Number.isInteger(body.requiredInstructors)||body.requiredInstructors<1||body.requiredInstructors>50||!Array.isArray(body.assignments)||body.assignments.length>body.requiredInstructors)throw error('INVALID_ASSIGNMENT','Confirm a source session, reviewed PAWS link, staffing count and assignments.',400);
   requiredInstructors=body.requiredInstructors;
   assignments=body.assignments.map(a=>{if(!uuid(a?.facultyId)||!clean(a?.teachingRole,80)||Object.keys(a).some(k=>!['facultyId','teachingRole'].includes(k)))throw error('INVALID_ASSIGNMENT','Invalid Faculty or teaching role.',400);return {facultyId:a.facultyId.toLowerCase(),teachingRole:a.teachingRole};}).sort((a,b)=>a.facultyId.localeCompare(b.facultyId));
   if(new Set(assignments.map(a=>a.facultyId)).size!==assignments.length)throw error('INVALID_ASSIGNMENT','Duplicate Faculty.',400);
  }
  const intent=digest({action,year,course,expectedRevision,...(action==='assign'?{sourceId:body.sourceId,sourceVersion:body.sourceVersion,pawsId:body.pawsId.toLowerCase(),pawsVersion:body.pawsVersion,referenceKind,requiredInstructors,assignments}:{})});
  // First resolve an exact committed receipt. After source I/O, check again under the same serialization lock before proceeding.
  const replay=receipt=>{if(receipt.intent!==intent)throw error('REPLAY_CONFLICT','Command replay has a different intent.');return receipt.result;};
  const prior=await repository.transaction(tx=>tx.receipt(uid,commandId));
  if(prior)return replay(prior);
  const snapshot=await read(true);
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
    for(const task of plan.tasks){
     const next=current.get(task.source.id);current.delete(task.source.id);
     if(!next){task.status='source_review';task.reviewReason='Source row missing; cancellation not confirmed.';continue;}
     if(fingerprint(task.source)!==fingerprint(next)){task.status='source_review';task.reviewReason='Source details changed; review and reassign.';}
     else if(task.status==='source_review'&&task.reviewReason?.startsWith('Source row missing')){task.status='source_review';task.reviewReason='Source row returned; review before reassigning.';}
     task.source=next;
    }
    for(const next of current.values())plan.tasks.push(pending(next));
   }else{
    const task=plan.tasks.find(t=>t.source.id===body.sourceId),source=current.get(body.sourceId);
    if(!task||!source||source.version!==body.sourceVersion||task.source.version!==body.sourceVersion)throw error('SOURCE_CHANGED','Source changed or missing. Refresh and review first.');
    if(!source.timeValid||!Number.isFinite(minutes(source.end)-minutes(source.start))||minutes(source.end)<=minutes(source.start))throw error('SOURCE_TIME_REQUIRED','Valid source time is required.');
    const link=referenceKind==='course'?await tx.courseLink(body.pawsId,year,uid):await tx.link(body.pawsId);
    if(!link||link.version!==body.pawsVersion||courseKey(link.courseCode)!==courseKey(source.course))throw error('LINK_CHANGED','The reviewed PAWS reference changed or does not match. Review again.');
    if(referenceKind==='session'&&(link.academicYear!==year||link.date!==source.date||time(link.startTime)!==source.start||time(link.endTime)!==source.end||canon(link.sessionType)!==canon(source.type)))throw error('LINK_CHANGED','The reviewed Original PAWS session changed or does not match. Review again.');
    // A PAWS row is a reference only. Never let two distinct lab groups claim one Original PAWS link in the same plan.
    if(referenceKind==='session'&&plan.tasks.some(t=>t!==task&&(t.link?.referenceKind??'session')==='session'&&t.link?.pawsId===link.id))throw error('LINK_IN_USE','That Original PAWS reference belongs to another source row; review distinct groups.');
    const results=[];
    for(const a of assignments){
     if(!await tx.faculty(a.facultyId,source.date))throw error('FACULTY_NOT_ACTIVE','Faculty is not active on the session date.',400);
     let calc;try{calc=await calculate({academicYear:year,facts:{academicYear:year,category:'teaching',activityType:source.type,teachingRole:a.teachingRole,role:a.teachingRole,courseCode:link.courseCode,course:link.courseCode,sessionType:source.type,curriculumStage:String(link.curriculumYear??''),hours:(minutes(source.end)-minutes(source.start))/60,shifts:1,date:source.date,topic:source.topic||'',facultyId:a.facultyId,sessionId:referenceKind==='session'?link.id:source.id,sourceEntityType:'dvm_working_assignment',sourceEntityId:source.id}});}
     catch(_){throw error('DOE_CALCULATION_FAILED','Working DOE could not be calculated. Nothing was saved.');}
     if(calc?.status!=='calculated'||typeof calc.resultDoe!=='number'||!Number.isFinite(calc.resultDoe)||calc.resultDoe<0)throw error('DOE_CALCULATION_FAILED','Working DOE requires review. Nothing was saved.');
     results.push({...a,doe:calc.resultDoe,policyVersionId:calc.policyVersionId,policyRevision:calc.policyRevision,ruleKey:calc.ruleKey??null});
    }
    delete task.draft;
    Object.assign(task,{source,link:{referenceKind,pawsId:link.id,pawsVersion:link.version,sourceVersion:source.version},confirmedSlots:requiredInstructors,assignments:results,workingDoe:Number(results.reduce((sum,a)=>sum+a.doe,0).toFixed(8)),status:results.length===requiredInstructors?'done':'todo',reviewReason:null});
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
 return {get,command,candidates};
}
module.exports={createDvmWorking};
