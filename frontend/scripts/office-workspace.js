(function(root,factory){
 'use strict';const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.PAWS_OFFICE_WORKSPACE=api;
})(typeof window==='undefined'?null:window,function(){
 'use strict';const mounted=new WeakMap();
 // Page controllers own authentication, business capabilities and all local tabs.
 function mount({document:doc,window:win,page,nodes={}}){
  if(!['faculty','assignments'].includes(page))throw new Error('Unsupported office workspace route');
  if(mounted.has(doc))return mounted.get(doc);
  const header=nodes.header||doc.querySelector('.topbar');
  const calendar=nodes.calendar||doc.getElementById('back-btn')||doc.querySelector('.top-actions a[href="index.html"]');
  if(!header||!calendar)throw new Error('Office workspace requires existing header and Calendar action');
  calendar.textContent='Teaching Schedule';
  const link=(href,label)=>{const node=doc.createElement('a');node.href=href;node.textContent=label;return node;};
  const assignments=nodes.assignments||doc.querySelector('.tabs a[href="teaching-assignments.html"]')||link('teaching-assignments.html','Teaching Assignments');
  const dashboard=nodes.dashboard||doc.querySelector('.top-actions a[href="faculty-admin.html"]')||link('faculty-admin.html','Faculty Dashboard');
  const admin=nodes.admin||doc.getElementById('user-management-link');
  const current=page==='faculty'?dashboard:assignments;current.setAttribute('aria-current','page');
  const theme=doc.createElement('button');theme.type='button';theme.id='office-theme-toggle';
  function syncTheme(){const dark=doc.documentElement.classList.contains('dark');theme.textContent=dark?'Light':'Dark';theme.setAttribute('aria-label',dark?'Switch to light theme':'Switch to dark theme');theme.setAttribute('aria-pressed',String(dark));}
  theme.onclick=()=>{doc.documentElement.classList.toggle('dark');syncTheme();};syncTheme();
  const groups=[{label:'Teaching',entries:[{node:calendar,icon:'calendar'},{node:assignments,icon:'assignments'}]},{label:'Faculty',entries:[{node:dashboard,icon:'faculty'}]}];
  if(admin)groups.push({label:'Administration',entries:[{node:admin,icon:'users'}]});
  const settings = [];
  if (page === 'faculty' && doc.querySelector('.tabs a[href="password.html"]')) {
    for (const [id,label,icon] of [['doe-rules-tab','Annual DOE Rule Book','rules'],['reports-tab','Reports','reports'],['','Change Password','password']]) {
      const node = id ? doc.createElement('button') : link('password.html', label);
      if (id) {
        node.type = 'button';
        node.textContent = label;
        node.addEventListener('click', () => {
          const tab = doc.getElementById?.(id);
          if (!node.hidden && tab && !tab.classList.contains('hidden')) tab.click();
        });
      }
      node.hidden = true;
      settings.push({ node, id, icon });
    }
    groups.push({ label: 'Settings', entries: settings });
  }
  const shell=win.PAWS_WORKSPACE_NAVIGATION.mount({document:doc,window:win,header,groups,
   globalNodes:[...(nodes.globalNodes||[doc.querySelector('.top-actions')].filter(Boolean)),theme],
   pageTitle:page==='faculty'?'Faculty Dashboard':'Teaching Assignments',shellClass:'paws-office-shell',
   backgroundSelector:'.ucalgary-masthead,.masthead,.topbar,.main-content,.shell,.page-shell',measureHeader:true});
  const api=Object.freeze({sync(profile){
   const access=win.PAWS_FACULTY_ROUTE_ACCESS;
   const canAssignments=Boolean(access?.canOpenTeachingAssignments(profile)),canDashboard=Boolean(access?.canOpenFacultyDashboard(profile));
   assignments.hidden=!canAssignments;dashboard.hidden=!canDashboard;
   const active=profile?.active===true&&profile.mustChangePassword!==true&&(page==='faculty'?canDashboard:canAssignments);
   for (const {node,id} of settings) {
     const tab = id && doc.getElementById?.(id);
     node.hidden = !active || String(profile?.role).toLowerCase() === 'developer' ||
       Boolean(id && (!['owner','administrator','admin','adfa_regular','adfa_general'].includes(String(profile?.role).toLowerCase()) ||
         !tab || tab.classList.contains('hidden')));
   }
   doc.body.classList.toggle('paws-office-locked',!active);theme.disabled=!active;shell.sync(active);
  }});
  mounted.set(doc,api);api.sync(null);return api;
 }
 function profileTabs({document, selectTab}) {
  const $ = id => document.getElementById(id);
  // Keep existing tab nodes and their permission checks, event handlers and lazy loaders.
  let dashboardGroups;
  function syncDashboardGroups(activeTab) {
    if (!dashboardGroups) return;
    const { availability, teaching, review, teachingButton } = dashboardGroups;
    const inReview = ['doe-list', 'doe-overview'].includes(activeTab);
    const inTeaching = inReview || ['summary','roles','trainees','personal-teaching'].includes(activeTab);
    availability.hidden = !['availability','afc-records','other-work','personal-afc'].includes(activeTab);
    teaching.hidden = !inTeaching;
    review.hidden = !inReview;
    teachingButton.setAttribute('aria-expanded', String(inTeaching));
  }

  function groupDashboardTabs(developer, selfMode, canReview, activeTab) {
    const nav = document.querySelector('nav.tabs');
    if (!nav?.ownerDocument) return;
    if (dashboardGroups) {
      const { original, labels } = dashboardGroups;
      nav.replaceChildren(...original);
      for (const [node, label] of labels) node.textContent = label;
      dashboardGroups = null;
    }
    nav.classList.toggle('profile-navigation', !developer);
    for (const [id, label] of [['personal-teaching-view','Selected teaching assignments'],['personal-afc-view','Personal AFC records']]) {
      if (developer) { $(id)?.remove(); continue; }
      if ($(id)) continue;
      const panel = document.createElement('section');
      panel.id = id;
      panel.className = 'panel hidden';
      panel.setAttribute('aria-label', label);
      $('afc-records-view')?.before(panel);
    }
    if (developer) return;
    const original = [...nav.childNodes], labels = new Map();
    const tab = key => nav.querySelector('[data-tab="' + key + '"]');
    function rename(key, label) {
      const node = tab(key);
      labels.set(node, node.textContent);
      node.textContent = label;
      return node;
    }
    function group(name) {
      const row = document.createElement('div');
      row.className = 'profile-subnav';
      row.setAttribute('role','group');
      row.setAttribute('aria-label',name);
      nav.append(row);
      return row;
    }
    function action(label, run, parent) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn';
      button.textContent = label;
      button.addEventListener('click', run);
      parent.append(button);
      return button;
    }
    const availability = group('Availability');
    const teaching = group('Teaching Assignments');
    const review = group('DOE Review');
    const teachingButton = action('Teaching Assignments', () => selectTab(selfMode ? 'trainees' : 'summary'), nav);
    availability.before(teachingButton);
    action('Faculty Availability', () => tab('availability').click(), availability);
    action(selfMode ? 'Absence from Campus Records' : 'Selected faculty records', () => {
      if (!$('personal-afc-view').querySelector('[data-personal-afc]')) {
        selectTab('lookup');
        $('lookup-search')?.focus();
        return;
      }
      selectTab('personal-afc');
    }, availability);
    availability.append(rename('afc-records','Absence from Campus Records'), rename('other-work','Other Activities'));
    teaching.append(tab('summary'), rename('roles','Roles'), rename('trainees','Trainees and Supervision'));
    action('Roles and Courses', () => {
      if ($('personal-teaching-view').querySelector('[data-personal-teaching]')) selectTab('personal-teaching');
      else {
        selectTab('lookup');
        $('lookup-search')?.focus();
      }
    }, teaching);
    action('Assigned Teaching DOE', () => {
      selectTab('lookup');
      const target = $('profile-teaching') || $('lookup-search');
      target?.focus();
      target?.scrollIntoView({block:'nearest'});
    }, teaching);
    if (!selfMode && canReview) action('DOE Review', () => selectTab('doe-list'), teaching);
    review.append(rename('doe-list','Faculty list'), rename('doe-overview','Coverage'));
    dashboardGroups = { original, labels, availability, teaching, review, teachingButton };
    syncDashboardGroups(activeTab);
  }

  function clearRecords() {
    $('personal-afc-view')?.replaceChildren();
    $('personal-teaching-view')?.replaceChildren();
  }
  function showRecords(pane, name) {
    const courses = pane.querySelector('[data-personal-teaching]');
    if (courses) {
      const heading = document.createElement('h2');
      heading.textContent = name;
      $('personal-teaching-view').replaceChildren(heading, courses);
    }
    const section = pane.querySelector('[data-personal-afc]');
    if (!section) return;
    const title = document.createElement('p');
    title.textContent = name;
    section.querySelector('h2').after(title);
    $('personal-afc-view').replaceChildren(section);
  }
  return {configure: groupDashboardTabs, sync: syncDashboardGroups, clearRecords, showRecords};
 }
 return Object.freeze({mount, profileTabs});
});

// Rendering only. The appointment editor and its serialization stay independent.
(() => {
 'use strict';
 if(typeof window==='undefined'||!window.PAWS_ROLE_PERIODS)return;
 const {periods,status}=window.PAWS_ROLE_PERIODS;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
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
 function sortDate(button){
  const end=button.hasAttribute('data-end-sort');
  const table=button.closest('table'),body=table.tBodies[0],header=button.closest('th');
  const asc=header.getAttribute('aria-sort')!=='ascending';
  const groups=[];
  for(const row of Array.from(body.rows)){
    if(row.hasAttribute('data-start'))groups.push({startDate:end ? row.dataset.end : row.dataset.start,rows:[row]});
    else groups.at(-1)?.rows.push(row);
  }
  groups.sort((a,b)=>asc?startOrder(b,a):startOrder(a,b));
  for(const group of groups)body.append(...group.rows);
  header.setAttribute('aria-sort',asc?'ascending':'descending');
  for(const other of table.tHead.querySelectorAll('[data-start-sort],[data-end-sort]')){
    const name=other.hasAttribute('data-end-sort')?'End':'Start';
    if(other!==button)other.closest('th').removeAttribute('aria-sort');
    other.textContent=name+(other===button?(asc?' ↑':' ↓'):'');
  }
 }
 if(typeof document!=='undefined')document.addEventListener?.('click',event=>{
  const button=event.target.closest?.('[data-start-sort],[data-end-sort]');
  if(button)sortDate(button);
 });
 window.PAWS_RECORD_TABLES=Object.freeze({table,startHeading,startOrder,replaceHead});
})();
