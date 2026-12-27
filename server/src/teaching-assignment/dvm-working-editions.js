'use strict';
const {validateSessionAssignmentReplacement}=require('../data/data-api');
const {createHash}=require('node:crypto');
const fail=message=>{throw Object.assign(Error(message),{code:'CALENDAR_REVIEW',status:409});};
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const course=v=>String(v).trim().toUpperCase().replace(/\s+/g,' ');
const people=rows=>rows.map(({facultyId,teachingRole})=>({
 facultyId:facultyId.toLowerCase(),...(teachingRole==null?{}:{teachingRole})
})).sort((a,b)=>a.facultyId.localeCompare(b.facultyId));
const geometry=r=>hash([r.academicYear,r.date,r.startTime,r.endTime,r.sessionType,r.courseCode,r.topic,r.room,r.curriculumYear]);
const versionKey=plans=>hash(plans.map(p=>[p.course,p.revision]));
function snapshot(plans,rows,year){
 const sessions=new Map(),sources=new Set();
 for(const plan of plans){
  const current=rows.filter(r=>r.academicYear===year&&course(r.course)===plan.course);
  if(!current.length||current.length!==plan.tasks.length)fail('Refresh the course before publishing.');
  for(const task of plan.tasks){
   const {link,source,assignments}=task;
   if(task.draft||task.status!=='done'||!assignments.length||assignments.length!==task.confirmedSlots||
      link?.referenceKind!=='session'||link.sourceVersion!==source.version||
      !current.some(r=>r.id===source.id&&r.version===source.version))
    fail('Finish all tasks and confirm each current PAWS session link.');
   const id=link.pawsId.toLowerCase();
   if(validateSessionAssignmentReplacement(id,{assignments:people(assignments)}))fail('Review linked Faculty assignments.');
   if(sessions.has(id)||sources.has(source.id))fail('Review duplicate session links.');
   sources.add(source.id);
   sessions.set(id,{id,token:link.pawsVersion,assignments:people(assignments),sourceId:source.id,revision:source.version});
  }
 }
 if(!sessions.size)fail('Post a course first.');
 return [...sessions.values()].sort((a,b)=>a.id.localeCompare(b.id));
}

function createEditions({db,sessions,repository,fresh,recalculate,gates}){
 const call=(uid,year,action,params={})=>db.query(
  'EXEC paws_api.DvmEditionCommand @FirebaseUid=@uid,@Year=@year,@Action=@action'+
  Object.keys(params).map(k=>',@'+k+'=@'+k).join(''),{uid,year,action,...params});
 const list=async(uid,year,plans)=>{
  const events=await call(uid,year,'list');
  return {seq:events[0]?.seq||0,active:events[0]?.edition||0,key:versionKey(plans),
   versions:events.filter(e=>e.action==='publish').map(e=>({id:e.seq,at:e.recorded}))};
 };
 async function command(uid,body){
  const {year,action,seq,edition,key,commandId}=body;
  if(!gates.taPublish||!['publish','switch'].includes(action)||
   (action==='switch'&&(!gates.sessionBatchEdit||!gates.sessionEdit||!gates.doeRecalculate))||
   !/^\d{4}-\d{2}$/.test(year)||typeof year!=='string'||!Number.isSafeInteger(seq)||seq<0||
   !Number.isSafeInteger(edition)||edition<0||typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key)||
   typeof commandId!=='string'||!/^([a-f0-9]{8}-)([a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(commandId)||
   Object.keys(body).length!==6)fail('Check release permissions and reload the current version.');
  const Intent=hash([year,action,seq,edition,key]);
  const replay=async()=>{
   const [saved]=await call(uid,year,'receipt',{CommandId:commandId});
   if(saved&&saved.intent!==Intent)fail('Command already used for another change.');
   return saved;
  };
  const prior=await db.transaction(replay);
  if(prior)return prior;
  const source=action==='publish'?await fresh():null;
  return db.transaction(async()=>{
   const [head]=await call(uid,year,'lock',{Edition:edition});
   const saved=await replay();if(saved)return saved;
   if(head.seq!==seq)fail('Calendar changed in another window. Reload.');
   const state=JSON.parse(head.previousState||'{"active":0,"original":[],"tokens":{}}');
   const load=async id=>{
    const [row]=await sessions.list({sessionId:id,includeAssignmentTargets:true,includeBatchEditToken:true});
    if(!row||row.academicYear!==year||row.batchAssignmentReadOnly!==false)fail('Session requires manual review.');
    return row;
   };
   let Snapshot=null;
   if(action==='publish'){
    const plans=await repository.list(uid,year);
    if(versionKey(plans)!==key||edition!==state.active)fail('Plan changed. Reload before publishing.');
    const targets=snapshot(plans,source.rows,year);
    for(const target of targets){
     const row=await load(target.id);
     target.geometry=geometry(row);
     if(row.batchEditToken!==target.token)fail('Review the changed PAWS reference.');
    }
    Snapshot=JSON.stringify(targets);
    state.published=seq+1;
   }else{
    if(edition===state.active||edition&&!head.snapshotJson)fail('Select another published version.');
    const checkSwaps=async()=>{
     const [result]=await call(uid,year,'swaps');
     if(Number(result.pending)!==0)fail('Resolve pending Swap Requests for this academic year before switching.');
    };
    await checkSwaps();
    const targets=JSON.parse(head.snapshotJson||'[]');
    const intended=new Map(targets.map(t=>[t.id,t]));
    const originals=new Map(state.original.map(t=>[t.id,t]));
    for(const id of [...new Set([...originals.keys(),...intended.keys()])].sort()){
     const row=await load(id),target=intended.get(id);
     if((target&&geometry(row)!==target.geometry)||row.batchEditToken!==(state.tokens[id]??target.token))fail('Calendar changed. Review assignments and swaps first.');
     if(!originals.has(id))originals.set(id,{id,assignments:people(JSON.parse(row.assignmentsJson))});
     const assignments=(target||originals.get(id)).assignments;
     if(validateSessionAssignmentReplacement(id,{assignments}))fail('Original PAWS assignments require review.');
     for(const a of assignments){
      const active=await db.query('SELECT FacultyId FROM paws.Faculty WITH(HOLDLOCK) WHERE FacultyId=@id AND Active=1 AND (ActivationDate IS NULL OR ActivationDate<=@date)',{id:a.facultyId,date:row.date});
      if(!active.length)fail('Faculty eligibility changed.');
     }
     if(hash(people(JSON.parse(row.assignmentsJson)))!==hash(assignments)){
      await sessions.replaceAssignments({sessionId:id,assignments,actorFirebaseUid:uid});
     }
     const result=await recalculate({sessionId:id,actor:{uid},trigger:'session_change'});
     const empty=!assignments.length&&result.assignmentCount===0&&result.issueCodes?.[0]==='NO_RESOLVED_FACULTY_ASSIGNMENTS';
     if(!empty&&(result.status!=='calculated'||result.calculatedCount!==assignments.length))fail('DOE needs review. Calendar was not switched.');
     const after=await load(id);
     if(hash(people(JSON.parse(after.assignmentsJson)))!==hash(assignments))fail('Assignment verification failed.');
     state.tokens[id]=after.batchEditToken;
    }
    await checkSwaps();
    state.original=[...originals.values()];
    state.active=edition;
    delete state.published;
   }
   await call(uid,year,action,{Edition:edition,Seq:seq,CommandId:commandId,Intent,State:JSON.stringify(state),Snapshot});
   return {seq:seq+1,active:state.active};
  });
 }
 return {list,command};
}
module.exports={createEditions,snapshot};
