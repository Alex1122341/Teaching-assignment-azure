'use strict';

// In-memory acceptance model. There is no HTTP client or external write in
// this module. Production must replace these maps with PAWS role-scoped,
// audited Working/Published storage and persist acknowledgements separately.
function createWorkingSchedule({sessions,allowedFacultyIds,published={}}){
 const source=new Map(sessions.map(s=>[s.id,s])), allowed=new Set(allowedFacultyIds), draft=new Map();
 const confirmed=new Map(Object.entries(published).map(([id,ids])=>[id,[...ids]]));
 const prepared=new Map();
 const get=(id)=>{const row=source.get(id);if(!row)throw Error('Unknown source session');return row;};
 const display=id=>{
  const row=get(id);
  return {suggestions:(row.suggestions??[]).map(s=>({...s})),draft:[...(draft.get(id)??[])],published:[...(confirmed.get(id)??[])]};
 };
 function save(id,facultyIds){
  get(id);
  if(!Array.isArray(facultyIds)||facultyIds.some(i=>!allowed.has(i)))throw Error('Unknown PAWS Faculty');
  if(new Set(facultyIds).size!==facultyIds.length)throw Error('Duplicate PAWS Faculty');
  draft.set(id,[...facultyIds]);
  return display(id);
 }
 function preparePublish({batchId,ids,latestSessions}){
  if(typeof batchId!=='string'||!batchId.trim()||!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)throw Error('Invalid publish selection');
  if(prepared.has(batchId)){
   const original=prepared.get(batchId);
   if(JSON.stringify([...ids].sort())!==JSON.stringify(original.assignments.map(row=>row.sessionId)))throw Error('Batch ID already used for another selection');
   return structuredClone(original);
  }
  const latest=new Map(latestSessions.map(s=>[s.id,s]));
  if(latest.size!==latestSessions.length)throw Error('Ambiguous source snapshot: recheck sessions');
  const assignments=[...ids].sort().map(id=>{
   const row=get(id), version=latest.get(id)?.version, picks=draft.get(id);
   if(!version||version!==row.version)throw Error('Source changed: recheck selected sessions');
   if(!Number.isInteger(row.requiredInstructors)||row.requiredInstructors<1||!picks||picks.length!==row.requiredInstructors)throw Error('Resolve staffing before publishing');
   return {sessionId:id,sourceVersion:version,facultyIds:[...picks]};
  });
  const result={batchId,assignments};prepared.set(batchId,structuredClone(result));return result;
 }
 return Object.freeze({display,save,preparePublish});
}
module.exports={createWorkingSchedule};
