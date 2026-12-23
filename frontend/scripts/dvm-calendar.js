(function(root){
'use strict';
// Owner-only, read-only Lab/DVM data source for the shared PAWS Calendar.
//
// This module owns the Lab/DVM source: access eligibility, the last complete snapshot, refresh,
// recovery and the source switch. The PAWS Calendar (timetable.js) renders the snapshot with its
// own Day / Week / Month / List views and filters through isActive()/snapshot()/onChange().
//
// - eligible: the PAWS API confirmed this directly signed-in Owner may use the source. Set by a
//   successful read, or by a source error the server marks details.eligible (503 unavailable,
//   429 throttled). 401/403/404, an unverified access check and network failures before that
//   never confirm eligibility, and a later 401/403/404 withdraws it.
// - snap: the last complete snapshot. Only a complete, successful read replaces it; a failed,
//   throttled or incomplete read keeps it and marks it stale. Sessions missing from a complete
//   read are "removed from source", not confirmed cancellations.
// - Original PAWS is the default and stays mounted, so its data and filters are untouched.
const byId=id=>document.getElementById(id);
const calgaryTime=value=>new Date(value).toLocaleString(undefined,{timeZone:'America/Edmonton'});
let uid='',scope=0,mode='paws',snap=null,loading=false,eligible=false,problem=null,retryAt=0,retryTimer=null,preferenceApplied=false,changes=null;
const listeners=new Set();
const preference=()=>{try{return root.localStorage.getItem('paws-teaching-calendar:'+uid);}catch{return null;}};
const remember=v=>{try{root.localStorage.setItem('paws-teaching-calendar:'+uid,v);}catch{}};
const qualified=user=>Boolean(user?.uid&&['owner','adfa_general'].includes(user.role)&&!root.PAWS_SUPPORT?.contextId?.());
function element(name,text){const node=document.createElement(name);if(text!==undefined)node.textContent=text;return node;}
function button(text,call){const b=element('button',text);b.type='button';b.className='fbar-reset';b.addEventListener('click',call);return b;}
const waitSeconds=()=>Math.max(0,Math.ceil((retryAt-Date.now())/1000));
const plural=(n,word)=>`${n} ${word}${n===1?'':'s'}`;
let lastActive=false,lastSnap=null;
function notify(){
 const active=isActive();
 if(active===lastActive&&snap===lastSnap)return;
 lastActive=active;lastSnap=snap;
 for(const listener of listeners){try{listener({active,snapshot:snap});}catch(error){root.console?.error?.('[lab-dvm]',error);}}
}
function isActive(){return Boolean(uid&&eligible&&mode==='dvm'&&snap);}
function problemText(){
 if(!problem)return '';
 if(problem.kind==='throttled'){const s=waitSeconds();return s?`The source was checked moments ago. Retry is available in ${plural(s,'second')}.`:'The source can be checked again now.';}
 return 'The Lab/DVM source is temporarily unavailable.';
}
// A stable source ID and its version decide what changed between two complete snapshots.
function fingerprint(row){return String(row?.version||'')+'|'+JSON.stringify([row?.date,row?.start,row?.end,row?.course,row?.type,row?.topic,row?.room,row?.group,row?.suggestions]);}
function compare(previous,next){
 if(!previous)return null;
 const before=new Map(previous.rows.map(row=>[row.id,fingerprint(row)]));
 const after=new Map(next.rows.map(row=>[row.id,fingerprint(row)]));
 let added=0,updated=0,removed=0;
 for(const [id,value] of after){if(!before.has(id))added++;else if(before.get(id)!==value)updated++;}
 for(const id of before.keys())if(!after.has(id))removed++;
 return {added,updated,removed};
}
function show(){
 const bar=byId('paws-calendar-source-bar'), view=byId('paws-dvm-calendar'), group=byId('paws-calendar-source');
 if(!bar||!view||!group)return;
 bar.hidden=!uid||!eligible;
 for(const choice of group.querySelectorAll('[data-calendar-source]')){
  const selected=choice.dataset.calendarSource===mode;
  choice.setAttribute('aria-pressed',String(selected));choice.classList.toggle('active',selected);
 }
 // Beside the switch: an eligible Owner whose schedule has not loaded sees why, with Retry,
 // without leaving Original PAWS.
 let note=byId('paws-dvm-source-note');
 if(!note){note=element('span');note.id='paws-dvm-source-note';note.className='paws-dvm-source-note';note.setAttribute('role','status');bar.append(note);}
 const pending=Boolean(uid&&eligible&&!snap&&mode==='paws'&&(problem||loading));
 note.hidden=!pending;
 if(pending){note.replaceChildren(element('span',loading?'Checking the Lab/DVM source…':problemText()+' '));if(!loading)note.append(retryButton());}else note.replaceChildren();
 const selected=Boolean(uid&&eligible&&mode==='dvm');
 document.body.classList.toggle('paws-dvm-calendar-active',selected);
 document.body.classList.toggle('paws-dvm-calendar-unavailable',selected&&!snap);
 view.hidden=!selected;
 if(!selected)view.replaceChildren();else if(snap)renderStatus(view);else renderUnavailable(view);
 notify();
}
function retryButton(){
 const retry=button('Retry',()=>load(true));
 retry.dataset.dvmRetry='';
 retry.disabled=loading||(problem?.kind==='throttled'&&waitSeconds()>0);
 return retry;
}
// No complete read yet: a clear state with Retry, never an empty calendar.
function renderUnavailable(host){
 const title=element('h2','Lab/DVM Calendar');
 const status=element('p',loading?'Checking the Lab/DVM source…':problemText()||'The Lab/DVM schedule has not loaded yet.');
 status.setAttribute('role','status');status.dataset.dvmState=loading?'loading':problem?.kind||'pending';
 const note=element('p','No schedule is shown until a complete read succeeds. Original PAWS is still available.');
 const controls=element('div');controls.className='paws-dvm-controls';controls.append(retryButton());
 host.replaceChildren(title,status,note,controls);
}
function renderStatus(host){
 const title=element('h2','Lab/DVM Calendar');
 const stale=Boolean(problem);
 const synced='Last successful sync: '+calgaryTime(snap.checkedAt)+' Calgary time.';
 const status=element('p',loading?'Checking the Lab/DVM source for updates… '+synced:stale
  ?`Data may be outdated (stale). Could not refresh the source. ${problemText()} Showing the last complete schedule. ${synced}`
  :synced);
 status.setAttribute('role','status');status.dataset.dvmState=loading?'loading':stale?'stale':'current';
 const parts=[status];
 if(!stale&&!loading){
  const summary=element('p',changes?`Since the previous sync: ${changes.added} added, ${changes.updated} updated, ${changes.removed} removed from source.`:`Showing ${plural(snap.rows.length,'session')} from the Lab/DVM source.`);
  summary.dataset.dvmChanges=changes?`${changes.added}/${changes.updated}/${changes.removed}`:'initial';parts.push(summary);
 }
 const controls=element('div');controls.className='paws-dvm-controls';
 const refresh=button('Refresh source',()=>load(true));refresh.disabled=loading||(problem?.kind==='throttled'&&waitSeconds()>0);
 controls.append(refresh);if(stale)controls.append(retryButton());
 const message=element('p','Read-only. Suggested instructors come from Lab/DVM and are not PAWS teaching assignments. Sessions removed from the source are not confirmed cancellations.');
 message.className='paws-dvm-readonly-note';
 host.replaceChildren(title,...parts,controls,message);
}
function scheduleRetryUnlock(token){
 clearTimeout(retryTimer);
 const wait=retryAt-Date.now();
 if(wait>0)retryTimer=setTimeout(()=>{if(token===scope)show();},wait+50);
}
function revoke(){
 // Not transient: access was refused, the feature is off, or access could not be confirmed.
 eligible=false;snap=null;problem=null;changes=null;mode='paws';retryAt=0;clearTimeout(retryTimer);
}
async function load(force){
 if(!uid||loading)return;
 const token=scope;loading=true;show();
 try{
  const value=await root.UCVM_PAWS_DATA.dvmCalendar({refresh:force===true});
  if(token!==scope)return;
  if(!Array.isArray(value?.rows)||!value.rows.length||!Number.isFinite(Date.parse(value.checkedAt))||new Set(value.rows.map(row=>row?.id)).size!==value.rows.length)
   throw Object.assign(Error('Invalid snapshot'),{invalidSnapshot:true});
  const first=!snap;
  // The same complete snapshot (served from the API's short cache) is not a new sync.
  if(!snap||value.checkedAt!==snap.checkedAt){changes=compare(snap,value);snap=Object.freeze({checkedAt:value.checkedAt,rows:Object.freeze(value.rows.map(row=>Object.freeze({...row})))});}
  eligible=true;problem=null;retryAt=0;
  // The remembered choice applies only when the very first read succeeds. After a failed first
  // read the view stays on Original PAWS, so a later recovery never switches it.
  if(first&&!preferenceApplied){preferenceApplied=true;if(mode==='paws'&&preference()==='dvm')mode='dvm';}
 }catch(failure){
  if(token!==scope)return;
  preferenceApplied=true;
  const confirmed=failure?.details?.eligible===true;
  if(failure?.invalidSnapshot&&eligible)problem={kind:'unavailable'};
  else if(confirmed&&failure.status===429){
   eligible=true;problem={kind:'throttled'};
   retryAt=Date.now()+1000*Math.min(300,Math.max(1,Number(failure.details.retryAfterSeconds)||15));
   scheduleRetryUnlock(token);
  }else if(confirmed&&failure.status===503){eligible=true;problem={kind:'unavailable'};}
  else if([401,403,404].includes(failure?.status)||!eligible)revoke();
  // A network failure after eligibility was confirmed keeps the stale snapshot or the unavailable state.
  else problem={kind:'unavailable'};
 }
 finally{if(token===scope){loading=false;show();}}
}
function choose(next){
 if(!uid||!eligible)return;
 mode=next==='dvm'?'dvm':'paws';remember(mode);show();
 // Opening Lab/DVM fetches the latest available schedule (the API may answer from its short cache),
 // unless the server asked to wait before the next read.
 if(mode==='dvm'&&!(problem?.kind==='throttled'&&waitSeconds()>0))load(false);
}
function sync(user){
 const next=qualified(user)?String(user.uid):'';
 if(uid===next)return;
 ++scope;uid=next;mode='paws';snap=null;loading=false;eligible=false;problem=null;retryAt=0;preferenceApplied=false;changes=null;clearTimeout(retryTimer);
 const group=byId('paws-calendar-source');
 if(group)group.onclick=event=>{const choice=event.target?.closest?.('[data-calendar-source]');if(choice)choose(choice.dataset.calendarSource);};
 show();
 if(uid)return load(false);
}
function onChange(listener){listeners.add(listener);return ()=>listeners.delete(listener);}
root.PAWS_DVM_CALENDAR=Object.freeze({sync,isActive,snapshot:()=>isActive()?snap:null,onChange,select:choose});
})(window);
