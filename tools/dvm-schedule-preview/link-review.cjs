'use strict';
const token=v=>typeof v==='string'?v.trim().replace(/\s+/g,' ').toUpperCase():'';
function fingerprint(r){
 if(!r)return null;
 const a=['academicYear','date','start','end','course','type'].map(key=>token(r[key]));
 const group=token(r.group);
 if(a.some(x=>!x)||!/^\d{4}-\d{2}$/.test(a[0])||!/^\d{4}-\d{2}-\d{2}$/.test(a[1])||
   !/^([01]\d|2[0-3]):[0-5]\d$/.test(a[2])||!/^([01]\d|2[0-3]):[0-5]\d$/.test(a[3])||a[2]>=a[3]||
   (a[5]==='LAB'&&!group))return null;
 return JSON.stringify([...a,group]);
}
function index(rows){
 const ids=new Set(),keys=new Map();
 for(const row of rows){
  if(typeof row?.id!=='string'||!row.id.trim()||ids.has(row.id))throw Error('Invalid or duplicate session ID');
  ids.add(row.id);const key=fingerprint(row);
  if(key){if(!keys.has(key))keys.set(key,[]);keys.get(key).push(row.id);}
 }
 return keys;
}
function suggestLinks(source,paws){
 const external=index(source),internal=index(paws);
 return source.map(row=>{
  const key=fingerprint(row),matches=internal.get(key)||[];
  const status=!key?'review-details':!matches.length?'no-exact-match':
    matches.length!==1||external.get(key).length!==1?'ambiguous':'review-match';
  return {sourceId:row.id,status,pawsIds:[...matches].sort()};
 });
}
function validateVersionedLink(link,source,paws){
 if(link?.status!=='approved')throw Error('An approved link is required');
 if(!source||!paws||source.id!==link.sourceId||paws.id!==link.pawsId||
   !link.sourceVersion||!link.pawsVersion||source.version!==link.sourceVersion||paws.version!==link.pawsVersion||
   !fingerprint(source)||fingerprint(source)!==fingerprint(paws))throw Error('Session changed: recheck the PAWS link before editing');
 return {pawsId:paws.id,sourceId:source.id,sourceVersion:source.version,pawsVersion:paws.version};
}
module.exports={suggestLinks,validateVersionedLink};
