'use strict';
(function(){
 const role='published_office_reader';
 const byId=id=>document.getElementById(id);
 let auth=null,identity=null,generation=0,release=null;
 const year=byId('office-year'),refresh=byId('office-refresh'),search=byId('office-search');
 const status=message=>{const target=byId('office-status');if(target)target.textContent=message;};
 const clear=()=>{
  ++generation;release=null;
  for(const id of ['office-sessions','office-hicc','office-visc','office-release'])byId(id)?.replaceChildren();
  const content=byId('office-content');if(content)content.hidden=true;
 };
 const isCurrent=(run,uid)=>run===generation&&auth?.currentUser?.uid===uid&&identity===uid;
 const cell=(tr,value)=>{const td=document.createElement('td');td.textContent=value||'—';tr.append(td);};
 const label=(type,text)=>{const el=document.createElement(type);el.textContent=text;return el;};
 function renderSessions(){
  const body=byId('office-sessions');if(!body||!release)return;
  const q=String(search.value||'').toLowerCase().trim(),fragment=document.createDocumentFragment();
  let count=0;
  for(const row of release.sessions){
   const instructors=row.instructors.map(i=>i.facultyName+(i.teachingRole?' ('+i.teachingRole+')':'')).join('; ');
   if(q&&![row.courseCode,row.courseName,row.topic,row.sessionType,row.room,row.sessionDate,instructors].some(x=>String(x||'').toLowerCase().includes(q)))continue;
   const tr=document.createElement('tr');
   for(const value of [row.sessionDate,[row.startTime?.slice(0,5),row.endTime?.slice(0,5)].filter(Boolean).join(' – '),[row.courseCode,row.courseName,row.topic].filter(Boolean).join(' · '),row.sessionType,row.room,instructors])cell(tr,value);
   fragment.append(tr);count++;
  }
  if(!count){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=6;td.textContent='No matching published sessions.';tr.append(td);fragment.append(tr);}
  body.replaceChildren(fragment);
 }
 function renderDirectory(target,entries,available){
  target.replaceChildren();
  if(!available){target.append(label('p','No published directory snapshot is available for this release.'));return;}
  if(!entries.length){target.append(label('p','No entries in this published directory.'));return;}
  for(const entry of entries){
   const row=document.createElement('div');row.className='office-entry';
   row.append(label('strong',entry.scope||'Not recorded'),label('span',entry.roleType+' · '+entry.facultyName),label('span',[entry.status,entry.startDate,entry.endDate].filter(Boolean).join(' · ')));
   target.append(row);
  }
 }
 async function loadYear(){
  clear();const uid=identity,run=generation,requested=year.value;
  if(!uid||!requested){status('No published timetable is available.');return;}
  refresh.disabled=true;status('Loading the published release…');
  try{
   const data=await window.UCVM_PAWS_DATA.publishedOfficeTimetable(requested);
   if(!isCurrent(run,uid))return;
   if(data?.academicYear!==requested||!Number.isSafeInteger(data.releaseVersion)||!Array.isArray(data.sessions))throw Error('Invalid release');
   if(data.directoryAvailable===true&&(!Array.isArray(data.directory?.hiccCc)||!Array.isArray(data.directory?.visc)))throw Error('Invalid published directory');
   release=data;search.value='';renderSessions();byId('office-release').textContent=requested+' · Published version '+data.releaseVersion;
   renderDirectory(byId('office-hicc'),data.directory?.hiccCc||[],data.directoryAvailable===true);
   renderDirectory(byId('office-visc'),data.directory?.visc||[],data.directoryAvailable===true);
   byId('office-content').hidden=false;
   status(data.directoryAvailable?'Published release loaded.':'Published timetable loaded; the corresponding published directory is unavailable.');
  }catch(_){if(isCurrent(run,uid)){clear();status('Published data could not be verified. Refresh to retry.');refresh.disabled=false;}}
  finally{if(isCurrent(run,uid)&&byId('office-refresh'))refresh.disabled=false;}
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
   for(const y of result.years){const opt=label('option',y.academicYear);opt.value=y.academicYear;year.append(opt);}
   if(!result.years.length){status('No published timetable is available.');refresh.disabled=false;return;}
   if(result.years.some(y=>y.academicYear===previous))year.value=previous;
   year.disabled=false;await loadYear();
  }catch(_){if(isCurrent(run,uid)){clear();status('Access or published data could not be verified. Refresh to retry.');refresh.disabled=false;}}
 }
 year.addEventListener('change',()=>void loadYear());
 search.addEventListener('input',renderSessions);
 refresh.addEventListener('click',()=>void loadYears());
 window.addEventListener('paws-access-invalidated',()=>{identity=null;clear();year.replaceChildren();year.disabled=true;refresh.disabled=true;});
 byId('office-sign-out').addEventListener('click',async()=>{
  identity=null;clear();
  try{if(window.UCVM_EFFECTIVE_ACCESS?.signOut)await window.UCVM_EFFECTIVE_ACCESS.signOut();else{await auth.signOut();location.replace('index.html');}}catch(_){status('Unable to sign out. Retry.');}
 });
 try{
  auth=window.UCVM.init().auth;
  auth.onAuthStateChanged(user=>{
   clear();year.replaceChildren();year.disabled=true;refresh.disabled=true;
   if(!user){identity=null;location.replace('index.html');return;}
   identity=user.uid;void loadYears();
  });
 }catch(_){clear();status('Sign-in is unavailable. Return to the PAWS sign-in page.');}
})();
