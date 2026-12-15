'use strict';
// Faculty UX PR 2 (S08–S10): original snapshot session times in the Swap Requests queue.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const view=require('../src/swap/swap-view');
const root=path.join(__dirname,'../..'),read=file=>fs.readFileSync(path.join(root,'database/azure-sql',file),'utf8').replace(/\r\n/g,'\n');
const batch=(text,name)=>text.split(/^GO[ \t]*$/m).find(part=>new RegExp(`PROCEDURE paws_api\\.${name}\\b`).test(part));
// The same normalized definition hash 059 uses to refuse unknown procedure versions.
function definitionHash(definition){let text=definition.replace(/\r\n/g,'\n');text='CREATE '+text.slice(text.indexOf('PROCEDURE'));text=text.replace(/^[\t\n\r ]+|[\t\n\r ]+$/g,'');return crypto.createHash('sha256').update(Buffer.from(text,'utf16le')).digest('hex').toUpperCase();}

test('the queue view passes the original start and end time through and nothing else new',()=>{
 const body=view.queue({requests:[{requestId:'r1',sessionId:'s1',courseCode:'VTMD 306',date:'2026-11-05',academicYear:'2026-27',topic:'Cardiology',startTime:'09:00:00',endTime:'10:50:00',status:'pending',nextStage:'adc',revision:1,changes:{topic:'New'},requester:{firstName:'Robin',lastName:'Synthetic'},isMine:true,canDecide:false,requiresOverride:false,SnapshotJson:'{"private":true}',DoeCredit:0.5}]});
 const [row]=body.requests;
 assert.equal(row.startTime,'09:00:00');assert.equal(row.endTime,'10:50:00');
 assert.equal(row.SnapshotJson,undefined);assert.equal(row.DoeCredit,undefined);
 const missing=view.queue({requests:[{requestId:'r2',status:'applied'}]}).requests[0];
 assert.equal('startTime' in missing,false,'no time is invented when SQL does not supply one');assert.equal('endTime' in missing,false);
});
test('082 is the exact 059 queue plus the two snapshot time fields and its marker',()=>{
 const q059=batch(read('059_swap_approval_read.sql'),'GetSessionSwapQueue'),q082=batch(read('082_swap_queue_times.sql'),'GetSessionSwapQueue');
 assert.ok(q082.includes("JSON_VALUE(r.SnapshotJson,'$.Topic') topic,JSON_VALUE(r.SnapshotJson,'$.StartTime') startTime,JSON_VALUE(r.SnapshotJson,'$.EndTime') endTime,"));
 const restored=q082.replace("JSON_VALUE(r.SnapshotJson,'$.StartTime') startTime,JSON_VALUE(r.SnapshotJson,'$.EndTime') endTime,",'').replace(/^ -- PAWS_SWAP_QUEUE_TIMES_082:.*\n/m,'');
 assert.equal(restored.trim(),q059.trim());
});
test('082 and its rollback accept only the known 059 or 082 definitions, and the rollback restores 059 exactly',()=>{
 const h059=definitionHash(batch(read('059_swap_approval_read.sql'),'GetSessionSwapQueue')),h082=definitionHash(batch(read('082_swap_queue_times.sql'),'GetSessionSwapQueue'));
 assert.equal(h059,'4973E39E9FFF274E5C7B454EF1AD9C646996C80F0010078CF137C38395281F03','the recorded 059 candidate hash');
 for(const file of ['082_swap_queue_times.sql','rollback_082_swap_queue_times.sql']){const text=read(file);assert.ok(text.includes(`IN('${h059}','${h082}')`),file);assert.doesNotMatch(text,/\bGRANT\b|\bREVOKE\b|\bDENY\b|ALTER TABLE|CREATE TABLE|\bDELETE\b|\bUPDATE\b|\bINSERT\b/i,file);}
 assert.equal(definitionHash(batch(read('rollback_082_swap_queue_times.sql'),'GetSessionSwapQueue')),h059);
 assert.match(read('082_swap_queue_times.sql'),/IF DB_NAME\(\)<>N'VetMed-Ops'/);
});
