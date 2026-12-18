'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const source=require('../test-support/source-function');
function fixture({block=true,grid=true,covered=true,otherAccount=false,weekend=false}={}){
 const session={id:'subgroup-b',date:weekend?'2026-08-29':'2026-08-24',start:'09:30',end:'10:30'};
 const calls=[],actor={uid:'office'};
 const node={dataset:{sessionId:'representative-a'},setAttribute:(...a)=>calls.push(a),focus:o=>calls.push(['focus',o]),scrollIntoView:o=>calls.push(['scroll',o])};
 const stub={value:'',classList:{toggle(){}}};
 const ctx=vm.createContext({
  currentUser:actor,ensureAllSessions:async()=>{if(otherAccount)ctx.currentUser={uid:'other'};return[session];},
  calendarTimingDisposition:()=>({disposition:grid?'grid':'invalid'}),parseYmd:s=>new Date(s+'T00:00:00'),ymd:date=>date.toISOString().slice(0,10),
  academicPositionForDate:()=>({semester:'fall',week:1}),weekStart:()=>new Date(covered?'2026-08-24T00:00:00':'2026-08-17T00:00:00'),
  addDays:(d,i)=>new Date(+d+i*86400000),WEEK_COUNT:17,
  document:{querySelectorAll:()=>[]},$:(id)=>id==='calendar-body'?{querySelectorAll:()=>block?[node]:[]}:stub,
  activityTypeFilter:{reset(){}},selectedCourses:new Set(),populateCourseFilter(){},renderWeekControls(){},syncWeekUI(){},
  refreshSessionScope:async()=>true,setViewButtons:()=>calls.push(['view']),render:()=>calls.push(['render']),
  calendarDisplaySessions:()=>[{id:'representative-a',labDisplayIds:['subgroup-a','subgroup-b']}],renderedSessions:[],
  currentActorGeneration:0,selectedSemester:'spring',selectedWeek:2,selectedDayIndex:0,selectedYear:'2026-27',courseFilterActive:false,myTimetableOnly:true,teachingFilter:'my',viewMode:'month',
  toast:message=>calls.push(['notice',message]),openSessionDetail:id=>calls.push(['detail',id])
 });
 vm.runInContext(source('timetable.js','openTaskSession'),ctx);
 return{ctx,calls,reveal:()=>calls.push(['reveal'])};
}
test('jump opens the exact day and focuses the shared block for a LAB subgroup, without opening details',async()=>{
 const f=fixture();await f.ctx.openTaskSession('subgroup-b',{jumpToBlock:true,reveal:f.reveal});
 assert.equal(f.ctx.viewMode,'day');assert.equal(f.ctx.selectedDayIndex,0);
 assert.deepEqual(f.calls.map(x=>x[0]),['view','render','reveal','tabindex','focus','scroll']);
 assert.equal(f.calls.at(-1)[1].block,'center');
});
test('no block, out-of-grid time, weekend, or unsupported date never closes Tasks or shows a wrong block',async()=>{
 for(const options of [{block:false},{grid:false},{weekend:true},{covered:false}]){
  const f=fixture(options);await f.ctx.openTaskSession('subgroup-b',{jumpToBlock:true,reveal:f.reveal});
  assert.ok(f.calls.some(x=>x[0]==='notice'));
  assert.ok(!f.calls.some(x=>['reveal','focus','detail'].includes(x[0])));
 }
});
test('opening details and jumping remain separate, and an identity change cannot reveal a block',async()=>{
 let f=fixture();await f.ctx.openTaskSession('subgroup-b');
 assert.deepEqual(f.calls,[['detail','subgroup-b']]);
 f=fixture({otherAccount:true});await f.ctx.openTaskSession('subgroup-b',{jumpToBlock:true,reveal:f.reveal});
 assert.deepEqual(f.calls,[]);
});
