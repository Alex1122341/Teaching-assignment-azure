'use strict';
const {validateAuthorizedProfile}=require('../data/data-api');
const {bearer,readJson}=require('../runtime/http-route');
const READ_HEADERS=Object.freeze({'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'});
const PATH='/api/v1/dvm-working';
function createDvmWorkingRoute({verify,findUser,enabled=false,ownerUid='',allowPlanning=false,workflow}){
 const reply=(status,jsonBody)=>({status,headers:READ_HEADERS,jsonBody});
 const fail=(status,code,message)=>reply(status,{error:{code,message}});
 return async request=>{
  if(!enabled||!ownerUid)return fail(404,'DVM_WORKING_OFF','Lab/DVM working assignments are not enabled.');
  if(!['GET','POST'].includes(request.method))return fail(405,'METHOD_NOT_ALLOWED','GET or POST required.');
  const token=bearer(request);
  if(!token)return fail(401,'UNAUTHENTICATED','Sign in to PAWS.');
  if(request.headers.get('x-paws-support-context'))return fail(403,'DVM_WORKING_DENIED','Direct Owner access is required.');
  let uid;try{uid=(await verify(token)).uid;}catch(_){return fail(401,'UNAUTHENTICATED','Sign in to PAWS.');}
  const isOwner=uid===ownerUid;
  if(!isOwner&&!allowPlanning)return fail(403,'DVM_WORKING_DENIED','Direct Owner access is required.');
  try{
   const profile=await findUser(uid);
   if(validateAuthorizedProfile(profile)?.role!=='adfa_general'||(!isOwner&&profile.baseRole!=='adfa_general'))return fail(403,'DVM_WORKING_DENIED','Direct Owner access is required.');
   const q=new URL(request.url).searchParams;
   if(request.method==='GET'){
    if(q.size===1&&q.get('capability')==='1')return reply(200,{enabled:true});
    if(q.size===2&&q.get('sourceStatus')==='1'&&q.has('academicYear'))return reply(200,await workflow.sourceStatus(uid,q.get('academicYear')));
    if(q.has('academicYear')&&(q.size===1||(q.size===2&&q.get('refresh')==='1'))){
     const data=await workflow.get(uid,q.get('academicYear'),q.has('refresh'));
     return reply(200,{...data,canSwitch:isOwner});
    }
    if(q.size===2&&q.has('academicYear')&&q.has('sourceId'))return reply(200,await workflow.candidates(uid,q.get('academicYear'),q.get('sourceId')));
    return fail(400,'INVALID_QUERY','Academic year is required.');
   }
   if(q.size)return fail(400,'INVALID_QUERY','Unexpected query.');
   const body=await readJson(request);
   if(!isOwner&&!['draft','post','refresh','assign','import','previewDraft','checkSlot','identify','checkBatch','assignBatch','workload','publish','version','prepare'].includes(body?.action))
    return fail(403,'DVM_WORKING_DENIED','Only the direct ADFA Owner can switch calendars.');
   return reply(200,await workflow.command(uid,body));
  }catch(e){
   if(e?.number===58608||e?.originalError?.info?.number===58608)
    return fail(409,'CALENDAR_REVIEW','A session could not be retired. Check swap history and assignments before switching.');
   if(e?.code==='DVM_SOURCE_THROTTLED'){
    const retryAfterSeconds=Math.max(1,Math.ceil(Number(e.retryAfterMs)/1000)||15);
    const message='Wait '+retryAfterSeconds+' second'+(retryAfterSeconds===1?'':'s')+' for a fresh schedule check, then try again.';
    return {status:429,headers:{...READ_HEADERS,'Retry-After':String(retryAfterSeconds)},
     jsonBody:{error:{code:e.code,message,details:{retryAfterSeconds}}}};
   }
   if(typeof e?.status==='number'&&[400,403,409,503].includes(e.status))return fail(e.status,e.code,e.message);
   return fail(503,'DVM_WORKING_UNAVAILABLE','Lab/DVM working assignments could not be read or saved. No partial changes were committed; refresh before retrying.');
  }
 };
}
module.exports={PATH,createDvmWorkingRoute};
