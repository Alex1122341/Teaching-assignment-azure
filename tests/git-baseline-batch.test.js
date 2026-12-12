'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { readGitBlobs, createGitBlobReader } = require('../tools/build/git-blobs');
const freeze = require('../tools/beta-freeze');
const api = require('../tools/beta-api-freeze');
const root = path.resolve(__dirname, '..');

test('batch Git blob reader preserves empty, binary and text bytes and rejects missing or non-blob objects', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'paws-git-blob-test-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: tmp, stdio: ['ignore', 'pipe', 'pipe'] });
  git('init', '-q');
  const files = { 'empty.txt': Buffer.alloc(0), 'binary.bin': Buffer.from([0,10,13,255,10,0]), 'with space.txt': Buffer.from('one\ntwo') };
  for (const [file, bytes] of Object.entries(files)) fs.writeFileSync(path.join(tmp, file), bytes);
  git('-c', 'core.autocrlf=false', 'add', '.');
  git('-c', 'user.name=PAWS fixture', '-c', 'user.email=fixture@example.test', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'synthetic blobs');
  const sha = git('rev-parse', 'HEAD').toString().trim(), refs = Object.keys(files).map(file => sha + ':' + file);
  const missing = sha + ':absent.txt';
  const blobs = readGitBlobs(tmp, [...refs, missing, sha, refs[0]]);
  assert.equal(blobs.size, refs.length);
  for (const ref of refs) assert.deepEqual(blobs.get(ref), git('cat-file', 'blob', ref));
  assert.equal(blobs.has(missing), false);assert.equal(blobs.has(sha), false);
  const reader = createGitBlobReader(tmp, ['empty.txt', 'absent.txt'], file => sha + ':' + file);
  assert.equal(reader({file:'empty.txt'}).length, 0);assert.throws(() => reader({file:'absent.txt'}));
  assert.throws(() => readGitBlobs(tmp, [sha + ':bad\nref']));
});

test('batch and single static freeze readers report identical real-baseline drift', () => {
  const files = ['index.html', 'timetable.js', 'absent-fixture.js'];
  const options = {root, files, readWorking:({file})=>file === 'index.html' ? Buffer.from('changed') : freeze.readBaselineFile({root,file})};
  assert.deepEqual(freeze.verifyFreeze(options), freeze.verifyFreeze({...options,readBaselineFile:freeze.readBaselineFile}));
  assert.deepEqual(freeze.verifyFreeze(options).drift, [{file:'index.html',reason:'content-drift'},{file:'absent-fixture.js',reason:'missing-at-baseline'}]);
});

test('batch and single API freeze readers preserve actual repository-input and runtime decisions', () => {
  const files = ['server/src/data/data-api.js', 'server/src/afc/assets/absence-from-campus-app.pdf', 'server/src/nonexistent-fixture.js'];
  const options = {root, files, buildDefinitionFiles:[], repositoryInputFiles:['server/package.json'], readWorking:({file})=>file === 'server/src/data/data-api.js' ? Buffer.from('changed') : api.readBaselineFile({root,file})};
  assert.deepEqual(api.verifyFreeze(options), api.verifyFreeze({...options,readBaselineFile:api.readBaselineFile}));
  assert.equal(api.verifyFreeze(options).ok, false);
});
