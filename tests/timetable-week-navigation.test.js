'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const source=require('../test-support/source-function');

function move(semester,week,delta,{winter=new Date(2032,0,5),mode='week'}={}){
  const state={
    selectedSemester:semester,selectedWeek:week,viewMode:mode,WEEK_COUNT:9,
    FALL_BASE_MONDAY:new Date(2031,8,1),WINTER_BASE_MONDAY:winter,
    document:{querySelectorAll:()=>[]},$:()=>({}),
    renderWeekControls(){},syncWeekUI(){},refreshSessionScope(){}
  };
  const functions=['pad','ymd','sqlAcademicYearForDate','selectSemester','moveCalendar'];
  vm.runInNewContext(functions.map(name=>source('timetable.js',name)).join('\n')+'\nmoveCalendar('+delta+')',state);
  return [state.selectedSemester,state.selectedWeek];
}

test('week arrows cross the configured Fall/Winter boundary in both directions',()=>{
  assert.deepEqual(move('fall',9,1),['winter',1]);
  assert.deepEqual(move('winter',1,-1),['fall',9]);
  assert.deepEqual(move('winter',1,1),['winter',2]);
});
test('week arrows stay bounded without a valid paired term and outside the transition',()=>{
  for(const winter of [null,new Date(NaN),new Date(2033,0,3)]){
    assert.deepEqual(move('fall',9,1,{winter}),['fall',9]);
  }
  assert.deepEqual(move('spring',9,1),['spring',9]);
  assert.deepEqual(move('winter',9,1),['winter',9]);
  assert.deepEqual(move('fall',1,-1),['fall',1]);
  assert.deepEqual(move('fall',9,1,{mode:'month'}),['fall',9]);
  assert.deepEqual(move('fall',9,1,{mode:'list'}),['fall',9]);
});
