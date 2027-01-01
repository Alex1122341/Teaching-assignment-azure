'use strict';

const {ledgerTeachingCredit, sumTeachingCredits}=require('../doe/doe-calculation-service');
const {canon, courseKey, digest, workingHours}=require('./dvm-working-planner');
const {projectionSignature}=require('./dvm-working-editions');

const lower=id=>String(id||'').toLowerCase();
const byPerson=(a,b)=>a.facultyId.localeCompare(b.facultyId);
const fail=(code,message,status=409)=>{throw Object.assign(Error(message),{code,status});};
const validTime=value=>/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
const exact=(object,allowed)=>object&&typeof object==='object'&&!Array.isArray(object)&&
  Object.keys(object).every(k=>allowed.includes(k));

// Draft requests contain only choices. Source schedule, eligibility, hours,
// availability, baseline credit and annual policy are always server inputs.
function draftFields(body,{clean,uuid}){
  const {course,expectedRevision,sourceId,sourceVersion,slots,assignments,reference}=body;
  if(!clean(course,128)||!clean(sourceId,500)||!clean(sourceVersion,128)||
    !Number.isSafeInteger(expectedRevision)||expectedRevision<0||typeof slots!=='string'||!/^\d{0,2}$/.test(slots)||
    !Array.isArray(assignments)||assignments.length>50||assignments.some(a=>
      !exact(a,['facultyId','teachingRole'])||(a.facultyId!==''&&!uuid(a.facultyId))||
      typeof a.teachingRole!=='string'||a.teachingRole.length>80||/[\x00-\x1f]/.test(a.teachingRole))||
    reference!==null&&(!exact(reference,['id','version','kind','curriculumYear'])||!uuid(reference.id)||
      !clean(reference.version,128)||!['session','course'].includes(reference.kind)||
      reference.curriculumYear!==undefined&&(reference.kind!=='course'||!/^[1-4]$/.test(reference.curriculumYear))))
    fail('INVALID_DRAFT','Check draft fields.',400);
  const ids=assignments.map(a=>lower(a.facultyId)).filter(Boolean);
  if(new Set(ids).size!==ids.length)fail('INVALID_DRAFT','Choose each Faculty member only once.',400);
  return {slots,reference:reference&&{id:reference.id,version:reference.version,kind:reference.kind,
    ...(reference.curriculumYear?{curriculumYear:reference.curriculumYear}:{})},
    assignments:assignments.map(({facultyId,teachingRole})=>({facultyId,teachingRole})),sourceVersion};
}

async function resolveLink({tx,uid,plan,task,source,reference}){
  if(source.type==='Type not provided'||!source.timeValid||!validTime(source.start)||!validTime(source.end)||source.end<=source.start)
    fail('SOURCE_TIME_REQUIRED','Valid source time is required.');
  if(!reference)fail('REFERENCE_REQUIRED','Choose the matching PAWS session or course.');
  const {year}=plan,course=reference.kind==='course';
  const link=course?await tx.courseLink(reference.id,year,uid):await tx.link(reference.id);
  if(!link||lower(link.id)!==lower(reference.id)||link.batchAssignmentReadOnly===true||link.version!==reference.version||
    courseKey(link.courseCode)!==courseKey(source.course))
    fail('LINK_CHANGED','The reviewed PAWS reference changed or does not match. Review again.');
  if(!course&&(link.academicYear!==year||link.date!==source.date||link.startTime?.slice(0,5)!==source.start||
    link.endTime?.slice(0,5)!==source.end||canon(link.sessionType)!==canon(source.type)))
    fail('LINK_CHANGED','The reviewed Original PAWS session changed or does not match. Review again.');
  if(!course&&plan.tasks.some(t=>t!==task&&(t.link?.referenceKind??'session')==='session'&&lower(t.link?.pawsId)===lower(link.id)))
    fail('LINK_IN_USE','That Original PAWS reference belongs to another source row; review distinct groups.');
  const grade=link.curriculumYear??reference.curriculumYear;
  if(course&&(!/^[1-4]$/.test(String(grade))||reference.curriculumYear&&String(grade)!==String(reference.curriculumYear)))
    fail('COURSE_YEAR_REQUIRED','Confirm the curriculum year of this new session.');
  // For an active course projection, a matching signature plus its unchanged
  // edit token proves which generated PAWS row belongs to this source.
  let session=course?null:link;
  if(course&&tx.projections){
    const state=await tx.projections(uid,year);
    if(state?.created?.length){
      const signature=projectionSignature(year,source,link,grade);
      const matches=state.created.filter(entry=>entry.signature===signature);
      if(matches.length>1)fail('LINK_CHANGED','Review the active calendar references.');
      if(matches.length){
        const id=matches[0].id;
        session=await tx.link(id);
        if(!session||lower(session.id)!==lower(id)||session.batchAssignmentReadOnly||
          !session.version||state.tokens?.[id]!==session.version)
          fail('LINK_CHANGED','Review the changed calendar projection.');
      }
    }
  }
  return {link,grade,session,sessionId:session?lower(session.id):null};
}

// One calculation path for individual preview, explicit Save and existing batches.
// Only an exact, retained PAWS assignment can supply a recorded-hours override.
async function calculatePerson({plan,source,reference,calculate},resolved,person){
  const {link,grade,hours,recorded}=resolved;
  const {facultyId,teachingRole}=person,year=plan.year;
  if(!teachingRole.trim())fail('ROLE_REQUIRED','Choose a teaching role.',400);
  const value=hours(facultyId);
  if(!Number.isFinite(value)||value<0)fail('HOURS_REQUIRED','Review the credited hours.');
  let calc;
  try{
    calc=await calculate({academicYear:year,facts:{
      academicYear:year,category:'teaching',activityType:source.type,teachingRole,role:teachingRole,
      courseCode:link.courseCode,course:link.courseCode,sessionType:source.type,curriculumStage:String(grade??''),
      hours:value,shifts:1,date:source.date,topic:source.topic||'',facultyId,
      sessionId:reference.kind==='session'?link.id:source.id,sourceEntityType:'dvm_working_assignment',sourceEntityId:source.id
    }});
  }catch(_){fail('DOE_CALCULATION_FAILED','Working DOE could not be calculated. Nothing was saved.');}
  const doe=ledgerTeachingCredit(calc?.resultDoe);
  if(calc?.status!=='calculated'||!Number.isFinite(doe)||calc.resultDoe<0)
    fail('DOE_CALCULATION_FAILED','Working DOE requires review. Nothing was saved.');
  return {facultyId,teachingRole,doe,hours:value,basis:recorded.has(facultyId)?'recorded':'timetable',
    policyVersionId:calc.policyVersionId,policyRevision:calc.policyRevision,ruleKey:calc.ruleKey??null};
}

async function evaluate(input,partial=false){
  const {tx,source,assignments,requiredInstructors,eligible}=input;
  let resolved,issue;
  try{
    resolved=await resolveLink(input);
    const existing=JSON.parse(resolved.session?.assignmentsJson||'[]');
    const recorded=existing.filter(a=>a.creditedHours!=null);
    if(recorded.some(a=>!['string','number'].includes(typeof a.creditedHours)||!String(a.creditedHours).trim()||
      !Number.isFinite(Number(a.creditedHours))||Number(a.creditedHours)<0))
      fail('HOURS_REQUIRED','Review the existing credited hours.');
    resolved.recorded=new Set(recorded.map(a=>lower(a.facultyId)));
    resolved.hours=workingHours(resolved.session||resolved.link,source.start,source.end,assignments,assignments.length===requiredInstructors);
  }catch(e){
    if(!partial||!e.status)throw e;
    issue=e.code;
  }
  const people=[];
  for(const a of assignments){
    try{
      if(!a.facultyId)fail('FACULTY_REQUIRED','Choose Faculty.',400);
      if(!await (eligible||tx.faculty)(a.facultyId,source.date))fail('FACULTY_NOT_ACTIVE','Faculty is not active on the session date.',400);
      if(issue)people.push({...a,doe:null,issue});
      else people.push(await calculatePerson(input,resolved,a));
    }catch(e){
      if(!partial||!e.status)throw e;
      people.push({...a,doe:null,issue:e.code});
    }
  }
  return {resolved,people,issue};
}

function assignEvaluated({task,source,reference,requiredInstructors},{resolved,people}){
  const {link,grade}=resolved;
  const assignments=people.map(({facultyId,teachingRole,doe,policyVersionId,policyRevision,ruleKey})=>
    ({facultyId,teachingRole,doe,policyVersionId,policyRevision,ruleKey}));
  delete task.draft;
  Object.assign(task,{source,link:{referenceKind:reference.kind,pawsId:link.id,pawsVersion:link.version,sourceVersion:source.version,
    ...(reference.kind==='course'?{curriculumYear:String(grade)}:{})},confirmedSlots:requiredInstructors,assignments,
    workingDoe:sumTeachingCredits(assignments.map(a=>a.doe)),status:assignments.length===requiredInstructors?'done':'todo',reviewReason:null});
}

async function apply(input){
  assignEvaluated(input,await evaluate(input));
}

// The comparison replaces one session, never adds Working and calendar credit
// together. No recorded ledger line is different from a known credit of zero.
async function compare(input,priced){
  const {tx,plan,task,source,reference}=input;
  const {resolved,people,issue}=priced;
  const working=task.assignments.length>0;
  const sessionId=resolved?.sessionId??null;
  let previous=task.assignments;
  if(!working&&sessionId){
    const assigned=JSON.parse(resolved.session.assignmentsJson||'[]');
    if(assigned.length){
      const stored=new Map((await tx.credits?.(sessionId,plan.year)||[]).map(r=>[lower(r.facultyId),r.doe]));
      previous=assigned.map(a=>({facultyId:a.facultyId,doe:stored.get(lower(a.facultyId))??null}));
    }
  }
  const credits=new Map(previous.map(a=>[lower(a.facultyId),Number.isFinite(a.doe)?ledgerTeachingCredit(a.doe):null]));
  const remaining=new Set(credits.keys());
  for(const p of people){
    p.previous=credits.has(p.facultyId)?credits.get(p.facultyId):0;
    p.delta=p.doe==null||p.previous==null?null:sumTeachingCredits([p.doe,-p.previous]);
    remaining.delete(p.facultyId);
  }
  const removed=[...remaining].sort().map(facultyId=>{
    const previous=credits.get(facultyId);
    return {facultyId,previous,delta:previous==null?null:sumTeachingCredits([-previous])};
  });
  const total=!issue&&(working||people.length)&&people.every(p=>p.doe!=null)?sumTeachingCredits(people.map(p=>p.doe)):null;
  const delta=total!=null&&[...credits.values()].every(n=>n!=null)?
    sumTeachingCredits([total,...[...credits.values()].map(n=>-n)]):null;
  return {sourceId:source.id,baseline:working?'working':'calendar',total,delta,removed,people,issue:issue||null,
    sessionId,reference:reference&&[reference.kind,lower(reference.id),reference.version,resolved?.grade]};
}

// One month's bulk query covers many separate proposals. Other drafts are not
// committed work; the schedule engine excludes only the row being replaced.
async function checkPeople(uid,entries,plans,checkSchedule){
  const working=plans.flatMap(p=>p.tasks).filter(t=>t.assignments.length);
  const changes=[],targets=[];
  for(const {input,result} of entries){
    if(!result)continue;
    const {source}=input;
    for(const p of result.people){
      p.availability='unknown';p.reasons=['unknown'];
      if(!p.facultyId||p.issue==='FACULTY_NOT_ACTIVE')continue;
      changes.push({sourceId:source.id,sessionId:result.sessionId,date:source.date,
        start:source.start,end:source.end,assignments:[{facultyId:p.facultyId}]});
      targets.push(p);
    }
  }
  const checks=changes.length&&checkSchedule?await checkSchedule(uid,changes,working,[],{individual:true}):[];
  targets.forEach((p,i)=>{
    const result=checks[i];
    p.availability=result?.status||result||'unknown';
    p.reasons=result?.reasons||(p.availability==='clear'?[]:[p.availability]);
  });
}

function view({input,result}){
  const {plan,source,requiredInstructors}=input;
  const {people,sessionId,reference,...row}=result;
  const ready=reference&&!row.issue&&row.total!=null&&requiredInstructors>=1&&requiredInstructors<=50&&people.length<=requiredInstructors&&
    people.every(p=>!p.issue&&p.availability==='clear');
  const key=ready?digest([plan.year,plan.course,source.id,source.version,reference,sessionId,
    requiredInstructors,row,[...people].sort(byPerson)]):null;
  return {...row,key,people:people.map(({policyVersionId,policyRevision,ruleKey,...person})=>person)};
}

function createDraftReview({repository,read,calculator,checkSchedule,clean,uuid}){
  async function preview(uid,body){
    const {year,items}=body;
    if(!exact(body,['year','action','items'])||!Array.isArray(items)||!items.length||items.length>25||
      items.some(i=>!exact(i,['course','expectedRevision','sourceId','sourceVersion','slots','reference','assignments']))||
      new Set(items.map(i=>i.sourceId)).size!==items.length)
      fail('INVALID_DRAFT','Choose up to 25 separate sessions.',400);
    const drafts=items.map(i=>draftFields(i,{clean,uuid}));
    const plans=await repository.list(uid,year);
    const snapshot=await read(false);
    if(!Array.isArray(snapshot?.rows)||!clean(snapshot.checkedAt,128))
      fail('SOURCE_UNAVAILABLE','A complete source snapshot is required.',503);
    const sources=new Map();
    for(const source of snapshot.rows){
      if(source.academicYear===year)sources.set(source.id,sources.has(source.id)?null:source);
    }
    const calculate=calculator();
    return repository.transaction(async tx=>{
      // Only a preview shares a bounded page of date eligibility evidence.
      // Save re-reads each ID under the normal transaction lock.
      const ids=[...new Set(drafts.flatMap(d=>d.assignments.map(a=>lower(a.facultyId))).filter(Boolean))];
      const eligible=ids.length&&tx.previewEligibility?await tx.previewEligibility(ids):null;
      const entries=[];
      for(const [index,item] of items.entries()){
        const {course,expectedRevision,sourceId,sourceVersion}=item;
        const plan=plans.find(p=>p.course===course);
        const task=plan?.tasks.find(t=>t.source.id===sourceId);
        const source=sources.get(sourceId);
        if(!task||task.status==='cancelled'||plan.revision!==expectedRevision||
          !source||canon(source.course)!==course||source.version!==sourceVersion||task.source.version!==sourceVersion){
          entries.push({unavailable:{sourceId,issue:'STALE_PLAN',key:null,people:[],total:null,delta:null}});
          continue;
        }
        const {reference,slots,assignments}=drafts[index];
        const input={tx,uid,plan,task,source,reference,requiredInstructors:Number(slots),calculate,eligible,
          assignments:assignments.map(a=>({facultyId:lower(a.facultyId),teachingRole:a.teachingRole.trim()}))};
        const priced=await evaluate(input,true);
        entries.push({input,result:await compare(input,priced)});
      }
      await checkPeople(uid,entries,plans,checkSchedule);
      return {rows:entries.map(entry=>entry.unavailable||view(entry))};
    });
  }
  async function confirm(input,previewKey){
    const priced=await evaluate(input);
    if(checkSchedule||previewKey){
      const entry={input,result:await compare(input,priced)};
      const plans=await repository.list(input.uid,input.plan.year);
      await checkPeople(input.uid,[entry],plans,checkSchedule);
      const {key}=view(entry);
      if(!key)fail('REVIEW_REQUIRED','Resolve conflicts or incomplete availability before confirming. Your draft is kept.');
      if(previewKey&&previewKey!==key)fail('PREVIEW_CHANGED','The staffing, schedule or DOE changed. Review the updated preview and save again.');
    }
    assignEvaluated(input,priced);
  }
  return {preview,confirm};
}

module.exports={apply,draftFields,createDraftReview};
