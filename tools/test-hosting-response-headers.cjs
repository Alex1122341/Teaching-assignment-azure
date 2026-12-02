'use strict';
const assert=require('node:assert/strict');
const configs=[require('../firebase.json'),require('../firebase.hosting-only.json')];
assert.deepEqual(configs[0].hosting.headers,configs[1].hosting.headers);
(async()=>{
  for(const file of ['/','/index.html','/change-history.js','/faculty-admin.html','/teaching-assignments.html']){
    const response=await fetch('http://127.0.0.1:5000'+file);
    assert.equal(response.status,200,file);
    assert.equal(response.headers.get('x-content-type-options'),'nosniff',file);
    assert.equal(response.headers.get('referrer-policy'),'strict-origin-when-cross-origin',file);
    assert.match(response.headers.get('content-security-policy-report-only')||'',/script-src 'self'/,file);
    assert.match(response.headers.get('cache-control')||'',/must-revalidate/,file);
  }
  console.log('Beta Hosting headers verified on both configurations and five served paths.');
})().catch(error=>{console.error(error);process.exitCode=1;});
