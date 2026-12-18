(function(root){
 'use strict';
 const showFaculty=value=>root.PAWS_FACULTY_NAME?.format(value)||String(value||'');
 const TYPES={instructor_overlap:'Instructor overlap',afc_unavailable:'Unavailable',duplicate_assignment:'Duplicate assignment',duplicate_session_assignment:'Duplicate session assignment',invalid_schedule:'Invalid schedule',missing_schedule:'Missing schedule',calendar_activity_overlap:'Working activity overlap',calendar_time_unknown:'Working time not provided'};
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let panel,button,sizeButton,controlsButton,controls,adapter,maximized=false,dockedScroll=0,generation=0,owner=null,started=false,year='',years=[],params={},query='',mode='all';
 let tasks=[],navigation=[],requests=[],total=0,nextCursor=null,errors=[],notice='',loading=false,reviewBusy=false,facets={faculty:[],courses:[]};
 let sourceRows=null, sourceNotes=[],observedScope,refreshedAt=0;
 const REOPEN_FRESH_MS=30_000;
 const currentOwner=()=>adapter?.identity?.()||String(Boolean(adapter?.hasUser()));
 const scopeKey=()=>adapter.hasUser()?JSON.stringify([currentOwner(),adapter.revision?.()]):null;
 const current=token=>token===generation&&adapter?.hasUser()&&owner===currentOwner()&&observedScope===scopeKey();
 // Ordinary calendar publications don't invalidate an all-weeks queue.
 // Reopening explicitly revalidates after the short in-memory reuse window.
 function sync({reopen=false}={}){
  const scope=scopeKey();
  if(scope===observedScope&&(!reopen||!scope||loading||(!errors.length&&Date.now()-refreshedAt<REOPEN_FRESH_MS)))return;
  return refresh();
 }
 const preferenceKey='paws-tasks-open';
 function preferredOpen(){
  try{
   const saved=localStorage.getItem(preferenceKey);
   if(saved==='true'||saved==='false')return saved==='true';
  }catch(_){}
  return !root.matchMedia('(max-width: 800px)').matches;
 }
 function setControlsExpanded(value){
  controlsButton.setAttribute('aria-expanded',String(value));
  controls.hidden=!value;
 }
 function setMaximized(value){
  if(maximized===value)return;
  const list=panel.querySelector('.workspace-task-list');
  if(value)dockedScroll=list.scrollTop;
  maximized=value;
  document.body.classList.toggle('workspace-tasks-maximized',value);
  const label=value?'Restore tasks panel':'Expand tasks to full screen';
  sizeButton.setAttribute('aria-label',label);
  sizeButton.textContent=value?'Restore':'Full screen';
  setControlsExpanded(!value);
  list.scrollTop=dockedScroll;
 }
 function toggle(open,{remember=false}={}){
  if(!open)setMaximized(false);
  panel.hidden=!open;
  button.setAttribute('aria-expanded',String(open));
  document.body.classList.toggle('workspace-tasks-open',open);
  if(remember){try{localStorage.setItem(preferenceKey,String(open));}catch(_){}}
 }
 function clearData(){tasks=[];navigation=[];requests=[];total=0;nextCursor=null;errors=[];reviewBusy=false;}
 function resetIdentity(){setMaximized(false);clearData();sourceRows=null;sourceNotes=[];year='';years=[];params={};query='';mode='all';facets={faculty:[],courses:[]};started=false;panel.querySelector('[data-task-search]').value='';panel.querySelectorAll('[data-task-filter]').forEach(node=>{node.value='';});}
 function updateOptions(){
  const options=(values,key,label,selected,placeholder,selectedLabel)=>`${placeholder?'<option value="">'+esc(placeholder)+'</option>':''}`+values.map(row=>`<option value="${esc(row[key])}" data-label="${esc(row[label])}"${String(row[key])===selected?' selected':''}>${esc(row[label])}</option>`).join('')+(selected&&!values.some(row=>String(row[key])===selected)?`<option value="${esc(selected)}" data-label="${esc(selectedLabel||selected)}" selected>${esc(selectedLabel||selected)} (not in current issues)</option>`:'');
  panel.querySelector('[data-task-year]').innerHTML=options(years.map(academicYear=>({academicYear})),'academicYear','academicYear',year,'');
  const facultySelect=panel.querySelector('[data-task-filter="facultyKey"]'),selectedFaculty=facultySelect.selectedOptions[0];
  facultySelect.innerHTML=options(facets.faculty.map(row=>({...row,displayName:showFaculty(row.displayName)})),'facultyKey','displayName',params.facultyKey,'All faculty in scope',selectedFaculty&&selectedFaculty.value===params.facultyKey?selectedFaculty.dataset.label:undefined);
  panel.querySelector('[data-task-filter="courseCode"]').innerHTML=options(facets.courses,'courseCode','courseCode',params.courseCode,'All courses');
 }
 function matchesSearch(item){return !query||[item.displayName,showFaculty(item.displayName),item.courseCode,item.date,item.type,item.title,item.reason,item.topic].join(' ').toLowerCase().includes(query);}
 function navigationVisible(item){
  if(params.facultyKey||params.type||params.reviewStatus||params.undated==='only')return false;
  return (!params.courseCode||item.courseCode===params.courseCode)&&(!params.start||item.date>=params.start&&item.date<params.end);
 }
 function card(task){
  const reviewed=task.reviewStatus==='Reviewed',status=reviewed?(task.severity==='Conflict'?'Reviewed · Conflict remains':'Reviewed · Issue remains'):'Unreviewed';
  const jump=(id,date,start,end)=>id&&date&&start&&end?`<button type="button" data-jump-session="${esc(id)}">Go to block</button>`:'';
  const related=(task.relatedSessions||[]).map(session=>`<div class="workspace-conflict-reference"><small>${esc([session.courseCode?'VETM '+session.courseCode:'Course not provided',session.date,session.startTime,session.endTime].filter(Boolean).join(' · '))}</small><div class="workspace-issue-actions"><button type="button" data-open-session="${esc(session.id)}">Open conflicting session</button>${jump(session.id,session.date,session.startTime,session.endTime)}</div></div>`).join('');
  const course=`${showFaculty(task.displayName||'Faculty not provided')} · ${task.courseCode?'VETM '+task.courseCode:'Course not provided'}`;
  const dateTime=`${task.date||'Date not provided'} · ${task.startTime&&task.endTime?task.startTime+'–'+task.endTime:'Time not provided'}`;
  const detailsId='paws-task-related-'+esc(task.issueKey);
  return `<article class="workspace-task workspace-issue" data-issue-key="${esc(task.issueKey)}"><div class="workspace-issue-badges" title="${esc(task.severity+' · '+status)}"><span class="workspace-issue-severity ${task.severity==='Conflict'?'is-conflict':'is-review'}">${esc(task.severity)}</span><span>${esc(status)}</span></div><strong>${esc(TYPES[task.type]||'Schedule issue')}</strong><span class="workspace-issue-person" title="${esc(course)}">${esc(course)}</span><small class="workspace-issue-time" title="${esc(dateTime)}">${esc(dateTime)}</small><div class="workspace-issue-actions workspace-issue-primary"><button type="button" data-open-session="${esc(task.sessionId)}">Open session</button>${jump(task.sessionId,task.date,task.startTime,task.endTime)}${task.canReview?`<button type="button" data-review-issue="${esc(task.issueKey)}"${loading||reviewBusy?' disabled':''}>${reviewed?'Reopen review':'Mark reviewed'}</button>`:''}</div><button type="button" class="workspace-issue-details" data-task-details aria-expanded="false" aria-controls="${detailsId}">Details</button><div class="workspace-issue-related" id="${detailsId}">${related}</div></article>`;
 }
 function render(){
  if(!panel)return;
  const visibleNavigation=navigation.filter(navigationVisible),count=total+visibleNavigation.length+requests.length;
  button.textContent=loading?'Tasks (…)':`Tasks${count||errors.length?' ('+count+(errors.length?'+':'')+')':''}`;
  panel.querySelector('.workspace-task-caption').textContent=loading?'Loading authorized tasks…':adapter?.supportMode?.()?'Support mode · All weeks':`${total} schedule issues · ${tasks.length} loaded · All weeks`;
  panel.querySelectorAll('[data-filter]').forEach(node=>node.setAttribute('aria-pressed',String(node.dataset.filter===mode)));
  const issueCards=mode==='requests'?[]:tasks.filter(matchesSearch).map(card);
  const otherItems=[...(mode==='requests'?[]:visibleNavigation),...(mode==='schedule'?[]:requests)].filter(matchesSearch);
  const otherCards=otherItems.map(item=>`<button type="button" class="workspace-task" data-id="${esc(item.id)}" data-kind="${esc(item.kind)}"><strong>${esc(item.title)}</strong><span>${esc(item.reason)}</span><small>${esc(item.date||'Date not provided')}</small>${item.topic?`<span class="workspace-task-topic">${esc(item.topic)}</span>`:''}</button>`);
  const messages=sourceNotes.map(message=>`<p role="status">${esc(message)}</p>`).join('')+errors.map(message=>`<p role="alert">${esc(message)}</p>`).join('')+(notice?`<p role="status">${esc(notice)}</p>`:'');
  const list=panel.querySelector('.workspace-task-list');
  list.innerHTML=messages+(errors.length?'<button type="button" data-retry>Retry</button>':'')+issueCards.join('')+otherCards.join('')+(!loading&&!errors.length&&!issueCards.length&&!otherCards.length?'<p class="workspace-empty">No matching tasks in your authorized scope.</p>':'')+(nextCursor&&mode!=='requests'?`<button type="button" class="workspace-task-more" data-task-more${loading?' disabled':''}>Load more issues</button>`:'');
  list.querySelector('[data-retry]')?.addEventListener('click',()=>refresh());
  list.querySelector('[data-task-more]')?.addEventListener('click',()=>refresh({append:true}));
  list.querySelectorAll('[data-task-details]').forEach(node=>node.onclick=()=>{
   const expanded=node.getAttribute('aria-expanded')!=='true';
   node.setAttribute('aria-expanded',String(expanded));
   node.closest('[data-issue-key]').classList.toggle('workspace-issue-expanded',expanded);
  });
  list.querySelectorAll('[data-jump-session]').forEach(node=>node.onclick=()=>adapter.openSession(node.dataset.jumpSession,{jumpToBlock:true,reveal:()=>toggle(false)}));
  list.querySelectorAll('[data-open-session]').forEach(node=>node.onclick=()=>adapter.openSession(node.dataset.openSession));
  list.querySelectorAll('[data-id]').forEach(node=>node.onclick=()=>node.dataset.kind==='requests'?root.PAWS_SWAP?.openDetail(node.dataset.id):adapter.openSession(node.dataset.id));
  list.querySelectorAll('[data-review-issue]').forEach(node=>node.onclick=()=>review(tasks.find(task=>task.issueKey===node.dataset.reviewIssue)));
 }
 async function review(task){
  if(!current(generation)||!task?.canReview||reviewBusy||loading)return;
  const token=generation;reviewBusy=true;render();
  try{
   await root.UCVM_PAWS_DATA.reviewSchedulingTask(task.issueKey,{academicYear:year,expectedEvidenceVersion:task.evidenceVersion,expectedReviewVersion:task.reviewVersion,reviewStatus:task.reviewStatus==='Reviewed'?'Unreviewed':'Reviewed'});
   if(current(token))await refresh({message:'Review saved. Active issues remain visible until the schedule is corrected.'});
  }catch(error){if(current(token))await refresh({message:error?.code==='SCHEDULING_TASK_STALE'?'Scheduling data changed. Check the refreshed issue before reviewing again.':'Review was not saved. Check the refreshed queue and retry.'});}
  finally{if(current(token)){reviewBusy=false;render();}}
 }
 function sourceFailure(label,error){
  const denied=['SUPPORT_ROUTE_DENIED','HISTORY_SCOPE_DENIED','ROLE_DENIED'].includes(error?.code);
  const messages=denied?sourceNotes:errors;
  const message=denied?label+' is unavailable for this access context.':label+' could not be loaded. Retry to refresh.';
  if(!messages.includes(message))messages.push(message);
 }
 async function readSource(cache,key,load,label,token,apply){
  const read=cache[key] || (cache[key]=Promise.resolve().then(load));
  try{
   const value=await read;
   if(current(token))apply(value);
  }catch(error){
   if(cache[key]===read)delete cache[key];
   if(current(token))sourceFailure(label,error);
  }
  if(current(token)){updateOptions();render();}
 }
 async function refresh({append=false,filtersOnly=false,message=''}={}){
  if(!panel||!adapter)return;
  if(append&&loading)return;
  const token=++generation;
  observedScope=scopeKey();
  if(!append&&!filtersOnly)refreshedAt=Date.now();
  if(!adapter.hasUser()){resetIdentity();owner=null;loading=false;notice='';render();button.hidden=true;toggle(false);return;}
  const identity=currentOwner();if(owner!==identity){resetIdentity();owner=identity;}
  button.hidden=false;if(!started){started=true;toggle(preferredOpen());}
  if(!append){clearData();sourceNotes=[];}
  if(!sourceRows||(!append&&!filtersOnly))sourceRows={};
  const preferredYear=adapter.academicYear?.();
  if(!year&&/^\d{4}-\d{2}$/.test(preferredYear))year=preferredYear;
  if(!append)years=year?[year]:[];
  loading=true;notice=message;render();
  const sessionRead=readSource(sourceRows,'sessions',()=>adapter.allSessions(),'Schedule scope',token,sessions=>{
   years=[...new Set([...years,...sessions.map(row=>row.academicYear),year,preferredYear].filter(value=>/^\d{4}-\d{2}$/.test(value)))].sort().reverse();
   if(!year)year=years[0]||'';
   navigation=sessions.filter(s=>String(s.academicYear)===year&&['before','after'].includes(adapter.disposition(s).disposition)).map(s=>({id:s.id,kind:'schedule',title:'VETM '+(s.course||'Unknown course'),courseCode:s.course,topic:s.topic,reason:adapter.reason(s,adapter.disposition(s).disposition),date:s.date}));
  });
  const swapRead=readSource(sourceRows,'swap',()=>root.UCVM_PAWS_DATA.swapQueue(),'SWAP requests',token,swap=>{
   requests=(swap.requests||[]).filter(row=>!['applied','approved','rejected','withdrawn'].includes(String(row.status).toLowerCase())).map(row=>({id:row.requestId,kind:'requests',title:'SWAP · '+(row.courseCode||'Session'),reason:[row.status,row.nextStage].filter(Boolean).join(' · '),date:row.date}));
  });
  if(!year)await sessionRead;
  if(!current(token))return;
  try{
   if(adapter.supportMode?.()){
    sourceNotes.push('Schedule issue reviews are unavailable in support mode. Session links and authorized SWAP requests are shown.');
   }else if(Boolean(params.start)!==Boolean(params.end)){errors.push('Choose both date bounds to filter the schedule.');}
   else if(year){
    const data=await root.UCVM_PAWS_DATA.schedulingTasks({academicYear:year,...params,limit:50,...(append?{cursor:nextCursor}:{})});
    if(!current(token))return;
    if(!Array.isArray(data.tasks)||!Number.isInteger(data.total))throw Error('Invalid queue response');
    tasks=append?[...tasks,...data.tasks]:data.tasks;total=data.total;nextCursor=data.nextCursor||null;facets=data.filters||{faculty:[],courses:[]};
    years=[...new Set([...years,...(data.academicYears||[]).map(row=>row.academicYear)].filter(Boolean))].sort((a,b)=>b.localeCompare(a,undefined,{numeric:true}));
   }
  }catch(error){
   if(!current(token))return;
   if(append&&error?.code==='SCHEDULING_TASK_STALE'){loading=false;return refresh({message:'Scheduling data changed. The queue was refreshed.'});}
   tasks=[];total=0;nextCursor=null;sourceFailure('Schedule issues',error);
  }
  if(current(token)){loading=false;updateOptions();render();}
  await Promise.all([sessionRead,swapRead]);
 }
 function configure(options){
  adapter=options;if(panel)return;
  button=document.createElement('button');button.type='button';button.className='workspace-tool';button.id='workspace-tasks-toggle';button.setAttribute('aria-controls','workspace-tasks');button.textContent='Tasks';document.querySelector('.timetable-top-actions').append(button);
  panel=document.createElement('aside');panel.id='workspace-tasks';panel.className='workspace-tasks';panel.setAttribute('aria-label','Academic-year tasks');
  panel.innerHTML=`<div class="workspace-task-heading"><h2>Tasks</h2><div class="workspace-task-view-actions"><button type="button" data-task-controls aria-controls="paws-task-controls" aria-expanded="true">Search &amp; filters</button><button type="button" data-task-size aria-label="Expand tasks to full screen" aria-controls="workspace-tasks">Full screen</button><button type="button" data-close aria-label="Close tasks">×</button></div></div><p class="workspace-task-caption">All weeks · Your authorized scope</p><div id="paws-task-controls" class="workspace-task-controls"><label class="workspace-task-search">Search loaded tasks<input type="search" data-task-search placeholder="Faculty, course or issue"></label><details class="workspace-task-filters"><summary>Schedule filters</summary><label>Academic year<select aria-label="Academic year" data-task-year></select></label><div class="workspace-task-date-filters"><label>From date<input type="date" data-task-filter="start"></label><label>Before date<input type="date" data-task-filter="end"></label></div><label>Faculty<select aria-label="Faculty" data-task-filter="facultyKey"></select></label><label>Course<select aria-label="Course" data-task-filter="courseCode"></select></label><label>Conflict type<select aria-label="Conflict type" data-task-filter="type"><option value="">All issue types</option>${Object.entries(TYPES).map(([value,label])=>`<option value="${esc(value)}">${esc(label)}</option>`).join('')}</select></label><label>Review status<select aria-label="Review status" data-task-filter="reviewStatus"><option value="">All active issues</option><option value="Unreviewed">Unreviewed</option><option value="Reviewed">Reviewed</option></select></label><label>Undated records<select aria-label="Undated records" data-task-filter="undated"><option value="">Include undated</option><option value="only">Undated only</option><option value="exclude">Dated only</option></select></label><p>Filters apply to schedule issues. SWAP requests use the search above.</p></details></div><div class="workspace-task-tabs"><button type="button" data-filter="all">All</button><button type="button" data-filter="schedule">Schedule</button><button type="button" data-filter="requests">Requests</button></div><div class="workspace-task-list" aria-live="polite"></div>`;
  document.body.append(panel);
  sizeButton=panel.querySelector('[data-task-size]');
  controlsButton=panel.querySelector('[data-task-controls]');controls=panel.querySelector('#paws-task-controls');
  controlsButton.onclick=()=>setControlsExpanded(controls.hidden);
  sizeButton.onclick=()=>setMaximized(!maximized);
  button.onclick=()=>{const open=panel.hidden;if(open)sync({reopen:true});toggle(open&&adapter.hasUser(),{remember:true});};
  panel.querySelector('[data-close]').onclick=()=>{toggle(false,{remember:true});button.focus();};
  panel.addEventListener('keydown',event=>{
   if(!maximized||event.defaultPrevented)return;
   if(event.key==='Escape'){event.preventDefault();setMaximized(false);sizeButton.focus();return;}
   if(event.key!=='Tab')return;
   const controls=[...panel.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),summary')].filter(node=>node.getClientRects().length);
   const first=controls[0],last=controls.at(-1);
   if(!first)return;
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  });
  panel.querySelector('[data-task-search]').oninput=event=>{query=event.target.value.toLowerCase().trim();render();};
  panel.querySelector('[data-task-year]').onchange=event=>{year=event.target.value;refresh({filtersOnly:true});};
  panel.querySelectorAll('[data-task-filter]').forEach(node=>node.onchange=event=>{if(event.target.value)params[node.dataset.taskFilter]=event.target.value;else delete params[node.dataset.taskFilter];refresh({filtersOnly:true});});
  panel.querySelectorAll('[data-filter]').forEach(node=>node.onclick=()=>{mode=node.dataset.filter;render();});
  toggle(false);render();
 }
 root.PAWS_TASKS=Object.freeze({configure,refresh,sync});
})(window);
