'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'), vm=require('node:vm');
const afc=require('../frontend/scripts/faculty-admin-afc-records');
const view=require('../frontend/scripts/dashboard-view-model');
const window={};
vm.runInNewContext(fs.readFileSync('frontend/scripts/faculty-role-periods.js','utf8'),{window});
vm.runInNewContext(fs.readFileSync('frontend/scripts/office-workspace.js','utf8'),{window});
test('One absolute override per appointment across non-contiguous periods',()=>{
  const role={roleType:'Coordinator',courseOrSubjectOrRotation:'DVM',courseName:'Health',doeMappedValue:7,doeOverrideValue:0,
    effectiveDoe:0,doeOverrideReason:'Annual review',specialNotes:'<sample>',validityPeriods:[
      {startDate:'2025-01-01',endDate:'2025-03-31'},{startDate:'2026-01-01'}]};
  const html=window.PAWS_RECORD_TABLES.table([role],{...view});
  assert.ok(html.indexOf('2026-01-01')<html.indexOf('2025-01-01'));
  assert.equal(html.match(/Absolute override/g)?.length,1);
  assert.equal(html.match(/7.00%/g)?.length,1);
  assert.match(html,/0.00%/);
  assert.match(html,/Annual review/);
  assert.match(html,/&lt;sample&gt;/);
  assert.match(html,/DVM · Health/);
});
test('Personal AFC uses one latest-first list with withdrawn records and no office actions',()=>{
  const rows=[{startDate:'2024-04-01',active:false},{startDate:'2026-06-01',notes:'<sample>'}];
  const html=afc.profileAfc(rows,{developer:false,selfMode:true});
  assert.equal(html.match(/<table/g)?.length,1);
  assert.ok(html.indexOf('2026-06-01')<html.indexOf('2024-04-01'));
  assert.match(html,/Withdrawn/);
  assert.match(html,/&lt;sample&gt;/);
  assert.match(html,/N\/A/);
  assert.doesNotMatch(html,/data-afc-edit|data-afc-cancel|faculty-afc-originals|<th>Source/);
});
