'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {createWorkingSchedule}=require('./working.cjs');
const v=(id,version='v1',requiredInstructors=1)=>({id,version,requiredInstructors,suggestions:[{source:'finalized',label:'DVM suggestion'}]});
const enrollment=()=>createWorkingSchedule({sessions:[v('one'),v('two')],allowedFacultyIds:['paws-a','paws-b']});
test('local assignment never calls an external service and does not update published state',()=>{
 const view=enrollment();
 a.deepEqual(view.display('one'),{suggestions:[{source:'finalized',label:'DVM suggestion'}],draft:[],published:[]});
 view.save('one',['paws-a']);view.save('two',['paws-b']);
 a.deepEqual(view.display('one').draft,['paws-a']);
 a.deepEqual(view.display('one').published,[]);
 a.throws(()=>view.save('one',['external-name']),/Unknown PAWS Faculty/);
 a.throws(()=>view.save('one',['paws-a','paws-a']),/Duplicate/);
});
test('one publish preparation creates only an atomic instructor envelope from the selected drafts',()=>{
 const view=enrollment();
 view.save('one',['paws-a']);view.save('two',['paws-b']);
 const batch=view.preparePublish({batchId:'batch-101',ids:['two','one'],latestSessions:[v('one'),v('two')]});
 a.deepEqual(batch,{batchId:'batch-101',assignments:[{sessionId:'one',sourceVersion:'v1',facultyIds:['paws-a']},{sessionId:'two',sourceVersion:'v1',facultyIds:['paws-b']}]});
 a.deepEqual(view.display('one').published,[]);
});
test('a missing or changed session stops the selected batch without touching the users draft',()=>{
 const view=enrollment();
 view.save('one',['paws-a']);view.save('two',['paws-b']);
 for(const latest of [[v('one')],[v('one'),v('two','v2')]])a.throws(()=>view.preparePublish({batchId:'batch-1',ids:['one','two'],latestSessions:latest}),/recheck/i);
 a.deepEqual(view.display('two').draft,['paws-b']);
 a.deepEqual(view.display('two').published,[]);
});
test('unknown and underfilled or overfilled instructor slots are never marked Publish-ready',()=>{
 const view=createWorkingSchedule({sessions:[v('one','v1',null),v('two','v1',2),v('three')],allowedFacultyIds:['paws-a','paws-b']});
 view.save('one',['paws-a']);view.save('two',['paws-a']);view.save('three',['paws-a','paws-b']);
 for (const id of ['one','two','three'])a.throws(()=>view.preparePublish({batchId:'id',ids:[id],latestSessions:[v('one','v1',null),v('two','v1',2),v('three')]}),/staffing/i);
});
test('an existing published assignment stays unchanged when saved or staged for replacement',()=>{
 const view=createWorkingSchedule({sessions:[v('one')],allowedFacultyIds:['paws-a','paws-b'],published:{one:['paws-a']}});
 view.save('one',['paws-b']);view.preparePublish({batchId:'id',ids:['one'],latestSessions:[v('one')]});
 a.deepEqual(view.display('one').published,['paws-a']);
});

test('a lost receipt retries the exact staged batch even if the PAWS draft later changes',()=>{
 const view=enrollment();view.save('one',['paws-a']);
 const input={batchId:'receipt-lost',ids:['one'],latestSessions:[v('one')]};
 const original=view.preparePublish(input);view.save('one',['paws-b']);
 a.deepEqual(view.preparePublish(input),original);
 a.deepEqual(view.display('one').draft,['paws-b']);
 a.throws(()=>view.preparePublish({...input,ids:['two']}),/already used/);
 a.deepEqual(view.preparePublish({...input,batchId:'next'}).assignments[0].facultyIds,['paws-b']);
});
