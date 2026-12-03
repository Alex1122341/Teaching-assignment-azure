'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const freeze = require('../tools/beta-freeze');
const api = require('../tools/beta-api-freeze');
const prior = '3fdaf70c4fcf92e2a8b5909fe8bed5455d8031ef';
const priorReceipt = '3e602660b28d0443c8ce2c3ce41f196bd007108e';
const product = '5b6931c17d0e5ef6796068e6e058b9543cd8877d';
const git = (...args) => execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();

test('Beta audit product preserves the Owner Support freeze history and the protected inventories', () => {
  git('merge-base','--is-ancestor',prior,priorReceipt);
  git('merge-base','--is-ancestor',priorReceipt,product);
  git('merge-base','--is-ancestor',product,'HEAD');
  const original = JSON.parse(git('show',priorReceipt + ':tools/beta-baseline.json'));
  assert.equal(original.sourceCommit,prior);
  const manifest = freeze.readBaselineManifest({root,baselineCommit:product}).sort();
  assert.equal(manifest.length,97);
  assert.deepEqual(manifest,Object.keys(original.sha256).sort());
  const runtime = api.baselineRuntimeFiles({root,baselineCommit:product});
  assert.equal(runtime.length,137);
  assert.deepEqual(runtime,api.baselineRuntimeFiles({root,baselineCommit:prior}));
  const files = git('diff','--name-only',prior,product,'--','frontend','server/src','swa-api',
    ...api.BUILD_DEFINITION_FILES,...api.REPOSITORY_INPUT_FILES).split('\n');
  assert.deepEqual(files,[
    'frontend/pages/faculty-admin.html','frontend/pages/index.html','frontend/pages/teaching-assignments.html',
    'frontend/scripts/afc-timetable-panel.js','frontend/scripts/faculty-admin-doe-worksheet.js',
    'frontend/scripts/teaching-assignments.js','frontend/scripts/timetable-selection.js',
    'frontend/scripts/timetable.js','frontend/scripts/workspace-tasks.js',
    'frontend/styles/faculty-admin.css','frontend/styles/teaching-assignments.css',
    'server/package-lock.json','server/package.json','server/src/history/change-history-api.js',
    'server/src/runtime/university-http-server.js','swa-api/package-lock.json','swa-api/package.json'
  ]);
});

test('the reviewed roster follow-up changes one protected browser script after the first audit freeze', () => {
  const approval = 'bff43c376b660f6ff87cf4bd438550e63ea5fb01';
  const revised = '7f5698ff6cd4b681238d7d3e39bcb449849e6531';
  git('merge-base','--is-ancestor',product,approval);
  git('merge-base','--is-ancestor',approval,revised);
  git('merge-base','--is-ancestor',revised,'HEAD');
  assert.equal(JSON.parse(git('show',approval + ':tools/beta-baseline.json')).sourceCommit,product);
  assert.deepEqual(git('diff','--name-only',approval,revised).split('\n'),[
    'frontend/scripts/teaching-assignments.js','tests/teaching-assignment-scope-browser.test.js'
  ]);
});
