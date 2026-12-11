'use strict';
(function(){
 const role='published_office_reader',byId=id=>document.getElementById(id);
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
 const year=byId('office-year'),refresh=byId('office-refresh'),search=byId('office-search'),month=byId('filter-month'),course=byId('filter-course'),host=byId('calendar-body'),content=byId('office-content'),directoryDialog=byId('office-directory-dialog'),sessionDialog=byId('office-session-dialog');
 const startHour=450,endHour=1020,marks=[450,480,540,600,660,720,780,840,900,960,1020];
 const days=['MON','TUE','WED','THU','FRI','SAT','SUN'],monthNames=['January','February','March','April','May','June','July','August','September','October','November','December'];
 let auth=null,identity=null,generation=0,release=null,view='week',anchor=null,colors=true,selectedTypes=new Set(),nav=null,directoryKind='hicc';
 const status=message=>{byId('office-status').textContent=message;};
 const dateKey=d=>d.toISOString().slice(0,10);
 const parseDate=value=>{if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;const d=new Date(value+'T00:00:00Z');return Number.isFinite(d.getTime())&&dateKey(d)===value?d:null;};
 const add=(d,n)=>{const x=new Date(d);x.setUTCDate(x.getUTCDate()+n);return x;};
 const monday=d=>add(d,-((d.getUTCDay()+6)%7));
 const today=()=>{const d=new Date();return new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));};
 const dateLabel=d=>d.toLocaleDateString('en-CA',{month:'short',day:'numeric',timeZone:'UTC'});
 const time=value=>typeof value==='string'&&/^\d{2}:\d{2}(?::\d{2})?$/.test(value)?value.slice(0,5):'';
 function minute(value){const s=time(value);if(!s)return null;const [h,m]=s.split(':').map(Number);return h<24&&m<60?h*60+m:null;}
 const names=row=>row.instructors.map(i=>i.facultyName).join('; ');
 const timeLabel=row=>[time(row.startTime),time(row.endTime)].filter(Boolean).join(' – ')||'Time not specified';
 const typeClass=type=>{const s=String(type||'').toLowerCase();return 'tg-type-'+({lec:'lec',lab:'lab',srl:'srl','quiz/midterm':'quiz-midterm',quiz:'quiz-midterm',midterm:'quiz-midterm',osce:'osce',exam:'exam',rotation:'rotation',ccc:'ccc',closure:'closure'}[s]||'other');};
 const colorClass=row=>colors?typeClass(row.sessionType):'colors-off';
 const option=(value,label)=>{const node=el('option','',label);node.value=value;return node;};
 function closeDialogs(){for(const d of [directoryDialog,sessionDialog])if(d.open)d.close();byId('office-session-details').replaceChildren();byId('office-directory-search').value='';}
 function clear(){
  ++generation;release=null;anchor=null;closeDialogs();
  for(const id of ['calendar-body','office-hicc','office-visc','office-release','office-type-options','cal-label'])byId(id).replaceChildren();
  month.replaceChildren(option('all','All Months'));course.replaceChildren(option('all','All Courses'));selectedTypes.clear();byId('office-type-summary').textContent='All activity types';search.value='';
  content.hidden=true;byId('office-directory-fallback').hidden=true;nav?.sync(false);
 }
 const isCurrent=(run,uid)=>run===generation&&auth?.currentUser?.uid===uid&&identity===uid;
 function range(){
  const start=anchor||today();
  if(view==='day')return [start,start];
  if(view==='week'){const first=monday(start);return [first,add(first,6)];}
  if(view==='month'){const first=new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth(),1));return [first,new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+1,0))];}
  return [null,null];
 }
 function matches(row){
  const q=search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const hay=[row.courseCode,row.courseName,row.topic,row.sessionType,row.room,row.sessionDate,names(row)].filter(Boolean).join(' ').toLowerCase();
  return q.every(token=>hay.includes(token))&&(course.value==='all'||row.courseCode===course.value)&&(month.value==='all'||String(row.sessionDate||'').slice(0,7)===month.value)&&selectedTypes.has(row.sessionType||'Other');
 }
 function rowsForPeriod(rows){
  const [first,last]=range();if(!first)return rows;
  return rows.filter(row=>{const d=parseDate(row.sessionDate);return !d||d>=first&&d<=last;});
 }
 function timing(row){
  const a=minute(row.startTime),b=minute(row.endTime);
  if(!parseDate(row.sessionDate))return null;
  if(a===null||b===null||b<=a||b<=startHour||a>=endHour)return null;
  return {row,start:Math.max(a,startHour),end:Math.min(b,endHour),lane:0,count:1};
 }
 // Same overlap grouping as the regular PAWS calendar; only projected release fields.
 function layout(rows){
  const items=rows.map(timing).filter(Boolean).sort((a,b)=>a.start-b.start||a.end-b.end),out=[];
  let group=[],max=-1;
  function flush(){const ends=[];for(const item of group){let lane=ends.findIndex(end=>end<=item.start);if(lane<0){lane=ends.length;ends.push(item.end);}else ends[lane]=item.end;item.lane=lane;}for(const item of group){item.count=ends.length;out.push(item);}group=[];max=-1;}
  for(const item of items){if(group.length&&item.start>=max)flush();group.push(item);max=Math.max(max,item.end);}flush();return out;
 }
 function showSession(row){
  if(!release)return;
  const target=byId('office-session-details');target.replaceChildren();
  const dl=el('dl');for(const [label,value] of [['Course',[row.courseCode,row.courseName].filter(Boolean).join(' · ')],['Activity type',row.sessionType],['Topic',row.topic],['Date',row.sessionDate],['Time',timeLabel(row)],['Room',row.room],['Instructor(s)',row.instructors.map(i=>i.facultyName+(i.teachingRole?' ('+i.teachingRole+')':'')).join('; ')]])dl.append(el('dt','',label),el('dd','',value||'Not recorded'));
  target.append(dl);if(!sessionDialog.open)sessionDialog.showModal();
 }
 function eventButton(row,grid){
  const b=el('button',(grid?'tg-block ':'cal-event ')+colorClass(row));b.type='button';
  b.append(el('span',grid?'tg-block-l1':'cal-event-l1',[row.courseCode,row.sessionType].filter(Boolean).join(' - ')),el('span',grid?'tg-block-l2':'cal-event-l2',row.topic||'Not recorded'));
  if(grid){const info=el('span','tg-block-l3',timeLabel(row)+(row.room?' | '+row.room:''));info.append(el('br'),document.createTextNode(names(row)));b.append(info);}
  b.setAttribute('aria-label',[row.courseCode,row.sessionType,row.topic,row.sessionDate,timeLabel(row),names(row)].filter(Boolean).join(' · '));b.title=b.getAttribute('aria-label');b.onclick=()=>showSession(row);return b;
 }
 function unpositioned(rows){
  if(!rows.length)return;
  const section=el('section','office-unpositioned');section.append(el('h3','','Sessions not shown in calendar grid'));
  for(const row of rows){const b=el('button','',[row.sessionDate||'Date unknown',row.courseCode,row.sessionType,row.topic,timeLabel(row)].filter(Boolean).join(' · '));b.type='button';b.onclick=()=>showSession(row);section.append(b);}
  host.append(section);
 }
 function weekOrDay(rows){
  const [first,last]=range(),single=view==='day',weekend=rows.some(r=>{const d=parseDate(r.sessionDate);return d&&[0,6].includes(d.getUTCDay());}),count=single?1:weekend?7:5;
  const suffix=single?' day-single':weekend?' office-seven':'',header=el('div','tg-wrap'+suffix),body=el('div','tg-body'+suffix);
  header.append(el('div','tg-corner'));const axis=el('div','tg-time-axis'),track=el('div','tg-track');axis.append(track);body.append(axis);
  const pct=m=>100*(m-startHour)/(endHour-startHour);
  for(const m of marks){const h=Math.floor(m/60),label=el('span','tg-hour-label',String((h+11)%12+1)+':'+String(m%60).padStart(2,'0'));label.style.top=pct(m)+'%';track.append(label);}
  for(let i=0;i<count;i++){
   const d=add(first,i),head=el('div','tg-day-head');head.append(el('div','week-dow',days[(d.getUTCDay()+6)%7]),el('div','week-date',String(d.getUTCDate())));header.append(head);
   const col=el('div','tg-day-col');for(const m of marks){const line=el('div','tg-gridline');line.style.top=pct(m)+'%';col.append(line);}
   for(const item of layout(rows.filter(r=>r.sessionDate===dateKey(d)))){
    const b=eventButton(item.row,true),w=100/item.count;b.style.top=pct(item.start)+'%';b.style.height=Math.max(3.5,pct(item.end)-pct(item.start))+'%';b.style.left='calc('+(item.lane*w)+'% + 2px)';b.style.right='auto';b.style.width='calc('+w+'% - 4px)';col.append(b);
   }body.append(col);
  }
  byId('cal-label').textContent=single?first.toLocaleDateString('en-CA',{weekday:'long',month:'long',day:'numeric',year:'numeric',timeZone:'UTC'}):dateLabel(first)+' to '+dateLabel(weekend?last:add(first,4))+', '+last.getUTCFullYear();
  host.append(header,body);unpositioned(rows.filter(r=>!timing(r)));
 }
 function renderMonth(rows){
  const [first,last]=range(),weekend=rows.some(r=>{const d=parseDate(r.sessionDate);return d&&[0,6].includes(d.getUTCDay());}),count=weekend?7:5,suffix=weekend?' office-seven':'';
  const wrapper=el('div','cal-month'),head=el('div','cal-dow-header'+suffix),grid=el('div','cal-grid'+suffix);
  for(const day of days.slice(0,count))head.append(el('div','cal-dow',day));
  for(let cursor=monday(first);cursor<=last;cursor=add(cursor,7))for(let i=0;i<count;i++){
   const d=add(cursor,i),cell=el('div','cal-cell'),events=el('div','cal-events');
   cell.append(el('div','cal-date-num',String(d.getUTCDate())),events);
   if(d>=first&&d<=last){const matching=rows.filter(r=>r.sessionDate===dateKey(d));for(const r of matching.slice(0,4))events.append(eventButton(r,false));if(matching.length>4){const more=el('details','cal-more');more.append(el('summary','',String(matching.length-4)+' more activities'));for(const r of matching.slice(4))more.append(eventButton(r,false));events.append(more);}}
   grid.append(cell);
  }
  byId('cal-label').textContent=monthNames[first.getUTCMonth()]+' '+first.getUTCFullYear();wrapper.append(head,grid);host.append(wrapper);unpositioned(rows.filter(r=>!parseDate(r.sessionDate)));
 }
 function renderList(rows){
  const wrap=el('div','schedule-list-wrap'),table=el('table','schedule-list'),thead=el('thead'),tr=el('tr'),tbody=el('tbody');
  for(const label of ['Date','Time','Course','Type','Topic','Faculty','Room']){const th=el('th','',label);th.scope='col';tr.append(th);}thead.append(tr);
  for(const r of [...rows].sort((a,b)=>String(a.sessionDate||'').localeCompare(String(b.sessionDate||''))||String(a.startTime||'').localeCompare(String(b.startTime||'')))){
   const line=el('tr');for(const value of [r.sessionDate,timeLabel(r)])line.append(el('td','',value||'—'));
   const cell=el('td'),button=el('button','',r.courseCode||'Not recorded');button.type='button';button.onclick=()=>showSession(r);cell.append(button);line.append(cell);
   for(const value of [r.sessionType,r.topic,names(r),r.room])line.append(el('td','',value||'—'));tbody.append(line);
  }
  if(!rows.length){const line=el('tr'),td=el('td','empty-cell','No matching published sessions.');td.colSpan=7;line.append(td);tbody.append(line);}
  table.append(thead,tbody);wrap.append(table);host.append(wrap);byId('cal-label').textContent=release.academicYear+' · '+rows.length+' sessions';
 }
 function renderSessions(){
  host.replaceChildren();if(!release)return;
  const rows=rowsForPeriod(release.sessions.filter(matches));
  if(view==='list')renderList(rows);else if(view==='month')renderMonth(rows);else weekOrDay(rows);
  if(!rows.length&&view!=='list')host.append(el('p','empty-state','No matching published sessions.'));
  for(const b of document.querySelectorAll('[data-view]')){const active=b.dataset.view===view;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));}
  byId('cal-prev').disabled=view==='list';byId('cal-next').disabled=view==='list';
 }
 function resetFilters(){
  search.value='';month.value='all';course.value='all';selectedTypes=new Set([...byId('office-type-options').querySelectorAll('input')].map(n=>n.value));for(const n of byId('office-type-options').querySelectorAll('input'))n.checked=true;updateTypeLabel();
 }
 function updateTypeLabel(){const total=byId('office-type-options').querySelectorAll('input').length;byId('office-type-summary').textContent=selectedTypes.size===total?'All activity types':selectedTypes.size+' of '+total+' activity types';}
 function populateFilters(){
  const start=Number(release.academicYear.slice(0,4));for(let i=0;i<12;i++){const d=new Date(Date.UTC(start,4+i,1));month.append(option(dateKey(d).slice(0,7),monthNames[d.getUTCMonth()]));}
  const courses=[...new Set(release.sessions.map(r=>r.courseCode).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  for(const code of courses)course.append(option(code,code));
  for(const type of [...new Set(release.sessions.map(r=>r.sessionType||'Other'))].sort()){
   const label=el('label'),input=el('input');input.type='checkbox';input.value=type;input.addEventListener('change',()=>{if(input.checked)selectedTypes.add(type);else selectedTypes.delete(type);updateTypeLabel();renderSessions();});label.append(input,document.createTextNode(type));byId('office-type-options').append(label);
  }
  resetFilters();
 }
 function renderDirectory(target,entries,available){
  target.replaceChildren();if(!available){target.append(el('p','','No published directory snapshot is available for this release.'));return;}
  if(!entries.length){target.append(el('p','','No entries in this published directory.'));return;}
  const q=byId('office-directory-search').value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  for(const entry of entries){if(!q.every(token=>Object.values(entry).join(' ').toLowerCase().includes(token)))continue;
   const row=el('div','office-entry');row.append(el('strong','',entry.scope||'Not recorded'),el('span','',entry.roleType+' · '+entry.facultyName),el('span','',[entry.status,entry.startDate,entry.endDate].filter(Boolean).join(' · ')));target.append(row);
  }
  if(!target.childElementCount)target.append(el('p','','No matching published appointments.'));
 }
 function renderDirectories(){if(!release)return;renderDirectory(byId('office-hicc'),release.directory?.hiccCc||[],release.directoryAvailable===true);renderDirectory(byId('office-visc'),release.directory?.visc||[],release.directoryAvailable===true);}
 function openDirectory(kind){if(!release)return;directoryKind=kind;byId('office-directory-title').textContent=kind==='hicc'?'HICC–CC List':'VISC List';byId('office-hicc').hidden=kind!=='hicc';byId('office-visc').hidden=kind!=='visc';byId('office-directory-search').value='';renderDirectories();if(!directoryDialog.open)directoryDialog.showModal();byId('office-directory-search').focus();}
 async function loadYear(){
  clear();const uid=identity,run=generation,requested=year.value;
  if(!uid||!requested){status('No published timetable is available.');return;}
  refresh.disabled=true;status('Loading the published release…');
  try{
   const data=await window.UCVM_PAWS_DATA.publishedOfficeTimetable(requested);
   if(!isCurrent(run,uid))return;
   if(data?.academicYear!==requested||!Number.isSafeInteger(data.releaseVersion)||!Array.isArray(data.sessions))throw Error('Invalid release');
   if(data.directoryAvailable===true&&(!Array.isArray(data.directory?.hiccCc)||!Array.isArray(data.directory?.visc)))throw Error('Invalid published directory');
   release=data;
   const dated=data.sessions.map(r=>parseDate(r.sessionDate)).filter(Boolean).sort((a,b)=>a-b),now=today(),base=Number(requested.slice(0,4));
   anchor=dated.some(d=>d>=monday(now)&&d<=add(monday(now),6))?now:dated[0]||new Date(Date.UTC(base,4,1));
   populateFilters();renderSessions();renderDirectories();byId('office-release').textContent=requested+' · Published version '+data.releaseVersion;
   content.hidden=false;if(nav)nav.sync(true);else byId('office-directory-fallback').hidden=false;
   status(data.directoryAvailable?'Published release loaded.':'Published timetable loaded; the corresponding published directory is unavailable.');
  }catch(_){if(isCurrent(run,uid)){clear();status('Published data could not be verified. Refresh to retry.');refresh.disabled=false;}}
  finally{if(isCurrent(run,uid))refresh.disabled=false;}
 }
 async function loadYears(){
  const previous=year.value;clear();const uid=identity,run=generation;year.disabled=true;refresh.disabled=true;year.replaceChildren();
  try{
   const profile=await window.UCVM_PAWS_DATA.currentUser();
   if(!isCurrent(run,uid))return;
   if(profile?.role!==role||profile.active!==true||profile.facultyId!==null||profile.mustChangePassword!==false){status('Access denied.');return;}
   const result=await window.UCVM_PAWS_DATA.publishedOfficeYears();
   if(!isCurrent(run,uid))return;
   if(!Array.isArray(result.years))throw Error('Invalid year inventory');
   for(const y of result.years)year.append(option(y.academicYear,y.academicYear));
   if(!result.years.length){status('No published timetable is available.');refresh.disabled=false;return;}
   if(result.years.some(y=>y.academicYear===previous))year.value=previous;
   year.disabled=false;await loadYear();
  }catch(_){if(isCurrent(run,uid)){clear();status('Access or published data could not be verified. Refresh to retry.');refresh.disabled=false;}}
 }
 year.addEventListener('change',()=>void loadYear());search.addEventListener('input',renderSessions);course.addEventListener('change',renderSessions);
 month.addEventListener('change',()=>{if(month.value!=='all'){const first=parseDate(month.value+'-01'),match=release?.sessions.find(r=>String(r.sessionDate||'').startsWith(month.value));anchor=parseDate(match?.sessionDate)||first;}renderSessions();});
 refresh.addEventListener('click',()=>void loadYears());byId('reset-filters').onclick=()=>{if(release){resetFilters();renderSessions();}};
 for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{if(release){view=b.dataset.view;renderSessions();}};
 function move(delta){if(!release||view==='list')return;anchor=view==='month'?new Date(Date.UTC(anchor.getUTCFullYear(),anchor.getUTCMonth()+delta,1)):add(anchor,delta*(view==='week'?7:1));if(month.value!=='all'&&month.value!==dateKey(anchor).slice(0,7))month.value='all';renderSessions();}
 byId('cal-prev').onclick=()=>move(-1);byId('cal-next').onclick=()=>move(1);byId('cal-today').onclick=()=>{if(!release)return;anchor=today();month.value='all';if(view==='list')view='week';renderSessions();};
 byId('color-toggle').onclick=()=>{colors=!colors;byId('color-toggle').textContent='Colors: '+(colors?'On':'Off');renderSessions();};
 byId('schedule-filter-toggle').onclick=()=>{const panel=byId('schedule-filter-panel');panel.hidden=!panel.hidden;byId('schedule-filter-toggle').setAttribute('aria-expanded',String(!panel.hidden));};
 byId('office-theme').onclick=()=>{const dark=document.documentElement.classList.toggle('dark');byId('office-theme').textContent=dark?'Sun':'Moon';};
 byId('office-directory-close').onclick=()=>directoryDialog.close();byId('office-session-close').onclick=()=>sessionDialog.close();
 byId('office-directory-search').addEventListener('input',renderDirectories);
 byId('hicc-cc-list-btn').onclick=byId('office-hicc-fallback').onclick=()=>openDirectory('hicc');byId('visc-list-btn').onclick=byId('office-visc-fallback').onclick=()=>openDirectory('visc');byId('office-schedule-btn').onclick=()=>{closeDialogs();byId('office-main').scrollIntoView({block:'start'});};
 if(window.PAWS_WORKSPACE_NAVIGATION){
  nav=window.PAWS_WORKSPACE_NAVIGATION.mount({document,window,header:byId('office-masthead'),groups:[{label:'Schedule',entries:[{node:byId('office-schedule-btn'),icon:'▦'},{node:byId('hicc-cc-list-btn'),icon:'H'},{node:byId('visc-list-btn'),icon:'V'}]}],globalNodes:[document.querySelector('.office-role'),byId('office-sign-out'),byId('office-theme')],pageTitle:'Teaching Schedule',backgroundSelector:'.ucalgary-masthead,#office-main',measureHeader:true});
 }
 window.addEventListener('paws-access-invalidated',()=>{identity=null;clear();year.replaceChildren();year.disabled=true;refresh.disabled=true;status('Access changed. Sign in again.');});
 byId('office-sign-out').addEventListener('click',async()=>{
  identity=null;clear();year.replaceChildren();year.disabled=true;refresh.disabled=true;
  try{if(window.UCVM_EFFECTIVE_ACCESS?.signOut)await window.UCVM_EFFECTIVE_ACCESS.signOut();else{await auth.signOut();location.replace('index.html');}}catch(_){status('Unable to sign out. Retry.');}
 });
 try{auth=window.UCVM.init().auth;auth.onAuthStateChanged(user=>{clear();year.replaceChildren();year.disabled=true;refresh.disabled=true;if(!user){identity=null;location.replace('index.html');return;}identity=user.uid;void loadYears();});}
 catch(_){clear();status('Sign-in is unavailable. Return to the PAWS sign-in page.');}
})();
