'use strict';
const {bearer, readJson} = require('./http-route');
const {validateAuthorizedProfile} = require('../data/data-api');
const {canonicalAcademicYear} = require('../data/academic-year');
const names = require('../domain/person-name');
const PATH = '/api/v1/dashboard/visc-tags';
function createTags({db, verify, findUser, enabled}) {
  return async request => {
    const response = (status,body) => ({status,jsonBody:body,headers:{'Cache-Control':'private, no-store'}});
    const fail = status => response(status,{error:{code:'TAG_REQUEST_FAILED',message:'Unable to manage tags. Refresh and try again.'}});
    if(!enabled)return fail(404);
    if(request.headers.get('x-paws-support-context'))return fail(403);
    if(!['GET','POST'].includes(request.method))return fail(405);
    const params=new URL(request.url).searchParams;
    const year=params.get('academicYear');
    try{if(params.size!==1||!year||canonicalAcademicYear(year)!==year)return fail(400);}catch{return fail(400);}
    let uid;
    try{uid=(await verify(bearer(request))).uid;}catch{return fail(401);}
    if(typeof uid!=='string'||!uid||uid.length>128)return fail(401);
    try{
      if(validateAuthorizedProfile(await findUser(uid)).status)return fail(403);
      if(request.method==='POST'){
        const input=await readJson(request);
        if(!input||Object.keys(input).sort().join()!=='active,facultyId,tag,version'||
          typeof input.tag!=='string'||!/^[a-z][a-z0-9_-]{0,63}$/.test(input.tag)||
          typeof input.facultyId!=='string'||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(input.facultyId)||
          typeof input.active!=='boolean'||!(input.version===null&&input.active||
          typeof input.version==='string'&&/^[a-f0-9]{16}$/i.test(input.version)))return fail(400);
        await db.query('DECLARE @v binary(8)=CONVERT(binary(8),@version,2); EXEC paws_api.SetViscFacultyTag @uid,@year,@tag,@facultyId,@active,@v',
          {uid,year,...input});
        return response(200,{saved:true});
      }
      const rows=await db.query('EXEC paws_api.ListViscFacultyTags @uid,@year',{uid,year});
      return response(200,{rows:rows.map(row=>({tag:row.tag,label:row.label,facultyId:row.facultyId,
        name:names.format(row),member:Boolean(row.member),version:row.version??null}))});
    }catch(error){
      const number=error.number??error.originalError?.info?.number;
      return fail(number===51001?403:number===51003?409:503);
    }
  };
}
module.exports={PATH,createTags};
