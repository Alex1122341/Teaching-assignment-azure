'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {createAssignCommands}=require('./assign-doe.cjs');
function env(){
 const state={working:[],published:[],outbound:[],workingDoe:0,publishedDoe:0};
 const row={academicYear:'2026-27',date:'2027-01-05',start:'09:00',end:'10:00',course:'TEST',type:'LAB',group:'A'};
 const source={...row,id:'dvm-a',version:'s1',suggestions:['External Name']}, paws={...row,id:'paws-a',version:'p1'};
 const link={sourceId:'dvm-a',pawsId:'paws-a',sourceVersion:'s1',pawsVersion:'p1',status:'approved'};
 const journal=new Map();
 let writes=0;
 const readLinked=async()=>({source,paws,link});
 const apply=async p=>{
  writes++;
  const workingDoe=p.assignments.length*2;state.working=p.assignments;state.workingDoe=workingDoe;
  paws.version='p'+(writes+1);
  return {workingDoe,receipt:p.commandId};
 };
 const instance=(actor='owner')=>createAssignCommands({
  withWorkingTransaction:async work=>work({
   readLinked,
   findReceipt:async id=>journal.get(JSON.stringify([actor,id])),
   commitWorkingAndDoe:async (p,intent)=>{
    const result=await apply(p);
    journal.set(JSON.stringify([actor,p.commandId]),{intent,result});
    return result;
   }
  })
 });
 return {state,source,paws,link,cmd:instance(),instance,writes:()=>writes};
}
test('approved Assign returns Working DOE immediately and does not modify published rollups or send anything',async()=>{
 const {state,cmd,instance,writes}=env();
 const args={commandId:'one',sourceId:'dvm-a',assignments:[{facultyId:'local-faculty',teachingRole:'Primary'}]};
 const a1=await cmd.assign(args);a.equal(a1.workingDoe,2);
 // The first response may have been lost. Retry with a fresh handler after the row version advances.
 a.deepEqual(await instance().assign(args),a1);
 a.equal(writes(),1);
 a.equal(state.workingDoe,2);a.equal(state.publishedDoe,0);a.deepEqual(state.published,[]);a.deepEqual(state.outbound,[]);
});
test('no automatic credit for missing or unapproved links; a stale source leaves existing local work alone',async()=>{
 const {state,cmd,source}=env();
 const args={commandId:'one',sourceId:'dvm-a',assignments:[{facultyId:'local-faculty',teachingRole:'Primary'}]};
 await cmd.assign(args);source.version='s2';
 await a.rejects(()=>cmd.assign({...args,commandId:'two',assignments:[{facultyId:'changed',teachingRole:'Primary'}]}),/recheck/i);
 a.equal(state.workingDoe,2);a.deepEqual(state.outbound,[]);
});

test('receipt replays are actor-scoped, and the same command ID cannot change its intent',async()=>{
 const {cmd,instance,writes}=env();
 const args={commandId:'one',sourceId:'dvm-a',assignments:[{facultyId:'f',teachingRole:'Primary'}]};
 await cmd.assign(args);
 await a.rejects(()=>cmd.assign({...args,assignments:[{facultyId:'other',teachingRole:'Primary'}]}),/replay conflict/i);
 await a.rejects(()=>cmd.assign({...args,sourceId:'dvm-other'}),/replay conflict/i);
 await a.rejects(()=>instance('another-owner').assign(args),/recheck/i);
 a.equal(writes(),1);
});
test('an unapproved candidate never receives a working mutation or DOE credit',async()=>{
 let commits=0;
 const ctx={readLinked:async()=>({link:{status:'review-match'}}),commitWorkingAndDoe:async()=>{commits++;},findReceipt:async()=>undefined};
 const cmd=createAssignCommands({withWorkingTransaction:async work=>work(ctx)});
 await a.rejects(()=>cmd.assign({commandId:'x',sourceId:'s',assignments:[{facultyId:'f',teachingRole:'Primary'}]}),/approved link/i);
 a.equal(commits,0);
});
