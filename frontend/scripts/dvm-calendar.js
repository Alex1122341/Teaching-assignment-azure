(function(root){
'use strict';
// Owner-only, read-only Lab / DVM schedule beside the original PAWS calendar.
//
// Three separate facts drive the view:
// - eligible: the PAWS API has confirmed this directly signed-in Owner may use the source.
//   It is set by a successful read, or by a source error the server marks details.eligible
//   (503 unavailable, 429 throttled). 401/403/404, an unverified access check and network
//   failures never confirm eligibility and clear the view.
// - snap: the last complete snapshot. A failed later refresh keeps it and labels it stale.
// - problem: the current read failure ('unavailable' or 'throttled'), shown with a Retry action.
// Original PAWS Calendar stays the default and stays mounted, so its filters survive a switch.
const byId=id=>document.getElementById(id);
const iso=d=>d.toISOString().slice(0,10);
function today(){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Edmonton',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 const part=k=>parts.find(p=>p.type===k).value;return part('year')+'-'+part('month')+'-'+part('day');
}
function moveDate(d,n){const value=new Date(d+'T12:00:00Z');value.setUTCDate(value.getUTCDate()+n);return iso(value);}
function monday(d){const dow=new Date(d+'T12:00:00Z').getUTCDay();return moveDate(d,-((dow+6)%7));}
function academicYear(d){const year=Number(d.slice(0,4))-(Number(d.slice(5,7))<5?1:0);return year+'-'+String(year+1).slice(-2);}
const dateFmt=new Intl.DateTimeFormat('en-CA',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'});
const smallDate=d=>dateFmt.format(new Date(d+'T12:00:00Z'));
const calgaryTime=value=>new Date(value).toLocaleString(undefined,{timeZone:'America/Edmonton'});
let uid='',scope=0,mode='paws',snap=null,week='',year='',loading=false,eligible=false,problem=null,retryAt=0,retryTimer=null,preferenceApplied=false;
const preference=()=>{try{return root.localStorage.getItem('paws-teaching-calendar:'+uid);}catch{return null;}};
const remember=v=>{try{root.localStorage.setItem('paws-teaching-calendar:'+uid,v);}catch{}};
const qualified=user=>Boolean(user?.uid&&['owner','adfa_general'].includes(user.role)&&!root.PAWS_SUPPORT?.contextId?.());
function element(name,text){const node=document.createElement(name);if(text!==undefined)node.textContent=text;return node;}
function button(text,call){const b=element('button',text);b.type='button';b.className='fbar-reset';b.addEventListener('click',call);return b;}
const waitSeconds=()=>Math.max(0,Math.ceil((retryAt-Date.now())/1000));
function problemText(){
 if(!problem)return '';
 if(problem.kind==='throttled'){const s=waitSeconds();return s?`The source was checked moments ago. Retry is available in ${s} second${s===1?'':'s'}.`:'The source can be checked again now.';}
 return 'The Lab / DVM source is temporarily unavailable.';
}
function show(){
 const bar=byId('paws-calendar-source-bar'), view=byId('paws-dvm-calendar'), select=byId('paws-calendar-source');
 if(!bar||!view||!select)return;
 bar.hidden=!uid||!eligible;
 select.value=mode;
 // Beside the selector: an eligible Owner whose schedule has not loaded sees why, with Retry,
 // without leaving Original PAWS Calendar.
 let note=byId('paws-dvm-source-note');
 if(!note){note=element('span');note.id='paws-dvm-source-note';note.className='paws-dvm-source-note';note.setAttribute('role','status');bar.append(note);}
 const pending=Boolean(uid&&eligible&&!snap&&mode==='paws'&&(problem||loading));
 note.hidden=!pending;
 if(pending){const text=element('span',loading?'Checking the Lab / DVM source…':problemText()+' ');note.replaceChildren(text);if(!loading)note.append(retryButton());}else note.replaceChildren();
 const active=Boolean(uid&&eligible&&mode==='dvm');
 document.body.classList.toggle('paws-dvm-calendar-active',active);
 view.hidden=!active;
 if(!active){view.replaceChildren();return;}
 if(snap)render(view);else renderUnavailable(view);
}
function retryButton(){
 const retry=button('Retry',()=>load(true));
 retry.dataset.dvmRetry='';
 retry.disabled=loading||(problem?.kind==='throttled'&&waitSeconds()>0);
 return retry;
}
// Eligible Owner, no complete snapshot yet: a clear state with Retry, never an empty table.
function renderUnavailable(host){
 const title=element('h2','Lab / DVM schedule');
 const status=element('p',loading?'Checking the Lab / DVM source…':problemText()||'The Lab / DVM schedule has not loaded yet.');
 status.setAttribute('role','status');status.dataset.dvmState=loading?'loading':problem?.kind||'pending';
 const note=element('p','No schedule is shown until a complete read succeeds. Original PAWS Calendar is still available.');
 const controls=element('div');controls.className='paws-dvm-controls';controls.append(retryButton());
 host.replaceChildren(title,status,note,controls);
}
function render(host){
 const title=element('h2','Lab / DVM schedule'), controls=element('div');
 controls.className='paws-dvm-controls';
 const label=element('label','Academic year ');
 const years=element('select');years.setAttribute('aria-label','DVM Academic year');
 for(const y of [...new Set(snap.rows.map(r=>r.academicYear))].sort().reverse())years.add(new Option(y,y));
 years.value=year;years.addEventListener('change',()=>{year=years.value;week=monday(year===academicYear(today())?today():year.slice(0,4)+'-05-01');show();});label.append(years);
 const bounds=year.slice(0,4), start=bounds+'-05-01', end=String(Number(bounds)+1)+'-04-30';
 const endWeek=moveDate(week,6);
 const prev=button('Previous week',()=>{week=moveDate(week,-7);show();}),next=button('Next week',()=>{week=moveDate(week,7);show();});
 prev.disabled=week<=monday(start);next.disabled=week>=monday(end);
 const date=element('strong',smallDate(week)+' – '+smallDate(endWeek));
 const refresh=button('Refresh source',()=>load(true));refresh.disabled=loading||(problem?.kind==='throttled'&&waitSeconds()>0);
 controls.append(label,prev,date,next,refresh);
 // A failed later refresh keeps the last complete snapshot and says that it is stale.
 const stale=Boolean(problem);
 const status=element('p',loading?'Checking for updated sessions…':stale
  ?`Could not refresh the source. ${problemText()} Showing the last complete schedule from ${calgaryTime(snap.checkedAt)} Calgary time (stale). Reopen the original PAWS calendar if needed.`
  :'Last successful refresh: '+calgaryTime(snap.checkedAt)+' Calgary time.');
 status.setAttribute('role','status');status.dataset.dvmState=loading?'loading':stale?'stale':'current';
 const message=element('p','Read-only source. Suggested instructors are not PAWS assignments. Use Original PAWS Calendar for existing PAWS records and actions.');
 const list=element('div');list.className='paws-dvm-table-wrap';
 const table=element('table'),headers=element('tr'),head=element('thead'),body=element('tbody');
 for(const key of ['Date / time','Course','Activity','Room / group','Suggested instructors']){const th=element('th',key);th.scope='col';headers.append(th);}
 head.append(headers);table.append(head,body);
 const visible=snap.rows.filter(r=>r.academicYear===year&&r.date>=week&&r.date<=endWeek).sort((a,b)=>a.date.localeCompare(b.date)||(a.start||'').localeCompare(b.start||'')||a.course.localeCompare(b.course));
 for(const row of visible){
  const tr=element('tr');
  for(const cell of [smallDate(row.date)+' · '+(row.timeValid?row.start+'–'+row.end:'Check time'),row.course,[row.type,row.topic].filter(Boolean).join(' · '),[row.room,row.group].filter(Boolean).join(' · ')||'—',(row.suggestions||[]).join(' · ')||'—'])tr.append(element('td',cell));
  body.append(tr);
 }
 if(!visible.length){const tr=element('tr'),td=element('td','No source sessions in this week.');td.colSpan=5;tr.append(td);body.append(tr);}
 list.append(table);host.replaceChildren(title,controls,status,message,list);
}
function scheduleRetryUnlock(token){
 clearTimeout(retryTimer);
 const wait=retryAt-Date.now();
 if(wait>0)retryTimer=setTimeout(()=>{if(token===scope)show();},wait+50);
}
function revoke(){
 // Not transient: access was refused, the feature is off, or access could not be confirmed.
 eligible=false;snap=null;problem=null;mode='paws';year='';week='';retryAt=0;clearTimeout(retryTimer);
}
async function load(force){
 if(!uid||loading)return;
 const token=scope;loading=true;show();
 try{
  const value=await root.UCVM_PAWS_DATA.dvmCalendar({refresh:force===true});
  if(token!==scope)return;
  if(!Array.isArray(value?.rows)||!value.rows.length||!Number.isFinite(Date.parse(value.checkedAt)))throw Object.assign(Error('Invalid snapshot'),{invalidSnapshot:true});
  const first=!snap;snap=value;eligible=true;problem=null;retryAt=0;
  const years=[...new Set(value.rows.map(r=>r.academicYear))].sort().reverse();
  if(first||!years.includes(year)){
   year=years.includes(academicYear(today()))?academicYear(today()):years[0];
   week=monday(year===academicYear(today())?today():year.slice(0,4)+'-05-01');
  }
  // The remembered choice applies only when the very first read succeeds. After a failed first
  // read the view stays on Original PAWS Calendar, so a later recovery never switches it.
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
function sync(user){
 const next=qualified(user)?String(user.uid):'';
 if(uid===next)return;
 ++scope;uid=next;mode='paws';snap=null;year='';week='';loading=false;eligible=false;problem=null;retryAt=0;preferenceApplied=false;clearTimeout(retryTimer);
 const select=byId('paws-calendar-source');
 if(select)select.onchange=()=>{mode=select.value==='dvm'?'dvm':'paws';if(uid)remember(mode);show();};
 show();
 if(uid)return load(false);
}
root.PAWS_DVM_CALENDAR=Object.freeze({sync});
})(window);
