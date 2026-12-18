'use strict';

// Read-side prototype only. No network target, credentials, SQL writes or
// runtime registration. Tests and mock viewers provide their own page reader.
const invalid=()=>new Error('Invalid source schedule');
const text=(fields,key)=>typeof fields?.[key]?.stringValue==='string'?fields[key].stringValue.trim():'';
const range=/^(\d{4})-(\d{4})$/;
const dateRx=/^\d{4}-\d{2}-\d{2}$/;
const versionRx=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/;
function time(v){
 const x=/^(\d{1,2}):([0-5]\d)(?::00)?$/.exec(v);
 if(!x||Number(x[1])>23)return null;
 return x[1].padStart(2,'0')+':'+x[2];
}
function countOf(row){
 const value=row?.integerValue??row?.stringValue;
 return typeof value==='string'&&/^\d{1,3}$/.test(value.trim())?Number(value.trim()):null;
}
function projectDocument(doc,{includeSuggestions=false}={}){
 const data=doc?.fields, path=String(doc?.name||''), id=/\/documents\/sessions\/([^/]+)$/.exec(path)?.[1];
 const version=doc?.updateTime;
 const date=text(data,'date'), timestamp=Date.parse(date+'T00:00:00Z');
 const start=time(text(data,'startTime')),end=time(text(data,'endTime'));
 const cycle=range.exec(text(data,'academicCycle')), course=text(data,'course'), type=text(data,'type');
 if(!id||typeof version!=='string'||!versionRx.test(version)||!Number.isFinite(Date.parse(version))||
    !dateRx.test(date)||!Number.isFinite(timestamp)||new Date(timestamp).toISOString().slice(0,10)!==date||
    !start||!end||end<=start||!cycle||Number(cycle[2])!==Number(cycle[1])+1||!course||!type)throw invalid();
 const row={id,version,academicYear:cycle[1]+'-'+cycle[2].slice(-2),date,start,end,type,course,
  group:text(data,'group'),room:text(data,'room'),topic:text(data,'topic'),requiredInstructors:countOf(data.numInstructors)};
 // Only an authorized teaching coordinator should request these display
 // labels. None of these fields are PAWS assignments, even "finalized".
 if(includeSuggestions)row.suggestions=[
  ['primary',text(data,'primaryInstructorDisplay')||text(data,'primaryInstructor')],
  ['secondary',text(data,'secondaryInstructorDisplay')||text(data,'secondaryInstructor')],
  ['proposed',text(data,'instructorProposed')],['finalized',text(data,'finalizedInstructors')]
 ].filter(([,label])=>Boolean(label)).map(([source,label])=>({source,label}));
 return row;
}
async function loadSnapshot(readPage,{maxPages=40,includeSuggestions=false}={}){
 const rows=[],cursors=new Set(),ids=new Set();let token;
 for(let page=0;page<maxPages;page+=1){
  const result=await readPage(token);
  if(result===null||typeof result!=='object'||Array.isArray(result)||result.error||
      (result.documents!==undefined&&!Array.isArray(result.documents)))throw invalid();
  for(const item of (result.documents??[])){
   const row=projectDocument(item,{includeSuggestions});
   if(ids.has(row.id))throw Error('Duplicate source session');
   ids.add(row.id);rows.push(row);
  }
  token=result.nextPageToken;
  if(token===undefined)return rows;
  if(typeof token!=='string'||!token||cursors.has(token))throw Error('Invalid or repeated cursor');
  cursors.add(token);
 }
 throw Error('Incomplete source snapshot');
}
const materialKeys=['academicYear','date','start','end','course','type','group','room','topic','requiredInstructors'];
function diffSchedule(previous,next){
 const before=new Map(previous.map(r=>[r.id,r])), after=new Map(next.map(r=>[r.id,r]));
 const delta=[];
 for(const [id,row] of after){
  const old=before.get(id);
  if(!old)delta.push({id,kind:'new',after:row});
  else if(materialKeys.some(k=>old[k]!==row[k]))delta.push({id,kind:'changed',before:old,after:row});
 }
 for(const [id,row] of before)if(!after.has(id))delta.push({id,kind:'missing-unverified',before:row});
 return delta;
}
function instructorTask(row,approvedTypes,pawsAssignedCount){
 if(!approvedTypes.has(row.type))return null;
 if(!Number.isInteger(row.requiredInstructors)||row.requiredInstructors<0)return 'needs-scope-check';
 if(!Number.isInteger(pawsAssignedCount)||pawsAssignedCount<0)throw Error('Invalid PAWS assignment count');
 return pawsAssignedCount<row.requiredInstructors?'needs-instructor':null;
}
module.exports={projectDocument,loadSnapshot,diffSchedule,instructorTask};
