'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createSqlDashboardRepository}=require('../src/data/sql-dashboard-repository');
const {createSqlDoeWorksheetRepository}=require('../src/data/sql-doe-worksheet-repository');
const uid='11111111-1111-4111-8111-111111111111',year='2026-27';
test('Faculty detail renders authoritative recorded zero, reviewed missing and a 2h Lecture fact without legacy substitution',async()=>{
 const base={sessionId:'s',sessionAssignmentId:'a',facultyId:uid,academicYear:year,teachingRole:'Lecture',sessionType:'LEC',creditedHours:2,doeCredit:4};
 const db={query:async sql=>{
  if(sql.includes('AS storedDisplayName'))return [{facultyId:uid}];
  if(sql.includes('AS sessionalLabel')) return [0,null,.6].map((n,i)=>({...base,sessionAssignmentId:String(i),annualFactId:'active',annualResult:n,annualStatus:n===null?'needs_review':'calculated',annualRuleKey:'lecture'}));
  return [];
 }};
 const detail=await createSqlDashboardRepository(db).facultyById({facultyId:uid,academicYear:year});
 assert.deepEqual(detail.teachingAssignments.map(a=>a.effectiveDoeCredit),[0,null,.6]);
 assert.deepEqual(detail.teachingAssignments.map(a=>a.doeCredit),[0,null,.6]);
 assert.deepEqual(detail.teachingAssignments.map(a=>a.doeSource),['annual_ledger','annual_ledger','annual_ledger']);
});
test('Worksheet reads a promoted session assignment from one slot, not separate annual and anti-join snapshots',async()=>{
 const fact={assignmentFactId:'a',facultyId:uid,sessionAssignmentId:'a',category:'teaching',sourceEntityType:'session_assignment',sourceEntityId:'a',resultDoe:.6,calculationStatus:'calculated',active:true};
 const legacy={facultyId:uid,sessionAssignmentId:'a',sessionId:'s',doeCredit:.6,teachingRole:'Lecture',sessionType:'LEC',creditedHours:2};
 for(const factSeen of [true,false]){
 const db={query:async sql=>{
  if(sql.includes('FROM paws.Faculty AS f'))return [{facultyId:uid}];
  if(/^\s*SELECT a\.AssignmentFactId/.test(sql))return sql.includes('a.SessionAssignmentId IS NULL')?[]:factSeen?[fact]:[];
  if(sql.includes('FROM paws.SessionAssignment AS sa'))return sql.includes('JOIN paws.DoeAssignmentFact')?[{...legacy,...fact}]:factSeen?[legacy]:[];
  return [];
 }};
 const out=await createSqlDoeWorksheetRepository(db).getFacultyWorksheetSource(uid,year);
 assert.deepEqual(out.lines.map(l=>l.resultDoe),[.6]);
 }});

test('future years cannot borrow the historical rate; stored credit, a recorded zero and a current review stay distinct',()=>{
 const {teachingEvidence}=require('../src/data/sql-doe-assignment-repository');
 const base={teachingRole:'Lecture',sessionType:'LEC',creditedHours:2};
 assert.equal(teachingEvidence(base,'2026-27').effectiveDoe,.6);
 assert.equal(teachingEvidence(base,'2027-28').effectiveDoe,null);
 assert.equal(teachingEvidence({...base,doeCredit:0},'2027-28').effectiveDoe,0);
 assert.equal(teachingEvidence({...base,doeCredit:.7},'2025-26').effectiveDoe,.7);
 assert.equal(teachingEvidence({...base,doeCredit:.7,annualFactId:'a',annualStatus:'needs_review'},year).effectiveDoe,null);
});
test('fractional teaching credits round at each SQL ledger row, including exact decimal ties and zeros',()=>{
 const {sumTeachingCredits,ledgerTeachingCredit}=require('../src/doe/doe-calculation-service');
 assert.equal(ledgerTeachingCredit(10/60*.19),.031667);
 assert.equal(sumTeachingCredits([10/60*.19,10/60*.19]),.063334);
 assert.equal(ledgerTeachingCredit(.5000005),.500001);
 assert.equal(ledgerTeachingCredit(4.9e-7),0);
 assert.equal(ledgerTeachingCredit(-5e-7),-.000001);
 assert.equal(ledgerTeachingCredit(0),0);
 assert.ok(Number.isNaN(ledgerTeachingCredit(null)));
 assert.ok(Number.isNaN(ledgerTeachingCredit(1000000)));
});

test('legacy non-credit session does not discard explicit historical evidence',()=>{
 const {teachingEvidence}=require('../src/data/sql-doe-assignment-repository');
 for(const amount of [0,.13]){
   const evidence=teachingEvidence({sessionType:'Quiz/Midterm',doeCredit:amount},year);
   assert.equal(evidence.applicable,true);assert.equal(evidence.effectiveDoe,amount);
   assert.equal(evidence.source,'stored');
 }
 const missing=teachingEvidence({sessionType:'Quiz/Midterm',doeCredit:null},year);
 assert.equal(missing.applicable,false);assert.equal(missing.effectiveDoe,null);
});
