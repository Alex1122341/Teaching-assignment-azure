(() => {
 'use strict';
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
 const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Edmonton',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const periods=r=>Array.isArray(r.validityPeriods)?r.validityPeriods:[{startDate:r.effectiveDate||'',endDate:r.expirationDate||''}];
 // Preserve the eight-byte SQL concurrency token across old/new API transports.
 // A malformed token must never become null: that would discard stale protection.
 function versionForSave(value){
  if(value==null)return null;
  if(typeof value==='string'){
   const match=/^(?:0x)?([0-9a-f]{16})$/i.exec(value.trim());
   if(match)return '0x'+match[1].toUpperCase();
  }else if(value.type==='Buffer'&&Array.isArray(value.data)&&value.data.length===8&&
   value.data.every(byte=>Number.isInteger(byte)&&byte>=0&&byte<=255)){
   return '0x'+value.data.map(byte=>byte.toString(16).padStart(2,'0')).join('').toUpperCase();
  }
  throw Error('Appointment version is unavailable. Close and reload this appointment before editing.');
 }
 function status(r,asOf=today()){
  if(r.facultyResolutionStatus==='manual_adjustment')return {key:'not-applicable',label:'Not applicable'};
  const p=periods(r);
  if(p.some(w=>w.startDate&&w.startDate<=asOf&&(!w.endDate||asOf<=w.endDate)))return {key:'active',label:'Active'};
  if(p.some(w=>!w.startDate&&(!w.endDate||asOf<=w.endDate)))return {key:'dates-needed',label:'Dates needed'};
  return {key:'inactive',label:!p.length?'Inactive · no effective periods':p.every(w=>w.startDate>asOf)?'Inactive · not started':p.every(w=>w.endDate&&w.endDate<asOf)?'Inactive · ended':'Inactive · paused'};
 }
 const summary=r=>periods(r).map(w=>`${w.startDate||'Start needed'} → ${w.endDate||'No end date'}`).join('; ')||'No effective periods';
 function create({canWrite,getRoles,onChanged,notify}){
  let current=null,windows=[],saving=false;
  let dialog;
  function render(){
   dialog.innerHTML=`<form><h2>Edit Role / Appointment</h2><p>${esc(current.roleType)} · ${esc(current.courseOrSubjectOrRotation)}</p><p>Start and end dates are inclusive. Gaps are inactive. DOE is unchanged. Removing a period here does not delete the appointment.</p><div class="table-wrap"><table class="data-table"><thead><tr><th>Start date</th><th>End date (optional)</th><th>Actions</th></tr></thead><tbody>${windows.map((w,i)=>`<tr><td><input class="input" type="date" required data-start="${i}" aria-label="Start date period ${i+1}" value="${esc(w.startDate)}"></td><td><input class="input" type="date" data-end="${i}" aria-label="End date period ${i+1}" value="${esc(w.endDate)}"></td><td><button type="button" class="btn" data-end-today="${i}">End today</button> <button type="button" class="btn" data-remove="${i}">Remove period</button></td></tr>`).join('')}</tbody></table></div><button type="button" class="btn" data-add>Add effective period</button><div class="form-actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn btn-primary" type="submit">Save periods</button><span role="status" data-status></span></div></form>`;
  }
  function read(){windows=windows.map((w,i)=>({startDate:dialog.querySelector(`[data-start="${i}"]`).value,endDate:dialog.querySelector(`[data-end="${i}"]`).value||null}));}
  function ensureDialog(){
   if(dialog)return;dialog=document.createElement('dialog');dialog.className='faculty-edit-dialog';dialog.setAttribute('aria-label','Edit role effective periods');document.body.appendChild(dialog);
  dialog.addEventListener('cancel',e=>{if(saving)e.preventDefault();});
  dialog.addEventListener('click',e=>{
   if(saving)return;
   const b=e.target.closest('button');if(!b)return;
   if(b.hasAttribute('data-close'))return dialog.close();
   if(b.hasAttribute('data-add')){read();if(windows.length>=12)return notify('At most 12 effective periods.',true);windows.push({startDate:'',endDate:null});render();}
   if(b.hasAttribute('data-remove')){read();windows.splice(Number(b.dataset.remove),1);render();}
   if(b.hasAttribute('data-end-today')){read();windows[Number(b.dataset.endToday)].endDate=today();render();}
  });
  dialog.addEventListener('submit',async e=>{
   e.preventDefault();if(saving)return;read();saving=true;
   dialog.querySelectorAll('button').forEach(b=>b.disabled=true);
   const message=dialog.querySelector('[data-status]');
   try{message.textContent='Saving…';const expectedVersion=versionForSave(current.scheduleVersion);await UCVM_PAWS_DATA.updateRolePeriods(current.roleAssignmentId,{expectedVersion,periods:windows});dialog.close();notify('Role effective periods saved. DOE unchanged.');await onChanged(current.facultyId);}
   catch(error){message.textContent=error?.message||'Could not save effective periods.';}
   finally{saving=false;dialog.querySelectorAll('button').forEach(b=>b.disabled=false);}
  });
  }
  document.addEventListener?.('click',e=>{
   const b=e.target.closest?.('[data-role-period-edit]');if(!b||!canWrite()||saving)return;
   const r=getRoles().find(r=>r.roleAssignmentId===b.dataset.rolePeriodEdit);if(!r||r.facultyResolutionStatus==='manual_adjustment')return;
   ensureDialog();current=r;windows=periods(r).map(w=>({...w}));render();dialog.showModal();
  });
  return {action:r=>canWrite()&&r.facultyResolutionStatus!=='manual_adjustment'?`<button class="btn btn-small" type="button" data-role-period-edit="${esc(r.roleAssignmentId)}">Edit periods</button>`:''};
 }
 const startHeading = '<th aria-sort="descending"><button type="button" class="btn-link" data-start-sort>Start ↓</button></th>';
 const startOrder = (a,b) => String(b.startDate||'').localeCompare(String(a.startDate||''));
 function table(roles,{effectiveRoleDoe,formatDoe,facultyName,action,asOf,body}){
  const office=Boolean(body);
  const headings='<tr>'+(office?'<th>Faculty</th>':'')+'<th>Role</th><th>Course</th>'+startHeading+
    '<th>End</th><th>Workload Guidelines Credit</th><th>Adjustment</th><th>Effective DOE</th><th>Notes</th><th>Details</th></tr>';
  const rows=roles.flatMap(role=>{
    const dates=periods(role);
    return (dates.length?dates:[{}]).map(period=>({role,...period}));
  }).sort(startOrder);
  const credited=new Set();
  const html=rows.map(({role,startDate,endDate})=>{
    const doe=effectiveRoleDoe(role);
    const course=[...new Set([role.courseOrSubjectOrRotation,role.courseName].filter(Boolean))].join(' · ');
    const key=role.roleAssignmentId||role;
    const first=!credited.has(key);
    credited.add(key);
    const adjustment=doe.override==null?'—':'Absolute override · '+formatDoe(doe.override);
    const credit=first?`<td>${esc(formatDoe(doe.mapped))}</td><td>${esc(adjustment)}</td><td>${esc(formatDoe(doe.effective))}</td>`:
      '<td colspan="3">Same role · credit counted once</td>';
    const notes=[role.doeOverrideReason,role.specialNotes].filter(Boolean).map(esc).join('<br>');
    const person=office?`<td><button type="button" class="btn-link summary-person" data-summary-person="${esc(role.facultyId)}">${esc(facultyName(role,role.facultyId))}</button></td>`:'';
    const details=[role.details,role.sourceAllocationStatus,role.doeReviewReason].filter(Boolean).map(esc).join('<br>');
    return `<tr data-start="${esc(startDate)}">${person}<td>${esc(role.roleType||'Other')}</td>
      <td>${esc(course||'—')}</td><td>${esc(startDate||'—')}</td><td>${esc(endDate||'—')}</td>${credit}<td>${notes||'—'}</td>
      <td><details><summary>${esc(status(role,asOf).label)}</summary>${details}
      <p>Source · ${esc(doe.source)}</p><p>Calculated DOE · ${esc(formatDoe(doe.calculated))}</p>
      ${first&&action?action(role):''}</details></td></tr>`;
  }).join('');
  if(!office) return html?`<section class="section wide"><div class="section-title">Roles</div><div class="table-wrap"><table class="data-table"><thead>${headings}</thead><tbody>${html}</tbody></table></div></section>`:'';
  replaceHead(body,headings);
  return html||'<tr><td colspan="10" class="empty">No role assignments.</td></tr>';
 }

 const originals=new WeakMap();
 function replaceHead(body,html){
  const head=body?.closest?.('table')?.tHead;
  if(!head)return;
  if(!originals.has(head))originals.set(head,head.innerHTML);
  head.innerHTML=html||originals.get(head);
 }

 // Move existing rows, including any open editors, without dropping pending input.
 function sortStart(button){
  const table=button.closest('table'),body=table.tBodies[0],header=button.closest('th');
  const asc=header.getAttribute('aria-sort')!=='ascending';
  const groups=[];
  for(const row of Array.from(body.rows)){
    if(row.hasAttribute('data-start'))groups.push({startDate:row.dataset.start,rows:[row]});
    else groups.at(-1)?.rows.push(row);
  }
  groups.sort((a,b)=>asc?startOrder(b,a):startOrder(a,b));
  for(const group of groups)body.append(...group.rows);
  header.setAttribute('aria-sort',asc?'ascending':'descending');
  button.textContent=asc?'Start ↑':'Start ↓';
 }
 if(typeof document!=='undefined')document.addEventListener?.('click',event=>{
  const button=event.target.closest?.('[data-start-sort]');
  if(button)sortStart(button);
 });
 window.PAWS_ROLE_PERIODS=Object.freeze({today,periods,status,summary,create,table,startHeading,startOrder,replaceHead});
})();

