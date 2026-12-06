'use strict';
const test=require('node:test'),assert=require('node:assert/strict');const {createPawsDataClient}=require('../frontend/scripts/paws-data-client.js');
test('AFC form client uses authenticated exact routes and explicit payload allowlist',async()=>{
 const calls=[],c=createPawsDataClient({tokenProvider:async()=>'token',fetchImpl:async(url,init)=>{calls.push({url,init});return {ok:true,json:async()=>({documents:[]})};}});
 await c.afcFormCapabilities();await c.listAfcForms({facultyId:'faculty',limit:25,actorFirebaseUid:'spoof'});await c.uploadAfcFormWithHyperlinkRemoval({facultyId:'f',requestId:'r',fileName:'x.pdf',contentType:'application/pdf',fileBase64:'bytes',stripHyperlinks:false,reason:'private',actorFirebaseUid:'spoof'});
 assert.match(calls[0].url,/afc-forms\/capabilities$/);assert.match(calls[1].url,/afc-forms\?facultyId=faculty&limit=25$/);assert.doesNotMatch(calls[2].init.body,/private|spoof/);assert.equal(JSON.parse(calls[2].init.body).stripHyperlinks,true);await c.uploadAfcForm({requestId:'legacy',stripHyperlinks:true});assert.deepEqual(JSON.parse(calls[3].init.body),{requestId:'legacy'});assert.ok(calls.every(x=>x.init.headers.Authorization==='Bearer token'&&x.init.credentials==='omit'));
});
