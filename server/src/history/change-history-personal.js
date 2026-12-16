'use strict';
// Faculty UX PR 4 (H07–H11, Q8): the personal "My Change History" projection used by the
// standard (non-Developer) presentation. The Developer's existing scopes are unchanged.
//
// Ownership: every event first passes the existing projection as a NON-administrator, so
// even an administrator account sees only changes proven by the recorded audit to affect
// its own linked faculty record. Field rules (Q8 and the PR 4 decisions) are applied here,
// in the API, so the page and every export receive the same filtered rows:
// - AFC: own dates, status and a faculty-safe reason label only. No free-text purpose,
//   office notes, document events, file names or links.
// - Workload: numeric before/after values; Office override reasons and notes are replaced
//   by "Office Teaching target adjusted."
// - No internal identifiers, emails of other people or raw audit payloads.
const {projectHistoryEvent}=require('./change-history-projection');
const {validYear,yearOfDate,overlapsYear}=require('./history-year');
const names=require('../domain/person-name');

const CATEGORIES=Object.freeze(['Teaching Assignment','Workload','Personal or Background Information','Roles & Appointments','AFC']);
const [TEACHING,WORKLOAD,PERSONAL,ROLES,AFC]=CATEGORIES;
// Medical, maternity and special leave could disclose sensitive details: neutral label.
const AFC_REASON_LABELS=Object.freeze({university_travel:'University Travel',vacation:'Vacation',rsl:'RSL',other:'Other',medical:'Leave',mat:'Leave',special:'Leave'});
const AFC_EXCLUDED=new Set(['afc_form_uploaded','afc_form_linked','afc_special_leave_deduction_confirmed']);
const AFC_TITLES={afc_request_submitted:'AFC request submitted',afc_request_withdrawn:'AFC request withdrawn',afc_request_recommended:'AFC request recommended',
 afc_request_approved:'AFC request approved',afc_request_rejected:'AFC request rejected',afc_record_created:'AFC record added',afc_record_cancelled:'AFC record cancelled',
 afc_date_change_requested:'AFC date change requested',afc_dates_changed:'AFC dates changed'};
const WORKLOAD_FIELDS=new Set(['FTE','Contracted Teaching (%)','Contracted Clinical Teaching (%)','Potential Grad Teaching (%)']);
const PERCENT_FIELDS=new Set(['Contracted Teaching (%)','Contracted Clinical Teaching (%)','Potential Grad Teaching (%)']);
const PROFILE_LABELS={teachingArea:'Area(s) of expertise',professionalCategory:'Professional category',serviceDate:'Service date',priorYearsExperience:'Prior years of experience',dvmEarnedDate:'DVM earned date',dvmType:'DVM type',mastersEarnedDate:"Master's earned date",mastersArea:"Master's area",phdEarnedDate:'PhD earned date',phdArea:'PhD area',boardCertifiedDate:'Board certified date',boardCertification:'Board certification',boardCertificationCount:'Board certification count',abvmaLicenseNumber:'ABVMA licence number',abvmaMemberType:'ABVMA member type'};
const SESSION_LABELS={Date:'Session date','Start time':'Start time','End time':'End time',Topic:'Topic',Room:'Room','Session type':'Session type',Course:'Course','Course name':'Course name'};
const DOE_PERCENT={targetDoe:'Teaching DOE target',contractTeachingDoe:'Contract Teaching DOE'};
const DOE_PRIVATE_TEXT=new Set(['overrideReason','overrideNotes','notes','reason']);

const parse=value=>{if(value&&typeof value==='object')return value;try{const parsed=JSON.parse(value);return parsed&&typeof parsed==='object'?parsed:{};}catch(_){return {};}};
const get=(value,key)=>{if(!value||typeof value!=='object'||Array.isArray(value))return undefined;const actual=Object.keys(value).find(k=>k.toLowerCase()===key.toLowerCase());return actual===undefined?undefined:value[actual];};
const id=value=>typeof value==='string'?value.toLowerCase():'';
const blank=value=>value===undefined||value===null||value===''||value==='Not recorded'||value==='—';
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
function longDate(value){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value||'').slice(0,10));return m&&yearOfDate(m[0])?`${MONTHS[Number(m[2])-1]} ${Number(m[3])}, ${m[1]}`:null;}
function show(value,percent=false){
 if(blank(value))return null;
 const text=String(value);
 if(/^\d{4}-\d{2}-\d{2}$/.test(text))return longDate(text)||text;
 if(/^\d{2}:\d{2}(:\d{2})?$/.test(text))return text.slice(0,5);
 if(text==='Yes'||text==='No')return text;
 if(percent&&/^-?\d+(\.\d+)?$/.test(text))return `${Number(text)}%`;
 return text;
}
function changed(label,oldValue,newValue,percent=false){
 const from=show(oldValue,percent),to=show(newValue,percent);
 if(from===null&&to===null)return null;
 if(from===null)return `${label} set to ${to}.`;
 if(to===null)return `${label} cleared (was ${from}).`;
 return `${label} changed from ${from} to ${to}.`;
}
function range(start,end){const a=longDate(start),b=longDate(end);return a&&b?(a===b?a:`${a} – ${b}`):a||b||null;}
function reasonLabel(code){const key=String(code||'').trim().toLowerCase();return key?AFC_REASON_LABELS[key]||'Absence':null;}
const actorName=value=>{const text=typeof value==='string'&&value.trim()?names.format(value.trim()):'';return text||'Not recorded';};

// The existing projection decides ownership, the recorded academic year/date ranges and
// the sanitized actor. Its rows are never sent to the browser from this module.
function gate(event,auth,scope){
 try{return projectHistoryEvent(event,{uid:auth.uid,role:auth.role,facultyId:auth.facultyId,admin:false,scope});}catch(_){return [];}
}
function rowFrom(base,index,category,summary){
 return {rowId:`${base.eventId}:p${index}`,eventId:base.eventId,changeDate:base.changeDate,category,summary,changedBy:actorName(base.actor),
  _years:base._years||[],_ranges:base._ranges||[],_course:base.course||''};
}
function teachingRows(event,rows,auth){
 const before=parse(event.beforeJson),after=parse(event.afterJson),course=rows[0].course?`${rows[0].course}`:'the session';
 const mine=value=>[...(Array.isArray(value)?value:Array.isArray(get(value,'assignments'))?get(value,'assignments'):[])].some(a=>id(get(a,'facultyId'))===id(auth.facultyId));
 if(event.eventType==='session_created')return [rowFrom(rows[0],0,TEACHING,`Teaching assignment added to ${course}${rows[0].startDate?' on '+(longDate(rows[0].startDate)||rows[0].startDate):''}.`)];
 if(event.eventType==='session_deleted')return [rowFrom(rows[0],0,TEACHING,`Session removed from ${course}${rows[0].startDate?' on '+(longDate(rows[0].startDate)||rows[0].startDate):''}.`)];
 const out=[],was=mine(before),now=mine(after);
 // Assignment membership comes from the recorded faculty IDs, never from name text.
 if(['session_assignments_replaced','swap_applied'].includes(event.eventType)&&was!==now)out.push(rowFrom(rows[0],0,TEACHING,now?`Teaching assignment added to ${course}.`:`Teaching assignment removed from ${course}.`));
 for(const row of rows){
  let summary;
  if(row.field==='Event summary')continue;
  if(row.field==='Instructors'){
   if(was!==now)continue;
   summary=changed(`${course}: Instructors`,row.previousValue,row.updatedValue);
  }else summary=changed(`${course}: ${SESSION_LABELS[row.field]||row.field}`,row.previousValue,row.updatedValue);
  if(summary)out.push(rowFrom(row,out.length,TEACHING,summary));
 }
 return out;
}
function workingScheduleRow(event,rows){
 const before=parse(event.beforeJson),after=parse(event.afterJson),snapshot=Object.keys(after).length?after:before;
 const label=String(get(snapshot,'label')||get(snapshot,'category')||'Activity').trim();
 const description=event.eventType==='ccc_activity_added'?'CCC day added':event.eventType==='ccc_activity_removed'?'CCC day removed'
  :event.eventType==='calendar_activity_import_committed'?`${label} activity imported`:event.eventType==='calendar_activity_import_recovered'?`${label} activity removed`
  :event.eventType==='calendar_activity_time_resolved'?'Activity time corrected':'Activity updated';
 const when=range(get(snapshot,'startDate')||get(snapshot,'date'),get(snapshot,'endDate')||get(snapshot,'date'));
 return [rowFrom(rows[0],0,AFC,`Working schedule updated: ${description}${when?` (${when})`:''}.`)];
}
function afcRow(event,rows){
 if(AFC_EXCLUDED.has(event.eventType)||!AFC_TITLES[event.eventType])return [];
 const before=parse(event.beforeJson),after=parse(event.afterJson);
 const pick=key=>get(after,key)??get(before,key);
 const reason=reasonLabel(pick('reasonCode'));
 const now=range(get(after,'startDate')??get(before,'startDate'),get(after,'endDate')??get(before,'endDate'));
 const was=range(get(before,'startDate'),get(before,'endDate'));
 let summary=AFC_TITLES[event.eventType];
 if(['afc_dates_changed','afc_date_change_requested'].includes(event.eventType)&&was&&now&&was!==now)summary+=` from ${was} to ${now}`;
 else if(now)summary+=`: ${now}`;
 if(reason)summary+=` (${reason})`;
 const status=get(after,'status');
 if(typeof status==='string'&&status.trim()&&!/^(submitted|pending)$/i.test(status)&&!/(approved|rejected|withdrawn|cancelled)$/.test(event.eventType))summary+=`. Status: ${status.replace(/_/g,' ')}`;
 return [rowFrom(rows[0],0,AFC,summary+'.')];
}
function lookupRows(event,rows){
 if(event.eventType==='FacultyDeactivated')return [rowFrom(rows[0],0,PERSONAL,'Faculty record deactivated.')];
 if(event.eventType==='FacultyRestored')return [rowFrom(rows[0],0,PERSONAL,'Faculty record restored.')];
 if(event.eventType==='role_periods_updated')return [rowFrom(rows[0],0,ROLES,`Role appointment dates updated${rows[0].course?` for ${rows[0].course}`:''}.`)];
 if(event.eventType==='trainee_source_refreshed'||event.eventType==='trainee_source_recovered'){
  return rows.map((row,index)=>rowFrom(row,index,WORKLOAD,row.field==='Source supervision DOE'?changed('Supervision DOE',row.previousValue,row.updatedValue)
   :row.field==='Source allocation status'?'Supervision allocation status updated.':changed(`Supervision count (${row.field})`,row.previousValue,row.updatedValue))).filter(row=>row.summary);
 }
 const out=[];
 for(const row of rows){
  if(row.field==='Event summary')continue;
  let category=PERSONAL,summary;
  if(row.field==='Reports to faculty record')summary='Reports-to manager updated.';
  else if(row.field==='Active')summary=row.updatedValue==='No'?'Faculty record deactivated.':'Faculty record restored.';
  else if(WORKLOAD_FIELDS.has(row.field)){category=WORKLOAD;summary=changed(row.field.replace(' (%)',''),row.previousValue,row.updatedValue,PERCENT_FIELDS.has(row.field));}
  else if(row.field.startsWith('Contract DOE · ')){category=WORKLOAD;summary=changed(`Contract DOE (${row.field.slice(15)})`,row.previousValue,row.updatedValue,true);}
  else summary=changed(PROFILE_LABELS[row.field]||row.field,row.previousValue,row.updatedValue);
  if(summary)out.push(rowFrom(row,out.length,category,summary));
 }
 return out;
}
function doeRows(event,rows){
 const before=parse(event.beforeJson),after=parse(event.afterJson),out=[];
 const scope=[get(after,'courseCode')??get(before,'courseCode'),get(after,'scopeText')??get(before,'scopeText')].find(value=>typeof value==='string'&&value.trim());
 const item=event.entityType==='manual_doe_assignment'?'Manual workload adjustment':'Assigned Teaching DOE';
 const add=summary=>{if(summary)out.push(rowFrom(rows[0],out.length,WORKLOAD,summary));};
 for(const [key,label] of Object.entries(DOE_PERCENT))add(get(before,key)!==get(after,key)?changed(label,get(before,key),get(after,key),true):null);
 const overrideChanged=get(before,'overrideDoe')!==get(after,'overrideDoe');
 if(overrideChanged)add(changed('Office Teaching target',get(before,'overrideDoe'),get(after,'overrideDoe'),true)?.replace(' changed from ',' updated from '));
 for(const key of ['doeValue','resultDoe'])if(get(before,key)!==get(after,key))add(changed(`${item}${scope?` for ${scope}`:''}`,get(before,key),get(after,key)));
 if(get(before,'active')===true&&get(after,'active')===false)add(`${item}${scope?` for ${scope}`:''} removed.`);
 // Office reasons and notes are never released here: a neutral summary only.
 // Shown only when no numeric change already describes the event.
 if(!out.length&&[...DOE_PRIVATE_TEXT].some(key=>JSON.stringify(get(before,key))!==JSON.stringify(get(after,key))))add(event.entityType==='faculty_doe_target'?'Office Teaching target adjusted.':`${item} adjusted.`);
 if(!out.length)add(`${item}${scope?` for ${scope}`:''} updated.`);
 return out;
}
function projectPersonalEvent(event,auth){
 if(!event||typeof event.eventType!=='string')return [];
 if(event.source==='audit'&&['session_updated','session_created','session_assignments_replaced','swap_applied','session_deleted'].includes(event.eventType)){
  const rows=gate(event,auth,'mine');return rows.length?teachingRows(event,rows,auth):[];
 }
 if(event.source==='work'){const rows=gate(event,auth,'mine');return rows.length?workingScheduleRow(event,rows):[];}
 // Own profile, role, AFC and DOE records: the dashboard projection as a non-administrator.
 if(AFC_EXCLUDED.has(event.eventType))return [];
 const rows=gate(event,auth,'dashboard');if(!rows.length)return [];
 if(rows[0].domain==='AFC')return afcRow(event,rows);
 if(rows[0].domain!=='Lookup')return [];
 if(event.source==='doe')return doeRows(event,rows);
 return lookupRows(event,rows);
}
function filterPersonalRows(rows,filters){
 const terms=String(filters.keyword||'').replace(/,/g,' ').trim().toLocaleLowerCase('en-CA').split(/\s+/).filter(Boolean);
 return rows.filter(row=>{
  const calgary=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Edmonton',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(row.changeDate));
  const haystack=[row.summary,row.category,row.changedBy,row._course].join(' ').replace(/,/g,' ').toLocaleLowerCase('en-CA');
  return (!filters.category||row.category===filters.category)&&(!filters.changedBy||row.changedBy===filters.changedBy)
   &&(!filters.from||calgary>=filters.from)&&(!filters.to||calgary<=filters.to)
   &&(!filters.academicYear||row._years.includes(filters.academicYear)||row._ranges.some(([start,end])=>overlapsYear(start,end,filters.academicYear)))
   &&terms.every(term=>haystack.includes(term));
 });
}
const publicPersonalRow=(row,academicYear)=>({rowId:row.rowId,changeDate:row.changeDate,category:row.category,summary:row.summary,changedBy:row.changedBy,academicYear});
const PERSONAL_COVERAGE=Object.freeze([
 'History for faculty profile, AFC and DOE changes is available from October 5, 2026.',
 'HICC/VISC role grants and faculty record creation and activation are not shown.',
 'Special Leave deduction confirmations are not yet shown in this personal history.',
 'AFC entries show dates, status and a general reason only. Purposes, office notes and AFC documents are not shown.',
 'A change is shown only when the recorded audit proves that it affected you. Changes made by other authorized users are included.'
]);
module.exports={CATEGORIES,AFC_REASON_LABELS,PERSONAL_COVERAGE,projectPersonalEvent,filterPersonalRows,publicPersonalRow,validYear};
