'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const faculty=new Map([['demo-a','Morgan Test'],['demo-b','Riley Test'],['demo-c','Taylor Test']]);
 const seeds=[
  {id:'demo-11',date:'Feb 8',time:'09:00–10:00',course:'TEST 201 · LEC',version:'r1',requiredInstructors:1,suggestions:[{label:'Casey Suggested'}],week:0},
  {id:'demo-12',date:'Feb 9',time:'13:00–15:00',course:'TEST 203 · LAB A',version:'r1',requiredInstructors:1,suggestions:[],week:0},
  {id:'demo-13',date:'Feb 11',time:'10:00–11:00',course:'TEST 205 · SRL',version:'r1',requiredInstructors:1,suggestions:[{label:'Avery Suggested'}],week:0},
  {id:'demo-21',date:'Feb 17',time:'09:00–10:00',course:'TEST 210 · LEC',version:'r1',requiredInstructors:1,suggestions:[],week:1}
 ];
 let working,latest,selected=null,week=0,changed=false,previewCount=0;
 const name=ids=>ids.map(id=>faculty.get(id)).join(', ')||'—';
 function cell(row,value){ const td=document.createElement('td');td.textContent=value;row.append(td);return td; }
 function render(){
  $('week').textContent=week===0?'February 8–12, 2027':'February 15–19, 2027';
  $('previous').disabled=week===0;$('next').disabled=week===1;
  $('rows').replaceChildren();
  for(const s of latest.filter(r=>r.week===week)){
   const v=working.display(s.id), tr=document.createElement('tr');
   tr.id=s.id;cell(tr,s.date+' · '+s.time);cell(tr,s.course);cell(tr,v.suggestions.map(x=>x.label).join(', ')||'—');cell(tr,name(v.draft));cell(tr,name(v.published));
   cell(tr,s.version!=='r1'&&s.id==='demo-11'?'Source changed · review':v.draft.length?'Draft saved':v.published.length?'Published sample':'Needs instructor');
   const td=cell(tr,''),b=document.createElement('button');b.type='button';b.textContent='Assign';b.setAttribute('aria-label','Assign '+s.course);b.onclick=()=>edit(s,v);td.append(b);$('rows').append(tr);
  }
 }
 function edit(s,v){
  selected=s.id;$('edit-title').textContent='Assign · '+s.course;$('instructor').replaceChildren(new Option('Choose a PAWS Faculty member',''));
  for(const [id,label] of faculty)$('instructor').add(new Option(label,id));
  $('instructor').value=v.draft[0]||'';$('editor').hidden=false;$('instructor').focus();
 }
 function reset(){
  latest=structuredClone(seeds);working=createWorkingSchedule({sessions:latest,allowedFacultyIds:[...faculty.keys()],published:{'demo-13':['demo-c']}});changed=false;week=0;previewCount=0;selected=null;$('editor').hidden=true;$('sync').textContent='Fixture loaded';$('status').textContent='';render();
 }
 $('assign-form').onsubmit=e=>{e.preventDefault();if(!selected)return;working.save(selected,[$('instructor').value]);$('editor').hidden=true;selected=null;$('status').textContent='Saved to PAWS draft only.';render();};
 $('close-editor').onclick=()=>{$('editor').hidden=true;selected=null;};
 $('previous').onclick=()=>{week=0;render();};$('next').onclick=()=>{week=1;render();};
 $('refresh').onclick=()=>{$('sync').textContent='Last simulated refresh: '+new Date().toLocaleTimeString();$('status').textContent=changed?'One session has a newer version. Its draft is retained.':'Source checked. No new changes.';render();};
 $('simulate').onclick=()=>{latest=latest.map(r=>r.id==='demo-11'?{...r,time:'09:30–10:30',version:'r2'}:r);changed=true;$('status').textContent='DVM fixture moved TEST 201. The saved draft was not overwritten.';render();};
 $('preview').onclick=()=>{
  const ids=latest.filter(s=>working.display(s.id).draft.length).map(s=>s.id);
  if(!ids.length){$('status').textContent='Save at least one PAWS draft first.';return;}
  try{
   const result=working.preparePublish({batchId:'demo-'+(++previewCount),ids,latestSessions:latest});
   $('batch-rows').replaceChildren();
   for(const a of result.assignments){let li=document.createElement('li');li.textContent=latest.find(s=>s.id===a.sessionId).course+' · '+name(a.facultyIds);$('batch-rows').append(li);}
   $('batch-dialog').showModal();
  }catch(e){$('status').textContent=e.message+'. No data was sent.';}
 };
 $('reset').onclick=reset;reset();
})();
