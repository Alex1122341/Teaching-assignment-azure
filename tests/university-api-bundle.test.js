'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

test('Beta rebuild stages the locked University Node workspace, without Azure Functions', t => {
  // Run in a disposable clone. Other test processes also build the release artifact.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'paws-native-bundle-'));
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
  for(const file of ['tools/build-beta-release.js','tools/build','tools/static-assets.json','frontend','server/src','server/package.json','server/package-lock.json']) {
    fs.mkdirSync(path.dirname(path.join(dir,file)),{recursive:true});
    fs.cpSync(path.join(root,file),path.join(dir,file),{recursive:true});
  }
  fs.copyFileSync(path.join(root,'tools/build-university-api.js'),path.join(dir,'tools/build-university-api.js'));
  const build = () => execFileSync(process.execPath,['tools/build-beta-release.js'],{cwd:dir});
  build();
  const read = f => fs.readFileSync(path.join(dir,'.azure-production/api',f));
  const first = read('artifact-inventory.json');
  const entries = JSON.parse(first);
  const packagePaths = ['server/package.json','server/package-lock.json'];
  for(const file of [...packagePaths,'server/src/runtime/university-api.js','server/src/afc/assets/absence-from-campus-app.pdf']) {
    assert.ok(entries.includes(file),file);
    assert.deepEqual(read(file),fs.readFileSync(path.join(root,file)),file);
  }
  const pkg = JSON.parse(read(packagePaths[0]));
  const lock = JSON.parse(read(packagePaths[1]));
  assert.equal(pkg.scripts['start:university'],'node src/runtime/university-api.js');
  assert.deepEqual(lock.packages[''].dependencies,pkg.dependencies);
  assert.ok(pkg.dependencies.msnodesqlv8);
  assert.equal(Object.keys(lock.packages).some(f=>f.includes('@azure/functions')),false);
  for(const f of ['index.js','host.json','package.json','package-lock.json']) assert.ok(!entries.includes(f),f);
  build();
  assert.deepEqual(read('artifact-inventory.json'),first);
});
