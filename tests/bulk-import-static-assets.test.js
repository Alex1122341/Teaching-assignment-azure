'use strict';
const { repositoryPath } = require('../tools/build/frontend-paths');
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const root=repositoryPath(__dirname,'..');

test('retired Firestore bulk import never ships or loads through another runtime asset',()=>{
 const manifest=JSON.parse(fs.readFileSync(repositoryPath(root,'tools/static-assets.json'),'utf8'));
 assert.deepEqual(manifest.filter(name=>name.startsWith('bulk-import-')),[]);
 assert.ok(manifest.includes('maintenance-state.js'));
 for(const name of manifest.filter(name=>/\.(html|js)$/.test(name))){
  assert.doesNotMatch(fs.readFileSync(repositoryPath(root,name),'utf8'),/bulk-import-.*?\.js|UCVM_BULK_IMPORT/,name);
 }
 assert.deepEqual(fs.readdirSync(repositoryPath(root,'frontend/scripts')).filter(name=>name.startsWith('bulk-import-')),[]);
});

test('the retired CLI tools cannot export or rewrite the old Firestore teaching data',()=>{
 for(const name of ['optimize_firestore_data.py','export_firestore_rest.py','sync_ccc_public_schedule.js']){
  assert.equal(fs.existsSync(repositoryPath(root,'tools',name)),false,name);
 }
});

test('the API-only Faculty Dashboard no longer loads the bulk import runtime',()=>{
 const html=fs.readFileSync(repositoryPath(root,'faculty-admin.html'),'utf8');
 for(const name of ['maintenance-state.js','bulk-import-core.js','bulk-import-backup.js','bulk-import-firestore.js','bulk-import-controller.js','bulk-import-ui.js'])assert.equal(html.includes(name),false,`${name} must not load on the API-only Dashboard`);
});
