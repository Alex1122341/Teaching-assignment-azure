'use strict';
// Faculty UX PR 4 (H07–H11, Q8 and the PR 4 decisions): personal My Change History.
const test=require('node:test'),assert=require('node:assert/strict');
const personal=require('../src/history/change-history-personal');
const {createChangeHistoryApi,normalizeFilters}=require('../src/history/change-history-api');
const {renderHistoryExport}=require('../src/history/change-history-export');
const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const me={uid:'faculty-a',role:'faculty',facultyId:A,admin:false};
let n=0;const ev=extra=>({source:'audit',eventId:'e'+(++n),occurredAtUtc:'2026-10-20T16:00:00Z',actorName:'Jordan Office',beforeJson:null,afterJson:null,metadataJson:null,contextJson:null,...extra});
const session=(facultyId,extra={})=>({academicYear:'2026-27',courseCode:'VTMD 306',topic:'Cardiology',date:'2026-10-05',startTime:'09:00:00',endTime:'10:00:00',assignments:[{facultyId,sourceFacultyName:'Avery Lindqvist'}],...extra});
const one=(event,auth=me)=>personal.projectPersonalEvent(event,auth);

test('teaching: own session changes become readable Teaching Assignment summaries; others are excluded',()=>{
 const moved=ev({eventType:'session_updated',entityType:'session',beforeJson:JSON.stringify(session(A)),afterJson:JSON.stringify(session(A,{date:'2026-10-12'}))});
 assert.deepEqual(one(moved).map(r=>[r.category,r.summary]),[['Teaching Assignment','VTMD 306: Session date changed from October 5, 2026 to October 12, 2026.']]);
 const added=ev({eventType:'session_assignments_replaced',entityType:'session',beforeJson:JSON.stringify(session(B)),afterJson:JSON.stringify(session(A))});
 assert.equal(one(added)[0].summary,'Teaching assignment added to VTMD 306.');
 const other=ev({eventType:'session_updated',entityType:'session',beforeJson:JSON.stringify(session(B)),afterJson:JSON.stringify(session(B,{date:'2026-10-12'}))});
 assert.deepEqual(one(other),[]);
});
test('working schedule rows sit under AFC as "Working schedule updated" with a short description, never as AFC requests',()=>{
 const activity={facultyId:A,label:'CCC',category:'ccc',startDate:'2026-11-02',endDate:'2026-11-02'};
 const ccc=one(ev({source:'work',eventType:'ccc_activity_added',entityType:'calendar_activity',afterJson:JSON.stringify(activity)}));
 assert.deepEqual(ccc.map(r=>[r.category,r.summary]),[['AFC','Working schedule updated: CCC day added (November 2, 2026).']]);
 const opa=one(ev({source:'work',eventType:'calendar_activity_import_committed',entityType:'calendar_activity',afterJson:JSON.stringify({...activity,label:'OPA',category:'opa'})}));
 assert.match(opa[0].summary,/^Working schedule updated: OPA activity imported/);
 const time=one(ev({source:'work',eventType:'calendar_activity_time_resolved',entityType:'calendar_activity',contextJson:JSON.stringify({facultyId:A,workActivity:{date:'2026-11-03'}}),afterJson:JSON.stringify({date:'2026-11-03',startTime:'08:00'})}));
 assert.match(time[0].summary,/Activity time corrected/);
 for(const row of [...ccc,...opa,...time])assert.doesNotMatch(row.summary,/request|approv/i);
});
test('AFC: own dates, status and a faculty-safe reason only; no purpose, notes or document events',()=>{
 const submitted=one(ev({eventType:'afc_request_submitted',entityType:'afc_request',metadataJson:JSON.stringify({facultyId:A}),afterJson:JSON.stringify({facultyId:A,startDate:'2026-11-05',endDate:'2026-11-06',reasonCode:'medical',purpose:'Surgery recovery',notes:'Private office note',status:'submitted'})}));
 assert.deepEqual(submitted.map(r=>[r.category,r.summary]),[['AFC','AFC request submitted: November 5, 2026 – November 6, 2026 (Leave).']]);
 assert.doesNotMatch(JSON.stringify(submitted),/Surgery|Private office|medical/i);
 const travel=one(ev({eventType:'afc_dates_changed',entityType:'afc_record',beforeJson:JSON.stringify({facultyId:A,startDate:'2026-11-05',endDate:'2026-11-06',reasonCode:'university_travel'}),afterJson:JSON.stringify({facultyId:A,startDate:'2026-11-12',endDate:'2026-11-13',reasonCode:'university_travel',notes:'Office'})}));
 assert.equal(travel[0].summary,'AFC dates changed from November 5, 2026 – November 6, 2026 to November 12, 2026 – November 13, 2026 (University Travel).');
 for(const reason of ['mat','special'])assert.match(one(ev({eventType:'afc_record_created',entityType:'afc_record',afterJson:JSON.stringify({facultyId:A,startDate:'2026-12-01',endDate:'2026-12-02',reasonCode:reason})}))[0].summary,/\(Leave\)\.$/);
 assert.match(one(ev({eventType:'afc_record_created',entityType:'afc_record',afterJson:JSON.stringify({facultyId:A,startDate:'2026-12-01',endDate:'2026-12-02',ReasonCode:'unexpected_code'})}))[0].summary,/\(Absence\)\.$/);
 for(const type of ['afc_form_uploaded','afc_form_linked','afc_special_leave_deduction_confirmed'])assert.deepEqual(one(ev({eventType:type,entityType:'afc_form',metadataJson:JSON.stringify({facultyId:A}),afterJson:JSON.stringify({facultyId:A,fileName:'Form.pdf'})}),{...me,admin:true}),[]);
 assert.deepEqual(one(ev({eventType:'afc_request_submitted',entityType:'afc_request',metadataJson:JSON.stringify({facultyId:B}),afterJson:JSON.stringify({facultyId:B,startDate:'2026-11-05',endDate:'2026-11-06'})})),[]);
});
test('Workload (Q8): numeric before/after values; Office override reasons and notes become a neutral summary',()=>{
 const target=one(ev({source:'doe',eventType:'faculty_doe_target_updated',entityType:'faculty_doe_target',facultyId:A,academicYear:'2026-27',beforeJson:JSON.stringify({contractTeachingDoe:50,overrideDoe:45,overrideReason:'Medical accommodation',overrideNotes:'HR file 12'}),afterJson:JSON.stringify({contractTeachingDoe:45,overrideDoe:40,overrideReason:'Updated medical accommodation',overrideNotes:'HR file 13'})}));
 assert.deepEqual(target.map(r=>[r.category,r.summary]),[['Workload','Contract Teaching DOE changed from 50% to 45%.'],['Workload','Office Teaching target updated from 45% to 40%.']]);
 assert.doesNotMatch(JSON.stringify(target),/Medical|HR file/);
 const reasonOnly=one(ev({source:'doe',eventType:'faculty_doe_target_updated',entityType:'faculty_doe_target',facultyId:A,academicYear:'2026-27',beforeJson:JSON.stringify({overrideDoe:40,overrideReason:'Old'}),afterJson:JSON.stringify({overrideDoe:40,overrideReason:'Confidential new reason'})}));
 assert.deepEqual(reasonOnly.map(r=>r.summary),['Office Teaching target adjusted.']);
 const manual=one(ev({source:'doe',eventType:'manual_doe_updated',entityType:'manual_doe_assignment',facultyId:A,academicYear:'2026-27',beforeJson:'{"DoeValue":1,"Notes":"Own note"}',afterJson:'{"DoeValue":2,"Notes":"New own note"}'}));
 assert.deepEqual(manual.map(r=>r.summary),['Manual workload adjustment changed from 1 to 2.']);
 assert.deepEqual(one(ev({source:'doe',eventType:'faculty_doe_target_updated',entityType:'faculty_doe_target',facultyId:B,academicYear:'2026-27',beforeJson:'{"overrideDoe":1}',afterJson:'{"overrideDoe":2}'}),{...me,admin:true}),[],'an administrator account still sees only its own record');
});
test('profile and roles: own record by field category, no internal identifiers',()=>{
 const rows=one(ev({eventType:'FacultyUpdated',entityType:'Faculty',entityId:A,beforeJson:JSON.stringify({rank:'Assistant Professor',fte:1,contractTeachingDoe:40,reportsToFacultyId:B}),afterJson:JSON.stringify({rank:'Associate Professor',fte:0.8,contractTeachingDoe:45,reportsToFacultyId:'cccccccc-cccc-4ccc-8ccc-cccccccccccc'})}));
 assert.deepEqual(rows.map(r=>[r.category,r.summary]),[['Personal or Background Information','Rank changed from Assistant Professor to Associate Professor.'],['Workload','FTE changed from 1 to 0.8.'],['Personal or Background Information','Reports-to manager updated.'],['Workload','Contracted Teaching changed from 40% to 45%.']]);
 assert.doesNotMatch(JSON.stringify(rows.map(r=>personal.publicPersonalRow(r,'2026-27'))),/bbbbbbbb|cccccccc|aaaaaaaa/);
 assert.equal(one(ev({eventType:'FacultyDeactivated',entityType:'Faculty',entityId:A}))[0].summary,'Faculty record deactivated.');
 assert.deepEqual(one(ev({eventType:'FacultyUpdated',entityType:'Faculty',entityId:B,beforeJson:'{"rank":"A"}',afterJson:'{"rank":"B"}'})),[]);
 const roles=one(ev({eventType:'role_periods_updated',entityType:'role_assignment',contextJson:JSON.stringify({facultyId:A,academicYear:'2026-27'}),metadataJson:JSON.stringify({beforePeriods:[],afterPeriods:[{start:'2026-09-01'}]})}));
 assert.deepEqual(roles.map(r=>[r.category,r.summary]),[['Roles & Appointments','Role appointment dates updated.']]);
});
test('changed by shows the recorded name or "Not recorded", never an identifier or email',()=>{
 const base={eventType:'FacultyUpdated',entityType:'Faculty',entityId:A,beforeJson:'{"rank":"A"}',afterJson:'{"rank":"B"}'};
 assert.equal(one(ev({...base,actorName:'Jordan Office'}))[0].changedBy,'Office, Jordan');
 for(const actorName of [null,'','someone@example.test','dddddddd-dddd-4ddd-8ddd-dddddddddddd'])assert.equal(one(ev({...base,actorName}))[0].changedBy,'Not recorded');
});
test('filters: category, changed by, inclusive Calgary dates and keyword',()=>{
 const rows=[
  ...one(ev({eventType:'FacultyUpdated',entityType:'Faculty',entityId:A,occurredAtUtc:'2026-11-01T05:30:00Z',beforeJson:'{"rank":"A"}',afterJson:'{"rank":"B"}'})),
  ...one(ev({eventType:'FacultyUpdated',entityType:'Faculty',entityId:A,occurredAtUtc:'2026-11-01T07:30:00Z',actorName:'Riley Other',beforeJson:'{"fte":1}',afterJson:'{"fte":0.8}'}))];
 assert.equal(personal.filterPersonalRows(rows,{to:'2026-10-31'}).length,1,'05:30 UTC on Nov 1 is October 31 in Calgary');
 assert.equal(personal.filterPersonalRows(rows,{from:'2026-11-01',to:'2026-11-01'}).length,1,'end date is inclusive');
 assert.equal(personal.filterPersonalRows(rows,{category:'Workload'})[0].summary,'FTE changed from 1 to 0.8.');
 assert.equal(personal.filterPersonalRows(rows,{changedBy:'Other, Riley'}).length,1);
 assert.equal(personal.filterPersonalRows(rows,{keyword:'rank'}).length,1);
});
test('a prior-year record corrected after May 1 keeps its academic year and shows the actual correction date',()=>{
 const correction=ev({eventType:'afc_dates_changed',entityType:'afc_record',occurredAtUtc:'2026-06-15T17:00:00Z',beforeJson:JSON.stringify({facultyId:A,startDate:'2026-03-10',endDate:'2026-03-11',reasonCode:'vacation'}),afterJson:JSON.stringify({facultyId:A,startDate:'2026-03-12',endDate:'2026-03-13',reasonCode:'vacation'})});
 const doe=ev({source:'doe',eventType:'faculty_doe_target_updated',entityType:'faculty_doe_target',facultyId:A,academicYear:'2025-26',occurredAtUtc:'2026-06-15T17:00:00Z',beforeJson:'{"contractTeachingDoe":40}',afterJson:'{"contractTeachingDoe":42}'});
 const rows=[...one(correction),...one(doe)];
 assert.equal(personal.filterPersonalRows(rows,{academicYear:'2025-26'}).length,2);
 assert.equal(personal.filterPersonalRows(rows,{academicYear:'2026-27'}).length,0);
 assert.ok(rows.every(r=>r.changeDate==='2026-06-15T17:00:00.000Z'));
});
test('filters for the personal scope are closed, and other scopes keep their existing filters',()=>{
 const now=Date.parse('2026-12-09T19:00:00Z');
 assert.deepEqual(normalizeFilters({scope:'personal'},now),{scope:'personal',academicYear:'2026-27'});
 assert.equal(normalizeFilters({scope:'personal',start:'2026-01-01'},now),null);
 assert.equal(normalizeFilters({scope:'personal',category:'Something else'},now),null);
 assert.equal(normalizeFilters({scope:'personal',from:'2026-11-02',to:'2026-11-01'},now),null);
 assert.ok(normalizeFilters({scope:'personal',from:'2026-11-01',to:'2026-11-01',category:'AFC'},now));
 assert.equal(normalizeFilters({scope:'mine',category:'AFC'},now),null);
 assert.ok(normalizeFilters({scope:'mine',start:'2026-01-01',end:'2026-12-01'},now));
});
function apiWith(events,{role='faculty',facultyId=A}={}){
 const calls=[];
 const api=createChangeHistoryApi({verifyToken:async()=>({uid:'faculty-a'}),findUser:async()=>({firebaseUid:'faculty-a',baseRole:role,facultyId,active:true,mustChangePassword:false,email:'a@example.test',displayName:'A'}),
  repository:{list:async args=>{calls.push(args);return events[args.scope]||[];}},clock:()=>Date.parse('2026-12-09T19:00:00Z'),randomId:(()=>{let i=0;return ()=>`00000000-0000-4000-8000-${String(++i).padStart(12,'0')}`;})()});
 return {api,calls};
}
test('API: personal query reads own teaching and own records, dedupes, sorts newest first and exports the same safe rows',async()=>{
 const ccc=ev({source:'work',eventType:'ccc_activity_added',entityType:'calendar_activity',occurredAtUtc:'2026-11-03T16:00:00Z',afterJson:JSON.stringify({facultyId:A,label:'CCC',category:'ccc',startDate:'2026-11-02',endDate:'2026-11-02'})});
 const afc=ev({eventType:'afc_request_submitted',entityType:'afc_request',occurredAtUtc:'2026-11-04T16:00:00Z',metadataJson:JSON.stringify({facultyId:A}),afterJson:JSON.stringify({facultyId:A,startDate:'2026-11-05',endDate:'2026-11-06',reasonCode:'vacation',purpose:'Family trip PRIVATE',status:'submitted'})});
 const old=ev({eventType:'FacultyUpdated',entityType:'Faculty',entityId:A,occurredAtUtc:'2026-10-06T16:00:00Z',beforeJson:'{"rank":"A"}',afterJson:'{"rank":"B"}'});
 const {api,calls}=apiWith({mine:[ccc],dashboard:[ccc,afc,old]});
 const result=await api.query('token',{scope:'personal'});
 assert.equal(result.status,200);
 assert.deepEqual(calls.map(c=>c.scope),['mine','dashboard']);
 assert.equal(calls[1].startUtc,'2026-10-05T00:00:00.000Z');
 assert.deepEqual(result.body.rows.map(r=>r.category),['AFC','AFC','Personal or Background Information'],'newest first; the CCC event appears once');
 assert.deepEqual(Object.keys(result.body.rows[0]).sort(),['academicYear','category','changeDate','changedBy','rowId','summary']);
 assert.deepEqual(result.body.facets.categories,personal.CATEGORIES);assert.ok(result.body.facets.academicYears.includes('2026-27'));
 assert.ok(result.body.coverage.includes('HICC/VISC role grants and faculty record creation and activation are not shown.'));
 assert.doesNotMatch(JSON.stringify(result.body),/PRIVATE|example\.test|aaaaaaaa/);
 for(const format of ['csv','xlsx']){const file=await api.export('token',{snapshot:result.body.snapshot,format});assert.equal(file.status,200);assert.match(file.body.fileName,/^paws-my-change-history\./);}
 const csv=Buffer.from((await api.export('token',{snapshot:result.body.snapshot,format:'csv'})).body.fileBase64,'base64').toString('utf8');
 assert.match(csv,/"Date of Change \(Calgary\)","Change Category","What Changed\?","Changed By","Academic year"/);assert.match(csv,/"2026-11-04","AFC","AFC request submitted: November 5, 2026 – November 6, 2026 \(Vacation\)\."/);
 assert.doesNotMatch(csv,/PRIVATE|purpose|example\.test/i);
 const filtered=await api.query('token',{scope:'personal',category:'Personal or Background Information'});assert.equal(filtered.body.total,1);
 const archive=await api.query('token',{scope:'personal',academicYear:'2025-26'});assert.equal(archive.body.total,0);
});
test('API: personal history requires a linked faculty profile, and an administrator account sees only its own record',async()=>{
 assert.match((await apiWith({},{facultyId:null}).api.query('token',{scope:'personal'})).body.error.code,/FACULTY_LINK_REQUIRED$/);
 const other=ev({eventType:'FacultyUpdated',entityType:'Faculty',entityId:B,beforeJson:'{"rank":"A"}',afterJson:'{"rank":"B"}'});
 const own=ev({eventType:'FacultyUpdated',entityType:'Faculty',entityId:A,beforeJson:'{"rank":"A"}',afterJson:'{"rank":"B"}'});
 const result=await apiWith({dashboard:[other,own]},{role:'adfa_general'}).api.query('token',{scope:'personal'});
 assert.equal(result.body.total,1);
});
test('the personal export uses only the four personal columns plus academic year',async()=>{
 const file=await renderHistoryExport([{rowId:'r',changeDate:'2026-11-01T05:30:00Z',category:'AFC',summary:'=cmd',changedBy:'Office, Jordan',academicYear:'2026-27'}],'csv',{personal:true});
 const text=file.bytes.toString('utf8');assert.match(text,/"2026-10-31","AFC","'=cmd","Office, Jordan","2026-27"/);
});
