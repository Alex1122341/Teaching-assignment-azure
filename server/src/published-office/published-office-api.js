'use strict';

// Historical SQL role identifier retained for the existing Other Office account.
// The Owner now authorizes the canonical live teaching calendar and leadership
// directory. This role remains excluded from every generic authorization set.
const {canonicalAcademicYear}=require('../data/academic-year');
const {normalizedRange}=require('../data/data-api');
const {buildDirectory}=require('../roles/leadership-directory-api');
const {calgaryDate}=require('../roles/role-effective-status');
const ROLE='published_office_reader';
const PREFIX='/api/v1/published-office';
const VERSION=/^[a-f0-9]{16}$/i;
const HEADERS=Object.freeze({'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'});
const reply=(status,jsonBody)=>({status,headers:{...HEADERS},jsonBody});
const deny=(status,code,message)=>reply(status,{error:{code,message}});
const denied=()=>deny(403,'OTHER_OFFICE_SCOPE_DENIED','Other Office may only read the teaching timetable and HICC/CC and VISC directory.');
const isRole=p=>String(p?.baseRole||'').trim().toLowerCase()===ROLE;
const ready=(p,uid)=>p?.baseRole===ROLE&&p.firebaseUid===uid&&p.active===true&&p.mustChangePassword===false&&p.facultyId===null&&VERSION.test(p.version||'');
const SESSION_FIELDS=['id','academicYear','curriculumYear','courseCode','courseName','topic','sessionType','date','startTime','endTime','room','instructorNames'];
function projectSession(row){
 if(!row||typeof row.id!=='string'||!row.id)throw Error('Invalid calendar session');
 return Object.fromEntries(SESSION_FIELDS.map(key=>[key,row[key]??null]));
}
function createPublishedOfficeGuard({verifyToken,findProfile,listSessions,listDirectory,today=()=>calgaryDate()}){
 if(typeof verifyToken!=='function'||typeof findProfile!=='function'||typeof listSessions!=='function'||typeof listDirectory!=='function')throw TypeError('Other Office dependencies required');
 return async function otherOfficeGuard(request,next){
  const url=new URL(request.url),path=url.pathname;
  // The separate published reader endpoints are retired for every role.
  if(path===PREFIX||path.startsWith(PREFIX+'/'))return denied();
  if(path==='/api/health/sql')return next(request);
  const header=request.headers.get('authorization')||'';
  const token=/^Bearer\s+/i.test(header)?header.replace(/^Bearer\s+/i,''):'';
  if(!token)return next(request);
  let decoded;
  try{decoded=await verifyToken(token);}catch(_){return next(request);}
  if(typeof decoded?.uid!=='string'||!decoded.uid||decoded.uid.length>128)return next(request);
  let profile;
  try{profile=await findProfile(decoded.uid);}catch(_){return deny(503,'ACCESS_UNAVAILABLE','Access could not be checked.');}
  if(!isRole(profile))return next(request);
  if(!ready(profile,decoded.uid))return deny(403,profile?.mustChangePassword===true?'PASSWORD_CHANGE_REQUIRED':'PROFILE_REQUIRED','An active, unlinked Other Office account is required.');
  if(request.headers.has('x-paws-support-context')||request.method!=='GET')return denied();
  const uid=decoded.uid,version=profile.version;
  const stillReady=async()=>{const p=await findProfile(uid);return ready(p,uid)&&p.version===version;};
  try{
   if(path==='/api/v1/me'||path==='/api/v1/access/self'){
    if(url.searchParams.size!==0)return deny(400,'INVALID_QUERY','Unexpected query.');
    if(path.endsWith('/self'))return reply(200,{access:{authority:'University SQL',allowed:true,status:'ready',role:ROLE,facultyId:null,version,effectiveRoles:[ROLE],responsibilities:[],scopeVersion:null,academicYear:null,canManageAccounts:false,canManageGroups:false}});
    return reply(200,{profile:{displayName:'Other Office',role:ROLE,facultyId:null,active:true,mustChangePassword:false}});
   }
   if(path==='/api/v1/sessions'){
    const keys=[...url.searchParams.keys()];
    if(keys.some(k=>!['start','end'].includes(k))||new Set(keys).size!==keys.length)return deny(400,'INVALID_QUERY','Unexpected query.');
    const range=normalizedRange(Object.fromEntries(url.searchParams));
    if(!range)return deny(400,'INVALID_RANGE','Provide both start and end dates, or neither.');
    const rows=await listSessions({...range,facultyId:null,includeAssignmentTargets:false,includeBatchEditToken:false});
    if(!Array.isArray(rows))throw Error('Invalid calendar response');
    const sessions=rows.map(projectSession);
    if(!await stillReady())return deny(403,'ACCESS_CHANGED','Access changed. Sign in again.');
    return reply(200,{sessions});
   }
   if(path==='/api/v1/dashboard/leadership-directory'){
    if(url.searchParams.size!==1||!url.searchParams.has('academicYear'))return deny(400,'INVALID_QUERY','Select exactly one academic year.');
    const academicYear=url.searchParams.get('academicYear');
    let normalized;try{normalized=canonicalAcademicYear(academicYear);}catch(_){return deny(400,'INVALID_ACADEMIC_YEAR','Select a valid academic year.');}
    const startYear=Number(academicYear.slice(0,4));
    if(normalized!==academicYear||startYear<2020||startYear>2097)return deny(400,'INVALID_ACADEMIC_YEAR','Use a supported YYYY-YY academic year.');
    const rows=await listDirectory({academicYear});
    if(!Array.isArray(rows))throw Error('Invalid directory response');
    const result=buildDirectory(rows,{academicYear,asOfDate:today()});
    if(!await stillReady())return deny(403,'ACCESS_CHANGED','Access changed. Sign in again.');
    return reply(200,result);
   }
   return denied();
  }catch(_){return deny(503,'OTHER_OFFICE_DATA_UNAVAILABLE','Teaching schedule data could not be verified.');}
 };
}
module.exports={ROLE,PREFIX,createPublishedOfficeGuard,projectSession};
