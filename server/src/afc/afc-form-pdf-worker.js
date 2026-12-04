'use strict';
const {parentPort,workerData}=require('node:worker_threads');
const {PDFArray,PDFBool,PDFDict,PDFDocument,PDFHexString,PDFName,PDFRawStream,PDFString}=require('pdf-lib');
const {createHash}=require('node:crypto');

const MAX_BYTES=2097152;
const ACTION=PDFName.of('A'), DESTINATION=PDFName.of('Dest'), SUBTYPE=PDFName.of('Subtype');
const ACTION_KIND=PDFName.of('S'), URI=PDFName.of('URI'), TARGET=PDFName.of('D');
const BYTE_RANGE=PDFName.of('ByteRange'), TYPE=PDFName.of('Type'), IS_MAP=PDFName.of('IsMap');
const LINK_ACTION_KEYS={
 URI:new Set(['Type','S','URI','IsMap']),
 GoTo:new Set(['Type','S','D'])
};

function linkAction(annotation){
 if(!annotation.has(ACTION))return null;
 const action=annotation.lookup(ACTION,PDFDict);
 const kind=action.lookup(ACTION_KIND,PDFName).decodeText();
 if(kind!=='URI'&&kind!=='GoTo')throw Error();
 if(action.keys().some(key=>!LINK_ACTION_KEYS[kind].has(key.decodeText())))throw Error();
 const type=action.lookupMaybe(TYPE,PDFName);
 if(type&&type.decodeText()!=='Action')throw Error();
 if(kind==='URI'){
  action.lookup(URI,PDFString,PDFHexString);
  action.lookupMaybe(IS_MAP,PDFBool);
 }else{
  action.lookup(TARGET,PDFArray,PDFName,PDFString,PDFHexString);
 }
 return action;
}

async function inspect(bytes){
 require('./afc-form-pdf-guards').installPdfGuards();
 if(bytes.length>MAX_BYTES||!/^%PDF-1\.[0-7]/.test(bytes.subarray(0,10).toString('ascii'))||!bytes.subarray(-2048).includes(Buffer.from('%%EOF')))throw Error();
 const pdf=await PDFDocument.load(bytes,{updateMetadata:false,throwOnInvalidObject:true});
 const pages=pdf.getPages(),pageCount=pages.length;
 if(pdf.isEncrypted||pageCount<1||pageCount>100)throw Error();

 const links=[],linkActions=new Map(),annotationArrays=new Set();
 for(const page of pages){
  const annotations=page.node.Annots();
  if(!annotations||annotationArrays.has(annotations))continue;
  annotationArrays.add(annotations);
  for(let index=annotations.size()-1;index>=0;index--){
   const annotation=annotations.lookup(index);
   if(!(annotation instanceof PDFDict))continue;
   const subtype=annotation.lookup(SUBTYPE);
   if(!(subtype instanceof PDFName)||subtype.decodeText()!=='Link')continue;
   links.push({annotations,index,annotation});
   const action=linkAction(annotation);
   if(action)linkActions.set(annotation,action);
  }
 }

 const forbidden=new Set(['OpenAction','AA','A','JS','JavaScript','Launch','EmbeddedFiles','EmbeddedFile','EF','RF','FileAttachment','RichMedia','XFA','Encrypt','Rendition','GoToE']);
 const seen=new Set();
 let objects=0,signed=false;
 function visit(value){
  if(!value||seen.has(value))return;
  seen.add(value);
  if(++objects>100000)throw Error();
  if(value instanceof PDFName&&forbidden.has(value.decodeText()))throw Error();
  const dict=value instanceof PDFRawStream?value.dict:value;
  if(dict instanceof PDFDict){
   if(dict.has(BYTE_RANGE))signed=true;
   for(const [key,item]of dict.entries()){
    const name=key.decodeText();
    if(forbidden.has(name)&&!(name==='A'&&linkActions.has(dict)))throw Error();
    visit(item);
   }
  }else if(typeof value.asArray==='function'){
   for(const item of value.asArray())visit(item);
  }
 }
 // Inspect the whole input before detaching anything so forbidden content in a link
 // annotation or an indirect action is still checked.
 for(const [,object]of pdf.context.enumerateIndirectObjects())visit(object);

 let rewritten;
 if(links.length){
  // Rewriting signed bytes would invalidate the signature.
  if(signed)throw Object.assign(Error(),{code:'SIGNED_PDF_LINKS'});
  for(const {annotations,index,annotation}of links){
   annotations.remove(index);
   annotation.delete(ACTION);
   annotation.delete(DESTINATION);
  }
  // pdf-lib serializes even unreferenced indirect objects. Clear detached actions too.
  for(const action of linkActions.values()){
   for(const key of action.keys())action.delete(key);
  }
  rewritten=await pdf.save({addDefaultPage:false,updateFieldAppearances:false});
  if(rewritten.length>MAX_BYTES)throw Error();
 }
 const stored=rewritten??bytes;
 return {
  pageCount,
  byteLength:stored.length,
  sha256:createHash('sha256').update(stored).digest('hex'),
  ...(rewritten?{pdfBytes:rewritten}:{})
 };
}

inspect(Buffer.from(workerData)).then(
 metadata=>parentPort.postMessage({ok:true,metadata}),
 error=>parentPort.postMessage({ok:false,code:error?.code==='SIGNED_PDF_LINKS'?error.code:'INVALID_PDF'})
);
