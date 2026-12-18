'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {suggestLinks,validateVersionedLink}=require('./link-review.cjs');
const row=(id,x={})=>({id,academicYear:'2026-27',date:'2027-01-05',start:'09:00',end:'10:00',course:'VTMD 213',type:'LAB',group:'A',version:'s1',...x});
test('an exact match is a review suggestion, not permission to assign',()=>{
 const result=suggestLinks([row('dvm1')],[row('paws1')]);
 a.deepEqual(result,[{sourceId:'dvm1',status:'review-match',pawsIds:['paws1']}]);
 a.throws(()=>validateVersionedLink(null,row('dvm1'),row('paws1')),/approved link/i);
});
test('duplicates on either source are ambiguous, missing slots and groups never guess',()=>{
 a.equal(suggestLinks([row('dvm1')],[row('paws1'),row('paws2')])[0].status,'ambiguous');
 a.deepEqual(suggestLinks([row('dvm1'),row('dvm2')],[row('paws1')]).map(r=>r.status),['ambiguous','ambiguous']);
 a.equal(suggestLinks([row('dvm1',{group:''})],[row('paws1',{group:''})])[0].status,'review-details');
 a.equal(suggestLinks([row('dvm1',{group:'B'})],[row('paws1')])[0].status,'no-exact-match');
 a.throws(()=>suggestLinks([row('dvm1'),row('dvm1',{group:'C'})],[row('paws1')]),/duplicate/i);
});
test('an authorized link requires both reviewed versions and identical schedule; a moved or missing session blocks editing',()=>{
 const source=row('dvm1'),paws=row('paws1',{version:'p1'});
 const approved={sourceId:'dvm1',sourceVersion:'s1',pawsId:'paws1',pawsVersion:'p1',status:'approved'};
 a.equal(validateVersionedLink(approved,source,paws).pawsId,'paws1');
 for(const s of [row('dvm1',{start:'09:30'}),row('dvm1',{version:'s2'}),null])a.throws(()=>validateVersionedLink(approved,s,paws),/recheck/i);
 a.throws(()=>validateVersionedLink(approved,source,{...paws,version:'p2'}),/recheck/i);
});
