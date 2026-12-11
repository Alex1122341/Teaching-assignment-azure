'use strict';
// Read-only SQL contract. These procedures authorize the exact actor and
// AccessVersion and read only the current immutable publication tables.
function createSqlPublishedOfficeRepository(db){
 if(typeof db?.query!=='function')throw TypeError('SQL query required');
 return Object.freeze({
  async listYears({uid,version}){
   const rows=await db.query('EXEC paws_api.ListPublishedOfficeYears @ActorUid=@uid,@AccessVersion=@version',{uid,version});
   return rows.map(row=>({academicYear:row.academicYear,releaseVersion:row.releaseVersion,directoryAvailable:row.directoryAvailable===true||row.directoryAvailable===1}));
  },
  async getRelease({uid,version,academicYear}){
   const rows=await db.query('EXEC paws_api.GetPublishedOfficeTimetable @ActorUid=@uid,@AccessVersion=@version,@AcademicYear=@academicYear',{uid,version,academicYear});
   if(!rows.length)return null;
   if(rows.length!==1)throw Error('Unexpected published release inventory');
   const row=rows[0];
   return {releaseId:row.releaseId,academicYear:row.academicYear,releaseVersion:row.releaseVersion,sessions:JSON.parse(row.sessionsJson),
    directory:row.directoryReleaseId==null?null:{releaseId:row.directoryReleaseId,sourceReceiptSha256:row.sourceReceiptSha256,hiccCcCount:row.hiccCcCount,viscCount:row.viscCount,hiccCc:JSON.parse(row.hiccCcJson),visc:JSON.parse(row.viscJson)}};
  }
 });
}
module.exports={createSqlPublishedOfficeRepository};
