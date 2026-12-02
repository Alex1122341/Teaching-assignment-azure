'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const freeze=require('../tools/beta-freeze'),api=require('../tools/beta-api-freeze');
const previous='54a8e23cc88b628eb5cf3234c29388b7f800dfb9';
const previousReceipt='a0d21690f443a5b4520a2b9c989c932fb7f1fbde';
const product='343f04b06f7360d0b5ee3b1ab0c9d8bda4a6ded8';
const historicalApproval='5d90e1ffffafa4ba3b482abd010355d6abfa6e4e';
const integratedBase='fd7f89ad171082cbd8a05a828662d296c41a38c1';
const integratedBaseApproval='e7435e9c2ca831a180f4899e8b39168e488228f4';
const integratedProduct='2be4c619daa63c37e349502dd9fd470fbd55f070';
const integratedApproval='f78666b111915b8a61b9fdb54b1ea85518fef845';
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
const blob=(ref,file)=>execFileSync('git',['cat-file','blob',ref+':'+file],{cwd:root,maxBuffer:256*1024*1024});
const manifest=ref=>freeze.readBaselineManifest({root,baselineCommit:ref}).slice().sort();
const hashes=ref=>Object.fromEntries(manifest(ref).map(file=>[file,freeze.sha256Canonical(freeze.readBaselineFile({root,baselineCommit:ref,file}))]));

test('PR171 retains the independently accepted Availability freeze and all 96 historical asset hashes',()=>{
 const receipt=JSON.parse(blob(previousReceipt,'tools/beta-baseline.json').toString('utf8'));
 assert.equal(receipt.sourceCommit,previous);
 assert.ok(blob(previousReceipt,'tools/beta-freeze.js').toString('utf8').includes("const BASELINE_COMMIT='"+previous+"'"));
 assert.equal(manifest(previous).length,96);
 assert.deepEqual(receipt.sha256,hashes(previous));
 git('merge-base','--is-ancestor',previous,previousReceipt);
 git('merge-base','--is-ancestor',previousReceipt,product);
 git('merge-base','--is-ancestor',product,'HEAD');
});

test('PR171 approved immutable product changes exactly six static and seven API files without reducing protection',()=>{
 const before=manifest(previous),after=manifest(product);
 assert.equal(before.length,96);assert.equal(after.length,97);
 assert.equal(new Set(after).size,97);
 assert.deepEqual(before.filter(file=>!after.includes(file)),[]);
 assert.deepEqual(after.filter(file=>!before.includes(file)),['calendar-tested-features.js']);
 const changedStatic=before.filter(file=>!freeze.bytesMatch(
  freeze.readBaselineFile({root,baselineCommit:previous,file}),
  freeze.readBaselineFile({root,baselineCommit:product,file})
 ));
 assert.deepEqual(changedStatic,['calendar-search.js','index.html','paws-data-client.js','timetable.css','timetable.js']);
 const oldApi=api.baselineRuntimeFiles({root,baselineCommit:previous});
 const newApi=api.baselineRuntimeFiles({root,baselineCommit:product});
 assert.equal(oldApi.length,137);assert.deepEqual(newApi,oldApi);
 assert.deepEqual(newApi.filter(file=>!api.bytesMatch(
  api.readBaselineFile({root,baselineCommit:previous,file}),
  api.readBaselineFile({root,baselineCommit:product,file})
 )),[
  'server/src/afc/afc-request-api.js','server/src/data/data-api.js',
  'server/src/data/sql-session-repository.js','server/src/data/write-gates.js',
  'server/src/runtime/swa-functions.js','server/src/runtime/swa-sql-runtime.js',
  'server/src/runtime/university-http-server.js'
 ]);
 for(const file of [...api.BUILD_DEFINITION_FILES,...api.REPOSITORY_INPUT_FILES]){
  assert.ok(api.bytesMatch(api.readBaselineFile({root,baselineCommit:previous,file}),api.readBaselineFile({root,baselineCommit:product,file})),file);
 }
 assert.equal(git('diff','--name-only',previous,product,'--','database','package.json','package-lock.json','server/package.json','server/package-lock.json','deploy/aca/Dockerfile','firestore.rules','firestore.indexes.json'),'');
});

test('PR171 retains the historical approval and pins the integrated product',()=>{
 const historical=JSON.parse(blob(historicalApproval,'tools/beta-baseline.json').toString('utf8'));
 assert.equal(historical.sourceCommit,product);
 assert.deepEqual(historical.sha256,hashes(product));
 git('merge-base','--is-ancestor',historicalApproval,integratedProduct);
 const mainReceipt=JSON.parse(blob(integratedBaseApproval,'tools/beta-baseline.json').toString('utf8'));
 assert.equal(mainReceipt.sourceCommit,integratedBase);
 assert.deepEqual(mainReceipt.sha256,hashes(integratedBase));
 assert.ok(blob(integratedBaseApproval,'tools/beta-freeze.js').toString('utf8').includes("const BASELINE_COMMIT='"+integratedBase+"'"));
 git('merge-base','--is-ancestor',integratedBase,integratedBaseApproval);
 git('merge-base','--is-ancestor',integratedBaseApproval,integratedProduct);
 const report=JSON.parse(blob(integratedApproval,'tools/beta-baseline.json').toString('utf8'));
 assert.equal(report.sourceCommit,integratedProduct);assert.equal(report.siteUrl,'https://tester-teaching.web.app');
 assert.deepEqual(report.sha256,hashes(integratedProduct));
 git('merge-base','--is-ancestor',integratedProduct,integratedApproval);
 git('merge-base','--is-ancestor',integratedApproval,'HEAD');
 const original=blob(integratedProduct,'tools/beta-freeze.js').toString('utf8');
 const oldAnchor="const BASELINE_COMMIT='"+integratedBase+"';",newAnchor="const BASELINE_COMMIT='"+integratedProduct+"';";
 assert.equal(original.split(oldAnchor).length,2);
 assert.ok(freeze.bytesMatch(Buffer.from(original.replace(oldAnchor,newAnchor)),blob(integratedApproval,'tools/beta-freeze.js')),'Only the reviewed anchor may change.');
 assert.ok(api.bytesMatch(blob(integratedProduct,'tools/beta-api-freeze.js'),blob(integratedApproval,'tools/beta-api-freeze.js')),'API verifier must not change.');
 const current=manifest(integratedProduct);
 const acceptedApi=api.baselineRuntimeFiles({root,baselineCommit:integratedApproval});
 assert.deepEqual(manifest(integratedBase).filter(file=>!current.includes(file)),[]);
 assert.deepEqual(acceptedApi,api.baselineRuntimeFiles({root,baselineCommit:integratedProduct}));
 assert.deepEqual(acceptedApi,api.baselineRuntimeFiles({root,baselineCommit:integratedBase}));
 const acceptedStaticOptions={root,baselineCommit:integratedProduct,readManifest:()=>manifest(integratedApproval)};
 assert.deepEqual(freeze.protectedPaths(acceptedStaticOptions),current);
 assert.deepEqual(freeze.protectedPaths({...acceptedStaticOptions,readManifest:()=>['index.html']}),current);
 const stat=freeze.verifyFreeze({...acceptedStaticOptions,readWorking:({file})=>freeze.readBaselineFile({root,baselineCommit:integratedApproval,file})});
 const runtime=api.verifyFreeze({root,baselineCommit:integratedProduct,files:acceptedApi,readWorking:({file})=>api.readBaselineFile({root,baselineCommit:integratedApproval,file})});
 assert.equal(stat.protected,97);assert.deepEqual(stat.drift,[]);assert.equal(stat.ok,true);
 assert.equal(runtime.runtimeFiles.length,137);assert.equal(runtime.protected,140);assert.deepEqual(runtime.drift,[]);assert.equal(runtime.ok,true);
});
