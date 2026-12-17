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
  const groups=[{label:'Teaching',entries:[{node:calendar,icon:'▦'},{node:assignments,icon:'≡'}]},{label:'Faculty',entries:[{node:dashboard,icon:'♙'}]}];
  if(admin)groups.push({label:'Administration',entries:[{node:admin,icon:'⚙'}]});
  const settings = [];
  if (page === 'faculty' && doc.querySelector('.tabs a[href="password.html"]')) {
    for (const [id,label] of [['doe-rules-tab','Annual DOE Rule Book'],['reports-tab','Reports'],['','Change Password']]) {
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
      settings.push({ node, id, icon: '⚙' });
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
