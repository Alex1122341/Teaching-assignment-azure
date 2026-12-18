'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {createAssignCommands}=require('./assign-doe.cjs');
function env(){
 const state={working:[],published:[],outbound:[],workingDoe:0,publishedDoe:0};
 const row={academicYear:'2026-27',date:'2027-01-05',start:'09:00',end:'10:00',course:'TEST',type:'LAB',group:'A'};
 const source={...row,id:'dvm-a',version:'s1',suggestions:['External Name']}, paws={...row,id:'paws-a',version:'p1'};
 const link={sourceId:'dvm-a',pawsId:'paws-a',sourceVersion:'s1',pawsVersion:'p1',status:'approved'};
 const journal=new Map();
 const cmd=createAssignCommands({
  readLinked:async()=>({source,paws,link}),
  commitWorkingAndDoe:async p=>{
   if(journal.has(p.commandId)){
    const old=journal.get(p.commandId);if(JSON.stringify(old.input)!==JSON.stringify(p))throw Error('Replay conflict');return old.result;
   }
   const workingDoe=p.assignments.length*2;state.working=p.assignments;state.workingDoe=workingDoe;
   const result={workingDoe,receipt:p.commandId};journal.set(p.commandId,{input:p,result});return result;
  }
 });
 return {state,source,paws,cmd};
}
test('approved Assign returns Working DOE immediately and does not modify published rollups or send anything',async()=>{
 const {state,cmd}=env();
 const args={commandId:'one',sourceId:'dvm-a',assignments:[{facultyId:'local-faculty',teachingRole:'Primary'}]};
 const a1=await cmd.assign(args);a.equal(a1.workingDoe,2);
 a.deepEqual(await cmd.assign(args),a1);
 a.equal(state.workingDoe,2);a.equal(state.publishedDoe,0);a.deepEqual(state.published,[]);a.deepEqual(state.outbound,[]);
});
test('no automatic credit for missing or unapproved links; a stale source leaves existing local work alone',async()=>{
 const {state,cmd,source}=env();
 const args={commandId:'one',sourceId:'dvm-a',assignments:[{facultyId:'local-faculty',teachingRole:'Primary'}]};
 await cmd.assign(args);source.version='s2';
 await a.rejects(()=>cmd.assign({...args,commandId:'two',assignments:[{facultyId:'changed',teachingRole:'Primary'}]}),/recheck/i);
 a.equal(state.workingDoe,2);a.deepEqual(state.outbound,[]);
});

test('an unapproved candidate never receives a working mutation or DOE credit',async()=>{
 let commits=0;
 const cmd=createAssignCommands({readLinked:async()=>({link:{status:'review-match'}}),commitWorkingAndDoe:async()=>{commits++;}});
 await a.rejects(()=>cmd.assign({commandId:'x',sourceId:'s',assignments:[{facultyId:'f',teachingRole:'Primary'}]}),/approved link/i);
 a.equal(commits,0);
});
