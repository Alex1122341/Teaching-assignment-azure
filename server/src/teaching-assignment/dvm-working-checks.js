'use strict';
const {ledgerTeachingCredit,sumTeachingCredits}=require('../doe/doe-calculation-service');

const { UUID, buildSchedule, describeTime, validDate, clockSeconds } = require('../availability/faculty-availability-window');
const { createWorksheetService } = require('../doe/doe-worksheet-service');
const id = value => String(value || '').toLowerCase();
const conflicts = ['unavailable','busy','tentative','unknown'];
const overlap = (a,b) => a.date===b.date && a.start<b.end && a.end>b.start;
const people = row => row.assignments.map(a=>id(a.facultyId));

// Reuse the PAWS availability engine, including unresolved and partial coverage.
// A replacement can only remove the exact teaching event it will supersede.
function createScheduleCheck(repository) {
  return async function check(uid, rows, others=[], retired=[]) {
    const output=rows.map(()=> 'unknown');
    const indexed=rows.map((row,i)=>({...row,i,ids:people(row)}));
    const working=others.map(t=>({...t.source,ids:people(t)}));
    const replaced=new Set([...rows.map(r=>id(r.sessionId)), ...retired.map(id)].filter(s=>UUID.test(s)));
    const months=new Map();
    for (const item of indexed) {
      const month=item.date?.slice(0,7);
      if (!validDate(item.date) || clockSeconds(item.start)===null || clockSeconds(item.end)===null ||
          item.start>=item.end || !item.ids.length) continue;
      if (!months.has(month)) months.set(month,[]);
      months.get(month).push(item);
    }
    for (const group of months.values()) {
      const dates=group.map(row=>row.date).sort();
      const ids=new Set(group.flatMap(row=>row.ids));
      if (ids.size>500) continue;
      const window={mode:'range',startDate:dates[0],endDate:dates.at(-1),startTime:null,endTime:null};
      try {
        const raw=await repository.bulk({action:'query',actorFirebaseUid:uid,selection:'selected',
          facultyIds:[...ids],includeInactive:false,...window});
        if (raw.complete!==true || !validDate(raw.today) || clockSeconds(raw.localTime)===null ||
            !Array.isArray(raw.events)||raw.events.length>15000||!Array.isArray(raw.clockChanges)||
            !Array.isArray(raw.unlinkedTeaching)||raw.unlinkedTeaching.length>500||!Array.isArray(raw.faculty)||
            raw.faculty.length!==ids.size) continue;
        const faculty=raw.faculty.map(r=>({facultyId:id(r.facultyId),active:r.active,
          undatedSessions:r.undatedSessions,undatedRoles:r.undatedRoles}));
        if (new Set(faculty.map(f=>f.facultyId)).size!==ids.size ||
            faculty.some(f=>!ids.has(f.facultyId)||f.active!==true||
              ![f.undatedSessions,f.undatedRoles].every(n=>Number.isInteger(n)&&n>=0))) continue;
        const schedule=buildSchedule({faculty,window,complete:true,today:raw.today,localTime:raw.localTime,
          rows:raw.events.filter(e=>e.kind!=='teaching'||!replaced.has(id(e.sessionId))),
          clockChanges:raw.clockChanges,unlinkedTeaching:raw.unlinkedTeaching});
        for (const item of group) {
          const statuses=describeTime(schedule,item.date,clockSeconds(item.start),clockSeconds(item.end))
            .filter(f=>item.ids.includes(f.facultyId)).map(f=>f.status);
          if (statuses.length!==item.ids.length) continue;
          if ([...group,...working].some(other=>other!==item && overlap(item,other) &&
            item.ids.some(f=>other.ids.includes(f)))) statuses.push('busy');
          output[item.i]=conflicts.find(s=>statuses.includes(s))||'clear';
        }
      } catch (_) { /* No source evidence means Unknown, never free. */ }
    }
    return output;
  };
}

// Materialize both worksheets through the same PAWS reserve / target engine.
// Keep manual adjustments and all unrelated categories, even with a shared ID.
async function projectWorkload(sources, academicYear, plans, activeProjections=[]) {
  const replaced=new Set(activeProjections.map(id)), additions=new Map();
  let held=0;
  for (const task of plans.flatMap(p=>p.tasks)) {
    if (task.status!=='done'||task.draft) held++;
    // A trusted cancellation removes Working projection credit only. Official
    // current ledger remains unchanged until an explicit correction release.
    if(task.status==='cancelled' && task.cancellation && task.link &&
      (task.link.referenceKind??'session')==='session')replaced.add(id(task.link.pawsId));
    if (!task.assignments.length) continue;
    if (task.link && (task.link.referenceKind??'session')==='session') replaced.add(id(task.link.pawsId));
    for (const a of task.assignments) {
      const key=id(a.facultyId);
      if (!additions.has(key)) additions.set(key,[]);
      additions.get(key).push({category:'teaching',sourceEntityType:'dvm_working_assignment',sourceEntityId:task.source.id,
        resultDoe:ledgerTeachingCredit(a.doe),status:'calculated',policyVersionId:a.policyVersionId});
    }
  }
  const rows=[];
  const teaching=line=>['session_assignment','legacy_session_assignment'].includes(line.sourceEntityType) &&
    replaced.has(id(line.sessionId));
  const worksheet=async source=>createWorksheetService({repository:{getFacultyWorksheetSource:async()=>source}})
    .buildFacultyWorksheet({academicYear,facultyId:source.facultyId});
  for (const source of sources) {
    const facultyId=id(source.facultyId);
    const added=additions.get(facultyId)||[];
    if (!added.length&&!source.lines.some(teaching)) continue;
    const current=await worksheet(source);
    const projected=await worksheet({...source,lines:[...source.lines.filter(line=>!teaching(line)),...added]});
    rows.push({facultyId,current:current.totals.assignedTeachingDoe,projected:projected.totals.assignedTeachingDoe,
      working:sumTeachingCredits(added.map(a=>a.resultDoe)),target:projected.totals.effectiveTargetDoe,
      review:projected.status!=='calculated'||current.status!=='calculated'});
    additions.delete(facultyId);
  }
  for (const [facultyId,added] of additions) rows.push({facultyId,working:sumTeachingCredits(added.map(a=>a.resultDoe)),
    current:null,projected:null,target:null,review:true});
  return {rows,held};
}

module.exports={createScheduleCheck,projectWorkload};
