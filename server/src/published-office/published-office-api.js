'use strict';

// Deliberately not a member of the legacy general-purpose role allowlist.
// The only business-data authority for this account is a published release.
const {canonicalAcademicYear}=require('../data/academic-year');
const {format}=require('../domain/person-name');
const ROLE='published_office_reader';
const PREFIX='/api/v1/published-office';
const VERSION=/^[a-f0-9]{16}$/i;
const RECEIPT=/^[a-f0-9]{64}$/i;
const YEAR=/^\d{4}-\d{2}$/;
const HEADERS=Object.freeze({'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'});
const reply=(status,jsonBody)=>({status,headers:{...HEADERS},jsonBody});
const deny=(status,code,message)=>reply(status,{error:{code,message}});
const denied=()=>deny(403,'PUBLISHED_OFFICE_SCOPE_DENIED','Other Office may only read the published timetable and its published HICC/CC and VISC directory.');
const isRole=p=>String(p?.baseRole||'').trim().toLowerCase()===ROLE;
const ready=(p,uid)=>p?.baseRole===ROLE&&p.firebaseUid===uid&&p.active===true&&p.mustChangePassword===false&&p.facultyId===null&&VERSION.test(p.version||'');
const string=(v,max=260)=>v==null?null:typeof v==='string'&&v.length<=max?v:(()=>{throw Error('Invalid published field');})();
const date=v=>{const s=string(v,10);if(s!==null&&!/^\d{4}-\d{2}-\d{2}$/.test(s))throw Error('Invalid date');return s;};
const time=v=>{const s=string(v,8);if(s!==null&&!/^\d{2}:\d{2}(?::\d{2})?$/.test(s))throw Error('Invalid time');return s;};
const year=v=>{if(typeof v!=='string'||!YEAR.test(v)||canonicalAcademicYear(v)!==v)throw Error('Invalid year');return v;};
const positive=v=>{if(!Number.isSafeInteger(v)||v<1)throw Error('Invalid release version');return v;};
const list=(value,limit)=>{if(!Array.isArray(value)||value.length>limit)throw Error('Invalid published inventory');return value;};
const name=v=>{const s=string(v);if(!s||!s.trim()||s.includes('@')||/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(s))throw Error('Invalid published display name');return format(s);};
const statusSet=new Set(['active','inactive','upcoming','dates-needed']);
function directory(entries,group){
 return list(entries,1000).map(row=>{
  if(!row||typeof row!=='object'||!group.includes(row.roleType)||!statusSet.has(row.status))throw Error('Invalid published directory entry');
  const fields={roleType:row.roleType,scope:string(row.scope,200),facultyName:name(row.facultyName),status:row.status,startDate:date(row.startDate),endDate:date(row.endDate)};
  if(row.nextStartDate!=null)fields.nextStartDate=date(row.nextStartDate);
  return fields;
 });
}
function projectRelease(row,requestedYear){
 if(!row||year(row.academicYear)!==requestedYear)throw Error('Published year mismatch');
 const releaseVersion=positive(row.releaseVersion);
 const sessions=list(row.sessions,15000).map(s=>{
  if(!s||typeof s!=='object')throw Error('Invalid published session');
  return {courseCode:string(s.courseCode,100),courseName:string(s.courseName,300),topic:string(s.topic,1000),sessionType:string(s.sessionType,100),sessionDate:date(s.sessionDate),startTime:time(s.startTime),endTime:time(s.endTime),room:string(s.room,300),instructors:list(s.instructors,300).map(i=>({facultyName:name(i.facultyName),teachingRole:string(i.teachingRole,100)}))};
 });
 // A directory must be bound to precisely the same immutable release. Missing
 // is a distinct state, never permission to query mutable role assignments.
 if(row.directory==null)return {academicYear:requestedYear,releaseVersion,sessions,directoryAvailable:false,directory:null};
 const d=row.directory;
 if(d.releaseId!==row.releaseId||!RECEIPT.test(d.sourceReceiptSha256||''))throw Error('Directory publication provenance mismatch');
 const hiccCc=directory(d.hiccCc,['HICC','Course Coordinator']),visc=directory(d.visc,['VISC']);
 if(hiccCc.length!==d.hiccCcCount||visc.length!==d.viscCount)throw Error('Directory inventory mismatch');
 return {academicYear:requestedYear,releaseVersion,sessions,directoryAvailable:true,directory:{hiccCc,visc}};
}
function createPublishedOfficeGuard({verifyToken,findProfile,repository}){
 if(typeof verifyToken!=='function'||typeof findProfile!=='function'||typeof repository?.listYears!=='function'||typeof repository?.getRelease!=='function')throw TypeError('Published Office dependencies required');
 return async function publishedOfficeGuard(request,next){
  const url=new URL(request.url),path=url.pathname;
  const dedicated=path===PREFIX||path.startsWith(PREFIX+'/');
  // The public health endpoint remains independent. It exposes no business data.
  if(path==='/api/health/sql'&&!dedicated)return next(request);
  const header=request.headers.get('authorization')||'';
  const token=/^Bearer\s+/i.test(header)?header.replace(/^Bearer\s+/i,''):'';
  if(!token)return dedicated?deny(401,'UNAUTHENTICATED','Sign in required.'):next(request);
  let decoded;
  try{decoded=await verifyToken(token);}catch(_){return dedicated?deny(401,'UNAUTHENTICATED','Sign in required.'):next(request);}
  if(typeof decoded?.uid!=='string'||!decoded.uid||decoded.uid.length>128)return dedicated?deny(401,'UNAUTHENTICATED','Sign in required.'):next(request);
  let profile;
  try{profile=await findProfile(decoded.uid);}catch(_){return deny(503,'ACCESS_UNAVAILABLE','Access could not be checked.');}
  if(!isRole(profile))return dedicated?denied():next(request);
  // This branch never delegates to legacy APIs, including support impersonation.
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
   if(path===PREFIX+'/years'){
    if(url.searchParams.size!==0)return deny(400,'INVALID_QUERY','Unexpected query.');
    const rows=await repository.listYears({uid,version});
    const years=list(rows,100).map(row=>({academicYear:year(row.academicYear),releaseVersion:positive(row.releaseVersion),directoryAvailable:row.directoryAvailable===true}));
    if(new Set(years.map(x=>x.academicYear)).size!==years.length)throw Error('Duplicate published year');
    if(!await stillReady())return deny(403,'ACCESS_CHANGED','Access changed. Sign in again.');
    return reply(200,{years});
   }
   if(path===PREFIX+'/timetable'){
    if(url.searchParams.size!==1||!url.searchParams.has('academicYear'))return deny(400,'INVALID_QUERY','Select exactly one published academic year.');
    let academicYear;try{academicYear=year(url.searchParams.get('academicYear'));}catch(_){return deny(400,'INVALID_ACADEMIC_YEAR','Select a published YYYY-YY academic year.');}
    const row=await repository.getRelease({uid,version,academicYear});
    if(!await stillReady())return deny(403,'ACCESS_CHANGED','Access changed. Sign in again.');
    if(!row)return deny(404,'PUBLISHED_YEAR_NOT_FOUND','No published timetable exists for this academic year.');
    return reply(200,projectRelease(row,academicYear));
   }
   return denied();
  }catch(error){if(Number(error?.number||error?.originalError?.info?.number)===57901)return deny(403,'ACCESS_CHANGED','Access changed. Sign in again.');return deny(503,'PUBLISHED_DATA_UNAVAILABLE','Published timetable data could not be verified.');}
 };
}
module.exports={ROLE,PREFIX,createPublishedOfficeGuard,projectRelease};
