(function(root){
'use strict';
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
let uid='',scope=0,mode='paws',snap=null,week='',year='',loading=false,error='';
const preference=()=>{try{return root.localStorage.getItem('paws-teaching-calendar:'+uid);}catch{return null;}};
const remember=v=>{try{root.localStorage.setItem('paws-teaching-calendar:'+uid,v);}catch{}};
const qualified=user=>Boolean(user?.uid&&['owner','adfa_general'].includes(user.role)&&!root.PAWS_SUPPORT?.contextId?.());
function element(name,text){const node=document.createElement(name);if(text!==undefined)node.textContent=text;return node;}
function button(text,call){const b=element('button',text);b.type='button';b.className='fbar-reset';b.addEventListener('click',call);return b;}
function show(){
 const bar=byId('paws-calendar-source-bar'), view=byId('paws-dvm-calendar'), select=byId('paws-calendar-source');
 if(!bar||!view||!select)return;
 bar.hidden=!uid||!snap;
 select.value=mode;
 const active=Boolean(uid&&snap&&mode==='dvm');
 document.body.classList.toggle('paws-dvm-calendar-active',active);
 view.hidden=!active;
 if(active)render(view);else view.replaceChildren();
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
 const refresh=button('Refresh source',()=>load(true));refresh.disabled=loading;
 controls.append(label,prev,date,next,refresh);
 const status=element('p',error||(loading?'Checking for updated sessions…':'Last successful refresh: '+new Date(snap.checkedAt).toLocaleString(undefined,{timeZone:'America/Edmonton'})+' Calgary time.'));
 status.setAttribute('role','status');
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
async function load(force){
 if(!uid||loading)return;
 const token=scope;loading=true;error='';show();
 try{
  const value=await root.UCVM_PAWS_DATA.dvmCalendar({refresh:force===true});
  if(token!==scope)return;
  if(!Array.isArray(value?.rows)||!value.rows.length||!Number.isFinite(Date.parse(value.checkedAt)))throw Error('Invalid snapshot');
  const first=!snap;snap=value;
  const years=[...new Set(value.rows.map(r=>r.academicYear))].sort().reverse();
  if(first||!years.includes(year)){
   year=years.includes(academicYear(today()))?academicYear(today()):years[0];
   week=monday(year===academicYear(today())?today():year.slice(0,4)+'-05-01');
  }
  if(first)mode=preference()==='paws'?'paws':'dvm';
 }catch(_){if(token===scope)error='Could not refresh the source. Reopen the original PAWS calendar if needed.';}
 finally{if(token===scope){loading=false;show();}}
}
function sync(user){
 const next=qualified(user)?String(user.uid):'';
 if(uid===next)return;
 ++scope;uid=next;mode='paws';snap=null;year='';week='';loading=false;error='';
 const select=byId('paws-calendar-source');
 if(select)select.onchange=()=>{mode=select.value==='dvm'?'dvm':'paws';if(uid)remember(mode);show();};
 show();
 if(uid)return load(false);
}
root.PAWS_DVM_CALENDAR=Object.freeze({sync});
})(window);
