const { repositoryPath } = require('../tools/build/frontend-paths');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const root = repositoryPath(__dirname, '..');
const read = name => fs.readFileSync(repositoryPath(root, name), 'utf8');

test('only ADFA administrators can see everyone history', () => {
  const {historyAll} = require('../test-support/policy');
  assert.equal(historyAll({role:'adfa_general'}), true);
  assert.equal(historyAll({role:'adfa_regular'}), true);
  assert.equal(historyAll({role:'owner'}), true);
  assert.equal(historyAll({role:'administrator'}), true);
  assert.equal(historyAll({role:'other_office'}), false);
  assert.equal(historyAll({role:'faculty'}), false);
});

test('history uses the API scope without direct browser audit reads or a legacy identity subscription', () => {
  assert.doesNotMatch(read('faculty-access.js'), /onSnapshot|\.collection\(|account_audit|session_change_log|faculty_change_log/);
  const source = read('change-history.js');
  assert.match(source, /scope='mine'/);
  assert.match(source, /api\.changeHistory\(\{\.\.\.filters,scope\}\)/);
});

test('Firestore history rules distinguish ADFA administrators from Other Office', () => {
  const rules = read('firestore.rules');
  assert.match(rules, /function historyAll\(\)/);
  assert.match(rules, /historyAll\(\) \|\| resource\.data\.changedBy == request\.auth\.uid/);
});
