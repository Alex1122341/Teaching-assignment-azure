'use strict';
const { validateAuthorizedProfile }=require('../data/data-api');
const { bearer }=require('../runtime/http-route');

const PATH='/api/v1/dvm-calendar';
const SOURCE='https://firestore.googleapis.com/v1/projects/timetable-23438/databases/(default)/documents/sessions';
const FIELDS=['academicCycle','date','startTime','endTime','course','type','topic','room','group','primaryInstructor','secondaryInstructor','primaryInstructorDisplay','secondaryInstructorDisplay','instructorProposed','finalizedInstructors','numInstructors'];
const text=(fields,key)=>typeof fields?.[key]?.stringValue==='string'?fields[key].stringValue.trim().slice(0,500):'';
// Lab/DVM's display fields can be surname-only lists, not another instructor.
// Prefer the raw source field, keep its grouping, and accept Firestore string arrays.
const instructorLabels=(fields,key)=>{
 const field=fields?.[key];
 const values=Array.isArray(field?.arrayValue?.values)?field.arrayValue.values.slice(0,50):[field];
 return values.map(v=>typeof v?.stringValue==='string'?v.stringValue.trim().slice(0,500):'').filter(Boolean);
};
function instructorGroups(fields){
 const groups=[];
 for(const [role,key,display] of [
  ['primary','primaryInstructor','primaryInstructorDisplay'],
  ['secondary','secondaryInstructor','secondaryInstructorDisplay'],
  ['proposed','instructorProposed'],['finalized','finalizedInstructors']
 ]){
  const raw=instructorLabels(fields,key), labels=raw.length?raw:display?instructorLabels(fields,display):[];
  if(labels.length)groups.push({role,labels,displayOnly:raw.length===0});
 }
 return groups;
}
const sourceSlots=fields=>{
 const raw=fields?.numInstructors?.integerValue??fields?.numInstructors?.stringValue;
 if((typeof raw!=='string'&&typeof raw!=='number')||!/^\d+$/.test(String(raw)))return null;
 const n=Number(raw);return Number.isInteger(n)&&n>=0&&n<=50?n:null;
};
const failed=()=>Error('DVM source unavailable');
// A refresh attempted too soon after a failed source read. The route reports it as a throttle,
// not as an outage, so the Owner sees when to try again.
const throttled=retryAfterMs=>Object.assign(Error('DVM source refresh throttled'),{code:'DVM_SOURCE_THROTTLED',retryAfterMs});
function clockTime(v){
 const m=/^(\d{1,2}):([0-5]\d)(?::00)?$/.exec(v);
 return m&&Number(m[1])<24?m[1].padStart(2,'0')+':'+m[2]:null;
}
function project(d){
 const name=typeof d?.name==='string'?d.name:'';
 const id=/^projects\/timetable-23438\/databases\/\(default\)\/documents\/sessions\/([^/\x00-\x1f]{1,500})$/.exec(name)?.[1];
 const f=d?.fields,course=text(f,'course'),type=text(f,'type'),date=text(f,'date');
 const year=/^(\d{4})-(\d{4})$/.exec(text(f,'academicCycle'));
 const at=Date.parse(date+'T00:00:00Z');
 if(!id||!year||Number(year[2])!==Number(year[1])+1||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(at)||new Date(at).toISOString().slice(0,10)!==date||
   typeof d.updateTime!=='string'||!Number.isFinite(Date.parse(d.updateTime)))throw failed();
 // Rows with incomplete or unusual time are still visible in the dated list.
 const start=clockTime(text(f,'startTime')),end=clockTime(text(f,'endTime'));
 const suggestionGroups=instructorGroups(f);
 return {id,version:d.updateTime,academicYear:year[1]+'-'+year[2].slice(-2),date,start,end,timeValid:Boolean(start&&end&&end>start),
  course:course||'Course not provided',type:type||'Type not provided',topic:text(f,'topic'),room:text(f,'room'),group:text(f,'group'),requiredInstructors:sourceSlots(f),
  suggestions:[...new Set(suggestionGroups.flatMap(g=>g.labels))],suggestionGroups};
}
function createFirestoreSnapshot({fetchImpl=globalThis.fetch,clock=Date.now,synthetic=false}={}){
 // No configuration permits a fixture observer to read the real provider.
 const endpoint=synthetic===true?'https://lab-dvm-fixture.invalid/sessions':SOURCE;
 let last=null,pending=null,attemptedAt=null,passiveAttempt=false,lastFailed=false,retryAt=0,observing=false;
 async function collect(){
  const seenIds=new Set(),seenTokens=new Set(),rows=[];
  const signal=AbortSignal.timeout(15_000);
  let token;
  for(let page=0;page<40;page++){
   const url=new URL(endpoint);url.searchParams.set('pageSize','300');
   FIELDS.forEach(k=>url.searchParams.append('mask.fieldPaths',k));
   if(token)url.searchParams.set('pageToken',token);
   let response;
   try{response=await fetchImpl(url,{method:'GET',redirect:'error',headers:{Accept:'application/json'},signal});}catch{throw failed();}
   if(response.status===429){
    const value=response.headers?.get?.('retry-after')||'';
    const wait=/^\d+$/.test(value)?Number(value)*1000:Date.parse(value)-clock();
    retryAt=clock()+Math.max(15_000,Number.isSafeInteger(wait)?wait:15_000);
    throw throttled(retryAt-clock());
   }
   if(!response.ok)throw failed();
   let value;try{value=await response.json();}catch{throw failed();}
   if(!value||typeof value!=='object'||Array.isArray(value)||value.error||Object.keys(value).some(k=>!['documents','nextPageToken'].includes(k))||
      (value.documents!==undefined&&!Array.isArray(value.documents))||value.documents?.length>300)throw failed();
   for(const document of (value.documents||[])){
    const row=project(document);if(seenIds.has(row.id))throw failed();
    seenIds.add(row.id);rows.push(row);
   }
   token=value.nextPageToken;
   if(token===undefined){
    if(!rows.length)throw failed();
    const checkedAtMs=clock();
    return {rows,checkedAtMs,checkedAt:new Date(checkedAtMs).toISOString()};
   }
   if(typeof token!=='string'||!token||token.length>8192||seenTokens.has(token))throw failed();
   seenTokens.add(token);
  }
  throw failed();
 }
 async function read(force=false){
  // A new assignment or publication must start its own complete source read.
  const fresh=force==='assign'||force==='publish',prioritize=fresh||force===true;
  if(prioritize&&pending&&passiveAttempt){
   // Never use an observer's read as the fresh Assign/Publish receipt.
   try{await pending;}catch{/* respect any provider cooldown below */}
   return read(force);
  }
  if(fresh&&pending)throw throttled(15_000);
  if(pending)return pending;
  const now=clock();
  if(!fresh&&!(prioritize&&passiveAttempt)&&last&&(!force&&now-last.checkedAtMs<120_000||force&&now-last.checkedAtMs<15_000))return last;
  if(now<retryAt)throw throttled(retryAt-now);
  if(attemptedAt!==null&&now-attemptedAt<15_000&&!(prioritize&&passiveAttempt))throw throttled(15_000-(now-attemptedAt));
  attemptedAt=now;passiveAttempt=force==='observe'||force==='poll';
  pending=collect().then(snapshot=>{lastFailed=false;return last=snapshot;},err=>{lastFailed=true;throw err;}).finally(()=>{pending=null;});
  return pending;
 }
 read.status=()=>({state:pending?'reading':lastFailed?'failed':last?'complete':'unread',
   lastCompleteAt:last?.checkedAt??null,lastAttemptAt:attemptedAt==null?null:new Date(attemptedAt).toISOString()});
 // A single process-local test/partner-staging seam. The University runtime
 // never starts a timer. Enabling ongoing provider reads needs a separate contract.
 read.startLocalObserver=({intervalMs,jitter=Math.random,setTimer=setTimeout,clearTimer=clearTimeout}={})=>{
  if(synthetic!==true||fetchImpl===globalThis.fetch)throw Error('An explicitly injected synthetic source is required.');
  if(observing)throw Error('Observer already running.');
  if(!Number.isSafeInteger(intervalMs)||intervalMs<120_000||intervalMs>86_400_000)throw RangeError('Invalid observer interval');
  observing=true;let stopped=false,timer,failures=0;
  const schedule=()=>{
   if(stopped)return;
   const backoff=Math.min(86_400_000,intervalMs*2**Math.min(failures,8));
   const delay=Math.max(retryAt-clock(),Math.ceil(backoff*(1+Math.max(0,Math.min(1,jitter()))*.1)));
   timer=setTimer(async()=>{
    if(stopped)return;
    try{await read('observe');failures=0;}catch{failures++;}
    schedule();
   },Math.min(2_147_483_647,delay));
   timer?.unref?.();
  };
  schedule();return ()=>{if(stopped)return;stopped=true;observing=false;clearTimer(timer);};
 };
 return read;
}
function createDvmCalendar({verify,findUser,enabled=false,ownerUid='',read=createFirestoreSnapshot()}){
 const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
 const reply=(status,jsonBody)=>({status,headers,jsonBody});
 const error=(status,code,message,details)=>reply(status,{error:{code,message,...(details?{details}:{})}});
 return async request=>{
  if(!enabled||typeof ownerUid!=='string'||!ownerUid.trim())return error(404,'DVM_CALENDAR_OFF','The DVM calendar is not enabled.');
  if(request.method!=='GET')return {...error(405,'METHOD_NOT_ALLOWED','GET required.'),headers:{...headers,Allow:'GET'}};
  const token=bearer(request);
  if(!token)return error(401,'UNAUTHENTICATED','Sign in to PAWS.');
  if(request.headers.get('x-paws-support-context'))return error(403,'DVM_CALENDAR_DENIED','The DVM calendar requires direct Owner access.');
  let uid;try{uid=(await verify(token)).uid;}catch{uid=null;}
  if(typeof uid!=='string'||!uid||uid.length>128)return error(401,'UNAUTHENTICATED','Sign in to PAWS.');
  const q=new URL(request.url).searchParams;
  if(q.size>1||(q.size===1&&q.get('refresh')!=='1'))return error(400,'INVALID_QUERY','Invalid calendar filter.');
  // Access is decided first and separately from the source read. Only a request that has passed
  // the direct-Owner check can learn that the source itself is unavailable or throttled; the
  // details.eligible flag is that server confirmation. An access check that cannot complete is
  // not confirmed eligibility.
  if(uid!==ownerUid)return error(403,'DVM_CALENDAR_DENIED','The DVM calendar requires direct Owner access.');
  let role;
  try{role=validateAuthorizedProfile(await findUser(uid))?.role;}
  catch{return error(503,'DVM_ACCESS_UNVERIFIED','PAWS could not confirm access to the DVM calendar. The original PAWS calendar is still available.');}
  if(role!=='adfa_general')return error(403,'DVM_CALENDAR_DENIED','The DVM calendar requires direct Owner access.');
  try{
   const {rows,checkedAt}=await read(q.has('refresh'));
   return reply(200,{rows,checkedAt});
  }catch(failure){
   if(failure?.code==='DVM_SOURCE_THROTTLED'){
    const retryAfterSeconds=Math.max(1,Math.ceil(Number(failure.retryAfterMs)/1000)||15);
    return {...error(429,'DVM_CALENDAR_THROTTLED','The DVM source was checked moments ago. Try again shortly.',{eligible:true,retryAfterSeconds}),headers:{...headers,'Retry-After':String(retryAfterSeconds)}};
   }
   return error(503,'DVM_CALENDAR_UNAVAILABLE','The DVM source could not be refreshed. The original PAWS calendar is still available.',{eligible:true});
  }
 };
}
module.exports={PATH,createDvmCalendar,createFirestoreSnapshot};
