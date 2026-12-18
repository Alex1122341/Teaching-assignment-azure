'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createDashboardApi}=require('../src/data/dashboard-api');
const id='11111111-1111-4111-8111-111111111111';
for(const role of ['owner','adfa_general','adfa_regular','administrator','developer','faculty']){
  test('Scoped AFC record edit for '+role,async()=>{
    const calls=[];
    const api=createDashboardApi({
      verifyToken:async()=>({uid:'fixture'}),
      findUser:async()=>({baseRole:role,active:true,facultyId:id}),
      ownerRecordEdit:true,
      writeRepository:{updateAfcDates:async row=>{calls.push(row);return row;}}
    });
    const allowed=['owner','adfa_general'].includes(role);
    const caps=await api.afcRecordWriteCapabilities('token');
    assert.equal(caps.body.writeCapabilities?.afcEdit===true,allowed);
    const payload={sourceKind:'manual',expectedVersion:'0000000000000001',startDate:'2026-01-10',endDate:'2026-01-11'};
    const edit=input=>api.updateAfcRecordDates('token',id,input);
    assert.equal((await edit(payload)).status,allowed?200:role==='faculty'?403:503);
    if(allowed){
      assert.equal((await edit({...payload,sourceKind:'request'})).status,400);
      assert.equal((await edit({...payload,expectedVersion:''})).status,400);
      assert.equal((await edit({...payload,endDate:'2026-01-09'})).status,400);
      assert.equal(calls[0].actorFirebaseUid,'fixture');
    }
    assert.equal(calls.length,allowed?1:0);
  });
}
