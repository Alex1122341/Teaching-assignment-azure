'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const test = require('node:test');
const path = require('node:path').join(__dirname, '../frontend/scripts/teaching-assignments.js');

test('Teaching Assignments keeps the applied year and package history after out-of-order responses', async () => {
  const nodes = new Map();
  const requests = [];
  const classes = { add() {}, remove() {}, toggle() {} };
  function node(id) {
    if (!nodes.has(id)) nodes.set(id, {
      listeners: {}, classList: classes, dataset: {}, value: '', innerHTML: '',
      addEventListener(event, listener) { this.listeners[event] = listener; }
    });
    return nodes.get(id);
  }
  const document = {
    body: node('body'),
    getElementById: node,
    querySelector: node,
    querySelectorAll: () => []
  };
  const user = { uid: 'fixture-audit' };
  const auth = {
    currentUser: user,
    setPersistence: async () => {},
    onAuthStateChanged(listener) { this.start = listener; }
  };
  const firebase = {
    apps: [{}],
    auth: Object.assign(() => auth, { Auth: { Persistence: { LOCAL: 'local' } } })
  };
  const client = {
    currentUser: async () => ({ active: true, role: 'developer' }),
    effectiveAccess: async () => ({ allowed: true }),
    teachingAssignmentWriteCapabilities: async () => ({}),
    dashboardFaculty: async () => [],
    teachingAssignmentWorkQueue({ academicYear }) {
      return new Promise(resolve => requests.push({ academicYear, resolve }));
    },
    teachingAssignmentPackage: async id => ({
      packageId: id, hiccLabel: id, workingRevision: 1, status: 'draft'
    }),
    teachingAssignmentHistory(id) {
      if (!this.history) this.history = [];
      return new Promise((resolve,reject) => this.history.push({ id, resolve, reject }));
    }
  };
  const window = {
    document, PAWS_FACULTY_NAME: { format: String },
    PAWS_FACULTY_ROUTE_ACCESS: { canOpenTeachingAssignments: () => true },
    addEventListener() {},
    setTimeout, clearTimeout
  };
  vm.runInNewContext(fs.readFileSync(path, 'utf8'), {
    window, document, firebase, UCVM_PAWS_DATA: client, console, setTimeout, clearTimeout
  }, { filename: path });
  node('queue-filter').value = 'all';
  const turn = () => new Promise(resolve => setImmediate(resolve));
  const kickoff = auth.start(user);
  await turn();
  assert.equal(requests.length, 1, node('gate-copy').textContent);
  requests.shift().resolve([]);
  await kickoff;

  function loadYear(year) {
    node('academic-year').value = year;
    return node('reload-button').listeners.click();
  }
  const oldYear = loadYear('2026-27');
  const newYear = loadYear('2027-28');
  requests[1].resolve([{ packageId: 'package-new', academicYear: '2027-28', groupName: 'NEW_SCOPE' }]);
  await newYear;
  assert.match(node('queue-list').innerHTML, /NEW_SCOPE/);
  requests[0].resolve([{ packageId: 'package-old', academicYear: '2026-27', groupName: 'OLD_SCOPE' }]);
  await oldYear;
  const queueShowsOldYear = /OLD_SCOPE/.test(node('queue-list').innerHTML)
    && node('academic-year').value === '2027-28';

  function pickPackage(id) {
    node('queue-list').listeners.click({
      target: { closest: () => ({ dataset: { openPackage: id } }) }
    });
  }
  pickPackage('A');
  await turn();
  pickPackage('B');
  await turn();
  assert.deepEqual(client.history.map(x => x.id), ['A', 'B']);
  client.history[1].resolve({ activities: [{ eventType: 'HISTORY_FOR_B' }] });
  await turn();
  assert.match(node('package-activity').innerHTML, /HISTORY_FOR_B/);
  client.history[0].resolve({ activities: [{ eventType: 'HISTORY_FOR_A' }] });
  await turn();
  assert.equal(queueShowsOldYear, false);
  assert.match(node('detail-panel').innerHTML, /<h2>B<\/h2>/);
  assert.match(node('package-activity').innerHTML, /HISTORY_FOR_B/);

  pickPackage('B');
  await turn();
  pickPackage('B');
  await turn();
  client.history[3].resolve({activities:[{eventType:'CURRENT_REOPEN'}]});
  await turn();
  const priorText=node('package-activity').textContent;
  client.history[2].reject(Error('obsolete read'));
  await turn();
  assert.equal(node('package-activity').textContent,priorText);
  assert.match(node('package-activity').innerHTML,/CURRENT_REOPEN/);

  pickPackage('A');
  await turn();
  auth.currentUser=null;
  await auth.start(null);
  client.history[4].resolve({activities:[{eventType:'STALE_AFTER_SIGNOUT'}]});
  await turn();
  assert.doesNotMatch(node('package-activity').innerHTML,/STALE_AFTER_SIGNOUT/);
});
