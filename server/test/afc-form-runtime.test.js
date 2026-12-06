'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const ID='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
test('AFC form route adapter has exact paths/methods and fixed binary attachment headers',async()=>{
 const {createAfcFormFunctions}=require('../src/runtime/swa-afc-form-functions');const calls=[];
 const route=createAfcFormFunctions({api:{capabilities:async()=>({status:200,body:{upload:true}}),list:async(t,q)=>{calls.push(q);return {status:200,body:{documents:[]}};},upload:async(t,p)=>({status:201,body:p}),get:async()=>({status:200,document:{pdfBytes:Buffer.from('%PDF synthetic'),byteLength:14}})}});
 assert.equal((await route(new Request('http://localhost/api/v1/afc-forms/capabilities'))).status,200);
 assert.equal((await route(new Request('http://localhost/api/v1/afc-forms?facultyId='+ID))).status,200);
 assert.equal(calls[0].facultyId,ID);
 const r=await route(new Request('http://localhost/api/v1/afc-forms/'+ID+'/document'));assert.equal(r.status,200);assert.match(r.headers['Content-Disposition'],/attachment/);assert.equal(r.headers['Cache-Control'],'private, no-store');
 assert.equal((await route(new Request('http://localhost/api/v1/afc-forms/'+ID+'/document',{method:'POST'}))).status,405);
 assert.equal((await route(new Request('http://localhost/api/v1/afc-forms?facultyId='+ID+'&facultyId='+ID))).status,400);
});
test('real University HTTP permits only exact upload route to expand JSON cap and exact document route for binary',async t=>{
 const {createUniversityHttpServer}=require('../src/runtime/university-http-server');
 const s=createUniversityHttpServer({env:{PAWS_RELEASE_SHA:'a'.repeat(40),PAWS_RUNTIME_TRUST_ANCHOR:'b'.repeat(40)},runtime:async r=>new URL(r.url).pathname.endsWith('/document')?{status:200,binaryBody:Buffer.from('%PDF synthetic')}:{status:201,jsonBody:{length:(await r.json()).x.length}}});
 await new Promise(r=>s.listen(0,'127.0.0.1',r));t.after(()=>s.close());const root='http://127.0.0.1:'+s.address().port;
 const body=JSON.stringify({x:'A'.repeat(1200000)}),headers={'content-type':'application/json'};
 assert.equal((await fetch(root+'/api/v1/afc-forms',{method:'POST',headers,body})).status,201);
 for(const path of ['/api/v1/afc-forms/','/api/v1/afc-forms/capabilities','/api/v1/me'])assert.equal((await fetch(root+path,{method:'POST',headers,body})).status,413);
 const pdf=await fetch(root+'/api/v1/afc-forms/'+ID+'/document');assert.equal(pdf.status,200);assert.match(pdf.headers.get('content-disposition'),/afc-form-/);assert.equal(pdf.headers.get('content-security-policy'),"sandbox; default-src 'none'");
});

test('AFC upload and download use the same hyperlink-free PDF and retry hash', async t => {
 const {createHash}=require('node:crypto');
 const {PDFDocument,PDFName,PDFString}=require('pdf-lib');
 const {createAfcFormApi}=require('../src/afc/afc-form-api');
 const {createAfcFormFunctions}=require('../src/runtime/swa-afc-form-functions');
 const {createUniversityHttpServer}=require('../src/runtime/university-http-server');
 const doc=await PDFDocument.create();
 const page=doc.addPage([440,550]);
 const nextPage=doc.addPage([480,600]);
 page.drawText('Synthetic AFC form');
 const {context}=doc;
 const appearance=context.register(context.flateStream('0 0 1 rg 0 0 150 20 re f',{Type:'XObject',Subtype:'Form',BBox:[0,0,150,20]}));
 const link={Type:'Annot',Subtype:'Link',Rect:[0,0,150,20],Border:[0,0,2]};
 const uri=context.register(context.obj({S:'URI',URI:PDFString.of('https://example.invalid/afc')}));
 const note=context.register(context.obj({Type:'Annot',Subtype:'Text',Rect:[20,20,40,40],Contents:PDFString.of('Keep this note')}));
 const destination=[nextPage.ref,PDFName.of('Fit')];
 page.node.set(PDFName.of('Annots'),context.obj([
  context.register(context.obj({...link,A:uri,AP:{N:appearance}})),
  context.obj({...link,Dest:destination}),
  note
 ]));
 nextPage.node.set(PDFName.of('Annots'),context.obj([
  context.obj({...link,A:uri}),
  context.obj({...link,A:{S:'GoTo',D:[page.ref,PDFName.of('Fit')]}})
 ]));
 const before=Buffer.from(await doc.save());
 let stored;
 const api=createAfcFormApi({
  verifyToken:async token=>token==='ok'?{uid:'actor'}:null,
  findUser:async()=>({baseRole:'administrator',active:true,facultyId:ID}),
  writeGates:{afcFormUpload:true},
  repository:{
   async upload(input){
    if(stored){
     assert.deepEqual(input.pdfBytes,stored.pdfBytes);
     assert.equal(input.sha256,stored.sha256);
     return {...stored,idempotentReplay:true};
    }
    stored={...input,documentId:ID};
    return stored;
   },
   async get(){return stored;}
  }
 });
 const server=createUniversityHttpServer({
  env:{PAWS_RELEASE_SHA:'a'.repeat(40),PAWS_RUNTIME_TRUST_ANCHOR:'b'.repeat(40)},
  runtime:createAfcFormFunctions({api})
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port+'/api/v1/afc-forms';
 const headers={authorization:'Bearer ok','content-type':'application/json'};
 const body=JSON.stringify({requestId:ID,facultyId:ID,fileName:'afc.pdf',contentType:'application/pdf',fileBase64:before.toString('base64'),stripHyperlinks:true});
 const upload=()=>fetch(url,{method:'POST',headers,body});
 const response=await upload();
 assert.equal(response.status,201);
 const {document}=await response.json();
 assert.equal(document.pageCount,2);
 assert.equal(document.linksRemoved,true);
 assert.equal(document.pdfBytes,undefined);
 assert.notDeepEqual(stored.pdfBytes,before);
 assert.equal(document.byteLength,stored.pdfBytes.length);
 assert.equal(document.sha256,createHash('sha256').update(stored.pdfBytes).digest('hex'));
 assert.equal((await upload()).status,200);
 const download=await fetch(url+'/'+ID+'/document',{headers});
 assert.equal(download.status,200);
 const downloaded=Buffer.from(await download.arrayBuffer());
 assert.deepEqual(downloaded,stored.pdfBytes);
 const {validateAfcFormPdf}=require('../src/afc/afc-form-pdf');
 assert.equal((await validateAfcFormPdf(downloaded)).pdfBytes,undefined);

 const original=await PDFDocument.load(before);
 const cleaned=await PDFDocument.load(downloaded);
 assert.deepEqual(cleaned.getPages().map(p=>p.getSize()),original.getPages().map(p=>p.getSize()));
 assert.deepEqual(cleaned.getPage(0).node.Contents().lookup(0).getContents(),original.getPage(0).node.Contents().lookup(0).getContents());
 const annotations=cleaned.getPage(0).node.Annots();
 assert.equal(annotations.size(),3);
 const styledLink=annotations.lookup(0), originalLink=original.getPage(0).node.Annots().lookup(0);
 assert.equal(String(styledLink.get(PDFName.of('Border'))),String(originalLink.get(PDFName.of('Border'))));
 assert.deepEqual(styledLink.lookup(PDFName.of('AP')).lookup(PDFName.of('N')).getContents(),
  originalLink.lookup(PDFName.of('AP')).lookup(PDFName.of('N')).getContents());
 assert.equal(annotations.lookup(2).get(PDFName.of('Contents')).decodeText(),'Keep this note');
 for(const page of cleaned.getPages())for(let index=0;index<page.node.Annots().size();index++){
  const annotation=page.node.Annots().lookup(index);
  for(const key of ['A','Dest','PA'])assert.equal(annotation.has(PDFName.of(key)),false);
 }
});

test('AFC API can replay a destination PDF submitted by an older uploader without changing its archive hash', async () => {
 const {createHash}=require('node:crypto');
 const {PDFDocument,PDFName}=require('pdf-lib');
 const {createAfcFormApi}=require('../src/afc/afc-form-api');
 const doc=await PDFDocument.create(),page=doc.addPage();
 page.node.set(PDFName.of('Annots'),doc.context.obj([
  {Type:'Annot',Subtype:'Link',Rect:[0,0,100,20],Dest:[page.ref,PDFName.of('Fit')]}
 ]));
 const before=Buffer.from(await doc.save());
 const knownHash=createHash('sha256').update(before).digest('hex');
 const api=createAfcFormApi({
  verifyToken:async()=>({uid:'actor'}),
  findUser:async()=>({baseRole:'administrator',active:true,facultyId:ID}),
  writeGates:{afcFormUpload:true},
  repository:{async upload(input){
   if(input.sha256!==knownHash)throw {number:54804};
   assert.deepEqual(input.pdfBytes,before);
   return {documentId:ID,sha256:knownHash,idempotentReplay:true};
  }}
 });
 const result=await api.upload('ok',{requestId:ID,facultyId:ID,fileName:'afc.pdf',contentType:'application/pdf',fileBase64:before.toString('base64')});
 assert.equal(result.status,200);
 assert.equal(result.body.document.sha256,knownHash);
 assert.equal(result.body.document.linksRemoved,undefined);
});
