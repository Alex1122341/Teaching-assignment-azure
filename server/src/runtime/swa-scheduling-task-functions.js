'use strict';
const { apiResponse, bearer, invalidJson, methodNotAllowed } = require('./http-route');
function createSchedulingTaskFunctions({api}){
 return async request=>{
  const url=new URL(request.url),root='/api/v1/scheduling-tasks';
  const match=new RegExp('^'+root+'/([^/]+)/review$').exec(url.pathname);
  if(url.pathname!==root&&!match)return {status:404,jsonBody:{error:{code:'NOT_FOUND',message:'Route not found.'}}};
  const method=match?'POST':'GET';
  if(request.method!==method)return methodNotAllowed(method);
  const keys=['academicYear','start','end','undated','facultyKey','courseCode','type','reviewStatus','cursor','limit'];
  if([...url.searchParams.keys()].some(key=>match||!keys.includes(key)||url.searchParams.getAll(key).length!==1))return {status:400,jsonBody:{error:{code:'INVALID_QUERY',message:'The query contains invalid or duplicate fields.'}}};
  let body;
  if(match){try{body=await request.json();}catch(_){return invalidJson('Valid JSON is required.');}}
  const token=bearer(request);
  try{
   const result=match?await api.review(token,match[1],body):await api.list(token,Object.fromEntries(url.searchParams));
   return apiResponse(result);
  }catch(_){return {status:503,jsonBody:{error:{code:'SERVICE_UNAVAILABLE',message:'The scheduling service is temporarily unavailable.'}}};}
 };
}
module.exports={createSchedulingTaskFunctions};
