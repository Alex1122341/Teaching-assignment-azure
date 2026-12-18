'use strict';
const {validateVersionedLink}=require('./link-review.cjs');

// Isolated command contract. Production storage must implement the
// transaction, active Faculty validation and receipt checks as a single
// authenticated PAWS operation. No delivery service belongs to this module.
// The adapter authorizes the actor before work(), scopes receipts to that
// actor, and serializes lookup, linked-row checks and the atomic write.
function createAssignCommands({withWorkingTransaction}){
 if(typeof withWorkingTransaction!=='function')throw Error('Local PAWS transaction required');
 return Object.freeze({
  async assign({commandId,sourceId,assignments}={}){
   if(typeof commandId!=='string'||!commandId.trim()||commandId.length>128||
     typeof sourceId!=='string'||!sourceId.trim()||sourceId.length>500||!Array.isArray(assignments)||!assignments.length||assignments.length>50)throw Error('Invalid assignment command');
   const used=new Set();
   const normalized=assignments.map(row=>{
    if(!row||typeof row.facultyId!=='string'||!row.facultyId.trim()||row.facultyId.length>128||
      typeof row.teachingRole!=='string'||!row.teachingRole.trim()||row.teachingRole.length>80)throw Error('Invalid PAWS Faculty or teaching role');
    const facultyId=row.facultyId.trim(),teachingRole=row.teachingRole.trim();
    if(used.has(facultyId))throw Error('Duplicate PAWS Faculty');
    used.add(facultyId);return {facultyId,teachingRole};
   }).sort((a,b)=>a.facultyId<b.facultyId?-1:a.facultyId>b.facultyId?1:0);
   const intent=JSON.stringify({sourceId,assignments:normalized});
   return withWorkingTransaction(async tx=>{
    const receipt=await tx.findReceipt(commandId);
    if(receipt){
     if(receipt.intent!==intent)throw Error('Replay conflict');
     return receipt.result;
    }
    const {source,paws,link}=await tx.readLinked(sourceId)||{};
    const bound=validateVersionedLink(link,source,paws);
    if(bound.sourceId!==sourceId)throw Error('Unexpected linked session');
    return tx.commitWorkingAndDoe({commandId,...bound,assignments:normalized},intent);
   });
  }
 });
}
module.exports={createAssignCommands};
