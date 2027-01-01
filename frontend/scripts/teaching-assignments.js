(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.PAWS_TEACHING_CAPABILITIES=api;})(typeof window==='undefined'?null:window,function(){
 'use strict';
 function hasQueueAccess(profile,own){const role=String(profile?.role||profile?.baseRole||'').toLowerCase();return ['developer','hicc','visc','owner','administrator','adfa_general','adfa_regular','admin'].includes(role)||['faculty','hicc','visc'].includes(role)&&own?.allowed===true&&/^[a-f0-9]{64}$/i.test(own.scopeVersion||'')&&own.effectiveRoles?.some(value=>value==='hicc'||value==='visc')===true;}
 function packageActions(pkg,gates){const caps=pkg?.capabilities||{},status=pkg?.status,canEdit=caps.canDraft===true&&['draft','changes_requested'].includes(status)&&gates.taDraft===true;return {isHicc:caps.canActAsHicc===true,canEdit,canSubmit:canEdit&&caps.canSubmit===true,canReview:caps.canReview===true&&status==='visc_review'&&gates.taReview===true,canFinalSubmit:caps.canFinalSubmit===true&&status==='visc_approved'&&gates.taDraft===true};}
 return {hasQueueAccess,packageActions};
});
(() => {
  'use strict';
  if(typeof window==='undefined'||!window.document)return;

  const FIREBASE_CONFIG = { apiKey: "AIzaSyDS9VE2zTXv0656_Mh0uDXB67-mZ5Y_LkY", authDomain: 'tester-teaching.firebaseapp.com', projectId: 'tester-teaching', storageBucket: 'tester-teaching.firebasestorage.app', messagingSenderId: '566638053186', appId: '1:566638053186:web:90e04b52251c4b859baadb' };
  const $ = id => document.getElementById(id);
  const officeWorkspace = window.PAWS_OFFICE_WORKSPACE?.mount({document,window,page:'assignments'});
  const displayFaculty = (value, fallback = '') => window.PAWS_FACULTY_NAME.format(value, fallback);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const adminRoles = new Set(['developer','owner','administrator','adfa_general','adfa_regular','admin']);
  const queueAccess=()=>window.PAWS_TEACHING_CAPABILITIES.hasQueueAccess(profile,ownAccess);
  let ownAccess=null;
  let profile = null, packages = [], selectedId = '', selectedPackage = null, capabilities = {}, facultyOptions = [], facultyEvidence = new Map();
  let auth = null, authGeneration = 0, activeView = 'queue', busy = false, focusedAssignmentEditor = null, controlsBound = false;

  let desk=freshDesk();
  let dvmAllowed=false,dvmState=null,dvmEdit=null,dvmPending=null,dvmBusy=false,dvmPolling=false,dvmFullAt=0;
  let appliedYear = '', viewRequest = null, packageRequest = 0, publication = null;

  function currentView(request) {
    return request === viewRequest && request?.identity === authGeneration;
  }
  function yearReady() {
    if ($('academic-year').value.trim() === appliedYear) return true;
    setStatus('Apply the academic year with Refresh or Enter before continuing.', true);
    return false;
  }
  function clearPackage() {
    packageRequest++;
    selectedId = '';
    selectedPackage = null;
    focusedAssignmentEditor = null;
    renderDetail();
  }
  function academicYearNow() {
    const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Edmonton',year:'numeric',month:'2-digit'}).formatToParts(new Date()),year=Number(parts.find(row=>row.type==='year').value),month=Number(parts.find(row=>row.type==='month').value);const start=month>=5?year:year-1;
    return `${start}-${String((start + 1) % 100).padStart(2,'0')}`;
  }
  function role() { return String(profile?.role || profile?.baseRole || '').trim().toLowerCase(); }
  function isAdmin() { return adminRoles.has(role()); }
  function isContributionOffice() { return ['adc','lab'].includes(role()); }
  function setStatus(text, error = false) {
    const node = $('toast'); node.textContent = text; node.classList.toggle('error', error); node.classList.add('show');
    window.clearTimeout(setStatus.timer); setStatus.timer = window.setTimeout(() => node.classList.remove('show'), 4200);
  }
  function showGate(text) { officeWorkspace?.sync(null);$('gate-copy').textContent = text; document.body.classList.add('auth-locked'); $('auth-gate').classList.remove('hidden'); $('app').classList.add('hidden'); }
  function unlock() { officeWorkspace?.sync(profile);document.body.classList.remove('auth-locked'); $('auth-gate').classList.add('hidden'); $('app').classList.remove('hidden'); }
  function dateText(value) { if (!value) return 'Not set'; const date = new Date(value); return Number.isNaN(date.valueOf()) ? esc(value) : date.toLocaleString(); }
  function statusLabel(value) {
    return ({ draft:'HICC draft', changes_requested:'Changes requested', visc_review:'Waiting for VISC', visc_approved:'Ready for HICC final submit', submitted_to_adfad:'ADFAD review', adfad_finalized:'Finalized' })[value] || value || 'Unknown';
  }
  function nextAction(row) { return row.warning || row.nextAction || statusLabel(row.status); }
  function setBusy(value) { busy = value; document.querySelectorAll('[data-workflow-action], #publish-button, #reload-button').forEach(button => { if (button) button.disabled = value || button.dataset.gateDisabled === 'true'; }); }
  function currentWorking() {
    const revisions = Array.isArray(selectedPackage?.revisions) ? selectedPackage.revisions : [];
    return revisions.find(revision => Number(revision.revisionNumber) === Number(selectedPackage.workingRevision)) || revisions[0] || { revisionNumber:0, sessions:[] };
  }
  function assignmentsAsText(assignments = []) {
    return (Array.isArray(assignments) ? assignments : []).map(item => `${item.facultyId || ''} | ${item.teachingRole || ''}`).join('\n');
  }
  function parseAssignments(text) {
    return String(text || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => {
      const [facultyId, ...roleParts] = line.split('|');
      return { facultyId:facultyId.trim(), teachingRole:roleParts.join('|').trim() };
    });
  }
  let facultyByChoice = new Map(), facultyDirectoryAvailable = false, searchTimer;
  const facultySearches = new Map(), truncatedMatches = new Set();
  function indexFacultyChoices(rows) {
    const groups = new Map(), choices = new Map();
    const qualifier = row => [row.rank,row.specialty,row.activationDate].filter(Boolean).join(' · ');
    for (const row of rows) {
      const name = displayFaculty(row, row.facultyId);
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(row);
    }
    for (const [name, people] of groups) {
      for (const person of people) {
        let label = name;
        if (people.length > 1 || truncatedMatches.has(person.facultyId)) {
          const detail = qualifier(person);
          if (detail) label += ' · ' + detail;
          if (!detail || truncatedMatches.has(person.facultyId) || people.filter(row => qualifier(row) === detail).length > 1) {
            const suffix = person.facultyId.slice(-8);
            label += ' · ' + (people.filter(row => row.facultyId.endsWith(suffix)).length === 1 ? suffix : person.facultyId);
          }
        }
        choices.set(label, person);
      }
    }
    return choices;
  }
  function optionMarkup() {
    return [...facultyByChoice.keys()].map(label => `<option value="${esc(label)}"></option>`).join('');
  }
  const facultySearchLimit = 200;
  function facultyMatches(search) {
    const key = search.toLowerCase();
    if (facultySearches.has(key)) return facultySearches.get(key);
    const request = Promise.all(['active','pending'].map(status => UCVM_PAWS_DATA.dashboardFaculty({search,status,limit:facultySearchLimit})));
    facultySearches.set(key,request);
    request.catch(() => { if (facultySearches.get(key) === request) facultySearches.delete(key); });
    return request;
  }
  async function confirmFacultyChoices(input) {
    const value = input.value.trim(), seed = facultyByChoice.get(value);
    const fullName = seed ? displayFaculty(seed) : value.split(' · ')[0];
    const [last, ...given] = fullName.split(','), first = given.join(',').trim(), search = last.trim() || fullName;
    if (!search) return null;
    const generation = authGeneration;
    const current = () => generation === authGeneration && input.isConnected && input.value.trim() === value;
    const surnameGroups = await facultyMatches(search);
    if (!current()) return null;
    let groups = surnameGroups;
    if (first && surnameGroups.some(group => group.length === facultySearchLimit)) {
      const [structured,recorded] = await Promise.all([facultyMatches(first + ' ' + search),facultyMatches(fullName)]);
      if (!current()) return null;
      groups = [...surnameGroups,...structured,...recorded];
    }
    const records = new Map(facultyOptions.map(row => [row.facultyId,row]));
    const matches = new Set();
    for (const group of groups) {
      for (const row of group) {
        if (row.administrativeActive === false) continue;
        if (group.length === facultySearchLimit) truncatedMatches.add(row.facultyId);
        matches.add(row.facultyId);
        records.set(row.facultyId,row);
      }
    }
    facultyOptions = [...records.values()];
    facultyByChoice = indexFacultyChoices(facultyOptions);
    $('final-faculty-choices').innerHTML = optionMarkup();
    const chosen = facultyByChoice.get(value);
    return chosen && matches.has(chosen.facultyId) ? chosen : null;
  }
  function searchFaculty(input) {
    if (searchTimer) window.clearTimeout(searchTimer);
    const value = input.value.trim(), generation = authGeneration;
    if (value.length < 2) return;
    searchTimer = window.setTimeout(async () => {
      if (generation !== authGeneration || !input.isConnected || input.value.trim() !== value) return;
      try { await confirmFacultyChoices(input); }
      catch (_) {
        if (generation === authGeneration && input.isConnected && input.value.trim() === value)
          setStatus('Faculty search is unavailable. Retry your search.',true);
      }
    }, 250);
  }
  function selectedInstructors(rows) {
    return rows.map(row => {
      const person = facultyOptions.find(member => member.facultyId === row.facultyId);
      const name = displayFaculty(person || row.facultyName, 'Unknown faculty');
      return `<li><span>${esc(name)} · ${esc(row.teachingRole)}</span> <button type="button" class="link-button" data-remove-instructor="${esc(row.facultyId)}" aria-label="${esc('Remove '+name)}">Remove</button></li>`;
    }).join('');
  }
  function assignmentTextControl(session, purpose) {
    const contents = assignmentsAsText(session.assignments);
    const picker = purpose === 'final' && facultyDirectoryAvailable ? `<div class="assignment-picker" data-session-date="${esc(session.sessionDate || '')}"><label>Faculty<input type="text" list="final-faculty-choices" data-pick-name placeholder="Search by name" autocomplete="off"></label><label>Teaching role<input data-pick-role value="Lecturer" maxlength="256"></label><button type="button" class="button" data-add-assignee>Add instructor</button></div>` : '';
    if (picker) return `${picker}<ul data-selected-instructors>${selectedInstructors(session.assignments || [])}</ul><textarea hidden data-assignment-for="${esc(session.sessionId)}" data-purpose="final">${esc(contents)}</textarea><div class="decision-evidence" data-evidence-for="${esc(session.sessionId)}"></div>`;
    return `<label class="assignment-editor">Canonical Faculty ID | teaching role<textarea data-assignment-for="${esc(session.sessionId)}" data-purpose="${purpose}" rows="2" placeholder="${isAdmin() ? 'Choose a canonical faculty below or enter UUID | Role' : 'Exact Faculty UUID | Role'}">${esc(contents)}</textarea><span>One assignment per line. Suggestions shown below remain suggestions until a final assignment is saved.</span></label>${purpose === 'final' ? `<div class="decision-evidence" data-evidence-for="${esc(session.sessionId)}"><span class="muted">Faculty capacity and DOE evidence loads after you enter a canonical Faculty ID.</span></div>` : ''}`;
  }
  function renderSessionRows(sessions, { editable = false, purpose = 'draft' } = {}) {
    if (!sessions.length) return '<p class="empty compact">No sessions are attached to this package.</p>';
    return sessions.map(session => `<article class="session-card"><div class="session-heading"><div><strong>${esc(session.courseCode || 'Course')}</strong><span>${esc(session.courseName || '')}</span></div><span class="session-date">${esc(session.sessionDate || 'Date not set')}</span></div><p class="session-topic">${esc(session.topic || 'Untitled session')} · ${esc(session.sessionType || 'Type not set')} · ${esc(session.startTime || '')}${session.endTime ? `–${esc(session.endTime)}` : ''}${session.room ? ` · ${esc(session.room)}` : ''}</p>${editable ? assignmentTextControl(session,purpose) : `<div class="assignment-lines"><strong>${purpose === 'final' ? 'Final assignment' : purpose === 'published' ? 'Published assignment' : 'Working proposal'}</strong>${(session.assignments || []).length ? (session.assignments || []).map(a => `<span>${esc(displayFaculty(a.facultyName || a.facultyId))}${a.facultyName && a.facultyId ? ` <small>${esc(a.facultyId)}</small>` : ''} · ${esc(a.teachingRole)}</span>`).join('') : '<span class="muted">No instructor assigned</span>'}</div>`}</article>`).join('');
  }
  function parseEditors(purpose) {
    return [...document.querySelectorAll(`textarea[data-purpose="${purpose}"]`)].map(input => ({
      sessionId:input.dataset.assignmentFor,
      assignments:parseAssignments(input.value)
    }));
  }
  function validateAssignments(sessions) {
    for (const session of sessions) {
      if (!uuid.test(session.sessionId)) return 'A session identifier is invalid. Refresh and try again.';
      const seen = new Set();
      for (const assignment of session.assignments) {
        if (!uuid.test(assignment.facultyId) || !assignment.teachingRole || assignment.teachingRole.length > 256) return 'Each assignment requires an exact canonical Faculty UUID and a teaching role.';
        if (seen.has(assignment.facultyId)) return 'A Faculty member may only appear once on a session.';
        seen.add(assignment.facultyId);
      }
    }
    return '';
  }
  function actionButton(action, label, { disabled = false, style = '' } = {}) {
    return `<button class="button ${style}" data-workflow-action="${action}" ${disabled ? 'disabled data-gate-disabled="true"' : ''}>${label}</button>`;
  }
  function renderDetail() {
    if (!selectedPackage) { $('detail-panel').innerHTML = '<div class="empty detail-empty"><span class="empty-icon">↗</span><h2>Select a package</h2><p>The detail view separates the working proposal, VISC review, ADFAD final assignment, and published release.</p></div>'; return; }
    const pkg = selectedPackage, working = currentWorking(), status = String(pkg.status || '');
    const {isHicc,canEdit,canSubmit,canReview,canFinalSubmit}=window.PAWS_TEACHING_CAPABILITIES.packageActions(pkg,capabilities);
    const canFinalize = isAdmin() && status === 'submitted_to_adfad' && capabilities.taFinal === true;
    const reviewList = (pkg.reviews || []).map(review => `<li><strong>${esc(review.decision === 'push_back' ? 'Changes requested' : review.decision)}</strong><span>${esc(displayFaculty(review.actorName || 'Reviewer'))} · ${dateText(review.createdAtUtc)} · revision ${esc(review.revisionNumber)}</span>${review.comment ? `<p>${esc(review.comment)}</p>` : ''}</li>`).join('') || '<li class="muted">No review decisions yet.</li>';
    const contributionList = (pkg.contributions || []).map(item => `<li><strong>Suggestion · ${esc(displayFaculty(item.suggestedDisplayName))}</strong><span>${esc(item.suggestedByOffice)} · ${dateText(item.createdAtUtc)} · revision ${esc(item.revisionNumber)}</span>${item.note ? `<p>${esc(item.note)}</p>` : ''}</li>`).join('') || '<li class="muted">No suggestions recorded.</li>';
    const finalization = pkg.finalization?.[0];
    const finalRows = (pkg.finalization || []).filter(row => row.sessionId).map(row => ({ sessionId:row.sessionId, courseCode:'Final assignment', topic:'', sessionDate:'', assignments:[{facultyId:row.facultyId,facultyName:row.facultyName,teachingRole:row.teachingRole}] }));
    const sourceSessions = (working.sessions || []).map(session => ({...session}));
    const finalEditable = sourceSessions.map(session => {
      const final = finalRows.filter(row => row.sessionId === session.sessionId);
      return {...session, assignments:final.length ? final.flatMap(row => row.assignments) : session.assignments || []};
    });
    $('detail-panel').innerHTML = `<div class="detail-header"><div><p class="eyebrow">${esc(pkg.academicYear)} · ${esc(pkg.groupName || pkg.groupId)}</p><h2>${esc(pkg.hiccLabel || 'HICC package')}</h2><p>${esc(pkg.packageIdentity || pkg.responsibleHiccResponsibilityId || '')}</p></div><span class="status-pill status-${esc(status)}">${esc(statusLabel(status))}</span></div>
      <div class="detail-meta"><div><span>Revision</span><strong>${esc(pkg.workingRevision || 0)}${pkg.approvedRevision ? ` · VISC approved ${esc(pkg.approvedRevision)}` : ''}</strong></div><div><span>Due</span><strong>${dateText(pkg.dueAtUtc)}</strong></div><div><span>Last activity</span><strong>${dateText(pkg.updatedAtUtc)}</strong></div></div>
      ${canEdit ? '<div class="notice">Edit the working proposal below. Changes create a new numbered revision; previous VISC approval never carries forward.</div>' : ''}
      <section class="detail-section"><div class="section-heading"><div><h3>Working proposal</h3><p>Revision ${esc(working.revisionNumber)} · changes here are not published.</p></div></div>${renderSessionRows(working.sessions || [],{editable:canEdit,purpose:'draft'})}${canEdit ? `<label class="note-field">Revision note<input id="revision-note" maxlength="1000" placeholder="What changed in this revision?"></label><div class="action-row">${actionButton('save-draft','Save working revision')}${canSubmit ? actionButton('submit','Submit to VISC') : ''}</div>` : ''}</section>
      <section class="detail-section"><div class="section-heading"><div><h3>VISC review history</h3><p>Decisions stay attached to the revision reviewed.</p></div></div><ul class="history-list">${reviewList}</ul>${canReview ? `<label class="note-field">Review comment<textarea id="review-comment" rows="3" maxlength="2000" placeholder="Required when requesting changes"></textarea></label><div class="action-row">${actionButton('push-back','Request changes')}${actionButton('approve','Approve revision')}</div>` : ''}${canFinalSubmit ? `<div class="notice success">Revision ${esc(pkg.approvedRevision)} is approved. HICC must explicitly final-submit it to ADFAD.</div><div class="action-row">${actionButton('final-submit','Final submit to ADFAD')}</div>` : ''}</section>
      <section class="detail-section"><div class="section-heading"><div><h3>Contribution suggestions</h3><p>Suggestions are informational and never become assignments automatically.</p></div></div><ul class="history-list">${contributionList}</ul>${isHicc && capabilities.taDraft && working.sessions?.length ? `<form class="inline-contribution" data-hicc-contribution="${esc(pkg.packageId)}" data-revision="${esc(pkg.workingRevision)}"><label>Session<select name="sessionId" required>${working.sessions.map(session=>`<option value="${esc(session.sessionId)}">${esc(session.courseCode)} · ${esc(session.topic || session.courseName || 'Session')}</option>`).join('')}</select></label><div class="contribution-form-row"><label>Opaque candidate key<input name="candidateKey" maxlength="128" required></label><label>Suggested display name<input name="suggestedDisplayName" maxlength="260" required></label></div><label>Note<textarea name="note" rows="2" maxlength="1000"></textarea></label><button class="button" type="submit">Add suggestion</button></form>` : ''}</section>
      <section class="detail-section"><div class="section-heading"><div><h3>ADFAD final assignment</h3><p>Authoritative assignment is separate from the HICC proposal and VISC decision.</p></div></div>${canFinalize ? `<datalist id="final-faculty-choices">${optionMarkup()}</datalist><p class="notice">${facultyDirectoryAvailable ? 'Choose an instructor and teaching role for each session.' : 'The faculty picker is unavailable. Enter canonical IDs or refresh the page to retry.'} Saving creates a new finalization version.</p>${renderSessionRows(finalEditable,{editable:true,purpose:'final'})}<label class="note-field">Final note<textarea id="final-note" rows="3" maxlength="2000" placeholder="Decision context (optional)"></textarea></label><div class="action-row">${actionButton('save-final','Save final assignment')}</div>` : finalization ? `<p class="version-label">Finalization version ${esc(finalization.versionNumber)} · ${esc(displayFaculty(finalization.actorName || ''))}</p>${finalization.finalNote ? `<p class="session-topic"><strong>Final note</strong> · ${esc(finalization.finalNote)}</p>` : ''}${finalRows.length ? renderSessionRows(finalRows,{purpose:'final'}) : '<p class="muted">No instructors were assigned.</p>'}` : '<p class="muted">No ADFAD final assignment has been saved.</p>'}</section>
      <section class="detail-section"><div class="section-heading"><div><h3>Published state</h3><p>A later working or final change does not alter an existing release.</p></div></div><p class="muted">${status === 'adfad_finalized' ? (capabilities.taPublish ? 'This package is finalized and can be included when the academic year is published.' : 'Finalized; publication is currently disabled.') : 'This package has not reached final assignment.'}</p></section>
      <section class="detail-section"><div class="section-heading"><div><h3>Activity history</h3><p>Server audit events for this package.</p></div></div><div id="package-activity" class="activity-list"><span class="muted">Loading audit history…</span></div></section>
      ${isAdmin() && !canFinalize && facultyOptions.length ? `<details class="faculty-reference"><summary>Canonical Faculty picker reference</summary><p>Use a canonical Faculty ID. Pending-start Faculty may only be assigned to sessions on or after their official start date; the University SQL API enforces this.</p><ul>${facultyOptions.slice(0,200).map(f=>`<li><button type="button" class="link-button" data-copy-faculty="${esc(f.facultyId)}">${esc(displayFaculty(f, f.facultyId))} · ${esc(f.facultyId)}</button></li>`).join('')}</ul></details>` : ''}`;
    if (canReview) document.querySelectorAll('[data-workflow-action="approve"],[data-workflow-action="push-back"]').forEach(button => { button.dataset.revision = String(pkg.submittedRevision); });
    if (canFinalize) document.querySelectorAll('textarea[data-purpose="final"]').forEach(input => input.dataset.purpose = 'final');
    loadPackageHistory(pkg.packageId);
    if (canFinalize) loadDecisionEvidence();
  }
  async function loadPackageHistory(packageId) {
    const request = packageRequest, view = viewRequest, node = $('package-activity');
    const current = () => currentView(view) && request === packageRequest &&
      selectedId === packageId && node && node === $('package-activity');
    try {
      const history = await UCVM_PAWS_DATA.teachingAssignmentHistory(packageId);
      if (!current()) return;
      const activities = Array.isArray(history.activities) ? history.activities : [];
      node.innerHTML = activities.length ? activities.slice(0,40).map(item => `<div class="activity-row"><strong>${esc(item.eventType)}</strong><span>${esc(displayFaculty(item.actorName || 'PAWS user'))} · ${dateText(item.occurredAtUtc)}</span>${item.metadataJson ? `<details><summary>Details</summary><pre>${esc(item.metadataJson)}</pre></details>` : ''}</div>`).join('') : '<span class="muted">No recorded activity.</span>';
    } catch (error) { if (current()) node.textContent = apiError(error); }
  }
  async function loadQueue() {
    const request = viewRequest;
    $('queue-list').innerHTML = '<p class="empty">Loading work queue…</p>';
    const year = request.year;
    try {
      const rows = await UCVM_PAWS_DATA.teachingAssignmentWorkQueue({academicYear:year});
      if (!currentView(request)) return;
      packages=rows;
      $('queue-caption').textContent = `${packages.length} package${packages.length === 1 ? '' : 's'} in your server-authorized scope`;
      renderQueue();
      if (selectedId && packages.some(row => row.packageId === selectedId)) await openPackage(selectedId);
      else clearPackage();
    } catch (error) { if (!currentView(request)) return; clearPackage(); packages = []; $('queue-caption').textContent = ''; $('queue-list').innerHTML = `<p class="empty error-copy">${esc(apiError(error))}</p>`; }
  }
  function renderQueue() {
    const filter = $('queue-filter').value;
    const rows = packages.filter(row => filter === 'all' || (filter === 'hicc' && ['draft','changes_requested','visc_approved'].includes(row.status)) || (filter === 'visc' && row.status === 'visc_review') || (filter === 'final' && row.status === 'visc_approved') || (filter === 'adfad' && ['submitted_to_adfad','adfad_finalized'].includes(row.status)) || (filter === 'published' && row.status === 'adfad_finalized'));
    if (!rows.length) { $('queue-list').innerHTML = '<div class="empty compact"><strong>No packages match this view.</strong><p>Queue membership and scope are verified by the University API.</p></div>'; return; }
    $('queue-list').innerHTML = rows.map(row => `<button class="queue-card ${selectedId === row.packageId ? 'selected' : ''}" data-open-package="${esc(row.packageId)}"><span class="queue-card-top"><span class="status-pill status-${esc(row.status)}">${esc(statusLabel(row.status))}</span><span>${esc(row.academicYear)}</span></span><strong>${esc(row.groupName || row.groupId)}</strong><span>${esc(row.hiccLabel || row.responsibleHiccResponsibilityId || 'HICC scope unavailable')}</span><span>Revision ${esc(row.workingRevision || 0)} · Due ${esc(row.dueAtUtc ? new Date(row.dueAtUtc).toLocaleDateString() : 'not set')}</span><span class="next-action">${esc(nextAction(row))}</span><small>Updated ${dateText(row.lastActivityAtUtc)}</small></button>`).join('');
  }
  async function openPackage(packageId) {
    const view = viewRequest, request = ++packageRequest;
    const current = () => currentView(view) && request === packageRequest && selectedId === packageId;
    selectedPackage = null;
    focusedAssignmentEditor = null;
    selectedId = packageId; $('detail-panel').innerHTML = '<p class="empty">Loading authorized package…</p>'; renderQueue();
    try { const pkg = await UCVM_PAWS_DATA.teachingAssignmentPackage(packageId); if (!current()) return; selectedPackage=pkg; renderDetail(); }
    catch (error) { if (!current()) return; selectedPackage = null; $('detail-panel').innerHTML = `<p class="empty error-copy">${esc(apiError(error))}</p>`; }
  }
  async function loadPublished() {
    const request = viewRequest;
    const node = $('published-content'); node.innerHTML = '<p class="empty">Loading published release…</p>';
    try {
      const release = await UCVM_PAWS_DATA.teachingAssignmentPublished({academicYear:request.year});
      if (!currentView(request)) return;
      if (!release?.releaseId) { node.innerHTML = '<p class="empty">No publication exists for this academic year yet.</p>'; return; }
      node.innerHTML = `<div class="release-summary"><span class="release-mark">v${esc(release.versionNumber)}</span><div><strong>Release ${esc(release.releaseId)}</strong><p>Published ${dateText(release.publishedAtUtc)} by ${esc(release.publishedBy || 'PAWS administrator')}</p>${release.publicationNote ? `<p>${esc(release.publicationNote)}</p>` : ''}</div></div><div class="published-sessions">${renderSessionRows(release.sessions || [],{purpose:'published'})}</div>`;
    } catch (error) { if (!currentView(request)) return; node.innerHTML = `<p class="empty error-copy">${esc(apiError(error))}</p>`; }
  }
  async function loadReleaseHistory() {
    const request = viewRequest;
    $('release-history').textContent = 'Loading release history…';
    try {
      const releases = await UCVM_PAWS_DATA.teachingAssignmentPublicationHistory({academicYear:request.year});
      if (!currentView(request)) return;
      $('release-history').innerHTML = releases.length ? `<div class="release-table">${releases.map(item => `<article class="release-row"><strong>Release ${esc(item.versionNumber)} ${item.isCurrent ? '<span class="status-pill status-current">Current</span>' : ''}</strong><span>${dateText(item.publishedAtUtc)} · ${esc(item.publishedBy || 'PAWS administrator')}</span><span>${esc(item.publishedSessionCount)} published sessions</span>${item.publicationNote ? `<p>${esc(item.publicationNote)}</p>` : ''}</article>`).join('')}</div>` : '<p class="empty">No releases have been published for this academic year.</p>';
    } catch (error) { if (!currentView(request)) return; $('release-history').innerHTML = `<p class="empty error-copy">${esc(apiError(error))}</p>`; }
  }
  function apiError(error) { return error?.message || 'The University API could not complete this request. Refresh and try again.'; }
  async function selectView(view, applyYear = false) {
    if(dvmBusy){setStatus('Wait for the Lab/DVM command to finish.');return;}
    if(activeView==='dvm'&&(dvmEdit?.saving||dvmEdit?.dirty)){setStatus('Wait for your draft to save.',true);return;}
    if(activeView==='dvm'&&dvmPending){setStatus('Resolve the pending Lab/DVM command or clear the retry and reload.');return;}
    const year = applyYear || !appliedYear ? $('academic-year').value.trim() : appliedYear;
    if (!/^\d{4}-\d{2}$/.test(year) || Number(year.slice(-2)) !== (Number(year.slice(0,4)) + 1) % 100) {
      setStatus('Enter a consecutive academic year such as 2026-27.', true);
      return;
    }
    const changedYear = year !== appliedYear;
    appliedYear = year;
    $('applied-year').textContent = 'Showing ' + year;
    if (changedYear) {
      packages = [];
      clearPackage();
      facultyEvidence.clear();
      $('publication-note').value = '';
      $('toast').textContent = '';
      $('publish-status').textContent = '';
      for (const id of ['queue-list','queue-caption','release-history','published-content','contribution-targets']) $(id).textContent = '';
    }
    if (view==='dvm'&&!dvmAllowed)view='queue';
    if (view === 'queue' && !queueAccess()) view = 'published';
    if (isContributionOffice()) view = 'contributions';
    else if (view === 'contributions') view = 'published';
    if (['publish','releases'].includes(view) && !isAdmin()) view = 'published';
    if (view === 'publish') $('publish-status').textContent = publication?.year === year ? publication.message : '';
    viewRequest = {identity:authGeneration, year};
    activeView = view;
    if (view === 'queue' && selectedId) {
      selectedPackage = null;
      packageRequest++;
      focusedAssignmentEditor = null;
      $('detail-panel').textContent = 'Refreshing package…';
    }
    document.querySelectorAll('.view-tab').forEach(button => button.classList.toggle('active',button.dataset.view === view));
    $('queue-view').classList.toggle('hidden',view !== 'queue');
    for (const name of ['contributions','published','releases','publish','dvm']) $(name+'-view').classList.toggle('hidden',view !== name);
    if (view === 'queue') await loadQueue();
    if (view === 'contributions') await loadContributionTargets();
    if (view === 'published') await loadPublished();
    if (view === 'releases') await loadReleaseHistory();
    if (view === 'dvm') {desk=freshDesk();dvmEdit=null;dvmPending=null;dvmState=null;await loadDvmWorking();}
  }
  async function loadContributionTargets() {
    const request = viewRequest;
    const node = $('contribution-targets'); node.innerHTML = '<p class="empty">Loading eligible open packages…</p>';
    try {
      const targets = await UCVM_PAWS_DATA.teachingAssignmentContributionTargets({academicYear:request.year}), groups = new Map();
      if (!currentView(request)) return;
      for (const item of targets) { const rows=groups.get(item.packageId)||[]; rows.push(item); groups.set(item.packageId,rows); }
      node.innerHTML = groups.size ? [...groups.values()].map(rows => {
        const first=rows[0];
        return `<article class="contribution-package"><div><p class="eyebrow">${esc(first.academicYear)} · ${esc(first.groupName)}</p><h3>${esc(first.hiccLabel)} <span class="status-pill status-${esc(first.status)}">${esc(statusLabel(first.status))}</span></h3></div><form data-contribution-package="${esc(first.packageId)}" data-revision="${esc(first.revisionNumber)}"><label>Session<select name="sessionId" required>${rows.map(row=>`<option value="${esc(row.sessionId)}">${esc(row.courseCode)} · ${esc(row.topic || row.courseName || 'Session')} · ${esc(row.sessionDate || 'Date not set')}</option>`).join('')}</select></label><div class="contribution-form-row"><label>Opaque candidate key<input name="candidateKey" maxlength="128" required placeholder="Approved internal candidate key"></label><label>Suggested display name<input name="suggestedDisplayName" maxlength="260" required placeholder="Name for HICC review"></label></div><label>Note<textarea name="note" rows="2" maxlength="1000" placeholder="Optional context"></textarea></label><div class="action-row"><button class="button button-primary" type="submit">Save suggestion</button></div></form></article>`;
      }).join('') : '<p class="empty">There are no open draft packages for contribution in this academic year.</p>';
    } catch (error) { if (!currentView(request)) return; node.innerHTML = `<p class="empty error-copy">${esc(apiError(error))}</p>`; }
  }
  async function loadCapabilities() {
    const g=authGeneration;
    try { const value = await UCVM_PAWS_DATA.teachingAssignmentWriteCapabilities(); if(g!==authGeneration)return; capabilities=value; }
    catch (_) { if(g!==authGeneration)return; capabilities = {}; }
    $('capability-strip').textContent = `Draft / submit ${capabilities.taDraft ? 'available to current HICC scope' : 'closed'} · VISC review ${capabilities.taReview ? 'available to current group leads' : 'closed'} · ADFAD final ${capabilities.taFinal ? 'available to administrators' : 'closed'} · Publish ${capabilities.taPublish ? 'available to administrators' : 'closed'}`;
    $('publish-button').disabled = !isAdmin() || capabilities.taPublish !== true;
    $('publish-button').dataset.gateDisabled = String(!isAdmin() || capabilities.taPublish !== true);
  }
  async function loadFacultyReference() {
    if (!isAdmin()) return;
    const g=authGeneration;
    try { const value = await UCVM_PAWS_DATA.dashboardFaculty({limit:200,status:'all'}); if(g!==authGeneration)return; facultyOptions=(value||[]).filter(f=>f.administrativeActive!==false); facultyDirectoryAvailable=true; }
    catch (_) { if(g!==authGeneration)return; facultyOptions = []; }
    facultyByChoice = indexFacultyChoices(facultyOptions);
  }
  function formatEvidenceValue(value, suffix = '') { return value === null || value === undefined || value === '' || !Number.isFinite(Number(value)) ? 'Unavailable' : `${Number(value).toFixed(2)}${suffix}`; }
  async function loadDecisionEvidence() {
    const view = viewRequest, request = packageRequest;
    const editors=[...document.querySelectorAll('textarea[data-purpose="final"]')];
    for(const input of editors){
      const contents = input.value;
      const current = () => currentView(view) && request === packageRequest && input.isConnected && contents === input.value;
      if (!current()) continue;
      const node = input.closest('.session-card')?.querySelector('[data-evidence-for]'), ids=[...new Set(parseAssignments(input.value).map(row=>row.facultyId).filter(id=>uuid.test(id)))];
      if(!node)continue;if(!ids.length){node.innerHTML='<span class="muted">Choose an instructor to view available decision evidence.</span>';continue;}
      node.innerHTML='<span class="muted">Loading stored Faculty and DOE evidence…</span>';
      try{
        const records=await Promise.all(ids.map(async id=>{const key = `${view.year}::${id}`;
          if (!facultyEvidence.has(key)) {
            const read = UCVM_PAWS_DATA.dashboardFacultyById(id,{academicYear:view.year});
            facultyEvidence.set(key,read);
            read.catch(() => { if (facultyEvidence.get(key) === read) facultyEvidence.delete(key); });
          }
          return [id,await facultyEvidence.get(key)];}));
        if (!current() || !node.isConnected) continue;
        node.innerHTML=records.map(([id,data])=>{
          const faculty=data?.faculty||{}, target=data?.contractDoe?.teachingDoe, assignments=Array.isArray(data?.teachingAssignments)?data.teachingAssignments:[], roles=Array.isArray(data?.roles)?data.roles:[];
          const teaching=assignments.filter(item=>item.doeCredit!==null&&item.doeCredit!==undefined&&Number.isFinite(Number(item.doeCredit))).reduce((sum,item)=>sum+Number(item.doeCredit),0);
          const roleDoe=roles.filter(item=>item.effectiveDoe!==null&&item.effectiveDoe!==undefined&&Number.isFinite(Number(item.effectiveDoe))).reduce((sum,item)=>sum+Number(item.effectiveDoe),0);
          const teachingMissing=assignments.filter(item=>item.doeCredit===null||item.doeCredit===undefined).length,roleMissing=roles.filter(item=>item.effectiveDoe===null||item.effectiveDoe===undefined).length;
          const complete=teachingMissing===0&&roleMissing===0&&assignments.length+roles.length>0;
          return `<article class="evidence-card"><strong>${esc(displayFaculty(faculty,id))}</strong><span>${esc(id)} · FTE ${formatEvidenceValue(faculty.fte)}</span><div>Contract teaching target: ${formatEvidenceValue(target)} DOE</div><div>Known assigned teaching DOE: ${teaching.toFixed(2)} · ${teachingMissing} unresolved line(s)</div><div>Known role/service DOE: ${roleDoe.toFixed(2)} · ${roleMissing} unresolved line(s)</div><div>Total known DOE: ${(teaching+roleDoe).toFixed(2)} · ${complete?'Recorded lines complete':'Needs review'}</div><small>Decision support only. No DOE is inferred or written by this workflow.</small></article>`;
        }).join('');
      }catch(error){if (current() && node.isConnected) node.textContent=`Faculty decision evidence is unavailable: ${apiError(error)}`;}
    }
  }
  async function performAction(action, button) {
    if (!selectedPackage || busy || !yearReady()) return;
    if (action === 'save-final' && [...document.querySelectorAll('[data-pick-name]')].some(input => input.value.trim())) {
      setStatus('Add or clear the entered instructor before saving the final assignment.',true);
      return;
    }
    const view = viewRequest, request = packageRequest;
    setBusy(true);
    const pkg = selectedPackage, expected = Number(pkg.workingRevision || 0);
    try {
      if (action === 'save-draft' || action === 'submit') {
        const sessions = parseEditors('draft'), invalid = validateAssignments(sessions); if (invalid) throw new Error(invalid);
        const revisionNote = $('revision-note')?.value.trim() || null;
        if (action === 'save-draft') {
          await UCVM_PAWS_DATA.saveTeachingAssignmentDraft(pkg.packageId,{expectedWorkingRevision:expected,sessions,revisionNote});
        } else {
          const savedSessions = currentWorking().sessions || [];
          const changed = sessions.length !== savedSessions.length || sessions.some((session, index) => {
            const saved = savedSessions[index];
            return saved?.sessionId !== session.sessionId ||
              assignmentsAsText(parseAssignments(assignmentsAsText(saved.assignments))) !== assignmentsAsText(session.assignments);
          });
          if (changed || revisionNote) throw new Error('Save the working revision before submitting these changes to VISC.');
          await UCVM_PAWS_DATA.submitTeachingAssignment(pkg.packageId,expected);
        }
      } else if (action === 'approve' || action === 'push-back') {
        const comment = $('review-comment')?.value || '';
        if (action === 'push-back' && !comment.trim()) throw new Error('Add a reason before requesting changes.');
        await UCVM_PAWS_DATA.reviewTeachingAssignment(pkg.packageId,{revisionNumber:Number(button.dataset.revision),decision:action === 'approve' ? 'approved' : 'push_back',comment:comment || null});
      } else if (action === 'final-submit') {
        await UCVM_PAWS_DATA.finalSubmitTeachingAssignment(pkg.packageId,expected);
      } else if (action === 'save-final') {
        const assignments = parseEditors('final').flatMap(item => item.assignments.map(assignment => ({sessionId:item.sessionId,...assignment})));
        const invalid = validateAssignments(parseEditors('final')); if (invalid) throw new Error(invalid);
        await UCVM_PAWS_DATA.saveTeachingAssignmentFinalization(pkg.packageId,{expectedWorkingRevision:expected,assignments,finalNote:$('final-note')?.value || null});
      } else return;
      if (!currentView(view) || request !== packageRequest) return;
      setStatus('Workflow action recorded. Reloading the server-confirmed state.');
      await loadCapabilities();
      if (currentView(view) && request === packageRequest) await selectView('queue');
    } catch (error) { if (currentView(view) && request === packageRequest) setStatus(apiError(error),true); }
    finally { if (view.identity === authGeneration) setBusy(false); }
  }
  async function publish() {
    if (busy || !isAdmin() || !capabilities.taPublish || activeView !== 'publish' || !yearReady()) return;
    const view = viewRequest, year = view.year;
    if (!window.confirm(`Publish the complete finalized release for ${year}? Faculty will see this new immutable release.`)) return;
    const receipt = {year, message:'Publishing…'};
    publication = receipt;
    const payload = {academicYear:year, publicationNote:$('publication-note').value || null};
    setBusy(true);
    $('publish-status').textContent = receipt.message;
    let failed = false;
    try {
      await UCVM_PAWS_DATA.publishTeachingAssignmentRelease(payload);
      receipt.message = 'Release published.';
    } catch (error) {
      failed = true;
      receipt.message = apiError(error);
    }
    if (publication === receipt && appliedYear === year && activeView === 'publish') {
      $('publish-status').textContent = receipt.message;
      setStatus(failed ? receipt.message : 'Publication complete.',failed);
    }
    if (view.identity === authGeneration) setBusy(false);
  }
  function dvmCurrent(request){return currentView(request)&&activeView==='dvm'&&dvmAllowed;}
  function dvmCourse(value){return String(value||'').trim().replace(/\s+/g,' ').toUpperCase();}
  function dvmName(id){
    const f=deskFaculty().find(f=>String(f.facultyId).toLowerCase()===String(id).toLowerCase());
    return displayFaculty(f,'Faculty record needs review');
  }
  function freshDesk(view='overview'){
    return {view,filter:'all',query:'',course:'',date:'',endDate:'',page:0,selected:new Set(),courses:new Set(),
      importing:false,match:null,batch:null,mode:'matched',role:'',personRoles:new Map(),count:'',facultyId:'',lookup:'',
      workload:null,version:null,target:'',impact:null,name:'',message:'',success:''};
  }
  function deskFaculty(){
    return dvmState?.planning?.faculty||facultyOptions;
  }
  function deskName(f){
    return [displayFaculty(f),f.reference?('#'+f.reference):'',f.teachingArea,...(f.tags||[])].filter(Boolean).join(' · ');
  }
  function deskRows(){
    const rows=[];
    dvmState.plans.forEach((plan,pi)=>plan.tasks.forEach((task,ti)=>{
      const proposal=task.proposal||{}, source=task.source;
      let kind='assign';
      if(task.status==='cancelled')kind='cancelled';
      else if(task.status==='source_review'||task.reviewReason||!proposal.current||proposal.reviewConflicts?.length&&task.assignments.length)kind='review';
      else if(task.draft)kind='draft';
      else if(task.status==='done')kind='done';
      else if(proposal.ready)kind='ready';
      else if(proposal.individualReview||proposal.people?.some(s=>!s.facultyId))kind='names';
      rows.push({plan,pi,ti,task,source,proposal,kind,key:pi+':'+ti});
    }));
    return rows.sort((a,b)=>[a.source.date,a.source.start,a.plan.course,a.source.group].join().localeCompare(
      [b.source.date,b.source.start,b.plan.course,b.source.group].join()));
  }
  function visibleRows(rows){
    const query=desk.query.toLowerCase().trim();
    return rows.filter(r=>(desk.view==='assignments'||!['done','cancelled'].includes(r.kind))&&
      (!desk.course||r.plan.course===desk.course)&&(desk.filter==='all'||desk.filter===r.kind||desk.filter==='staffing'&&['assign','draft'].includes(r.kind))&&
      (!desk.date||r.source.date>=desk.date)&&(!desk.endDate||r.source.date<=desk.endDate)&&
      (!query||[r.plan.course,r.source.topic,r.source.room,r.source.type,r.source.group,
        ...r.source.suggestions||[],...r.task.assignments.map(a=>dvmName(a.facultyId)),
        ...(r.proposal.people||[]).map(p=>p.name),...(r.proposal.reviewConflicts||[]).map(v=>v.name)].join(' ').toLowerCase().includes(query)));
  }
  const deskLabels={ready:'Ready to confirm',names:'Check name',assign:'Needs instructor',draft:'Draft',review:'Source Review',done:'Done',cancelled:'Cancelled'};
  const deskNumber=value=>Number.isFinite(value)?value.toFixed(4):'Needs review';
  const deskTime=value=>Number.isFinite(Date.parse(value))?new Intl.DateTimeFormat('en-CA',{
    timeZone:'America/Edmonton',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'
  }).format(new Date(value)):'Unknown';
  const deskRoles=()=>`<datalist id="dvm-roles">${[...new Set(['Lab Primary','Lab Secondary',
    ...dvmState.plans.flatMap(p=>p.tasks.flatMap(t=>t.assignments.map(a=>a.teachingRole)))])].map(r=>`<option value="${esc(r)}"></option>`).join('')}</datalist>`;
  const plural=(n,label)=>n+' '+label+(n===1?'':'s');
  function deskImport(){
    const courses=dvmState.planning.courses, chosen=courses.filter(c=>desk.courses.has(c.course));
    const count=chosen.reduce((n,c)=>n+c.count,0);
    return `<div class="dv-box" data-course-panel>
      <div class="dv-between"><h3>Import ${esc(appliedYear)}</h3><button class="button" data-desk="cancel-import">Cancel</button></div>
      <p>Post new sessions as To Dos. Existing assignments stay in place. Changes and missing sessions go to review.</p>
      <label class="dv-check"><input type="checkbox" data-desk="all-courses" ${courses.length&&chosen.length===courses.length?'checked':''}> Select all ${plural(courses.length,'course')}</label>
      <div class="dv-courses">${courses.map((c,i)=>`<label class="dv-check"><input type="checkbox" data-import-course="${i}" ${desk.courses.has(c.course)?'checked':''}>
        <span>${esc(c.course)} · ${plural(c.count,'session')} <small>${c.expectedRevision?'Refresh':'New'}</small></span></label>`).join('')}</div>
      ${dvmState.planning.unmapped?`<p class="dv-warning">${dvmState.planning.unmapped} sessions need a course number from Lab/DVM. They will stay out of this import.</p>`:''}
      <div class="dv-between"><strong>${plural(chosen.length,'course')} · ${plural(count,'session')}</strong>
      <button class="button button-primary" data-desk="post" ${chosen.length?'':'disabled'}>Post selected courses</button></div>
    </div>`;
  }
  function deskOverview(rows){
    const done=rows.filter(r=>r.kind==='done').length, cancelled=rows.filter(r=>r.kind==='cancelled').length, count=rows.length-cancelled;
    const available=dvmState.planning.courses.length;
    const missing=dvmState.planning.courses.filter(c=>!c.expectedRevision);
    const metrics=[['ready','Ready to confirm'],['names','Check names'],['assign','Staffing & drafts'],['review','Source changes']];
    return `<div class="dv-between dv-start"><div><h3>${count?done+' of '+count+' sessions complete':'Prepare this year’s timetable'}</h3>
      <p>${count?(missing.length?missing.length+' more courses available. ':'')+'Confirm matching names together and review exceptions.':
        'Start with one course or bring in the whole year. No instructor is assigned on import.'}</p></div>
      <button class="button ${count?'':'button-primary'}" data-desk="import" ${!available||!dvmState.sourceAvailable?'disabled':''}>${count?'Import or refresh':'Import courses'}</button></div>
      ${cancelled?`<p class="dv-warning">${plural(cancelled,'cancelled session')} retained in Assignments. Working DOE removed; published calendar unchanged.</p>`:''}
      ${desk.importing?deskImport():''}
      ${count?`<progress aria-label="Sessions complete" value="${done}" max="${count}"></progress>
        <div class="dv-metrics">${metrics.map(([key,label])=>{
          const n=rows.filter(r=>r.kind===key||key==='assign'&&r.kind==='draft').length;
          return `<button data-show="${key}" ${n?'':'disabled'}><b>${n}</b>${label}</button>`;
        }).join('')}</div>
        <div class="dv-between"><p>${done===count?'Review the DOE changes before publishing a version.':'Resume where you left off. Saved drafts stay private to planners.'}</p>
        <button class="button button-primary" data-show="${done===count?'doe':'all'}">${done===count?'Review DOE':'Continue work'}</button></div>
        <h3>Courses</h3><div class="dv-index">${dvmState.plans.map((p,i)=>`<button data-open-course="${i}">
          <strong>${esc(p.course)}</strong><span>${p.tasks.filter(t=>t.status==='done'&&!t.draft).length}/${p.tasks.filter(t=>t.status!=='cancelled').length} done</span>
          <span>${deskNumber(p.tasks.reduce((n,t)=>n+t.workingDoe,0))} DOE</span></button>`).join('')}</div>`:''}`;
  }
  function facultyChoices(value,selected){
    // Search tolerates accents and name order. This never selects or resolves a person.
    const normalize=text=>text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[’ʼ]/g,"'");
    const search=String(value||'').trim().toLowerCase();
    const terms=desk.match?normalize(search).split(/[\s,]+/).filter(Boolean):[];
    return `<option value="">Choose Faculty</option>`+deskFaculty().filter(f=>{
      if(!search)return true;
      const label=[deskName(f),f.professionalCategory].join(' ');
      if(!desk.match)return label.toLowerCase().includes(search);
      const fields=normalize(label);
      return terms.every(term=>fields.includes(term));
    }).map(f=>`<option value="${esc(f.facultyId)}" ${String(f.facultyId).toLowerCase()===selected?'selected':''}>${esc(deskName(f))}</option>`).join('');
  }
  function choosePerson(){
    return `<label>${desk.match?'Search all Faculty':'Search Faculty'}<input data-find-person autocomplete="off" placeholder="Name, teaching area or tag" value="${esc(desk.lookup)}"></label>
      <label>Faculty<select data-person-choice>${facultyChoices(desk.lookup,desk.facultyId)}</select></label>`;
  }
  const nameClue={
    homonym:'Shared full name',exact:'Full name · check the earlier match','name-part':'Name in the source text',
    spelling:'Similar spelling',prefix:'Surname and start of given name',initial:'Surname and first initial',
    'family-initial':'Given name and surname initial','spelling-initial':'Similar surname and initial',
    surname:'Same surname','spelling-surname':'Similar surname'
  };
  function candidateName(facultyId){
    const f=deskFaculty().find(f=>f.facultyId===facultyId);
    if(!f)return '';
    const duplicate=deskFaculty().some(other=>other.facultyId!==facultyId&&other.name===f.name);
    return displayFaculty(f)+(duplicate&&f.reference?' · #'+f.reference:'');
  }
  function matchPanel(){
    const m=desk.match;
    const options=m.candidates.map(({facultyId,reason})=>{
      const label=candidateName(facultyId);
      if(!label)return '';
      return `<label class="dv-check"><input type="radio" name="suggested-person" data-name-candidate
        value="${esc(facultyId)}" ${desk.facultyId===facultyId?'checked':''}>
        <span>${esc(label)}<small>${esc(nameClue[reason]||'Possible match')}</small></span></label>`;
    }).join('');
    return `<section class="dv-box dv-match"><h3 tabindex="-1">Who is “${esc(m.raw)}” on ${esc(m.course)}?</h3>
      ${m.current?`<p>Current match: <strong>${esc(m.current)}</strong></p>`:''}
      <p>Confirm the name only. Assignments and DOE will stay unchanged.</p>
      ${options?`<div role="radiogroup" aria-label="Possible matches" class="dv-options">${options}</div>`:''}
      <div class="dv-fields">${choosePerson()}</div>
      <div class="dv-between"><strong>Sessions for this name</strong>
        ${m.items.length>1?`<label class="dv-check"><input type="checkbox" data-all-names
          ${m.selected.size===m.items.length?'checked':''}>Select all ${m.items.length}</label>`:''}</div>
      <div class="dv-occurrences">${m.items.map(({source:s,roles},i)=>`<label class="dv-check">
        <input type="checkbox" data-name-occurrence="${i}" ${m.selected.has(s.id)?'checked':''}>
        <span>${esc(s.date)} · ${esc(s.start||'?')}–${esc(s.end||'?')} · ${esc(s.group||'No group')}
          <small>${[sourceRoles(roles)||'Role not specified',esc(s.type),esc(s.topic)].filter(Boolean).join(' · ')}</small></span>
        </label>`).join('')}</div>
      <div class="action-row"><button class="button button-primary" data-desk="verify" ${!desk.facultyId||!m.selected.size?'disabled':''}>Confirm name</button>
      <button class="button" data-desk="cancel-match">Cancel</button>
      <output data-selected-names>${m.selected.size} of ${m.items.length} selected</output></div></section>`;
  }
  function updateMatch(host,el){
    const m=desk.match;
    if(el.hasAttribute('data-name-candidate')){
      desk.facultyId=el.value;desk.lookup='';
      host.querySelector('[data-find-person]').value='';
      host.querySelector('[data-person-choice]').innerHTML=facultyChoices('',desk.facultyId);
    }else if(el.matches('[data-person-choice],[data-find-person]')){
      for(const radio of host.querySelectorAll('[data-name-candidate]'))radio.checked=radio.value===desk.facultyId;
    }else if(el.hasAttribute('data-all-names')){
      m.selected=new Set(el.checked?m.items.map(i=>i.source.id):[]);
      for(const box of host.querySelectorAll('[data-name-occurrence]'))box.checked=el.checked;
    }else if(el.hasAttribute('data-name-occurrence')){
      m.selected[el.checked?'add':'delete'](m.items[el.dataset.nameOccurrence].source.id);
      const all=host.querySelector('[data-all-names]');
      if(all){
        all.checked=m.selected.size===m.items.length;
        all.indeterminate=m.selected.size>0&&!all.checked;
      }
    }
    host.querySelector('[data-selected-names]').textContent=m.selected.size+' of '+m.items.length+' selected';
    host.querySelector('[data-desk=verify]').disabled=!desk.facultyId||!m.selected.size;
  }
  const personRoleKey=(s,id)=>JSON.stringify([s.id,s.version,id]);
  function deskBatch(){
    if(desk.batch){
      const {rows,total}=desk.batch.result, blocked=rows.some(r=>r.availability!=='clear');
      return `<section class="dv-box"><h3>Check ${plural(rows.length,'session')} · ${deskNumber(total)} Working DOE</h3>
        <ul class="dv-review-list">${rows.map(r=>`<li><div><strong>${esc(r.course)}</strong> · ${esc(r.date)} ${esc(r.start)} · ${esc(r.group||'')}${r.newSession?' · New calendar session':''}</div>
          <div>${r.assignments.map(a=>esc(dvmName(a.facultyId))+' · '+esc(a.teachingRole)).join(', ')} · ${r.assignments.length}/${r.slots} staffed</div>
          <span class="${r.availability==='clear'?'dv-ok':'dv-warning'}">${r.availability==='clear'?'No PAWS conflict found':esc(r.availability)} · ${deskNumber(r.doe)} DOE</span></li>`).join('')}</ul>
        <p>${blocked?'Review flagged sessions separately. No changes have been saved.':'Only this working plan will change. Partly staffed sessions stay in the queue.'}</p>
        <div class="action-row"><button class="button button-primary" data-desk="confirm" ${blocked?'disabled':''}>Confirm assignments</button>
        <button class="button" data-desk="cancel-preview">Back to selection</button></div></section>`;
    }
    const selected=deskRows().filter(r=>desk.selected.has(r.key));
    const multi=desk.mode==='matched'?selected.filter(r=>r.proposal.rolesReady):[];
    const roleFields=multi.map(({source,proposal})=>`<fieldset><legend>${esc(source.course+' · '+source.date+' '+source.start+' · '+(source.group||source.topic||''))}</legend>
      ${proposal.people.map(person=>{const key=personRoleKey(source,person.facultyId);
        return `<label>${esc(person.name)} · teaching role<input data-person-role="${esc(key)}" list="dvm-roles" maxlength="80" value="${esc(desk.personRoles.get(key)||'')}"></label>`;
      }).join('')}</fieldset>`).join('');
    return `<section class="dv-box"><div class="dv-between"><h3>${desk.selected.size} selected</h3>
      <button class="button" data-desk="clear">Clear selection</button></div>
      <div class="dv-fields"><label>Instructor<select data-batch-mode><option value="matched">Use each confirmed match</option>
        <option value="manual" ${desk.mode==='manual'?'selected':''}>Assign the same person</option></select></label>
        ${desk.mode==='manual'?choosePerson()+`<label>Instructors needed per session<input type="number" data-batch-count min="1" max="50" value="${esc(desk.count)}"></label>`:''}
        ${multi.length<selected.length?`<label>Teaching role<input data-batch-role list="dvm-roles" placeholder="Choose or type a role" maxlength="80" value="${esc(desk.role)}"></label>`:''}</div>
        ${roleFields?'<p>Confirm a teaching role for each matched person. Source roles are suggestions only.</p>'+roleFields:''}
      <button class="button button-primary" data-desk="preview">Preview assignments</button></section>`;
  }
  // Older responses have one label per suggestion. Keep the correction bound
  // to its own source label even when several labels resolve to the same person.
  const sourceNames=person=>person.sourceNames??[person];
  const sourceRoles=roles=>(roles||[]).map(role=>esc(({primary:'Primary',secondary:'Secondary',proposed:'Proposed',finalized:'Finalized'})[role]||role)).join(', ');
  function deskSuggestion(person,key,editable,busy){
    const controls=sourceNames(person).map((label,index)=>{
      if(label.kind==='ambiguous-list'){
        const hints=(label.candidates||[]).map(({facultyId,reason})=>{
          const name=candidateName(facultyId);
          return name?`<li>${esc(name)} · ${esc(nameClue[reason]||'Possible match')}</li>`:'';
        }).join('');
        return '<small class="dv-warning">Review source name separators; assign people separately.</small>'+
          (hints?`<details data-separator-clues><summary>Possible Faculty</summary><ul>${hints}</ul></details>`:'');
      }
      if(!editable||(person.facultyId&&label.kind!=='reviewed'))return '';
      const raw=esc(label.raw), action=person.facultyId?'Change match':'Check name';
      const origin=sourceRoles(label.sourceRoles);
      const detail=person.facultyId?`<small>“${raw}”${origin?' · '+origin:''}</small>`:'';
      return `<div role="group" aria-label="Source name ${raw}">${detail}
        <button class="dv-text" data-identify="${key}:${index}" ${busy?'disabled':''}>${action}</button></div>`;
    }).join('');
    const source=person.sourceRoles||[];
    const role=sourceRoles(source.filter(r=>r==='primary'||r==='secondary'));
    const status=sourceRoles(source.filter(r=>r!=='primary'&&r!=='secondary'));
    const evidence=[role?'Source role: '+role:'',status?'Status: '+status:''].filter(Boolean).join(' · ');
    return `<div><span>${esc(person.name||person.raw)}</span>${evidence?`<small>${evidence}</small>`:''}${controls}</div>`;
  }
  function queueDraftLine(a,i,label="Draft"){
    return `<div class="dv-draft-line"><small>${label} · ${esc(a.teachingRole||'Choose a role')}</small>
      <div class="dv-forecast" data-queue-preview="${i}">Checking schedule and DOE…</div></div>`;
  }
  function staffingOverview(task,key,busy){
    const p=task.proposal||{},draft=queueDraftChoices(task),matched=p.people||[];
    const canPreview=!dvmEdit&&p.current&&task.status!=='cancelled'&&draft.assignments.length&&
      (draft.suggested||task.draft)&&!desk.selected.size;
    const suggestions=`<span class="dv-label">Suggested · ${p.suggestedCount??matched.length} ${(p.suggestedCount??matched.length)===1?'person':'people'}</span>
      ${p.counts?`<small>${p.counts.exact} exact · ${p.counts.reviewed} reviewed · ${p.counts.unresolved} unresolved labels</small>`:''}
      ${matched.map((person,i)=>{
        const index=canPreview&&draft.suggested?draft.assignments.findIndex(a=>a.facultyId===person.facultyId):-1;
        return `<div class="dv-suggestion">${deskSuggestion(person,key+':'+i,
          task.status==='todo'&&p.current&&!task.assignments.length&&!task.reviewReason&&!task.draft,busy)}
          ${index<0?'':queueDraftLine(draft.assignments[index],index,task.draft?'Suggestion only':'Draft')}</div>`;
      }).join('')||'None'}
      ${p.previous?.length?`<small>Last year · ${p.previous.map(id=>esc(dvmName(id))).join(', ')}</small>`:''}`;
    const saved=canPreview&&!draft.suggested?draft.assignments.map((a,i)=>
      `<div class="dv-suggestion">${esc(a.facultyId?candidateName(a.facultyId)||'Faculty needs review':'Choose Faculty')}${queueDraftLine(a,i)}</div>`).join(''):'';
    const collapsed=(dvmEdit||saved)&&!p.individualReview&&!p.counts?.unresolved;
    return `<div>${collapsed?`<details><summary>Source suggestions (${matched.length})</summary>${suggestions}</details>`:suggestions}
      ${saved}${canPreview?`<small class="dv-forecast-summary" data-queue-summary="${key}"></small>`:''}</div>`;
  }
  function deskItem(r){
    const {task:t,source:s,proposal:p,kind,key}=r;
    const prior=(p.reviewConflicts||[]).map(v=>{
      const role=sourceRoles(v.sourceRoles);
      return esc(v.name||'No longer in the active directory')+' (“'+esc(v.raw)+'”)'+(role?' · '+role:'');
    });
    const pick=!!(!p.individualReview&&p.link&&!t.draft&&p.current&&!t.reviewReason&&t.status==='todo'&&!t.assignments.length);
    const busy=desk.selected.size||desk.match||dvmEdit;
    return `<article class="dv-item" data-dvm-task="${key}">
      <div class="dv-session">
        ${pick&&!dvmEdit&&!desk.match&&desk.view==='queue'?`<input type="checkbox" data-item="${key}" aria-label="Select ${esc(s.course+' '+s.date+' '+s.group)}" ${desk.selected.has(key)?'checked':''}>`:''}
        <div><strong>${esc(s.course)} · ${esc(s.type)}</strong>${p.link?.kind==='course'?'<small>New calendar session</small>':''}
          <p>${esc(s.date)} · ${esc(s.start||'?')}–${esc(s.end||'?')}</p>
          <small>${esc([s.group,s.room,s.topic].filter(Boolean).join(' · '))}</small></div>
      </div>
      ${staffingOverview(t,key,busy)}
      <div><span class="dv-label">Assigned</span>${t.assignments.map(a=>esc(dvmName(a.facultyId))+' · '+esc(a.teachingRole)).join(', ')||'None'}
        <small>${p.slots===0?'Source staffing: 0 · Review count':p.slots?t.assignments.length+' of '+p.slots+' staffed':'Staffing count needed'}${t.assignments.length?' · '+deskNumber(t.workingDoe)+' DOE (Working)':' · No Working credit'}</small></div>
      <div class="dv-action"><span class="dv-state dv-${kind}">${deskLabels[kind]}</span>
        <button class="button" data-dvm-edit="${key}" ${busy||!p.current||kind==='cancelled'?'disabled':''}>${kind==='done'?'Edit assignment':kind==='draft'?'Resume draft':'Review &amp; assign'}</button></div>
      ${prior.length?`<div class="dv-wide dv-warning">Previously confirmed ${prior.join(' · ')}. Check the name and source role for this session before assigning.</div>`:''}
      ${t.reviewReason||!p.current?`<div class="dv-wide dv-warning">${esc(t.reviewReason||'Source details changed or unavailable. Refresh from Overview. Existing work is retained.')}</div>`:
        !p.link&&!t.link?'<small class="dv-wide">Select the matching PAWS session or course in Review &amp; assign.</small>':''}
      ${dvmEdit&&dvmEdit.pi===r.pi&&dvmEdit.ti===r.ti?`<div class="dv-wide">${dvmEditor()}</div>`:''}
    </article>`;
  }
  function deskQueue(rows){
    if(desk.match)return matchPanel();
    if(desk.batch)return deskBatch();
    if(dvmEdit){
      const editing=rows.find(r=>r.pi===dvmEdit.pi&&r.ti===dvmEdit.ti);
      return editing?deskItem(editing):'Reload the changed course.';
    }
    const visible=visibleRows(rows), pageSize=25;
    desk.page=Math.min(desk.page,Math.max(0,Math.ceil(visible.length/pageSize)-1));
    const shown=visible.slice(desk.page*pageSize,(desk.page+1)*pageSize);
    const queued=desk.view==='queue';
    return `<div class="dv-fields dv-filter">
      <label>Find a session<input data-filter="query" placeholder="Faculty, topic, course or group" value="${esc(desk.query)}"></label>
      <label>Course<select data-filter="course"><option value="">All courses</option>${dvmState.plans.map(p=>`<option ${desk.course===p.course?'selected':''}>${esc(p.course)}</option>`).join('')}</select></label>
      <label>Status<select data-filter="filter"><option value="all">${queued?'All open sessions':'All sessions'}</option>${desk.filter==='staffing'?'<option value="staffing" selected>Staffing &amp; drafts</option>':''}
      ${Object.entries(deskLabels).filter(([k])=>!queued||!['done','cancelled'].includes(k)).map(([key,label])=>`<option value="${key}" ${desk.filter===key?'selected':''}>${label}</option>`).join('')}</select></label>
      <label>From<input type="date" data-filter="date" value="${esc(desk.date)}"></label>
      <label>To<input type="date" data-filter="endDate" value="${esc(desk.endDate)}"></label></div>
      <div class="dv-between"><span>${plural(visible.length,queued?'open session':'session')}</span>
      <div class="dv-buttons">${queued&&visible.some(r=>r.proposal.ready)?`<button class="button" data-desk="matches">Select ready matches (${Math.min(100,visible.filter(r=>r.proposal.ready).length)})</button>`:''}
      <button class="dv-text" data-desk="reset">Reset filters</button></div></div>
      ${desk.selected.size?deskBatch():''}
      ${shown.map(deskItem).join('')||`<p class="dv-empty">${!rows.length?'Post courses from Overview to begin.':queued&&rows.every(r=>r.kind==='done')?'All sessions are staffed. Review DOE before publishing.':'No sessions match these filters.'}</p>`}
      ${visible.length>pageSize?`<div class="dv-between"><button class="button" data-desk="prev" ${desk.page?'':'disabled'}>Previous</button>
        Page ${desk.page+1} of ${Math.ceil(visible.length/pageSize)}
        <button class="button" data-desk="next" ${shown.at(-1)===visible.at(-1)?'disabled':''}>Next</button></div>`:''}`;
  }
  function deskDoe(){
    const data=desk.workload;
    if(!data)return '<p>Review the annual totals for affected Faculty.</p><button class="button" data-desk="workload">Load annual DOE</button>';
    return `<div class="dv-between"><h3>Working DOE · ${esc(appliedYear)}</h3><button class="button" data-desk="workload">Recalculate preview</button></div>
      <p>Projected totals replace the matching teaching credits. Other work and manual adjustments stay in place.</p>
      ${data.held?`<p class="dv-warning">${data.held} sessions still need review. Existing confirmed credits are included until replaced.</p>`:''}
      <div class="dv-totals">${data.rows.map(f=>`<div><strong>${esc(dvmName(f.facultyId))}</strong>
        ${[['Current',f.current],['Working',f.working],['Projected',f.projected],['Target',f.target]].map(([label,value])=>
          `<div><span class="dv-label">${label}</span><span>${deskNumber(value)}</span></div>`).join('')}
        <span class="${f.review||f.projected>f.target?'dv-warning':'dv-ok'}">${f.review?'Check worksheet':f.projected>f.target?'Over target':'Within target'}</span></div>`).join('')||'<p>No assigned Faculty in this plan yet.</p>'}</div>`;
  }
  function deskVersions(rows){
    const v=dvmState.versions;
    if(!v)return '<p>Calendar versions are unavailable. You can continue working on assignments.</p>';
    const label=id=>id?(v.versions.find(ver=>ver.id===id)?.name||'Version '+id):'Original PAWS';
    const options=[{id:0},...v.versions].filter(ver=>ver.id!==v.active);
    const held=rows.filter(r=>r.kind!=='done').length, cancelled=rows.filter(r=>r.kind==='cancelled').length, impact=desk.impact;
    const blocked=impact&&(impact.historyBlocked||impact.pending||impact.reviews.length);
    return `<div class="dv-box">
      <h3>Save a calendar version</h3>
      <p>${held?held+' sessions still need work. ':''}Publishing saves a snapshot here. It does not change what Faculty see or send data to Lab/DVM.</p>
      ${cancelled?'<p class="dv-warning">Cancelled sessions require an agreed correction workflow before publishing. Existing published assignments and DOE remain unchanged.</p>':''}
      <div class="dv-fields"><label>Version name<input data-version-name maxlength="80" placeholder="Optional" value="${esc(desk.name)}"></label>
      <button class="button" data-edition="publish" ${!rows.length||held||v.canPublish===false||!dvmState.sourceAvailable?'disabled':''}>Publish version</button></div></div>
      <h3>Published versions</h3><p>Lab/DVM delivery is not configured. No data is sent.</p>${v.versions.map(ver=>`<div class="dv-between dv-history"><div><strong>${esc(label(ver.id))}</strong>
        <small>${esc(deskTime(ver.at))} · Version ${ver.id} ${ver.size?' · '+ver.size+' sessions':''}</small>
        ${v.preparations?.some(p=>p.edition===ver.id)?'<small class="dv-warning">Prepared locally · Not sent</small>':''}</div>
        <button class="button" data-version="${ver.id}">Review version</button></div>`).join('')||'<p>No published Lab/DVM version yet.</p>'}
      ${desk.version?deskComparison(desk.version,rows):''}
      ${dvmState.canSwitch&&options.length?`<div class="dv-box"><h3>Change the calendar everyone sees</h3>
        <div class="dv-fields"><label>Switch to<select id="dvm-target"><option value="">Choose version</option>${options.map(o=>`<option value="${o.id}" ${desk.target===String(o.id)?'selected':''}>${esc(label(o.id))}</option>`).join('')}</select></label>
        <button class="button" data-desk="impact" ${v.canActivate===false?'disabled':''}>Check impact</button></div>
        ${v.canActivate===false?'<p>Calendar changes are currently disabled.</p>':''}
        ${impact?`<p>${plural(impact.changed,'change')} · ${impact.added} new · ${impact.retired} retired · ${plural(impact.recalculated,'DOE check')}</p>
        <p class="${blocked?'dv-warning':'dv-ok'}">${impact.pending} affected Swap Requests · ${impact.reviews.length} scheduling issues</p>
        ${impact.reviews.map(r=>`<p>${esc([r.course,r.date,r.start,r.group,r.status].filter(Boolean).join(' · '))}</p>`).join('')}
        ${impact.historyBlocked?'<p class="dv-warning">Swap history prevents removing '+plural(impact.historyBlocked,'session')+'. Keep the current calendar or choose a version that retains these sessions.</p>':
          blocked?'<p>Resolve the flagged items and check again. The active calendar has not changed.</p>':
          '<button class="button button-primary" data-edition="switch">Switch calendar</button>'}`:''}</div>`:
        dvmState.canSwitch?'':'<p>Only the ADFA Owner can activate a version or return to Original PAWS.</p>'}
      ${v.history?.length?`<details><summary>Recent changes</summary>${v.history.map(e=>`<p>${esc(deskTime(e.at))} · ${e.action==='publish'?'Published '+esc(label(e.seq)):'Switched to '+esc(label(e.active))}</p>`).join('')}</details>`:''}`;
  }
  function deskComparison(version,rows){
    const different=version.rows.filter(v=>!rows.some(r=>r.source.id===v.sourceId&&r.source.version===v.revision&&
      r.task.assignments.length===v.credits.length&&v.credits.every(a=>r.task.assignments.some(b=>
        a.facultyId===b.facultyId&&a.teachingRole===b.teachingRole&&a.doe===b.doe))));
    const added=rows.filter(r=>!version.rows.some(v=>r.source.id===v.sourceId)).length;
    const v=dvmState.versions,prepared=v.preparations?.find(p=>p.edition===version.edition);
    return `<div class="dv-box"><div class="dv-between"><h3>Version ${version.edition}</h3><button class="button" data-desk="download">Download CSV</button></div>
      ${prepared?'<p class="dv-warning">Prepared locally: '+plural(prepared.sessions,'session')+' · '+plural(prepared.instructors,'assignment')+'. Not sent. Lab/DVM identity mapping and receiving API are required.</p>':
         v.canPrepare===true?`<p>Freeze the confirmed assignments for this version as a local preparation only. Nothing will be sent until a receiving API and identity mapping are agreed.</p>
         <button class="button" data-desk="prepare-publication" ${dvmState.sourceAvailable?'':'disabled'}>Prepare Lab/DVM publication</button>`:''}
      <p>Compared with your plan · ${different.length} changed or removed · ${added} new</p>
      <ul class="dv-review-list">${version.rows.map(v=>`<li>${different.includes(v)?'<strong>Changed · </strong>':''}
      ${esc([v.source.course,v.source.date,v.source.start,v.source.group,v.source.room].filter(Boolean).join(' · '))}
      <div>${v.credits.map(a=>esc(dvmName(a.facultyId))+' · '+esc(a.teachingRole)+' · '+deskNumber(a.doe)).join(', ')}</div></li>`).join('')}</ul></div>`;
  }
  function downloadVersion(){
    const data=desk.version;
    const clean=value=>{const text=String(value??'');return '"'+(/^[\s]*[=+@-]/.test(text)?"'":'')+text.replace(/"/g,'""')+'"';};
    const lines=[['Year','Version','Course','Date','Start','End','Group','Room','Faculty','Teaching role','DOE']];
    for(const {source:s,credits} of data.rows)for(const a of credits)
      lines.push([appliedYear,data.edition,s.course,s.date,s.start,s.end,s.group,s.room,dvmName(a.facultyId),a.teachingRole,a.doe]);
    const file=new Blob(['\uFEFF'+lines.map(row=>row.map(clean).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(file);link.download='PAWS-'+appliedYear+'-version-'+data.edition+'.csv';
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  function renderDesk(){
    const rows=deskRows(), open=rows.filter(r=>!['done','cancelled'].includes(r.kind)).length, v=dvmState.versions;
    const visible=v?.active?(v.versions.find(o=>o.id===v.active)?.name||'Version '+v.active):v?'Original PAWS':'Status unavailable';
    const menu=[['overview','Overview'],['queue','Work queue · '+open],['assignments','Assignments'],['doe','DOE'],['versions','Versions']];
    const locked=dvmPending||dvmBusy;
    const main=desk.view==='overview'?deskOverview(rows):desk.view==='doe'?deskDoe():desk.view==='versions'?deskVersions(rows):deskQueue(rows);
    $('dvm-working-content').innerHTML=`<div class="dv">
      ${dvmState.planning.unavailable?'<p class="dv-warning">The Faculty or PAWS schedule could not be checked. Refresh before assigning.</p>':''}<div class="dv-between dv-meta"><span>Visible to Faculty · <strong>${esc(visible)}</strong></span>
      <span data-source-check>${esc(sourceCheckLabel())}</span></div>
      ${dvmPending&&!dvmBusy?'<div class="dv-box"><p>We did not receive confirmation. Retry safely or reload the saved plan.</p><button class="button" data-dvm-retry>Retry last command</button> <button class="button" data-dvm-discard>Clear retry and reload</button></div>':''}
      ${desk.success?`<p class="dv-ok" role="status">${esc(desk.success)}</p>`:''}
      ${desk.message?`<p role="alert" class="dv-warning">${esc(desk.message)}</p>`:''}
      <fieldset ${locked?'disabled':''}><nav aria-label="Lab/DVM planning">${menu.map(([key,label])=>
        `<button data-nav="${key}" aria-current="${key===desk.view?'page':'false'}" ${dvmEdit?'disabled':''}>${label}</button>`).join('')}</nav>
      ${deskRoles()}${main}</fieldset></div>`;
    if(dvmEdit)checkDraft(dvmEdit);
    else queueForecasts(rows);
  }
  function bindDesk(host){
    host.addEventListener('input',e=>{
      const el=e.target;
      if(!dvmState?.planning||!dvmCurrent(viewRequest)||dvmBusy||dvmPending)return;
      if(el.hasAttribute('data-find-person')){
        desk.lookup=el.value;desk.facultyId='';
        host.querySelector('[data-person-choice]').innerHTML=facultyChoices(desk.lookup,'');
      }
      if(el.hasAttribute('data-person-choice'))desk.facultyId=el.value;
      if(desk.match)updateMatch(host,el);
      if(el.hasAttribute('data-batch-count'))desk.count=el.value;
      if(el.hasAttribute('data-batch-role'))desk.role=el.value;
      if(el.hasAttribute('data-person-role'))desk.personRoles.set(el.dataset.personRole,el.value);
      if(el.hasAttribute('data-version-name'))desk.name=el.value;
      if(el.dataset.filter && el.type==='text'){
        desk.query=el.value;desk.page=0;desk.selected.clear();
        const pos=el.selectionStart;
        renderDesk();
        const next=host.querySelector('[data-filter=query]');
        next.focus({preventScroll:true});next.setSelectionRange(pos,pos);
      }
      if(el.name==='link'&&dvmEdit){
        const choice=dvmEdit.links[el.value];
        const group=host.querySelector('[data-course-year]');
        if(group)group.hidden=choice?.kind!=='course'||!!choice.curriculumYear;
      }
      if(el.dataset.picker!==undefined){
        const choice=host.querySelector('[data-dvm-faculty="'+el.dataset.picker+'"]');
        choice.innerHTML=draftOptions(Number(el.dataset.picker),el.value);
      }
    });
    host.addEventListener('change',e=>{
      const el=e.target;
      if(!dvmState?.planning||!dvmCurrent(viewRequest)||dvmBusy||dvmPending)return;
      if(el.dataset.filter){
        // Replacing the focused search input can synchronously fire change.
        // The input handler already applied this value and will restore focus.
        if(el.dataset.filter==='query'&&desk.query===el.value)return;
        desk[el.dataset.filter]=el.value;desk.page=0;desk.selected.clear();
      }else if(el.dataset.desk==='all-courses'){
        desk.courses=new Set(el.checked?dvmState.planning.courses.map(c=>c.course):[]);
      }else if(el.dataset.importCourse!==undefined){
        const course=dvmState.planning.courses[Number(el.dataset.importCourse)].course;
        desk.courses[el.checked?'add':'delete'](course);
      }else if(el.dataset.item){
        if(desk.selected.size>=100&&el.checked){el.checked=false;setStatus('Preview up to 100 sessions at a time.',true);return;}
        desk.selected[el.checked?'add':'delete'](el.dataset.item);
      }else if(el.hasAttribute('data-batch-mode')){
        desk.mode=el.value;
      }else if(el.id==='dvm-target'){
        desk.target=el.value;desk.impact=null;
      }else return;
      const y=host.querySelector('.dv-courses')?.scrollTop;
      renderDesk();
      if(y)host.querySelector('.dv-courses').scrollTop=y;
    });
  }
  async function deskRead(action,params,accept){
    const req=viewRequest, state=desk;
    if(!yearReady()||dvmBusy||dvmPending)return;
    dvmBusy=true;state.message='';renderDesk();
    try{
      const result=await UCVM_PAWS_DATA.dvmWorkingCommand({year:req.year,action,...params});
      if(dvmCurrent(req)&&state===desk)accept(result);
    }catch(error){
      if(dvmCurrent(req)&&state===desk)desk.message=apiError(error);
    }finally{
      if(dvmCurrent(req)&&state===desk){dvmBusy=false;renderDesk();}
    }
  }
  async function deskAction(b){
    const act=b.dataset.desk,rows=deskRows(),v=dvmState.versions;
    const command=(action,fields)=>({action,year:appliedYear,commandId:crypto.randomUUID(),...fields});
    const versionParams=edition=>({edition,seq:v.seq,key:v.key,commandId:crypto.randomUUID()});
    const warn=message=>{desk.message=message;renderDesk();};
    if(!yearReady()||dvmEdit)return;
    desk.message='';desk.success='';
    if(b.dataset.nav||b.dataset.show||b.dataset.openCourse!==undefined){
      const focus=b.dataset.show;
      let view=b.dataset.nav||(focus==='doe'?'doe':'queue');
      if(b.dataset.openCourse!==undefined)view='assignments';
      desk=freshDesk(view);
      if(focus&&focus!=='doe')desk.filter=focus==='assign'?'staffing':focus;
      if(b.dataset.openCourse!==undefined)desk.course=dvmState.plans[Number(b.dataset.openCourse)].course;
      if(view==='doe')return deskRead('workload',{},result=>desk.workload=result);
    }else if(act==='import'||act==='cancel-import'){
      desk.importing=act==='import';desk.courses.clear();
    }else if(act==='post'){
      const courses=dvmState.planning.courses.filter(c=>desk.courses.has(c.course));
      if(courses.length)return sendDvmCommand(command('import',{courses}));
    }else if(b.dataset.identify){
      const [pi,ti,i,index]=b.dataset.identify.split(':').map(Number),plan=dvmState.plans[pi];
      const {source,proposal}=plan.tasks[ti],person=proposal.people[i],label=sourceNames(person)[index];
      if(!label||label.kind==='ambiguous-list'||(person.facultyId&&label.kind!=='reviewed'))return;
      const {raw}=label;
      // Reuse a decision only on explicitly checked occurrences in this course.
      // A correction stays on its own task, including a disputed prior review.
      const items=[];
      const correction=label.kind==='reviewed'||proposal.reviewConflicts?.length;
      for(const t of plan.tasks){
        if(t.status!=='todo'||t.draft||t.reviewReason||t.assignments.length||!t.proposal.current)continue;
        if(t.source.id!==source.id&&(correction||t.proposal.reviewConflicts?.length))continue;
        const same=t.proposal.people.flatMap(sourceNames).find(n=>(n.key??n.raw)===(label.key??raw));
        if(!same||!['review','missing','reviewed'].includes(same.kind))continue;
        if(same.kind==='reviewed'&&t.source.id!==source.id)continue;
        items.push({source:t.source,roles:same.sourceRoles});
      }
      if(!items.some(i=>i.source.id===source.id))return;
      items.sort((a,b)=>Number(b.source.id===source.id)-Number(a.source.id===source.id)||
        a.source.date.localeCompare(b.source.date)||String(a.source.start).localeCompare(String(b.source.start)));
      const candidates=label.candidates??(sourceNames(person).length===1?
        (person.choices||[]).slice(0,5).map(facultyId=>({facultyId})):[]);
      const current=label.kind==='reviewed'?candidateName(person.facultyId):'';
      desk.match={course:plan.course,revision:plan.revision,raw,items,candidates,current,selected:new Set([source.id])};
      desk.lookup='';desk.facultyId='';
    }else if(act==='cancel-match'){desk.match=null;desk.facultyId='';desk.lookup='';}
    else if(act==='verify'){
      const m=desk.match;
      if(!desk.facultyId)return warn('Choose a Faculty member before confirming this name.');
      const items=m.items.filter(i=>m.selected.has(i.source.id))
        .map(({source:s})=>({sourceId:s.id,sourceVersion:s.version}));
      if(!items.length)return warn('Choose at least one session.');
      return sendDvmCommand(command('identify',{course:m.course,expectedRevision:m.revision,raw:m.raw,facultyId:desk.facultyId,items}));
    }else if(act==='matches'){
      desk.selected=new Set(visibleRows(rows).filter(r=>r.proposal.ready).slice(0,100).map(r=>r.key));
      desk.mode='matched';
    }else if(act==='clear'){desk.selected.clear();desk.facultyId='';desk.lookup='';}
    else if(act==='reset')desk=freshDesk(desk.view);
    else if(act==='next')desk.page++;
    else if(act==='prev')desk.page=Math.max(0,desk.page-1);
    else if(act==='workload')return deskRead('workload',{},result=>desk.workload=result);
    else if(act==='preview'){
      const selected=rows.filter(r=>desk.selected.has(r.key));
      const multi=r=>desk.mode==='matched'&&r.proposal.rolesReady;
      if(!selected.length||(selected.some(r=>!multi(r))&&!desk.role.trim()))return warn('Confirm the teaching role for the selected sessions.');
      if(desk.mode==='matched'&&selected.some(r=>!r.proposal.ready&&!r.proposal.rolesReady))
        return warn('Check names and staffing counts first, or choose “Assign the same person”.');
      if(desk.mode==='manual'&&(!desk.facultyId||!Number.isInteger(+desk.count)||+desk.count<1||+desk.count>50))
        return warn('Choose Faculty and confirm the number of instructors needed per session.');
      if(selected.some(r=>multi(r)&&r.proposal.people.some(p=>!desk.personRoles.get(personRoleKey(r.source,p.facultyId))?.trim())))
        return warn('Confirm a teaching role for each matched Faculty member.');
      const items=selected.map(({source,plan,proposal})=>({
        course:plan.course,expectedRevision:plan.revision,sourceId:source.id,sourceVersion:source.version,
        reference:proposal.link,mode:desk.mode,
        ...(desk.mode==='matched'&&proposal.rolesReady?
          {assignments:proposal.people.map(p=>({facultyId:p.facultyId,teachingRole:desk.personRoles.get(personRoleKey(source,p.facultyId)).trim()}))}:{teachingRole:desk.role.trim()}),
        ...(desk.mode==='manual'?{facultyId:desk.facultyId,requiredInstructors:+desk.count}:{requiredInstructors:proposal.slots})
      }));
      return deskRead('checkBatch',{items},result=>desk.batch={result,items});
    }else if(act==='cancel-preview')desk.batch=null;
    else if(act==='confirm'&&desk.batch&&!desk.batch.result.rows.some(r=>r.availability!=='clear')){
      return sendDvmCommand(command('assignBatch',{items:desk.batch.items,previewKey:desk.batch.result.key}));
    }else if(b.dataset.version){
      return deskRead('version',versionParams(Number(b.dataset.version)),result=>desk.version=result);
    }else if(act==='prepare-publication'&&desk.version&&v.canPrepare===true){
      if(!window.confirm('Prepare the confirmed assignments for this version locally? Nothing will be sent to Lab/DVM.'))return;
      return sendDvmCommand(command('prepare',versionParams(desk.version.edition)));
    }else if(act==='download'&&desk.version)return downloadVersion();
    else if(act==='impact'&&dvmState.canSwitch){
      if(!desk.target)return warn('Choose a published version or Original PAWS.');
      return deskRead('impact',versionParams(Number(desk.target)),result=>desk.impact=result);
    }else if(b.dataset.edition==='publish'){
      if(!window.confirm('Save this calendar version? The visible calendar will stay unchanged.'))return;
      return sendDvmCommand(command('publish',{...versionParams(v.active),name:desk.name.trim()}));
    }else if(b.dataset.edition==='switch'&&dvmState.canSwitch&&desk.target&&desk.impact&&!desk.impact.pending&&!desk.impact.historyBlocked&&!desk.impact.reviews.length){
      if(!window.confirm('Switch the calendar for everyone in '+appliedYear+' and update DOE?'))return;
      return sendDvmCommand(command('switch',{...versionParams(Number(desk.target)),impactKey:desk.impact.impactKey}));
    }
    renderDesk();
    if(b.dataset.identify)$('dvm-working-content').querySelector('.dv-match h3')?.focus();
  }

  function editionPanel(disabled){
    const v=dvmState.versions;
    if(!v)return '';
    const options=[{id:0},...v.versions].filter(x=>x.id!==v.active);
    const label=id=>id?'Version '+id:'Original PAWS';
    const blocked=disabled||dvmEdit?'disabled':'';
    return `<section class="session-card"><h3>Calendar versions · ${esc(appliedYear)}</h3>
      <p>Currently visible: <strong>${esc(label(v.active))}</strong>. Publish saves a new version without switching calendars.</p>
      <div class="action-row"><button class="button" data-edition="publish" ${blocked||(!dvmState.sourceAvailable?'disabled':'')}>Publish version</button>
      ${options.length?`<label>Switch to <select id="dvm-target"><option value="">Choose version</option>${options.map(x=>`<option value="${x.id}">${esc(label(x.id))} ${esc(x.at||'')}</option>`).join('')}</select></label>
      <button class="button button-primary" data-edition="switch" ${blocked}>Switch calendar</button>`:''}</div>
      <p>Switching updates linked sessions for everyone, checks Swap Requests and recalculates DOE.</p></section>`;
  }
  // A draft is derived in memory until the planner edits it. Never turn
  // "finalized" or "proposed" into a teaching role or a staffing count.
  function suggestedStaff(task){
    const proposal=task.proposal;
    if(!proposal?.current||proposal.identityReviewKey||task.status==='cancelled')return [];
    const seen=new Set(),rows=[];
    for(const person of proposal.people||[]){
      const id=person.facultyId?.toLowerCase();
      if(!id||seen.has(id)||!['matched','reviewed'].includes(person.kind))continue;
      seen.add(id);
      const roles=(person.sourceRoles||[]).filter(r=>r==='primary'||r==='secondary');
      const teachingRole=dvmCourse(task.source.type)==='LAB'&&roles.length===1?
        (roles[0]==='primary'?'Lab Primary':'Lab Secondary'):'';
      rows.push({facultyId:id,teachingRole});
    }
    return rows;
  }
  function staffingDraft(task){
    const {source,draft,link,proposal}=task;
    const changed=draft&&draft.sourceVersion!==source.version;
    const persisted=link?{id:link.pawsId,kind:link.referenceKind||'session',version:link.pawsVersion,
      ...(link.referenceKind==='course'&&link.curriculumYear?{curriculumYear:link.curriculumYear}:{})}:null;
    const suggested=!draft&&!task.assignments.length;
    const assignments=draft?.assignments??(suggested?suggestedStaff(task):task.assignments);
    const slots=draft?draft.slots:task.confirmedSlots??proposal?.slots??source.requiredInstructors??'';
    return {slots:changed?'':String(slots),changed,suggested,
      reference:changed?null:draft?draft.reference:persisted||proposal?.link||null,
      assignments:assignments.map(a=>({facultyId:a.facultyId.toLowerCase(),teachingRole:a.teachingRole}))};
  }
  // Saved reference-only drafts also need a source preview. Opening them
  // still honours the saved (possibly intentionally empty) list.
  function queueDraftChoices(task){
    const draft=staffingDraft(task);
    if(task.draft&&!draft.changed&&!draft.assignments.length&&!task.assignments.length){
      return {...draft,suggested:true,assignments:suggestedStaff(task),
        reference:draft.reference||task.proposal?.link||null};
    }
    return draft;
  }
  function draftItem(plan,task,{slots,reference,assignments}){
    return {course:plan.course,expectedRevision:plan.revision,sourceId:task.source.id,sourceVersion:task.source.version,
      slots,reference,assignments};
  }
  function editDraft(edit){
    const plan=dvmState.plans[edit.pi],task=plan.tasks[edit.ti],link=edit.links[edit.selectedLink];
    const reference=link?{id:link.id,kind:link.kind||'session',version:link.version,
      ...(link.kind==='course'&&!link.curriculumYear&&edit.grade?{curriculumYear:edit.grade}:{})}:null;
    return draftItem(plan,task,{slots:edit.slots,reference,assignments:structuredClone(edit.assignments)});
  }
  const previewIssue={
    REFERENCE_REQUIRED:'Choose a PAWS reference',LINK_CHANGED:'Check the PAWS reference',
    LINK_IN_USE:'Reference already linked',COURSE_YEAR_REQUIRED:'Choose the course year',
    CALENDAR_REVIEW:'Check recorded hours and role',SOURCE_TIME_REQUIRED:'Check the session time',
    FACULTY_REQUIRED:'Choose Faculty',FACULTY_NOT_ACTIVE:'Inactive on this date',
    ROLE_REQUIRED:'Choose a role',HOURS_REQUIRED:'Check credited hours',
    DOE_CALCULATION_FAILED:'Check the role and DOE rule',STALE_PLAN:'Session changed. Reopen the current plan.'
  };
  const conflictReason={afc:'AFC / leave',pending:'Pending AFC',teaching:'Teaching overlap',work:'Other scheduled work',
    working:'Working assignment overlap',unknown:'Availability unverified',busy:'Busy',unavailable:'Unavailable',tentative:'Pending leave'};
  const draftNumber=n=>Number.isFinite(n)?n.toFixed(6).replace(/(\.\d{4}\d?)0+$/,'$1').replace(/(\.\d{4})0$/,'$1'):'Unavailable';
  const signed=n=>Number.isFinite(n)?(n>0?'+':'')+draftNumber(n):'Unknown';
  function conflictLabel(person){
    if(person.availability==='clear')return 'No PAWS conflict found';
    return [...new Set(person.reasons.map(key=>conflictReason[key]||'Needs review'))].join(' · ')||'Needs review';
  }
  function forecastLine(person){
    if(!person)return '<small class="dv-warning">Preview unavailable</small>';
    const conflict=person.facultyId&&person.issue!=='FACULTY_NOT_ACTIVE'?
      `<span class="${person.availability==='clear'?'dv-ok':'dv-warning'}">${esc(conflictLabel(person))}</span>`:'';
    const hours=person.basis==='recorded'?` · ${esc(person.hours)} credited h`:'';
    const cost=Number.isFinite(person.doe)?`Projected DOE <b>${draftNumber(person.doe)}</b>${hours}`:
      `Projected DOE unavailable · ${esc(previewIssue[person.issue]||'Check inputs')}`;
    const delta=person.previous!==0?`<small>Previous ${draftNumber(person.previous)} · Change ${signed(person.delta)}</small>`:'';
    return `${conflict}<span>${cost}</span>${delta}`;
  }
  function forecastTotal(row,slots){
    if(!row)return 'Preview unavailable. Check again before saving.';
    if(!row.issue&&!row.people.length&&row.baseline!=='working')return 'Add an instructor to see projected DOE.';
    if(row.issue)return previewIssue[row.issue]||'Review session details.';
    const count=Number(slots), needed=!count||count>50?'Confirm the staffing count. ':
      row.people.length>count?'Too many people for this count. ':row.people.length<count?'Some places are open. ':'';
    const change=row.delta==null?'Change unavailable':`${signed(row.delta)} vs ${row.baseline==='working'?'Working':'calendar'}`;
    return `${needed}Projected DOE for listed people · ${draftNumber(row.total)} · ${change}`;
  }
  const readDrafts=items=>UCVM_PAWS_DATA.dvmWorkingCommand({year:appliedYear,action:'previewDraft',items});

  // Only fetch the visible page. Detached cards and earlier keystrokes never
  // receive the result of a later request.
  function queueForecasts(rows){
    clearTimeout(desk.previewTimer);
    if(dvmBusy||dvmPending||desk.match||desk.batch||desk.selected.size)return;
    const req=viewRequest,host=$('dvm-working-content');
    const page=Array.from(host.querySelectorAll('[data-queue-summary]'),node=>{
      const entry=rows.find(r=>r.key===node.dataset.queueSummary);
      const draft=queueDraftChoices(entry.task);
      return {node,item:draftItem(entry.plan,entry.task,draft)};
    });
    if(!page.length)return;
    desk.previewTimer=setTimeout(async()=>{
      if(!page[0].node.isConnected||!dvmCurrent(req))return;
      let results=[];
      try{results=(await readDrafts(page.map(r=>r.item))).rows;}catch(_){/* Keep staff visible on an unavailable preview. */}
      if(!dvmCurrent(req))return;
      for(const {node,item} of page){
        if(!node.isConnected)continue;
        const result=results?.find(r=>r.sourceId===item.sourceId);
        node.textContent=forecastTotal(result,item.slots);
        for(const line of node.closest('[data-dvm-task]').querySelectorAll('[data-queue-preview]')){
          const person=result?.people[Number(line.dataset.queuePreview)];
          line.innerHTML=forecastLine(person);
        }
      }
    },180);
  }

  function updateDraftPreview(edit,row,notice){
    const form=$('dvm-working-content').querySelector('[data-dvm-save]');
    if(!form||edit!==dvmEdit)return;
    edit.preview=row;
    for(const [i,line] of form.querySelectorAll('[data-draft-preview]').entries()){
      line.innerHTML=notice?esc(notice):forecastLine(row?.people[i]);
    }
    form.querySelector('[data-preview-summary]').textContent=notice||forecastTotal(row,edit.slots);
    form.querySelector('[data-removed-credit]').innerHTML=(row?.removed||[]).map(person=>
      `<small>${esc(dvmName(person.facultyId))} · removed from draft · ${signed(person.delta)} DOE</small>`).join('');
    form.querySelector('button[type=submit]').disabled=!row?.key||!!edit.failed;
    const status=form.querySelector('[data-slot-status]');
    status.textContent=row?.people.map(person=>dvmName(person.facultyId)+' · '+conflictLabel(person)).join(' / ')||'';
  }
  async function checkDraft(edit){
    const request=viewRequest;
    if(!edit||edit!==dvmEdit||!dvmState?.planning||dvmBusy||dvmPending||!dvmCurrent(request))return;
    clearTimeout(edit.previewTimer);
    const ticket=edit.checkId=crypto.randomUUID();
    if(edit.saving)await edit.saving;
    const current=()=>dvmCurrent(request)&&edit===dvmEdit&&edit.checkId===ticket&&!dvmBusy&&!dvmPending;
    if(!current())return;
    const item=editDraft(edit);
    updateDraftPreview(edit,null,'Checking schedule and DOE…');
    try{
      const {rows}=await readDrafts([item]);
      if(!current())return;
      if(item.expectedRevision!==dvmState.plans[edit.pi].revision){
        scheduleDraftPreview(edit);
        return;
      }
      const result=rows?.[0];
      if(result?.sourceId!==item.sourceId)throw Error('Unexpected session');
      updateDraftPreview(edit,result);
      return result;
    }catch(error){
      if(current())updateDraftPreview(edit,null,error?.status===429?apiError(error):'Preview unavailable. Check again before saving.');
    }
  }
  function scheduleDraftPreview(edit){
    if(!dvmState?.planning||dvmBusy||dvmPending)return;
    clearTimeout(edit.previewTimer);
    edit.checkId=null;
    updateDraftPreview(edit,null,'Checking schedule and DOE…');
    edit.previewTimer=setTimeout(()=>checkDraft(edit),250);
  }
  function queueDraft(){
    if(!dvmEdit||dvmBusy||dvmPending)return;
    captureDvmEdit();
    const edit=dvmEdit;
    edit.dirty=true;edit.checkId=null;
    scheduleDraftPreview(edit);
    const checked=$('dvm-working-content').querySelector('[data-slot-status]');if(checked)checked.textContent='';
    clearTimeout(edit.timer);
    edit.timer=setTimeout(()=>saveDraft(edit),650);
    draftMessage('Unsaved changes');
  }
  function draftMessage(message){
    const output=$('dvm-working-content').querySelector('[data-draft-status]');
    if(output)output.textContent=message;
  }
  async function saveDraft(edit){
    if(!edit||edit!==dvmEdit||dvmBusy||dvmPending)return;
    if(edit.saving)return edit.saving;
    if(!edit.dirty)return;
    const req=viewRequest,plan=dvmState.plans[edit.pi],task=plan.tasks[edit.ti];
    // After a lost response, resolve the same command before saving newer
    // changes. Never issue a second command against an unknown revision.
    const latest=editDraft(edit);
    const body=edit.retry||{action:'draft',commandId:crypto.randomUUID(),year:req.year,...latest};
    const changed=edit.retry&&['assignments','reference','slots'].some(k=>JSON.stringify(body[k])!==JSON.stringify(latest[k]));
    edit.dirty=!!changed;edit.failed=false;
    draftMessage('Saving…');
    edit.saving=UCVM_PAWS_DATA.dvmWorkingCommand(body).then(saved=>{
      if(!dvmCurrent(req)||edit!==dvmEdit)return;
      if(saved.revision!==plan.revision+1)throw Error('Unexpected draft revision');
      if(dvmState.planning){
        const proposals=new Map(plan.tasks.map(t=>[t.source.id,t.proposal]));
        for(const t of saved.tasks)t.proposal=proposals.get(t.source.id);
      }
      dvmState.plans[edit.pi]=saved;
      edit.retry=null;
      const retry=$('dvm-working-content').querySelector('[data-retry-draft]');
      if(retry)retry.hidden=true;
      draftMessage('Draft saved · assignment not confirmed');
    }).catch(error=>{
      if(edit===dvmEdit&&dvmCurrent(req)){
        edit.failed=true;edit.dirty=true;
        edit.retry=error?.status&&error.status<500?null:body;
        const form=$('dvm-working-content').querySelector('[data-dvm-save]');
        form.querySelector('[data-retry-draft]').hidden=false;
        form.querySelector('button[type=submit]').disabled=true;
        draftMessage(error?.status===409?'Draft changed elsewhere. Your edits are kept on screen.':'Draft not saved. Retry without reloading.');
      }
    }).finally(()=>{
      edit.saving=null;
      if(edit.dirty&&!edit.failed&&edit===dvmEdit)queueDraft();
      else if(!edit.failed&&edit===dvmEdit&&edit.preview?.key){
        const button=$('dvm-working-content').querySelector('[data-dvm-save] button[type=submit]');
        if(button)button.disabled=false;
      }
    });
    return edit.saving;
  }
  function renderDvmWorking(){
    if(!dvmState)return;
    if(dvmState.planning)return renderDesk();
    const node=$('dvm-working-content'),chosen=node.querySelector('#dvm-course')?.value, plans=dvmState.plans||[], courses=[...new Set((dvmState.sourceRows||[]).map(r=>dvmCourse(r.course)))].sort().filter(c=>c!=='COURSE NOT PROVIDED'&&!plans.some(p=>p.course===c));
    const disabled=dvmBusy||!!dvmPending;
    const toggle=disabled?'disabled':'';
    const chunks=plans.map((plan,pi)=>{
      const done=plan.tasks.filter(t=>t.status==='done'&&!t.draft).length, amount=plan.tasks.reduce((sum,t)=>sum+Number(t.workingDoe||0),0);
      const totals=new Map();for(const task of plan.tasks)for(const a of task.assignments||[])totals.set(a.facultyId,(totals.get(a.facultyId)||0)+Number(a.doe||0));
      return `<article class="session-card"><div class="section-heading"><div><h3>${esc(plan.course)}</h3><p>${done}/${plan.tasks.length} Done · Working DOE ${amount.toFixed(4)} · revision ${plan.revision}</p></div><button class="button" data-dvm-refresh="${pi}" ${toggle}>Refresh source &amp; To Dos</button></div>${totals.size?`<details><summary>Working DOE by Faculty</summary><ul>${[...totals].map(([id,a])=>`<li>${esc(dvmName(id))}: ${a.toFixed(4)}</li>`).join('')}</ul></details>`:''}${plan.tasks.map((t,ti)=>`<div class="session-card" data-dvm-task="${pi}:${ti}"><div class="session-heading"><strong>${esc(t.draft?'Draft':t.status==='done'?'Done':t.status==='cancelled'?'Cancelled':t.status==='source_review'?'Source Review':'To Do')}</strong><span class="session-date">${esc(t.source.date)} · ${esc(t.source.start||'?')}–${esc(t.source.end||'?')}</span></div><p class="session-topic">${esc(t.source.topic||t.source.type)} · ${esc(t.source.group||'')} · ${esc(t.source.room||'')}</p><p>Suggested (Lab/DVM): ${esc(window.PAWS_FACULTY_NAME.formatList((t.source.suggestions||[]).join('; '))||'None')}</p><p>Source staffing count: ${esc(t.source.requiredInstructors??'Unconfirmed')} · Owner confirmed: ${esc(t.confirmedSlots??'Not set')}</p><p>Assigned: ${t.assignments.length?t.assignments.map(a=>esc(dvmName(a.facultyId))+' · '+esc(a.teachingRole)).join('; '):'None'} · Working DOE ${Number(t.workingDoe).toFixed(4)}</p>${t.reviewReason?`<p class="notice">${esc(t.reviewReason)}</p>`:''}<button class="button" data-dvm-edit="${pi}:${ti}" ${t.status==='cancelled'?'disabled':toggle}>Review &amp; assign</button>${dvmEdit&&dvmEdit.pi===pi&&dvmEdit.ti===ti?dvmEditor():''}</div>`).join('')}</article>`;
    });
    node.innerHTML=`${editionPanel(disabled)}<p class="notice" data-source-check>${esc(sourceCheckLabel())}</p><div class="action-row"><label>Source course <select id="dvm-course"><option value="">Choose course</option>${courses.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('')}</select></label><button class="button button-primary" data-dvm-post ${toggle||(!courses.length?'disabled':'')}>Post course</button>${dvmPending&&!dvmBusy?`<button class="button button-primary" data-dvm-retry>Retry last command</button><button class="button" data-dvm-discard>Clear retry and reload</button>`:''}</div>${chunks.join('')||'<p class="empty">Post a source course to start its independent To Do list.</p>'}`;
    if(chosen&&courses.includes(chosen))$('dvm-course').value=chosen;
  }
  function draftOptions(i,search=''){
    const chosen=dvmEdit.assignments[i].facultyId;
    const other=new Set(dvmEdit.assignments.filter((_,j)=>i!==j).map(a=>a.facultyId));
    const normalize=value=>value.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
    const words=normalize(search.trim()).split(/[,\s]+/).filter(Boolean);
    let options='<option value="">Choose Faculty</option>',found=false;
    for(const f of deskFaculty()){
      const id=f.facultyId.toLowerCase(),selected=chosen===id;
      if(other.has(id)&&!selected)continue;
      if(!selected&&words.length){
        const fields=normalize([deskName(f),f.professionalCategory].join(' '));
        if(!words.every(w=>fields.includes(w)))continue;
      }
      const name=dvmState.planning?candidateName(id):displayFaculty(f);
      options+=`<option value="${esc(id)}" ${selected?'selected':''}>${esc(name)}</option>`;
      if(selected)found=true;
    }
    if(chosen&&!found)options+=`<option value="${esc(chosen)}" selected>Faculty no longer available · replace</option>`;
    return options;
  }
  function draftPerson(a,i,task){
    const label='Instructor '+(i+1),planning=!!dvmState.planning;
    return `<div class="dv-person" role="group" aria-label="${label}">
      <div class="dv-person-fields">
        <label>Faculty<select data-dvm-faculty="${i}" required>${draftOptions(i)}</select></label>
        ${planning?`<button type="button" class="dv-text" data-find-row="${i}" aria-expanded="${!a.facultyId}" aria-controls="dv-find-${i}">Find</button>
          <label class="dv-find">Find Faculty<input id="dv-find-${i}" type="search" data-picker="${i}" placeholder="Name, area or tag" autocomplete="off"></label>`:''}
        <label>PAWS role<input list="dvm-roles" data-dvm-role="${i}" required maxlength="80" placeholder="Choose role" value="${esc(a.teachingRole)}"></label>
        <button class="dv-text" type="button" data-dvm-remove="${i}" aria-label="Remove instructor ${i+1}">Remove</button>
      </div>
      ${planning?`<div class="dv-person-foot">
        <div class="dv-forecast" data-draft-preview="${i}">Checking schedule and DOE…</div>
        ${dvmCourse(task.source.type)==='LAB'?`<div class="dv-presets" role="group" aria-label="Lab role for instructor ${i+1}">${['Primary','Secondary'].map(role=>
          `<button type="button" data-lab-role="${i}" value="Lab ${role}" aria-pressed="${a.teachingRole==='Lab '+role}">${role}</button>`).join('')}</div>`:''}
      </div>`:''}
    </div>`;
  }
  function dvmEditor(){
    const edit=dvmEdit,task=dvmState.plans[edit.pi].tasks[edit.ti];
    const choice=edit.links[edit.selectedLink],planning=!!dvmState.planning;
    const unresolved=task.proposal?.people?.filter(p=>!p.facultyId).length;
    const missing=suggestedStaff(task).filter(a=>!edit.assignments.some(b=>a.facultyId===b.facultyId));
    return `<form data-dvm-save class="publish-form dv-editor">
      <div class="dv-between"><h3>Draft staffing</h3>
        <output data-draft-status aria-live="polite">${edit.failed?'Draft not saved':task.draft?'Saved draft · assignment not confirmed':'No changes saved'}</output>
        <button type="button" class="button" data-retry-draft ${edit.failed?'':'hidden'}>Retry draft save</button></div>
      <p>Review each person and PAWS role. Only Save assignment updates Working DOE.</p>
      ${task.proposal?.identityReviewKey?'<p class="notice">The source identity no longer matches the earlier review. Saving explicitly confirms the Faculty and roles you select here, not the source suggestion.</p>':''}
      ${edit.changed?'<p class="dv-warning">The source changed. Check the retained draft, reference and staffing count again.</p>':''}
      ${unresolved?`<p class="dv-warning">${plural(unresolved,'unresolved source name')} · review the source and choose Faculty manually.</p>`:''}
      <div class="dv-link-fields">
        <label>PAWS reference<select name="link" required><option value="">Choose matching session or course</option>${edit.links.map((r,i)=>
          `<option value="${i}" ${String(i)===edit.selectedLink?'selected':''}>${r.kind==='course'?esc(r.courseCode)+' · '+esc(r.courseName)+' (new external session)':esc(r.courseCode)+' · '+esc(r.date)+' '+esc(r.startTime)+' · '+esc(r.room)+' · '+esc(r.topic)+' · '+esc(r.id.slice(-8))}</option>`).join('')}</select></label>
        <label data-course-year ${choice?.kind==='course'&&!choice.curriculumYear?'':'hidden'}>Curriculum year<select name="grade"><option value="">Choose year</option>${['1','2','3','4'].map(n=>`<option value="${n}" ${edit.grade===n?'selected':''}>Year ${n}</option>`).join('')}</select></label>
        <label>Instructors needed<input name="slots" type="number" min="1" max="50" required placeholder="Confirm count" value="${esc(edit.slots)}"></label>
      </div>
      ${edit.links.length?'':'<p class="notice">No exact matching reference. Keep this task for review; no assignment will be saved.</p>'}
      ${edit.assignments.map((a,i)=>draftPerson(a,i,task)).join('')}
      <div class="dv-buttons">
        <button type="button" class="button" data-dvm-add ${edit.assignments.length>=50?'disabled':''}>Add instructor</button>
        ${missing.length?`<button type="button" class="button" data-use-suggestions ${edit.assignments.length+missing.length>50?'disabled':''}>Add suggested Faculty (${missing.length})</button>`:''}
        ${planning?'<button type="button" class="button" data-check-slot>Check availability &amp; DOE</button>':''}
      </div>
      ${planning?`<div class="dv-draft-result"><strong data-preview-summary aria-live="polite"></strong><div data-removed-credit></div>
        <output class="dv-accessible" data-slot-status aria-live="polite"></output></div>`:''}
      <div class="action-row">
        <button class="button button-primary" type="submit" ${!planning&&edit.links.length&&!dvmBusy&&!dvmPending?'':'disabled'}>Save assignment &amp; Working DOE</button>
        <button type="button" class="button" data-dvm-close>Close</button>
      </div>
    </form>`;
  }
  async function loadDvmWorking(){
    const request=viewRequest;
    try{const value=await UCVM_PAWS_DATA.dvmWorkingState(request.year);if(!dvmCurrent(request))return;dvmState=value;dvmFullAt=Date.now();renderDvmWorking();}
    catch(error){if(dvmCurrent(request)){$('dvm-working-content').textContent=apiError(error);}}
  }
  function captureDvmEdit(){
    if(!dvmEdit)return;
    const form=$('dvm-working-content').querySelector('[data-dvm-save]');if(!form)return;
    dvmEdit.slots=form.elements.slots.value;
    dvmEdit.grade=form.elements.grade.value;
    const link=form.elements.link.value;dvmEdit.selectedLink=link;
    dvmEdit.assignments=Array.from(form.querySelectorAll('[data-dvm-faculty]')).map((f,i)=>({facultyId:f.value.toLowerCase(),teachingRole:form.querySelector('[data-dvm-role="'+i+'"]').value.trim()}));
  }
  async function sendDvmCommand(command){
    if(dvmBusy)return;
    const request=viewRequest;
    let resumeDraft=false;
    dvmPending=command;dvmBusy=true;renderDvmWorking();
    try{
      await UCVM_PAWS_DATA.dvmWorkingCommand(command);
      if(!dvmCurrent(request))return;
      if(dvmState?.planning){
        const next=['publish','switch','prepare'].includes(command.action)?'versions':['import','identify','assignBatch'].includes(command.action)?'queue':desk.view;
        desk=freshDesk(next);
        desk.success=({import:'Courses posted. Review the suggested names below.',identify:'Name confirmed. Review the assignment before saving DOE.',
          assignBatch:'Assignments and Working DOE saved.',publish:'Version published. The active calendar is unchanged.',prepare:'Publication prepared locally. No data sent to Lab/DVM.',
          switch:'Calendar switched and DOE recalculated.'})[command.action]||'Working plan saved.';
      }else setStatus(command.action==='switch'?'Calendar switched and DOE recalculated.':command.action==='publish'?'Version published. Active calendar unchanged.':'Lab/DVM working plan saved. No data sent to DVM.');
      dvmPending=null;dvmEdit=null;
      await loadDvmWorking();
    }catch(error){
      if(!dvmCurrent(request))return;
      if([400,403,404,409,429].includes(error?.status)){
        dvmPending=null;
        const cooling=error.status===429&&error.code==='DVM_SOURCE_THROTTLED';
        // Submit pauses the autosave timer. Only resume a dirty draft, never
        // the assignment itself, when the source check is still cooling down.
        resumeDraft=command.action==='assign'&&dvmEdit?.dirty&&!dvmEdit.failed;
        if(dvmState.planning){
          desk.message=apiError(error);desk.impact=null;
          if(command.action==='assignBatch'&&!cooling)desk.batch=null;
          if(cooling&&command.action==='assignBatch')desk.message+=' Your preview is kept. Confirm again without reloading.';
          if(cooling&&command.action==='assign')desk.message+=' Your entries are kept. Save again without reloading.';
        }
      }
      setStatus(apiError(error),true);
    }finally{
      if(dvmCurrent(request)){
        dvmBusy=false;renderDvmWorking();
        if(resumeDraft)queueDraft();
      }
    }
  }
  function sourceCheckLabel(){
    const when=dvmState?.checkedAt?'Last complete source read: '+deskTime(dvmState.checkedAt):'';
    return dvmState?.sourceAvailable?when||'No complete source read yet.':['Source unavailable. Saved plans are preserved.',when].filter(Boolean).join(' ');
  }
  async function checkDvmChanges(){
    // Real source is pull-only. Only poll while the Owner is in the working tab.
    // No incomplete read can reopen or erase tasks. A refresh uses the versioned
    // PAWS-only command, not a request to write the other office's schedule.
    if(document.visibilityState==='hidden'||!dvmAllowed||activeView!=='dvm'||dvmBusy||dvmPending||dvmPolling||!dvmState)return;
    if(dvmEdit){
      if(!dvmEdit.dirty&&!dvmEdit.saving&&!dvmEdit.failed)await checkDraft(dvmEdit);
      return;
    }
    if(dvmState.planning&&(desk.view!=='overview'||desk.importing))return;
    const request=viewRequest,observed=dvmState;dvmPolling=true;
    const stillCurrent=()=>document.visibilityState!=='hidden'&&dvmCurrent(request)&&dvmState===observed&&!dvmBusy&&!dvmPending&&!dvmEdit&&
      (!dvmState.planning||(desk.view==='overview'&&!desk.importing));
    try{
      const status=await UCVM_PAWS_DATA.dvmWorkingSourceStatus(request.year);
      if(!stillCurrent())return;
      let latest;
      if(!status.sourceAvailable){
        // Retain the complete plan; no partial sequence may remove any assignments.
        observed.sourceAvailable=false;observed.checkedAt=status.checkedAt??observed.checkedAt;
        renderDvmWorking();return;
      }
      if(observed.sourceAvailable&&status.sourceKey&&status.sourceKey===observed.sourceKey&&Date.now()-dvmFullAt<120_000){
        // Avoid the SQL/DOE planner on an unchanged source, but periodically reconcile other PAWS users' edits.
        latest=observed;latest.checkedAt=status.checkedAt;
        const note=$('dvm-working-content').querySelector('[data-source-check]');if(note)note.textContent=sourceCheckLabel();
      }else{
        latest=await UCVM_PAWS_DATA.dvmWorkingState(request.year);
        if(!stillCurrent())return;
        dvmState=latest;dvmFullAt=Date.now();renderDvmWorking();
      }
      if(!latest.sourceAvailable)return;
      const changed=(latest.plans||[]).find(plan=>{
        const incoming=new Map((latest.sourceRows||[]).filter(row=>dvmCourse(row.course)===plan.course).map(row=>[row.id,row]));
        for(const task of plan.tasks){
          const next=incoming.get(task.source.id);incoming.delete(task.source.id);
          const missing=task.status==='cancelled'||task.reviewReason?.startsWith('Source row missing');
          if(next&&(missing||next.version!==task.source.version))return true;
          if(!next&&!missing)return true;
        }
        return incoming.size>0;
      });
      if(changed)await sendDvmCommand({action:'refresh',year:request.year,course:changed.course,expectedRevision:changed.revision,commandId:crypto.randomUUID()});
    }catch(_){/* keep the last complete local plan when a refresh cannot finish */}
    finally{dvmPolling=false;}
  }
  function bindDvm(){
    $('dvm-working-content').addEventListener('input',e=>{
      const el=e.target,form=el.closest('[data-dvm-save]');
      if(!form||!dvmEdit||el.hasAttribute('data-picker'))return;
      if(el.hasAttribute('data-dvm-faculty')){
        captureDvmEdit();
        for(const other of form.querySelectorAll('[data-dvm-faculty]')){
          if(other!==el){
            const i=Number(other.dataset.dvmFaculty);
            other.innerHTML=draftOptions(i,form.querySelector('[data-picker="'+i+'"]')?.value||'');
          }
        }
      }
      if(el.hasAttribute('data-dvm-role')){
        for(const button of form.querySelectorAll('[data-lab-role="'+el.dataset.dvmRole+'"]'))
          button.setAttribute('aria-pressed',String(el.value===button.value));
      }
      dvmEdit.failed=false;queueDraft();
    });
    window.addEventListener('beforeunload',event=>{
      if(dvmEdit?.dirty||dvmEdit?.saving||dvmBusy){event.preventDefault();event.returnValue='';}
    });
    window.setInterval?.(checkDvmChanges,30_000);
    const host=$('dvm-working-content');
    bindDesk(host);
    host.addEventListener('click',async event=>{
      const b=event.target.closest('button');if(!b||dvmBusy||activeView!=='dvm'||!dvmState)return;
      const cmd=(action,course,expectedRevision,extra={})=>({action,year:appliedYear,course,expectedRevision,commandId:crypto.randomUUID(),...extra});
      if(b.hasAttribute('data-dvm-retry')&&dvmPending){await sendDvmCommand(dvmPending);return;}
      if(b.hasAttribute('data-dvm-discard')){dvmPending=null;dvmEdit=null;desk=freshDesk();await loadDvmWorking();return;}
      if(dvmPending)return;
      if(dvmState.planning&&b.matches('[data-desk],[data-show],[data-open-course],[data-nav],[data-identify],[data-version],[data-edition]')){
        await deskAction(b);return;
      }
      if(b.dataset.edition){
        if(dvmEdit||!yearReady())return;
        const {seq,active,key}=dvmState.versions,action=b.dataset.edition;
        const target=action==='switch'?$('dvm-target').value:String(active);
        if(!target||!window.confirm(action==='switch'?'Switch the selected academic year for everyone and recalculate DOE?':'Publish a new calendar version without switching?'))return;
        await sendDvmCommand({year:appliedYear,action,seq,key,commandId:crypto.randomUUID(),edition:Number(target)});
        return;
      }
      if(dvmEdit&&(b.hasAttribute('data-dvm-post')||b.dataset.dvmRefresh!==undefined||b.dataset.dvmEdit!==undefined)){
        setStatus('Close the open assignment before changing tasks.',true);return;
      }
      if(b.hasAttribute('data-dvm-post')){const course=$('dvm-course').value;if(course)await sendDvmCommand(cmd('post',course,0));return;}
      if(b.dataset.dvmRefresh!==undefined){const plan=dvmState.plans[Number(b.dataset.dvmRefresh)];await sendDvmCommand(cmd('refresh',plan.course,plan.revision));return;}
      if(b.dataset.dvmEdit!==undefined){
        const [pi,ti]=b.dataset.dvmEdit.split(':').map(Number),task=dvmState.plans[pi].tasks[ti],request=viewRequest;
        try{const result=await UCVM_PAWS_DATA.dvmWorkingCandidates(appliedYear,task.source.id);if(!dvmCurrent(request))return;
          if(result.source.version!==task.source.version){setStatus('Source version changed. Refresh the course before assigning.',true);return;}
          if(dvmEdit||dvmBusy||dvmPending||dvmState.plans[pi]?.tasks[ti]!==task)return;
          const initial=staffingDraft(task),ref=initial.reference;
          const index=result.links.findIndex(l=>ref&&l.id.toLowerCase()===ref.id.toLowerCase()&&
            (l.kind||'session')===ref.kind&&l.version===ref.version);
          dvmEdit={pi,ti,links:result.links,slots:initial.slots,assignments:initial.assignments,changed:initial.changed,
            selectedLink:index<0?'':String(index),grade:ref?.curriculumYear||''};
          renderDvmWorking();
        }catch(error){if(dvmCurrent(request))setStatus(apiError(error),true);}return;
      }
      if(!dvmEdit)return;
      if(b.hasAttribute('data-check-slot')){captureDvmEdit();await checkDraft(dvmEdit);return;}
      if(b.hasAttribute('data-retry-draft')){await saveDraft(dvmEdit);if(dvmEdit&&!dvmEdit.failed)await checkDraft(dvmEdit);return;}
      if(b.dataset.findRow!==undefined){
        const show=b.getAttribute('aria-expanded')!=='true';
        b.setAttribute('aria-expanded',String(show));
        const search=host.querySelector('[data-picker="'+b.dataset.findRow+'"]');
        if(show)search.focus();
        else if(search.value){search.value='';search.dispatchEvent(new Event('input',{bubbles:true}));}
        return;
      }
      if(b.dataset.labRole!==undefined){
        const role=host.querySelector('[data-dvm-role="'+b.dataset.labRole+'"]');
        role.value=b.value;role.dispatchEvent(new Event('input',{bubbles:true}));return;
      }
      if(b.hasAttribute('data-dvm-close')){
        if(dvmEdit.failed){
          if(!window.confirm('Discard unsaved changes and reload the latest saved plan?'))return;
          dvmEdit=null;await loadDvmWorking();return;
        }
        await saveDraft(dvmEdit);if(!dvmEdit||dvmEdit.dirty)return;dvmEdit=null;renderDvmWorking();return;}
      if(b.hasAttribute('data-dvm-add')||b.dataset.dvmRemove!==undefined||b.hasAttribute('data-use-suggestions')){
        captureDvmEdit();
        const {assignments,pi,ti}=dvmEdit;
        if(b.hasAttribute('data-use-suggestions')){
          for(const row of suggestedStaff(dvmState.plans[pi].tasks[ti])){
            if(!assignments.some(a=>a.facultyId===row.facultyId)&&assignments.length<50)assignments.push(row);
          }
        }else if(b.hasAttribute('data-dvm-add'))assignments.push({facultyId:'',teachingRole:''});
        else assignments.splice(Number(b.dataset.dvmRemove),1);
        renderDvmWorking();queueDraft();
        const focus=Math.max(0,Math.min(assignments.length-1,Number(b.dataset.dvmRemove??assignments.length-1)));
        (host.querySelector('[data-dvm-faculty="'+focus+'"]')||host.querySelector('[data-dvm-add]')).focus();
        return;
      }
    });
    host.addEventListener('submit',async event=>{
      if(!event.target.matches('[data-dvm-save]'))return;event.preventDefault();
      if(!dvmEdit||dvmBusy||dvmPending||!yearReady())return;
      const currentEdit=dvmEdit;
      clearTimeout(currentEdit.timer);
      if(currentEdit.saving)await currentEdit.saving;
      if(currentEdit!==dvmEdit||currentEdit.failed||dvmBusy)return;
      captureDvmEdit();const {pi,ti,links,selectedLink,assignments,slots}=dvmEdit,plan=dvmState.plans[pi],task=plan.tasks[ti],link=selectedLink===''?null:links[Number(selectedLink)];
      if(link?.kind==='course'&&!link.curriculumYear&&!dvmEdit.grade){queueDraft();setStatus('Choose the curriculum year for this session.',true);return;}
      if(!link||!Number.isInteger(Number(slots))||Number(slots)<1||assignments.length>Number(slots)||assignments.some(a=>!uuid.test(a.facultyId)||!a.teachingRole)){queueDraft();setStatus('Review the PAWS reference, staffing count and Faculty roles.',true);return;}
      const preview=dvmState.planning?(currentEdit.preview||await checkDraft(currentEdit)):null;
      if(dvmEdit!==currentEdit||dvmBusy||currentEdit.failed||currentEdit.saving)return;
      if(dvmState.planning&&(!preview?.key||currentEdit.preview!==preview)){
        if(currentEdit.dirty)queueDraft();return;
      }
      if(!assignments.length&&task.assignments.length&&!window.confirm('Remove all Working assignments and their Working DOE for this session?')){
        if(currentEdit.dirty)queueDraft();
        return;
      }
      await sendDvmCommand({action:'assign',...(preview?{previewKey:preview.key}:{}),year:appliedYear,course:plan.course,commandId:crypto.randomUUID(),expectedRevision:plan.revision,sourceId:task.source.id,sourceVersion:task.source.version,pawsId:link.id,pawsVersion:link.version,referenceKind:link.kind??'session',...(link.kind==='course'&&!link.curriculumYear?{curriculumYear:dvmEdit.grade}:{}),requiredInstructors:Number(slots),assignments,...(task.proposal?.identityReviewKey?{identityReviewKey:task.proposal.identityReviewKey}:{})});
    });
  }
  function bind() {
    if(controlsBound)return;controlsBound=true;if(typeof bindDvm==='function')bindDvm();
    document.querySelectorAll('.view-tab').forEach(button => button.addEventListener('click',() => selectView(button.dataset.view)));
    $('reload-button').addEventListener('click',() => selectView(activeView,true)); $('queue-filter').addEventListener('change',renderQueue); $('publish-button').addEventListener('click',publish);
    $('queue-list').addEventListener('click',event => { const button = event.target.closest('[data-open-package]'); if (button) openPackage(button.dataset.openPackage); });
    $('contribution-targets').addEventListener('submit',async event=>{
      const form=event.target.closest('[data-contribution-package]');if(!form)return;event.preventDefault();if (busy || !yearReady()) return;
      const view = viewRequest, request = packageRequest;
      const data=new FormData(form),packageId=form.dataset.contributionPackage;
      const payload={revisionNumber:Number(form.dataset.revision),sessionId:String(data.get('sessionId')||''),candidateKey:String(data.get('candidateKey')||'').trim(),suggestedDisplayName:String(data.get('suggestedDisplayName')||'').trim(),note:String(data.get('note')||'').trim()||null};
      if(!uuid.test(payload.sessionId)||!payload.candidateKey||!payload.suggestedDisplayName){setStatus('Choose a session and enter a candidate key and display name.',true);return;}
      setBusy(true);try{await UCVM_PAWS_DATA.addTeachingAssignmentContribution(packageId,payload);if (!currentView(view)) return; form.reset();setStatus('Suggestion recorded for HICC review.');}catch(error){if (currentView(view) && request === packageRequest) setStatus(apiError(error),true);}finally{if (view.identity === authGeneration) setBusy(false);}
    });
    $('detail-panel').addEventListener('input',event => {
      if (event.target.matches('[data-pick-name]')) searchFaculty(event.target);
    });
    $('detail-panel').addEventListener('click',async event => {
      const remove = event.target.closest('[data-remove-instructor]');
      if (remove) {
        if (busy) return;
        const card = remove.closest('.session-card'), editor = card.querySelector('textarea[data-purpose="final"]');
        editor.value = assignmentsAsText(parseAssignments(editor.value).filter(row => row.facultyId !== remove.dataset.removeInstructor));
        remove.closest('li').remove();
        card.querySelector('[data-pick-name]').focus();
        loadDecisionEvidence();
        return;
      }
      const action = event.target.closest('[data-workflow-action]'); if (action) { performAction(action.dataset.workflowAction,action); return; }
      const add = event.target.closest('[data-add-assignee]');
      if (add) {
        const group = add.closest('.assignment-picker'), name = group.querySelector('[data-pick-name]');
        if (busy || add.disabled) return;
        const view = viewRequest, request = packageRequest;
        const requested = name.value.trim();
        if (!requested) { setStatus('Choose a listed faculty member.',true); return; }
        let person;
        add.disabled = true;
        try { person = await confirmFacultyChoices(name); }
        catch (_) { if (name.isConnected) setStatus('Faculty search is unavailable. Retry before adding the instructor.',true); return; }
        finally { add.disabled = false; }
        if (!currentView(view) || request !== packageRequest || !name.isConnected || name.value.trim() !== requested) return;
        const teachingRole = group.querySelector('[data-pick-role]').value.trim();
        const editor = group.closest('.session-card').querySelector('textarea[data-purpose="final"]');
        if (!person || !teachingRole) { setStatus('Choose a matching name from the list and enter a teaching role. Use the additional details to distinguish instructors.',true); return; }
        if (person.activationDate && (!group.dataset.sessionDate || group.dataset.sessionDate < person.activationDate)) {
          setStatus('This session must be dated on or after the faculty start date '+person.activationDate+'.',true); return;
        }
        if (parseAssignments(editor.value).some(row => row.facultyId.toLowerCase() === person.facultyId.toLowerCase())) {
          setStatus('This instructor already has an assignment for this session.',true); return;
        }
        editor.value += `${editor.value.trim() ? '\n' : ''}${person.facultyId} | ${teachingRole}`;
        group.closest('.session-card').querySelector('[data-selected-instructors]').insertAdjacentHTML('beforeend',
          selectedInstructors([{facultyId:person.facultyId,teachingRole}]));
        name.value = '';
        name.focus();
        setStatus('Instructor added to the final assignment draft.');
        loadDecisionEvidence();
        return;
      }
      const copy = event.target.closest('[data-copy-faculty]'); if (copy) { const target = focusedAssignmentEditor?.isConnected ? focusedAssignmentEditor : null; const id=copy.dataset.copyFaculty; if (target) { target.value += `${target.value.trim() ? '\n' : ''}${id} | Lecturer`; target.focus(); } else setStatus(`Canonical Faculty ID: ${id}`); }
    });
    $('detail-panel').addEventListener('focusin',event=>{if(event.target.matches('textarea[data-assignment-for]'))focusedAssignmentEditor=event.target;});
    $('detail-panel').addEventListener('focusout',event=>{if(event.target.matches('textarea[data-purpose="final"]'))loadDecisionEvidence();});
    $('detail-panel').addEventListener('submit',async event=>{
      const form=event.target.closest('[data-hicc-contribution]');if(!form)return;event.preventDefault();if (busy || !yearReady()) return;
      const view = viewRequest, request = packageRequest;
      const data=new FormData(form),payload={revisionNumber:Number(form.dataset.revision),sessionId:String(data.get('sessionId')||''),candidateKey:String(data.get('candidateKey')||'').trim(),suggestedDisplayName:String(data.get('suggestedDisplayName')||'').trim(),note:String(data.get('note')||'').trim()||null};
      if(!uuid.test(payload.sessionId)||!payload.candidateKey||!payload.suggestedDisplayName){setStatus('Choose a session and enter a candidate key and display name.',true);return;}
      setBusy(true);try{await UCVM_PAWS_DATA.addTeachingAssignmentContribution(form.dataset.hiccContribution,payload);if (!currentView(view) || request !== packageRequest) return; setStatus('Suggestion recorded.');await openPackage(form.dataset.hiccContribution);}catch(error){if (currentView(view) && request === packageRequest) setStatus(apiError(error),true);}finally{if (view.identity === authGeneration) setBusy(false);}
    });
    $('academic-year').addEventListener('keydown',event => { if (event.key === 'Enter') selectView(activeView,true); });
  }
  async function start(user) {
    const generation=++authGeneration;
    desk=freshDesk();dvmAllowed=false;dvmState=null;dvmEdit=null;dvmPending=null;dvmBusy=false;dvmPolling=false;$('dvm-working-tab')?.remove?.();$('dvm-working-content').textContent='';
    viewRequest = null;
    appliedYear = '';
    publication = null;
    if (searchTimer) window.clearTimeout(searchTimer);
    facultyDirectoryAvailable = false;
    facultySearches.clear();
    truncatedMatches.clear();
    facultyByChoice = new Map();
    setBusy(false);
    for (const id of ['publication-note','publish-status','applied-year','toast']) {
      if (id === 'publication-note') $(id).value = '';
      else $(id).textContent = '';
    }
    profile=null;ownAccess=null; packages=[]; selectedId=''; selectedPackage=null; capabilities={}; facultyOptions=[]; facultyEvidence.clear();
    focusedAssignmentEditor=null;
    for(const id of ['queue-list','detail-panel','published-content','release-history','contribution-targets'])if($(id))$(id).textContent='';
    showGate('Checking Teaching Assignments access…');
    if (!user) { showGate('Sign in from the PAWS timetable to continue.'); return; }
    try {
      const nextProfile = await UCVM_PAWS_DATA.currentUser();
      if(generation!==authGeneration || auth.currentUser?.uid!==user.uid)return;
      profile=nextProfile;
      if (!profile || profile.active !== true) { showGate('An active PAWS account is required.'); return; }
      if (profile.mustChangePassword === true) { location.replace('password.html'); return; }
      const nextOwnAccess=await UCVM_PAWS_DATA.effectiveAccess();
      if(generation!==authGeneration || auth.currentUser?.uid!==user.uid)return;
      ownAccess=nextOwnAccess;
      if (!window.PAWS_FACULTY_ROUTE_ACCESS.canOpenTeachingAssignments(profile)) { showGate('This account can’t access Teaching Assignments.'); return; }
      $('identity-chip').textContent = `${displayFaculty(profile.displayName || profile.name || user.displayName || user.email || 'PAWS user')} · ${role()}`;
      document.querySelectorAll('.admin-only').forEach(button => button.classList.toggle('hidden',!isAdmin()));
      document.querySelectorAll('.contributor-only').forEach(button => button.classList.toggle('hidden',!isContributionOffice()));
      document.querySelector('[data-view="queue"]').classList.toggle('hidden',!queueAccess());
      document.querySelector('[data-view="published"]').classList.toggle('hidden',isContributionOffice());
      unlock(); $('academic-year').value = academicYearNow(); bind(); await Promise.all([loadCapabilities(),loadFacultyReference()]);
      if(generation!==authGeneration || auth.currentUser?.uid!==user.uid)return;
      await selectView(queueAccess() ? 'queue' : 'published');
      if(['owner','adfa_general'].includes(role())&&!window.PAWS_SUPPORT?.contextId?.()){
        try{const cap=await UCVM_PAWS_DATA.dvmWorkingCapability();if(generation===authGeneration&&auth.currentUser?.uid===user.uid){dvmAllowed=cap.enabled===true;if(dvmAllowed){const tab=document.createElement('button');tab.className='view-tab';tab.dataset.view='dvm';tab.id='dvm-working-tab';tab.setAttribute('data-paws-standard-only','');tab.textContent='Lab/DVM Working';tab.addEventListener('click',()=>selectView('dvm'));document.querySelector('.view-tabs').append(tab);}}}catch(_){}
      }
    } catch (error) { if(generation!==authGeneration)return; console.error(error); showGate(apiError(error)); }
  }
  try {
    if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
    auth = firebase.auth(); window.UCVMSessionGuard?.start(auth); auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(() => {});
    window.UCVM_EFFECTIVE_ACCESS?.start(auth);
    auth.onAuthStateChanged(start);
  } catch (error) { console.error(error); showGate('Firebase authentication could not be initialized.'); }
})();
