'use strict';
const {annualTeachingJoin,authoritativeCredit}=require('./sql-doe-assignment-repository');
const parse=value=>JSON.parse(value);
const {createHash}=require('node:crypto');
function createSqlDvmWorkingRepository(db,sessions,{tagsEnabled=false,editionsEnabled=false}={}){
 const query=(s,p)=>db.query(s,p);
 const courseKey=v=>String(v||'').trim().toUpperCase().replace(/^VTMD\s+(?=\d)/,'');
 const managed=async(uid,year)=>editionsEnabled?(await query(
  "EXEC paws_api.DvmEditionCommand @FirebaseUid=@uid,@Year=@year,@Action='managed'",{uid,year}
 )).map(r=>String(r.id).toLowerCase()):[];
 const withVersion=row=>({...row,kind:'course',version:createHash('sha256').update(JSON.stringify([row.id,row.courseCode,row.courseName,row.curriculumYear])).digest('hex')});
 const editionCourses=async(uid,year)=>query("EXEC paws_api.DvmEditionCommand @FirebaseUid=@uid,@Year=@year,@Action='courses'",{uid,year});
 const courseRecord=async(id,year,uid)=>{
  const rows=editionsEnabled?(await editionCourses(uid,year)).filter(c=>String(c.id).toLowerCase()===String(id).toLowerCase()):await query('EXEC paws_api.GetDvmWorkingCourse @FirebaseUid=@uid,@AcademicYear=@year,@CourseId=@id',{uid,id,year});
  const row=rows[0];if(!row)return null;
  return withVersion(row);
 };
 return {
  courseLink:courseRecord,managed,
  async list(uid,year){const rows=await query('EXEC paws_api.ListDvmWorkingPlans @FirebaseUid=@uid,@AcademicYear=@year',{uid,year});return rows.map(r=>parse(r.stateJson));},
  async planning(uid,year,{currentOnly=false}={}){
   // Both callers first read ListDvmWorkingPlans for this UID and year. The
   // internal assertion procedure intentionally has no direct runtime grant.
   const faculty=await query(
    `SELECT f.FacultyId AS facultyId,f.PreferredFirstName AS preferredFirstName,
            f.PreferredLastName AS preferredLastName,f.DisplayName AS displayName,f.Active AS active,
            CONVERT(char(10),f.ActivationDate,23) AS activationDate,
            profile.TeachingArea AS teachingArea,profile.ProfessionalCategory AS professionalCategory
       FROM paws.Faculty f
       LEFT JOIN paws.FacultyProfessionalProfile profile ON profile.FacultyId=f.FacultyId
      WHERE f.Active=1`,{});
   const managedIds=new Set(await managed(uid,year));
   const current=(await sessions.list({academicYear:year,includeAssignmentTargets:true,includeBatchEditToken:true}))
     .filter(r=>!managedIds.has(String(r.id).toLowerCase()));
   const courses=(editionsEnabled?await editionCourses(uid,year):await query(
    `SELECT c.CourseId id,c.CourseCode courseCode,c.CourseName courseName,
       CASE WHEN COUNT(DISTINCT s.CurriculumYear)=1 THEN MAX(s.CurriculumYear) ELSE NULL END curriculumYear
     FROM paws.Course c LEFT JOIN paws.Session s ON s.CourseId=c.CourseId AND s.AcademicYear=@year
     GROUP BY c.CourseId,c.CourseCode,c.CourseName`,{year})).map(withVersion);
   if(currentOnly)return {faculty,sessions:current,courses};
   const start=Number(year.slice(0,4));
   const previous=await sessions.list({academicYear:(start-1)+'-'+String(start).slice(-2),includeAssignmentTargets:true});
   const tags=tagsEnabled?await query('EXEC paws_api.ListViscFacultyTags @uid,@year',{uid,year}):[];
   return {faculty,sessions:current,previous,tags,courses};
  },
  async candidates(uid,year,source){
   const end=new Date(Date.parse(source.date+'T00:00:00Z')+86400000).toISOString().slice(0,10);
   const rows=await sessions.list({academicYear:year,start:source.date,end,includeAssignmentTargets:true,includeBatchEditToken:true});
   const managedIds=new Set(await managed(uid,year));
   const matches=rows.filter(r=>!managedIds.has(String(r.id).toLowerCase())&&courseKey(r.courseCode)===courseKey(source.course)&&String(r.sessionType).toUpperCase()===String(source.type).toUpperCase()&&r.startTime?.slice(0,5)===source.start&&r.endTime?.slice(0,5)===source.end)
     .map(r=>({kind:'session',id:r.id,version:r.batchEditToken,courseCode:r.courseCode,date:r.date,startTime:r.startTime,endTime:r.endTime,room:r.room,topic:r.topic}));
   const full=String(source.course).trim().toUpperCase(),short=courseKey(full),prefixed=/^\d+$/.test(short)&&short.length<=27?'VTMD '+short:full;
   if(full.length<=32){const courses=await query('EXEC paws_api.ListDvmWorkingCourses @FirebaseUid=@uid,@Full=@full,@Short=@short,@Prefixed=@prefixed',{uid,full,short,prefixed});
    if(courses.length===1){const c=await courseRecord(courses[0].id,year,uid);if(c)matches.push(c);}
   }
   return matches;
  },
  transaction:fn=>db.transaction(()=>{
   let projection;
   const catalogs=new Map();
   return fn({
   async previewEligibility(ids){
    const faculty=await query(
     `SELECT FacultyId AS facultyId,CONVERT(char(10),ActivationDate,23) AS activationDate
        FROM paws.Faculty WHERE Active=1
        AND FacultyId IN (SELECT TRY_CONVERT(uniqueidentifier,[value]) FROM OPENJSON(@ids))`,
     {ids:JSON.stringify(ids)});
    const starts=new Map(faculty.map(f=>[String(f.facultyId).toLowerCase(),f.activationDate]));
    return (id,date)=>starts.has(id)&&(!starts.get(id)||starts.get(id)<=date);
   },
   async projections(uid,year){
    if(!editionsEnabled)return null;
    if(!projection){
     const [head]=await query("EXEC paws_api.DvmEditionCommand @FirebaseUid=@uid,@Year=@year,@Action='lock'",{uid,year});
     projection=parse(head.previousState||'{}');
    }
    return projection;
   },
   async credits(sessionId,year){
    const rows=await query(
     `SELECT sa.FacultyId AS facultyId, ${authoritativeCredit} AS doe
      FROM paws.SessionAssignment sa INNER JOIN paws.vCalendarSession c ON c.SessionId=sa.SessionId
      ${annualTeachingJoin}
      WHERE c.AcademicYear=@year AND sa.SessionId=@sessionId AND sa.FacultyId IS NOT NULL`,{sessionId,year});
    return rows.map(r=>({facultyId:r.facultyId,doe:r.doe==null?null:Number(r.doe)}));
   },
   async load(year,course,uid){const data=await query('EXEC paws_api.LockDvmWorkingPlan @FirebaseUid=@uid,@AcademicYear=@year,@Course=@course',{uid,year,course});return data[0]?parse(data[0].stateJson):null;},
   async receipt(uid,id){const rows=await query('EXEC paws_api.LockDvmWorkingReceipt @FirebaseUid=@uid,@CommandId=@id',{uid,id});return rows[0]?{intent:rows[0].intent,result:parse(rows[0].resultJson)}:null;},
   async store(plan,uid,id,intent,result,expectedRevision){await query('EXEC paws_api.SaveDvmWorkingPlan @FirebaseUid=@uid,@AcademicYear=@year,@Course=@course,@ExpectedRevision=@expectedRevision,@CommandId=@id,@IntentHash=@intent,@StateJson=@stateJson,@ResultJson=@resultJson',{uid,year:plan.year,course:plan.course,expectedRevision,id,intent,stateJson:JSON.stringify(plan),resultJson:JSON.stringify(result)});},
   async faculty(facultyId,date){return (await query('SELECT TOP (1) FacultyId FROM paws.Faculty WITH (HOLDLOCK) WHERE FacultyId=@facultyId AND Active=1 AND (ActivationDate IS NULL OR ActivationDate<=@date)',{facultyId,date})).length===1;},
   async courseLink(id,year,uid){
    if(!editionsEnabled)return courseRecord(id,year,uid);
    const key=JSON.stringify([year,uid]);
    if(!catalogs.has(key))catalogs.set(key,new Map((await editionCourses(uid,year))
     .map(row=>[String(row.id).toLowerCase(),withVersion(row)])));
    return catalogs.get(key).get(String(id).toLowerCase())||null;
   },
   async link(sessionId){const row=(await sessions.list({sessionId,includeAssignmentTargets:true,includeBatchEditToken:true,includeDvmHours:true}))[0];return row?{...row,version:row.batchEditToken}:null;}
  });})
 };
}
module.exports={createSqlDvmWorkingRepository};
