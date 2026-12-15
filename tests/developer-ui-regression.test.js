'use strict';

// Faculty UX improvements (PR 1 onward): the Developer interface must stay
// visually and functionally unchanged while Non-Developer roles get the
// revised interface. These tests pin the Developer baseline and the
// presentation mechanism every later PR reuses.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const baseline = require('../tools/developer-ui-baseline.js');
const presentation = require('../frontend/scripts/paws-presentation.js');

const root = path.join(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
// main before PR 1 (e3cb723): the Developer interface this project must preserve.
const BEFORE_PR1 = 'e3cb7235a12a2bbe363cefbd2b5a8d3e746a34c7';

test('Developer-visible controls on every page match the baseline taken before PR 1', () => {
  const expected = JSON.parse(read('tests/fixtures/developer-ui-baseline.json'));
  assert.deepEqual(baseline.compare(expected, baseline.snapshot()), []);
  for (const page of baseline.PAGES) assert.ok(expected[page].length > 0, page);
  // Spot checks that the baseline really holds Developer navigation, filters and tables.
  const index = expected['index.html'];
  for (const id of ['my-timetable-btn', 'reset-filters', 'search-input', 'filter-month', 'cal-day-btn', 'cal-week-btn', 'cal-month-btn', 'cal-list-btn', 'my-teaching-btn'])
    assert.ok(index.some(item => item.id === id), id);
  assert.ok(expected['faculty-admin.html'].some(item => item.tab), 'Faculty Dashboard tabs are pinned');
});

test('the baseline fixture is exactly what main produced before PR 1', () => {
  let git;
  try { git = page => execFileSync('git', ['show', `${BEFORE_PR1}:frontend/pages/${page}`], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); git('index.html'); }
  catch (_) { return; } // shallow clone without the commit: the fixture comparison above still applies
  assert.deepEqual(baseline.snapshot(git), JSON.parse(read('tests/fixtures/developer-ui-baseline.json')));
});

test('revised-only markup is excluded from the Developer baseline and hidden unless the presentation is standard', () => {
  const items = baseline.controls('<div><button id="keep">Keep</button><div data-paws-standard-only><button id="new">New</button></div></div>');
  assert.deepEqual(items.map(item => item.id), ['keep']);
  const css = read('frontend/styles/paws-presentation.css');
  assert.match(css, /html:not\(\[data-paws-presentation="standard"\]\) \[data-paws-standard-only\]\{display:none !important\}/);
  assert.match(css, /html\[data-paws-presentation="standard"\] \[data-paws-developer-only\]\{display:none !important\}/);
  // Every other rule in the presentation stylesheet is scoped to the revised interface.
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, '').split('}').map(rule => rule.trim()).filter(Boolean);
  for (const rule of rules) assert.match(rule, /^html(?::not\(\[data-paws-presentation="standard"\]\)|\[data-paws-presentation="standard"\])/, rule);
});

test('presentation mode follows the effective authenticated role, not a generic administrator check', () => {
  assert.equal(presentation.modeFor({ profile: { role: 'developer' } }), 'developer');
  for (const role of ['adfa_general', 'adfa_regular', 'owner', 'administrator', 'adc', 'lab', 'hicc', 'visc', 'faculty', 'published_office'])
    assert.equal(presentation.modeFor({ profile: { role } }), 'standard', role);
  // Developer Support: /api/v1/me returns the target account and a support record.
  assert.equal(presentation.modeFor({ profile: { role: 'faculty' }, support: { targetRole: 'faculty' } }), 'standard');
  assert.equal(presentation.modeFor({ profile: { role: 'developer' }, support: { targetRole: 'developer' } }), 'standard');
  assert.equal(presentation.modeFor(null), null, 'signed out keeps the original markup');
  assert.equal(presentation.modeFor({ profile: {} }), null);
});

test('the browser module sets the html attribute from paws-profile and labels by mode', () => {
  const listeners = {}, attributes = {};
  const html = { setAttribute: (k, v) => { attributes[k] = v; }, removeAttribute: k => { delete attributes[k]; } };
  const window = { document: { documentElement: html }, console, addEventListener: (type, fn) => { listeners[type] = fn; } };
  const context = vm.createContext({ window, module: undefined });
  vm.runInContext(read('frontend/scripts/paws-presentation.js'), context);
  const api = window.PAWS_PRESENTATION;
  assert.equal(api.mode(), null);
  assert.equal(api.label('My Teaching', 'Teaching Schedule'), 'My Teaching', 'original wording before a profile is known');
  const seen = [];
  api.onChange(mode => seen.push(mode));
  listeners['paws-profile']({ detail: { profile: { role: 'developer' } } });
  assert.equal(attributes['data-paws-presentation'], 'developer');
  assert.equal(api.label('My Teaching', 'Teaching Schedule'), 'My Teaching');
  listeners['paws-profile']({ detail: { profile: { role: 'faculty' }, support: { id: 'ctx' } } });
  assert.equal(attributes['data-paws-presentation'], 'standard');
  assert.equal(api.isStandard(), true);
  assert.equal(api.label('My Teaching', 'Teaching Schedule'), 'Teaching Schedule');
  assert.deepEqual(seen, ['developer', 'standard']);
});

test('every page that authenticates loads the presentation module after the data client, and the build ships it', () => {
  for (const page of ['index.html', 'faculty-admin.html', 'teaching-assignments.html', 'user-management.html']) {
    const html = read('frontend/pages/' + page);
    assert.match(html, /<script src="paws-data-client\.js"><\/script><script src="paws-presentation\.js"><\/script>/, page);
    assert.match(html, /<link rel="stylesheet" href="paws-presentation\.css">/, page);
  }
  const manifest = JSON.parse(read('tools/static-assets.json'));
  assert.ok(manifest.includes('paws-presentation.js') && manifest.includes('paws-presentation.css'));
});
