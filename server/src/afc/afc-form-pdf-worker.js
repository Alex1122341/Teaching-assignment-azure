'use strict';
const {parentPort,workerData}=require('node:worker_threads');
const {PDFArray,PDFBool,PDFDict,PDFDocument,PDFHexString,PDFName,PDFRawStream,PDFString}=require('pdf-lib');
const {createHash}=require('node:crypto');

const MAX_BYTES=2097152;
const ACTION=PDFName.of('A'), DESTINATION=PDFName.of('Dest'), PREVIOUS_ACTION=PDFName.of('PA');
const SUBTYPE=PDFName.of('Subtype');
const ACTION_KIND=PDFName.of('S'), URI=PDFName.of('URI'), TARGET=PDFName.of('D');
const BYTE_RANGE=PDFName.of('ByteRange'), TYPE=PDFName.of('Type'), IS_MAP=PDFName.of('IsMap');
const LINK_ACTION_KEYS={
 URI:new Set(['Type','S','URI','IsMap']),
 GoTo:new Set(['Type','S','D'])
};

function validateLinkAction(annotation,key){
 const action=annotation.lookup(key,PDFDict);
 const kind=action.lookup(ACTION_KIND,PDFName).decodeText();
 if(kind!=='URI'&&(key!==ACTION||kind!=='GoTo'))throw Error();
 if(action.keys().some(key=>!LINK_ACTION_KEYS[kind].has(key.decodeText())))throw Error();
 const type=action.lookupMaybe(TYPE,PDFName);
 if(type&&type.decodeText()!=='Action')throw Error();
 if(kind==='URI'){
  action.lookup(URI,PDFString,PDFHexString);
  action.lookupMaybe(IS_MAP,PDFBool);
 }else{
  action.lookup(TARGET,PDFArray,PDFName,PDFString,PDFHexString);
 }
}

async function inspect(bytes,stripHyperlinks){
 require('./afc-form-pdf-guards').installPdfGuards();
 if(bytes.length>MAX_BYTES||!/^%PDF-1\.[0-7]/.test(bytes.subarray(0,10).toString('ascii'))||!bytes.subarray(-2048).includes(Buffer.from('%%EOF')))throw Error();
 const pdf=await PDFDocument.load(bytes,{updateMetadata:false,throwOnInvalidObject:true});
 const pages=pdf.getPages(),pageCount=pages.length;
 if(pdf.isEncrypted||pageCount<1||pageCount>100)throw Error();

 const links=new Set();
 if(stripHyperlinks){
  for(const page of pages){
   const annotations=page.node.Annots();
   if(!annotations)continue;
   for(let index=0;index<annotations.size();index++){
    const annotation=annotations.lookup(index);
    if(!(annotation instanceof PDFDict)||annotation.lookup(SUBTYPE)!==PDFName.of('Link')||links.has(annotation))continue;
    if(![ACTION,DESTINATION,PREVIOUS_ACTION].some(key=>annotation.has(key)))continue;
    if(annotation.has(ACTION))validateLinkAction(annotation,ACTION);
    if(annotation.has(PREVIOUS_ACTION))validateLinkAction(annotation,PREVIOUS_ACTION);
    links.add(annotation);
   }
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
    if(forbidden.has(name)&&!(name==='A'&&links.has(dict)))throw Error();
    visit(item);
   }
  }else if(typeof value.asArray==='function'){
   for(const item of value.asArray())visit(item);
  }
 }
 // Check the whole original object graph, including actions that will be detached.
 for(const [,object]of pdf.context.enumerateIndirectObjects())visit(object);

 let rewritten;
 if(links.size){
  // Keep signatures intact. Removing a signed target requires a new signature.
  if(signed)throw Object.assign(Error(),{code:'SIGNED_PDF_LINKS'});
  for(const annotation of links){
   // Preserve borders and appearance streams. Only remove navigation.
   annotation.delete(ACTION);
   annotation.delete(DESTINATION);
   annotation.delete(PREVIOUS_ACTION);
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

inspect(Buffer.from(workerData.bytes),workerData.stripHyperlinks).then(
 metadata=>parentPort.postMessage({ok:true,metadata}),
 error=>parentPort.postMessage({ok:false,code:error?.code==='SIGNED_PDF_LINKS'?error.code:'INVALID_PDF'})
);
