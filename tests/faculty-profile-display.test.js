'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { profileLabels } = require('../frontend/scripts/dashboard-view-model');

for (const stream of ['Teaching', 'teaching_focused', 'Teaching-Focused', ' TEACHING   focused ']) {
  test('Teaching rank and stream for ' + stream, () => {
    for (const rank of ['Assistant Professor', 'Associate Professor', 'Professor']) {
      const row = Object.freeze({ rank, stream });
      const expected = { rank: rank + ' (Teaching)', stream: 'Teaching-Focused' };
      assert.deepEqual(profileLabels(row), expected);
      assert.deepEqual(profileLabels({ ...row, rank: expected.rank }), expected);
      assert.deepEqual(profileLabels(row, true), {rank, stream});
    }
  });
}
test('No inference from workload, unknown stream or unrelated rank', () => {
  assert.equal(profileLabels({rank:'Professor', teachingDoe:100}).rank, 'Professor');
  assert.equal(profileLabels({rank:'Lecturer',stream:'Teaching'}).rank, 'Lecturer');
  assert.equal(profileLabels({stream:'Clinical'}).stream, 'Clinical');
  assert.equal(profileLabels({stream:'Teaching and Research'}).stream, 'Teaching & Research');
});

const { allocationTable, profileDoe } = require('../frontend/scripts/faculty-admin-afc-records');
test('Effective uses the supplied result, without reapplying leave or the office override', () => {
  const data = {originalDoe:{teaching:40},deductionDoe:{teaching:5},effectiveDoe:{teaching:35},overrideDoe:30};
  assert.match(allocationTable(data),/40\.00%.*5\.00%.*35\.00%/);
  assert.match(allocationTable({...data,pending:[{}]}),/Needs Review/);
  assert.doesNotMatch(allocationTable({...data,pending:[{}]}),/35\.00%/);
});
test('Self-service distinguishes zero, missing contract and unavailable evaluation',()=>{
  const html=profileDoe({teachingDoe:0,allocations:[{categoryCode:'research',allocationDoe:25}]},'one',true);
  for(const label of ['0.00%','25.00%','Not Recorded','N/A']) assert.ok(html.includes(label));
  assert.doesNotMatch(html,/data-leave-as-of/);
});
