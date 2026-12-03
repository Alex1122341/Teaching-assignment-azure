'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const flow=fs.readFileSync(path.join(__dirname,'..','.github','workflows','firebase-hosting-deploy.yml'),'utf8');
const between=(left,right)=>flow.slice(flow.indexOf(left),flow.indexOf(right,flow.indexOf(left)));
test('static-only deploy is opt-in and bound to the exact live API SHA',()=>{
 assert.match(flow,/static_only:\s*\n\s*description:[^\n]*\n\s*required: false\s*\n\s*type: boolean\s*\n\s*default: false/);
 assert.match(flow,/expected_live_api_sha:/);
 const attestation=between('Attest unchanged University API for static-only release','Download exact tested artifact');
 for(const marker of ['if: ${{ inputs.static_only }}','LIVE_API_SHA','TARGET_SHA','git cat-file -e','git merge-base --is-ancestor','api.baselineRuntimeFiles','api.BUILD_DEFINITION_FILES','api.REPOSITORY_INPUT_FILES',"'diff','--quiet'"]) assert.ok(attestation.includes(marker),'missing static-only API guard: '+marker);
});
test('only static-only accepts an older live API; normal release pins the exact API SHA without changing approved DOE gates',()=>{
 const before=between('Verify University API before Firebase release','Verify Firebase-site CORS before release');
 const after=between('Verify University API after Firebase release','Write Firebase deploy evidence');
 assert.match(before,/\[ "\$STATIC_ONLY" = "true" \]/);
 assert.match(before,/expected="\$COMMIT_SHA"/);
 assert.match(before,/if \[ "\$STATIC_ONLY" = "true" \]; then expected="\$EXPECTED_LIVE_API_SHA"/);
 assert.match(before,/verify-hosting-health\.js predeploy-runtime\.json "\$expected"/);
 assert.match(before,/apiReleaseSha=\$expected/);
 assert.match(after,/verify-hosting-health\.js postdeploy-runtime\.json "\$PREFLIGHT_RELEASE_SHA"/);
 const {verifyHostingHealth}=require('../tools/recovery/verify-hosting-health');
 const health={status:'ok',service:'paws-university-api',authority:'vetmed-ops-sql',releaseSha:'a'.repeat(40),runtimeTrustAnchor:'b'.repeat(40),writeGates:{doeAdmin:true}};
 assert.match(verifyHostingHealth(health,health.releaseSha,health.runtimeTrustAnchor),/^[a-f0-9]{64}$/);
 assert.throws(()=>verifyHostingHealth(health,'c'.repeat(40),health.runtimeTrustAnchor));
 assert.throws(()=>verifyHostingHealth(health,health.releaseSha,'c'.repeat(40)));
 assert.throws(()=>verifyHostingHealth({...health,writeGates:{doeAdmin:1}},health.releaseSha,health.runtimeTrustAnchor));
 assert.throws(()=>verifyHostingHealth({...health,writeGates:{}},health.releaseSha,health.runtimeTrustAnchor));
});

test('static-only Hosting verifies pre/post gate fingerprint and produces auditable evidence',()=>{
 const before=between('Verify University API before Firebase release','Verify Firebase-site CORS before release');
 const after=between('Verify University API after Firebase release','Write Firebase deploy evidence');
 const evidence=between('Write Firebase deploy evidence','Upload Firebase deploy evidence');
 assert.match(before,/gateHash=\$gate_hash/);
 assert.match(after,/PREFLIGHT_GATE_HASH/);
 assert.match(after,/test "\$gate_hash" = "\$PREFLIGHT_GATE_HASH"/);
 for(const field of ['staticOnly','expectedLiveApiSha','preflightApiSha','preflightTrustAnchor','preflightGateHash'])assert.ok(evidence.includes(field),'missing receipt field '+field);
 assert.match(flow,/--only hosting/);
 assert.doesNotMatch(flow,/--only firestore|--only functions/);
});
