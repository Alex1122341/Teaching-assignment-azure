'use strict';
const {sumTeachingCredits}=require('../doe/doe-calculation-service');

const { createHash } = require('node:crypto');
const names = require('../domain/person-name');
const { sessionHours } = require('../doe/doe-session-service');
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const canon = value => String(value || '').normalize('NFC').trim().replace(/\s+/g, ' ').toUpperCase();
const courseKey = value => canon(value).replace(/^VTMD\s+(?=\d)/, '');
const slotKey = row => JSON.stringify([courseKey(row.course || row.courseCode), row.date,
  (row.start ?? row.startTime)?.slice(0,5), (row.end ?? row.endTime)?.slice(0,5), canon(row.type || row.sessionType)]);
const groupBy = (rows, key) => {
  const result = new Map();
  for (const row of rows) {
    const id = key(row);
    if (!result.has(id)) result.set(id, []);
    result.get(id).push(row);
  }
  return result;
};
const identifier = id => String(id).toLowerCase();
const folded = value => canon(value).replace(/[’ʼ]/g, "'").replace(/[‐‑]/g, '-').replace(/\s*,\s*/g, ', ');
const placeholder = value => /^(?:Locum|TBD|TBA|To be determined|Unassigned|Other\s*\/\s*Unassigned|Name unavailable|Not provided|Not recorded|Unknown faculty|No instructor assigned|Instructor not provided|Faculty not provided|Faculty name not recorded|Not assigned|No faculty|N\/A|NA|Unknown|None|-)$/i.test(value);
const label = value => typeof value === 'string' ? value.trim().slice(0,256) : '';
const validCourse = value => value && value !== 'COURSE NOT PROVIDED' && value.length <= 128 && !/[\x00-\x1f]/.test(value);
const fail = (code, message, status=409) => { throw Object.assign(Error(message), {code, status}); };

// A source suggestion, a group, and another person's assignment never convey
// a workload override. Only match a retained assignment on this exact PAWS row.
function workingHours(row, start, end, assignments, complete) {
  const existing = JSON.parse(row.assignmentsJson || '[]');
  const credits = new Map();
  for (const person of existing) {
    if (person.creditedHours == null) continue;
    const id = identifier(person.facultyId);
    const next = assignments.find(a => identifier(a.facultyId) === id);
    // The calendar replacement procedure protects these assignments (SQL 019).
    if ((!next && complete) || (next && person.teachingRole !== next.teachingRole)) {
      fail('CALENDAR_REVIEW','Review the existing PAWS assignment with recorded hours before replacing its Faculty or role.');
    }
    credits.set(id, person.creditedHours);
  }
  return facultyId => sessionHours(credits.get(identifier(facultyId)), start, end);
}

function coursePreview(rows, plans) {
  const existing = new Map(plans.map(p=>[p.course,p.revision]));
  return Array.from(groupBy(rows, r=>canon(r.course)), ([course,items])=>({
    course, count:items.length, expectedRevision:existing.get(course) || 0,
    key:digest(items.map(r=>[r.id,r.version]).sort((a,b)=>a[0].localeCompare(b[0])))
  })).filter(c=>validCourse(c.course)).sort((a,b)=>a.course.localeCompare(b.course));
}

// Names are suggestions, never identity keys. A verified short form applies only
// to the selected task. It does not turn a surname into a directory-wide alias.
function prepareDirectory(records, tags = []) {
  const tagMap = groupBy(tags.filter(t=>t.member), t=>identifier(t.facultyId));
  const directory = [], byFull = new Map(), byLast = new Map();
  function index(map, name, id) {
    if (!name) return;
    const k=folded(name);
    if (!map.has(k)) map.set(k,new Set());
    map.get(k).add(id);
  }
  for (const record of records) {
    if (record.active!==true && record.active!==1) continue;
    const facultyId=identifier(record.facultyId), name=names.format(record);
    if (!name) continue;
    const reference=createHash('sha256').update('availability:'+facultyId).digest('hex').slice(0,10).toUpperCase();
    directory.push({facultyId,name,reference,teachingArea:label(record.teachingArea),
      professionalCategory:label(record.professionalCategory),
      tags:[...new Set((tagMap.get(facultyId)||[]).map(t=>label(t.label||t.tag)).filter(Boolean))]});
    const indexFull = value => {
      const formatted=names.format(value), [last,first]=formatted.split(/,\s*/,2);
      if (first && first.replace(/[.\s]/g,'').length>1 && last && !placeholder(formatted)) {
        index(byFull,value,facultyId);
        index(byFull,formatted,facultyId);
        index(byFull,first+' '+last,facultyId);
      }
    };
    const [last] = name.split(/,\s*/,2);
    index(byLast,last,facultyId);
    indexFull(name);
    // The recorded display label is an existing, exact directory alias; it
    // is not a fuzzy nickname/surname inference, and collisions stay ambiguous.
    if(record.displayName) indexFull(record.displayName);
  }
  directory.sort((a,b)=>a.name.localeCompare(b.name)||a.reference.localeCompare(b.reference));
  const people = new Map(directory.map(person=>[person.facultyId,person]));
  function match(raw, verified) {
    const key=folded(raw), full=byFull.get(key);
    const [firstPart,lastPart]=key.split(', ');
    const suffix=!lastPart?[...byLast.keys()].filter(last=>key.endsWith(' '+last)).sort((a,b)=>b.length-a.length)[0]:null;
    const choices=[...(full || byLast.get(firstPart) || (suffix&&byLast.get(suffix)) || [])];
    const reviewed=verified?.find(v=>folded(v.raw)===key && people.has(v.facultyId));
    if(reviewed&&full?.size&&!full.has(reviewed.facultyId))
      return {raw,key,name:names.format(raw),facultyId:null,kind:'review',choices};
    const id=reviewed?.facultyId || (full?.size===1 ? choices[0] : null);
    return { raw, key, name:id?people.get(id).name:names.format(raw), facultyId:id,
      kind:reviewed?'reviewed':id?'matched':choices.length?'review':'missing', choices };
  }
  const full = raw=>byFull.has(folded(raw));
  const surname = raw=>byLast.has(folded(raw));
  // A comma can mean either a person boundary or the comma in "Last, First".
  // Find exact directory evidence on each side (including homonyms), retain
  // exact paired names, and never offer an ambiguous multi-name label for Identify.
  function segments(chunk,displayOnly) {
    const bits=chunk.split(',').map(s=>s.trim()).filter(Boolean), result=[];
    const pair=i=>bits[i]+', '+bits[i+1];
    for(let i=0;i<bits.length;){
      const here=bits[i], next=bits[i+1];
      if(!next){result.push({raw:here});break;}
      if(full(pair(i))){
        result.push({raw:pair(i),ambiguous:full(here)||full(next)||(displayOnly&&surname(here)&&surname(next))});i+=2;continue;
      }
      if(full(here)||full(next)||(i+2<bits.length&&full(pair(i+1)))||displayOnly){
        result.push({raw:here});i++;continue;
      }
      // A known surname followed by an explicitly abbreviated given name is
      // reviewable as one person. Otherwise an unrecognized comma boundary is
      // ambiguous (even adjacent surnames could be a single Last, First).
      if(surname(here)&&/^\p{L}\.$/u.test(next)){
        result.push({raw:pair(i)});i+=2;continue;
      }
      let end=i+2;
      while(end<bits.length&&!full(bits[end])&&!(end+1<bits.length&&full(pair(end))))end++;
      result.push({raw:bits.slice(i,end).join(', '),ambiguous:true});i=end;
    }
    return result;
  }
  function suggestions(source,verified){
    const groups=Array.isArray(source.suggestionGroups)?source.suggestionGroups:
      [{role:null,labels:source.suggestions||[],displayOnly:false}];
    // Ambiguity anywhere in a label's provenance wins, even when an exact
    // spelling occurs first. Resolve identities only after seeing all roles.
    const occurrences=[], ambiguousKeys=new Set();
    for(const group of groups){
      for(const value of (Array.isArray(group.labels)?group.labels:[])){
        if(typeof value!=='string')continue;
        for(const chunk of value.split(/[;\r\n]+/).map(s=>s.trim()).filter(Boolean)){
          for(const {raw,ambiguous} of segments(chunk,group.displayOnly===true)){
            if(!raw||placeholder(raw))continue;
            const key=folded(raw);
            if(ambiguous)ambiguousKeys.add(key);
            occurrences.push({raw,key,role:group.role});
          }
        }
      }
    }
    // Count each resolved Faculty once, retaining a correction control per label.
    const result=[], byRaw=new Map(), byId=new Map();
    for(const {raw,key,role} of occurrences){
      let evidence=byRaw.get(key);
      if(!evidence){
        const person=ambiguousKeys.has(key)?{raw,key,name:raw,facultyId:null,kind:'ambiguous-list',choices:[]}:
          match(raw,verified);
        let entry=byId.get(person.facultyId);
        if(!entry){
          entry={...person,sourceRoles:[],sourceNames:[]};
          result.push(entry);
          if(person.facultyId)byId.set(person.facultyId,entry);
        }
        const name={raw,key,kind:person.kind,sourceRoles:[]};
        entry.sourceNames.push(name);
        evidence={entry,name};
        byRaw.set(key,evidence);
      }
      if(role){
        for(const {sourceRoles} of [evidence.entry,evidence.name]){
          if(!sourceRoles.includes(role))sourceRoles.push(role);
        }
      }
    }
    return result;
  }
  return {directory,people,match,suggestions};
}

// A match is for a source label and its roles, not every appearance of that
// instructor on the session. Old plans recorded only the label and Faculty ID.
function agreesWithReview(review,suggestions,slots) {
  const person=suggestions.find(p=>p.facultyId===identifier(review.facultyId));
  if(!person)return false;
  const label=person.sourceNames.find(n=>n.key===folded(review.raw)&&n.kind==='reviewed');
  if(review.sourceRoles?.length){
    if(label)return label.sourceRoles.length===review.sourceRoles.length&&
      review.sourceRoles.every(role=>label.sourceRoles.includes(role));
    // A surname may be replaced by an exact full name. It must still be
    // the sole candidate in every role for which that label was confirmed.
    return review.sourceRoles.every(role=>
      person.sourceNames.some(n=>n.kind==='matched'&&n.sourceRoles.includes(role))&&
      !suggestions.some(p=>p!==person&&p.sourceRoles.includes(role)));
  }
  // Without recorded roles only an unambiguous single-person, single-slot
  // match can carry forward. A different label must be an exact full name.
  return slots===1&&suggestions.length===1&&
    (!!label||person.kind==='matched'&&person.sourceNames.length===1&&person.sourceRoles.length<=1);
}

// Keep a prior reviewed binding visible as evidence even when its owner or role
// no longer agrees. Explicit individual assignment can acknowledge this exact
// evidence; a later change to person/role/directory choices reopens it.
function identityReview(task,suggestions,slots){
 const conflicts=(task.verifiedNames||[]).filter(v=>!agreesWithReview(v,suggestions,slots));
 if(!conflicts.length)return {conflicts:[],key:null};
 const stable=rows=>rows.map(r=>JSON.stringify(r)).sort();
 const key=digest([task.source.id,slots,stable(conflicts.map(v=>[folded(v.raw),identifier(v.facultyId),[...(v.sourceRoles||[])].sort()])),
  stable(suggestions.map(p=>[p.facultyId,stable(p.sourceNames.map(n=>[n.key,n.kind,[...n.sourceRoles].sort()])),[...p.choices].sort()]))]);
 return task.assignments.length&&task.identityReviewAck===key?{conflicts:[],key:null}:{conflicts,key};
}
function currentIdentityReview(task,source,directory){
 return identityReview(task,directory.suggestions(source,task.verifiedNames),task.confirmedSlots??source.requiredInstructors??null);
}
function hints({faculty, tags, sessions, previous=[], courses=[]}, rows, plans) {
  const {directory,people,suggestions:parseSuggestions}=prepareDirectory(faculty,tags);
  const sourceSlots=groupBy(rows,slotKey), references=groupBy(sessions,slotKey);
  const catalog=groupBy(courses,c=>courseKey(c.courseCode));
  const prior=groupBy(previous, r=>JSON.stringify([courseKey(r.courseCode),canon(r.sessionType)]));
  const claims = new Map();
  for (const t of plans.flatMap(p=>p.tasks)) {
    if (t.link && (t.link.referenceKind??'session')==='session') claims.set(identifier(t.link.pawsId),t.source.id);
  }
  const live = new Map(rows.map(r=>[r.id,r]));
  function propose(task) {
    const source=task.source, key=slotKey(source), current=live.get(source.id)?.version===source.version;
    // Same-version source evidence also repairs previously saved display-only
    // plans without rewriting their history. A changed source remains review-only.
    const evidence=current?live.get(source.id):source;
    const suggestions=parseSuggestions(evidence,task.verifiedNames);
    const slots=task.confirmedSlots ?? evidence.requiredInstructors ?? null;
    const candidates=references.get(key)||[];
    const candidate=(sourceSlots.get(key)?.length===1 && candidates.length===1) ? candidates[0] : null;
    const claim=candidate && claims.get(identifier(candidate.id));
    let link=candidate && candidate.batchAssignmentReadOnly===false && candidate.batchEditToken &&
      (!claim || claim===source.id) && (!task.link || identifier(task.link.pawsId)===identifier(candidate.id))
      ? {id:identifier(candidate.id),version:candidate.batchEditToken,kind:'session'} : null;
    const matchingCourses=catalog.get(courseKey(source.course))||[];
    if(!task.link&&!candidates.length&&sourceSlots.get(key)?.length===1&&matchingCourses.length===1){
      const c=matchingCourses[0];
      if(/^[1-4]$/.test(String(c.curriculumYear)))link={kind:'course',id:identifier(c.id),version:c.version};
    }
    const previous=new Set();
    for (const session of prior.get(JSON.stringify([courseKey(source.course),canon(source.type)]))||[]) {
      for (const assignment of JSON.parse(session.assignmentsJson || '[]')) {
        const id=identifier(assignment.facultyId);
        if (people.has(id)) previous.add(id);
      }
    }
    const unique=new Set(suggestions.map(s=>s.facultyId));
    const identity=identityReview(task,suggestions,slots);
    const reviewConflicts=identity.conflicts.map(v=>({raw:v.raw,name:people.get(identifier(v.facultyId))?.name??null,
          ...(v.sourceRoles?.length?{sourceRoles:v.sourceRoles}:{})}));
    const individualReview=reviewConflicts.length>0||suggestions.some(s=>s.kind==='ambiguous-list');
    const matchingSet=!!(!individualReview && link && current && !task.draft &&
      task.status==='todo' && !task.reviewReason && !task.assignments.length && slots>0 && slots===suggestions.length &&
      !unique.has(null) && unique.size===slots);
    // A role hint in the feed is not a teaching rule or an assignment.
    const exact=suggestions.filter(p=>p.facultyId&&p.sourceNames.some(n=>n.kind==='matched')).length;
    const identified=suggestions.filter(p=>p.facultyId).length;
    const counts={suggested:suggestions.filter(s=>s.kind!=='ambiguous-list').length,exact,reviewed:identified-exact,
      unresolved:suggestions.length-identified,required:slots,assigned:task.assignments.length};
    return {people:suggestions,suggestedCount:counts.suggested,counts,
      slots,link,ready:matchingSet&&slots===1,rolesReady:matchingSet&&slots>1,previous:[...previous],current,individualReview,reviewConflicts,...(identity.key?{identityReviewKey:identity.key}:{})};
  }
  return {directory,propose};
}

function summarize(plans, rows, resources) {
  const {directory,propose}=hints(resources,rows,plans);
  return {
    planning:{faculty:directory,courses:coursePreview(rows,plans),unmapped:rows.filter(r=>!validCourse(canon(r.course))).length},
    plans:plans.map(p=>({...p,tasks:p.tasks.map(t=>({...t,proposal:propose(t)}))}))
  };
}
const exactFields=(value,keys)=>value && typeof value==='object' && !Array.isArray(value) &&
  Object.keys(value).every(k=>keys.includes(k));
const sortedCourses = items=>[...new Set(items.map(i=>i.course))].sort();
const childId=(commandId,index)=>index ? digest(['course',commandId,index]) : commandId;

// One transaction covers every course. Each component uses the original 085
// immutable plan/receipt pair. The first receipt is the aggregate commit marker.
function createPlanner({repository,read,apply,sync,checkSchedule,calculator,uuid,clean,trustedCancellations=()=>[]}) {
  async function execute(uid,body) {
    const {year,action,commandId}=body, importing=action==='import', preview=action==='checkBatch';
    const entries=importing ? body.courses : body.items;
    const fields = importing ? ['year','action','courses','commandId'] :
      ['year','action','items',...(preview?[]:['commandId','previewKey'])];
    if (!exactFields(body,fields) || (!preview && !uuid(commandId)) ||
        (!importing && !preview && !/^[a-f0-9]{64}$/.test(body.previewKey)) ||
        !Array.isArray(entries) || !entries.length || entries.length>(importing?500:100) ||
        entries.some(i=>!clean(i?.course,128)||canon(i.course)!==i.course || !validCourse(i.course) ||
          !Number.isSafeInteger(i.expectedRevision) || i.expectedRevision<0)) {
      fail('INVALID_BATCH','Check the selected courses or sessions.',400);
    }
    const courses=sortedCourses(entries);
    const grouped=groupBy(entries,i=>i.course);
    if (importing) {
      if (entries.length!==courses.length || entries.some(c=>!exactFields(c,['course','expectedRevision','count','key']) ||
          !Number.isSafeInteger(c.count)||c.count<1||c.count>1000||!/^[a-f0-9]{64}$/.test(c.key)))
        fail('INVALID_BATCH','Choose each source course once.',400);
    } else if (new Set(entries.map(i=>i.sourceId)).size!==entries.length ||
        entries.some(i=>!exactFields(i,['course','sourceId','sourceVersion','expectedRevision','requiredInstructors',
          'reference','mode','facultyId','teachingRole','assignments']) || !clean(i.sourceId,500) || !clean(i.sourceVersion,128) ||
          !exactFields(i.reference,['id','version','kind']) || !['session','course'].includes(i.reference.kind) ||
          !uuid(i.reference.id) || !clean(i.reference.version,128) ||
          (i.assignments===undefined ? !clean(i.teachingRole,80) :
            (i.mode!=='matched'||i.teachingRole!==undefined||i.requiredInstructors<2||
             !Array.isArray(i.assignments)||i.assignments.length!==i.requiredInstructors||
             i.assignments.some(a=>!exactFields(a,['facultyId','teachingRole'])||!uuid(a.facultyId)||!clean(a.teachingRole,80))||
             new Set(i.assignments.map(a=>identifier(a.facultyId))).size!==i.assignments.length)) ||
          !Number.isSafeInteger(i.requiredInstructors) || i.requiredInstructors<1 || i.requiredInstructors>50 ||
          !(i.mode==='matched' ? i.facultyId===undefined : i.mode==='manual' && uuid(i.facultyId)))) {
      fail('INVALID_BATCH','Select distinct sessions and confirm the role, staffing and Faculty.',400);
    }
    const intent=digest([year,action,entries,body.previewKey]);
    const replay=async tx=>{
      if (preview) return null;
      const receipt=await tx.receipt(uid,commandId);
      if (!receipt) return null;
      if (receipt.intent!==intent) fail('REPLAY_CONFLICT','A saved command has different contents.');
      const revisions=[];
      for (const [i,course] of courses.entries()) {
        const part=i?await tx.receipt(uid,childId(commandId,i)):receipt;
        if (part?.intent!==intent||part.result.course!==course||part.result.year!==year)
          fail('REPLAY_CONFLICT','Incomplete saved batch. Reload the plan.');
        revisions.push({course,revision:part.result.revision});
      }
      return {revisions};
    };
    if (!preview) {
      const saved=await repository.transaction(replay);
      if (saved) return saved;
    }
    const snapshot=await read(action==='assignBatch'?'assign':true);
    if (!Array.isArray(snapshot?.rows)||!clean(snapshot.checkedAt,128))
      fail('SOURCE_UNAVAILABLE','A complete source refresh is required.',503);
    const rows=snapshot.rows.filter(r=>r.academicYear===year);
    const current=new Map(rows.map(r=>[r.id,r]));
    if (current.size!==rows.length) fail('SOURCE_CHANGED','Duplicate source session. Refresh first.');
    const previews=new Map(coursePreview(rows,[]).map(c=>[c.course,c]));
    const byCourse=groupBy(rows,r=>canon(r.course));
    return repository.transaction(async tx=>{
      const saved=await replay(tx);
      if (saved) return saved;
      const plans=[], changes=[], cancellationEvidence=importing?trustedCancellations(snapshot):[];
      for (const course of courses) {
        const existing=await tx.load(year,course,uid);
        if (grouped.get(course).some(i=>i.expectedRevision!==(existing?.revision??0)))
          fail('STALE_PLAN','The working plan changed. Refresh before confirming.');
        const plan=existing ? structuredClone(existing) : {course,year,tasks:[],revision:0};
        if (importing) {
          const [request]=grouped.get(course), live=previews.get(course);
          if (live?.key!==request.key || live.count!==request.count)
            fail('SOURCE_CHANGED','Source changed. Preview the courses again.');
          sync(plan,byCourse.get(course),cancellationEvidence);
        } else if (!existing) fail('STALE_PLAN','Post this course first.');
        plans.push(plan);
      }
      if (!importing) {
        const all=await repository.list(uid,year);
        const resources=await repository.planning(uid,year,{currentOnly:true});
        const {propose}=hints(resources,rows,all);
        const calculate=calculator();
        const seen=new Set();
        for (const plan of plans) {
          for (const item of grouped.get(plan.course)) {
            const task=plan.tasks.find(t=>t.source.id===item.sourceId);
            const source=current.get(item.sourceId);
            if (!source || !task || source.version!==item.sourceVersion || task.source.version!==item.sourceVersion ||
                canon(source.course)!==plan.course) fail('SOURCE_CHANGED','A selected session changed. Review it again.');
            const suggestion=propose(task);
            if (suggestion.individualReview||task.draft||task.reviewReason||task.status!=='todo'||task.assignments.length)
              fail('REVIEW_REQUIRED','Review ambiguous, partially staffed or edited sessions individually.');
            const reference=suggestion.link;
            if (!reference || reference.kind!==item.reference.kind||reference.id!==item.reference.id || reference.version!==item.reference.version || seen.has(reference.id))
              fail('LINK_CHANGED','Review the PAWS references again.');
            if (item.mode==='matched'&&(!(item.assignments?suggestion.rolesReady:suggestion.ready)||suggestion.slots!==item.requiredInstructors))
              fail('REVIEW_REQUIRED','Confirm the suggested names and staffing count first.');
            if(reference.kind==='session')seen.add(reference.id);
            const ids=item.mode==='manual'?[identifier(item.facultyId)]:suggestion.people.map(p=>p.facultyId);
            const roles=item.assignments&&new Map(item.assignments.map(a=>[identifier(a.facultyId),a.teachingRole]));
            if(roles&&ids.some(id=>!roles.has(id)))fail('REVIEW_REQUIRED','Review the current suggested Faculty and each teaching role.');
            const assignments=ids.map(facultyId=>({facultyId,teachingRole:roles?roles.get(facultyId):item.teachingRole}));
            await apply({tx,uid,plan,task,source,reference,requiredInstructors:item.requiredInstructors,assignments,calculate});
            changes.push({sourceId:source.id,course:plan.course,date:source.date,start:source.start,end:source.end,
              sessionId:reference.kind==='session'?reference.id:null,newSession:reference.kind==='course',group:source.group,assignments:task.assignments,doe:task.workingDoe,slots:task.confirmedSlots});
          }
        }
        const others=all.flatMap(p=>p.tasks).filter(t=>!changes.some(c=>c.sourceId===t.source.id) && t.assignments.length);
        const states=checkSchedule?await checkSchedule(uid,changes,others):[];
        const results=changes.map((r,i)=>({...r,availability:states[i]||'unknown'}));
        const key=digest([year,entries,results]);
        if (preview) return {key,rows:results,total:sumTeachingCredits(results.map(r=>r.doe))};
        if (results.some(r=>r.availability!=='clear')) fail('REVIEW_REQUIRED','Review conflicts or unavailable dates individually.');
        if (key!==body.previewKey) fail('PREVIEW_CHANGED','Faculty, DOE or the schedule changed. Preview again.');
      }
      const revisions=[];
      for (const [index,plan] of plans.entries()) {
        const expected=plan.revision++;
        plan.checkedAt=snapshot.checkedAt;
        await tx.store(plan,uid,childId(commandId,index),intent,plan,expected);
        revisions.push({course:plan.course,revision:plan.revision});
      }
      return {revisions};
    });
  }
  async function identify(uid,body) {
    const {year,course,commandId,expectedRevision,raw,facultyId,items}=body;
    if(!exactFields(body,['action','year','course','commandId','expectedRevision','raw','facultyId','items'])||
       !clean(course,128)||!uuid(commandId)||!clean(raw,500)||!uuid(facultyId)||!Number.isInteger(expectedRevision)||
       !Array.isArray(items)||!items.length||items.length>1000||
       items.some(i=>!exactFields(i,['sourceId','sourceVersion'])||!clean(i.sourceId,500)||!clean(i.sourceVersion,128))||
       new Set(items.map(i=>i.sourceId)).size!==items.length) fail('INVALID_MATCH','Choose the Faculty and sessions to confirm.',400);
    const intent=digest(['identify',year,course,expectedRevision,raw,facultyId,items]);
    const replay=async tx=>{
      const old=await tx.receipt(uid,commandId);
      if(old&&old.intent!==intent) fail('REPLAY_CONFLICT','Name confirmation changed.');
      return old?.result;
    };
    const saved=await repository.transaction(replay);
    if(saved)return saved;
    const snapshot=await read(true);
    const current=new Map(snapshot.rows.filter(r=>r.academicYear===year&&canon(r.course)===course).map(r=>[r.id,r]));
    return repository.transaction(async tx=>{
      const receipt=await replay(tx);
      if(receipt)return receipt;
      const plan=await tx.load(year,course,uid);
      if(!plan||plan.revision!==expectedRevision)fail('STALE_PLAN','Reload the plan before confirming names.');
      const {faculty,tags}=await repository.planning(uid,year,{currentOnly:true});
      const {suggestions:parseSuggestions}=prepareDirectory(faculty,tags);
      for(const item of items){
        const task=plan.tasks.find(t=>t.source.id===item.sourceId), live=current.get(item.sourceId);
        if(!live||!task||task.source.version!==item.sourceVersion||live.version!==item.sourceVersion||
           task.status!=='todo'||task.assignments.length||task.reviewReason||task.draft)
          fail('REVIEW_REQUIRED','Review this name and the current source sessions.');
        const key=folded(raw);
        const label=parseSuggestions(live,task.verifiedNames).flatMap(p=>p.sourceNames).find(n=>n.key===key);
        if(!label||!['review','missing','reviewed'].includes(label.kind))
          fail('REVIEW_REQUIRED','Review this name and the current source sessions.');
        if(!await tx.faculty(facultyId,live.date))fail('FACULTY_NOT_ACTIVE','Choose active Faculty for these dates.',400);
        const review={raw,facultyId:identifier(facultyId),reviewedVersion:live.version};
        if(label.sourceRoles.length)review.sourceRoles=label.sourceRoles;
        task.verifiedNames=[...(task.verifiedNames||[]).filter(v=>folded(v.raw)!==key),review];
      }
      plan.revision++;
      await tx.store(plan,uid,commandId,intent,plan,expectedRevision);
      return plan;
    });
  }
  return {execute,identify};
}

module.exports={createPlanner,summarize,canon,courseKey,slotKey,digest,prepareDirectory,currentIdentityReview,workingHours};
