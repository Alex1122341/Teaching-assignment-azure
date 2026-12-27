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

  let dvmAllowed=false,dvmState=null,dvmEdit=null,dvmPending=null,dvmBusy=false,dvmPolling=false;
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
    if (view === 'dvm') {dvmEdit=null;dvmPending=null;dvmState=null;await loadDvmWorking();}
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
  function dvmName(id){return displayFaculty(facultyOptions.find(f=>String(f.facultyId).toLowerCase()===id),id);}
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
  function queueDraft(){
    if(!dvmEdit||dvmBusy||dvmPending)return;
    captureDvmEdit();
    const edit=dvmEdit;
    edit.dirty=true;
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
    const link=edit.selectedLink===''?null:edit.links[edit.selectedLink];
    const body={action:'draft',commandId:crypto.randomUUID(),year:req.year,course:plan.course,
      expectedRevision:plan.revision,sourceId:task.source.id,sourceVersion:task.source.version,
      slots:edit.slots,assignments:structuredClone(edit.assignments),
      reference:link?{id:link.id,kind:link.kind||'session',version:link.version}:null};
    edit.dirty=false;
    draftMessage('Saving…');
    edit.saving=UCVM_PAWS_DATA.dvmWorkingCommand(body).then(saved=>{
      if(!dvmCurrent(req)||edit!==dvmEdit)return;
      if(saved.revision!==plan.revision+1)throw Error('Unexpected draft revision');
      dvmState.plans[edit.pi]=saved;
      draftMessage('Draft saved · assignment not confirmed');
    }).catch(()=>{
      if(edit===dvmEdit){edit.failed=true;edit.dirty=true;draftMessage('Draft not saved. Check your connection or reload before retrying.');}
    }).finally(()=>{
      edit.saving=null;
      if(edit.dirty&&!edit.failed&&edit===dvmEdit)queueDraft();
    });
    return edit.saving;
  }
  function renderDvmWorking(){
    if(!dvmState)return;
    const node=$('dvm-working-content'),chosen=node.querySelector('#dvm-course')?.value, plans=dvmState.plans||[], courses=[...new Set((dvmState.sourceRows||[]).map(r=>dvmCourse(r.course)))].sort().filter(c=>c!=='COURSE NOT PROVIDED'&&!plans.some(p=>p.course===c));
    const disabled=dvmBusy||!!dvmPending;
    const toggle=disabled?'disabled':'';
    const chunks=plans.map((plan,pi)=>{
      const done=plan.tasks.filter(t=>t.status==='done'&&!t.draft).length, amount=plan.tasks.reduce((sum,t)=>sum+Number(t.workingDoe||0),0);
      const totals=new Map();for(const task of plan.tasks)for(const a of task.assignments||[])totals.set(a.facultyId,(totals.get(a.facultyId)||0)+Number(a.doe||0));
      return `<article class="session-card"><div class="section-heading"><div><h3>${esc(plan.course)}</h3><p>${done}/${plan.tasks.length} Done · Working DOE ${amount.toFixed(4)} · revision ${plan.revision}</p></div><button class="button" data-dvm-refresh="${pi}" ${toggle}>Refresh source &amp; To Dos</button></div>${totals.size?`<details><summary>Working DOE by Faculty</summary><ul>${[...totals].map(([id,a])=>`<li>${esc(dvmName(id))}: ${a.toFixed(4)}</li>`).join('')}</ul></details>`:''}${plan.tasks.map((t,ti)=>`<div class="session-card" data-dvm-task="${pi}:${ti}"><div class="session-heading"><strong>${esc(t.draft?'Draft':t.status==='done'?'Done':t.status==='source_review'?'Source Review':'To Do')}</strong><span class="session-date">${esc(t.source.date)} · ${esc(t.source.start||'?')}–${esc(t.source.end||'?')}</span></div><p class="session-topic">${esc(t.source.topic||t.source.type)} · ${esc(t.source.group||'')} · ${esc(t.source.room||'')}</p><p>Suggested (Lab/DVM): ${esc(window.PAWS_FACULTY_NAME.formatList((t.source.suggestions||[]).join('; '))||'None')}</p><p>Source staffing count: ${esc(t.source.requiredInstructors??'Unconfirmed')} · Owner confirmed: ${esc(t.confirmedSlots??'Not set')}</p><p>Assigned: ${t.assignments.length?t.assignments.map(a=>esc(dvmName(a.facultyId))+' · '+esc(a.teachingRole)).join('; '):'None'} · Working DOE ${Number(t.workingDoe).toFixed(4)}</p>${t.reviewReason?`<p class="notice">${esc(t.reviewReason)}</p>`:''}<button class="button" data-dvm-edit="${pi}:${ti}" ${toggle}>Review &amp; assign</button>${dvmEdit&&dvmEdit.pi===pi&&dvmEdit.ti===ti?dvmEditor():''}</div>`).join('')}</article>`;
    });
    node.innerHTML=`${editionPanel(disabled)}<p class="notice">${dvmState.sourceAvailable?'Last source check: '+esc(dvmState.checkedAt):'Source unavailable. Saved plans are preserved.'}</p><div class="action-row"><label>Source course <select id="dvm-course"><option value="">Choose course</option>${courses.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('')}</select></label><button class="button button-primary" data-dvm-post ${toggle||(!courses.length?'disabled':'')}>Post course</button>${dvmPending&&!dvmBusy?`<button class="button button-primary" data-dvm-retry>Retry last command</button><button class="button" data-dvm-discard>Clear retry and reload</button>`:''}</div>${chunks.join('')||'<p class="empty">Post a source course to start its independent To Do list.</p>'}`;
    if(chosen&&courses.includes(chosen))$('dvm-course').value=chosen;
  }
  function dvmEditor(){
    const edit=dvmEdit, task=dvmState.plans[edit.pi].tasks[edit.ti];
    return `<form data-dvm-save class="publish-form"><output data-draft-status aria-live="polite">${task.draft?'Saved draft':''}</output><p>Review the exact source row. Choose the matching Original PAWS session or, for a new external session, the canonical PAWS course. The reference is not modified.</p><label>Confirmed PAWS reference<select name="link" required><option value="">Choose matching session</option>${edit.links.map((r,i)=>`<option value="${i}" ${(edit.selectedLink!==undefined?String(i)===edit.selectedLink:task.link?.pawsId===r.id&&(task.link?.referenceKind??'session')===(r.kind??'session'))?'selected':''}>${r.kind==='course'?esc(r.courseCode)+' · '+esc(r.courseName)+' (new external session)':esc(r.courseCode)+' · '+esc(r.date)+' '+esc(r.startTime)+' · '+esc(r.room)+' · '+esc(r.topic)+' · '+esc(r.id.slice(-8))}</option>`).join('')}</select></label>${edit.links.length?'':'<p class="notice">No exact matching reference. Keep this task for review; no assignment will be saved.</p>'}<label>Confirmed required instructor slots<input name="slots" type="number" min="1" max="50" required value="${esc(edit.slots??'')}"></label><p>Choose Faculty and teaching role. Suggested names are not auto-selected.</p>${edit.assignments.map((a,i)=>`<div class="assignment-picker"><label>Faculty<select data-dvm-faculty="${i}" required><option value="">Select Faculty</option>${facultyOptions.map(f=>`<option value="${esc(f.facultyId)}" ${String(f.facultyId).toLowerCase()===a.facultyId?'selected':''}>${esc(displayFaculty(f,f.facultyId))}</option>`).join('')}</select></label><label>Teaching role<input data-dvm-role="${i}" required maxlength="80" value="${esc(a.teachingRole)}"></label><button class="button" type="button" data-dvm-remove="${i}">Remove</button></div>`).join('')}<div class="action-row"><button type="button" class="button" data-dvm-add>Add instructor</button><button class="button button-primary" type="submit" ${edit.links.length&&!dvmBusy&&!dvmPending?'':'disabled'}>Save assignment &amp; Working DOE</button><button type="button" class="button" data-dvm-close>Close</button></div></form>`;
  }
  async function loadDvmWorking(){
    const request=viewRequest;
    try{const value=await UCVM_PAWS_DATA.dvmWorkingState(request.year);if(!dvmCurrent(request))return;dvmState=value;renderDvmWorking();}
    catch(error){if(dvmCurrent(request)){$('dvm-working-content').textContent=apiError(error);}}
  }
  function captureDvmEdit(){
    if(!dvmEdit)return;
    const form=$('dvm-working-content').querySelector('[data-dvm-save]');if(!form)return;
    dvmEdit.slots=form.elements.slots.value;
    const link=form.elements.link.value;dvmEdit.selectedLink=link;
    dvmEdit.assignments=Array.from(form.querySelectorAll('[data-dvm-faculty]')).map((f,i)=>({facultyId:f.value.toLowerCase(),teachingRole:form.querySelector('[data-dvm-role="'+i+'"]').value.trim()}));
  }
  async function sendDvmCommand(command){
    if(dvmBusy)return;
    const request=viewRequest;
    dvmPending=command;dvmBusy=true;renderDvmWorking();
    try{
      await UCVM_PAWS_DATA.dvmWorkingCommand(command);
      if(!dvmCurrent(request))return;
      dvmPending=null;dvmEdit=null;setStatus(command.action==='switch'?'Calendar switched and DOE recalculated.':command.action==='publish'?'Version published. Active calendar unchanged.':'Lab/DVM working plan saved. No data sent to DVM.');
      await loadDvmWorking();
    }catch(error){
      if(!dvmCurrent(request))return;
      if([400,403,404,409].includes(error?.status))dvmPending=null;
      setStatus(apiError(error),true);
    }finally{if(dvmCurrent(request)){dvmBusy=false;renderDvmWorking();}}
  }
  async function checkDvmChanges(){
    // Real source is pull-only. Only poll while the Owner is in the working tab.
    // No incomplete read can reopen or erase tasks. A refresh uses the versioned
    // PAWS-only command, not a request to write the other office's schedule.
    if(!dvmAllowed||activeView!=='dvm'||dvmBusy||dvmPending||dvmEdit||dvmPolling||!dvmState)return;
    const request=viewRequest;dvmPolling=true;
    try{
      const latest=await UCVM_PAWS_DATA.dvmWorkingState(request.year,{refresh:true});
      if(!dvmCurrent(request)||dvmBusy||dvmPending||dvmEdit)return;
      dvmState=latest;renderDvmWorking();
      if(!latest.sourceAvailable)return;
      const changed=(latest.plans||[]).find(plan=>{
        const incoming=new Map((latest.sourceRows||[]).filter(row=>dvmCourse(row.course)===plan.course).map(row=>[row.id,row]));
        for(const task of plan.tasks){
          const next=incoming.get(task.source.id);incoming.delete(task.source.id);
          const missing=task.reviewReason?.startsWith('Source row missing');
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
      if(e.target.closest('[data-dvm-save]')){if(dvmEdit)dvmEdit.failed=false;queueDraft();}
    });
    window.addEventListener('beforeunload',event=>{
      if(dvmEdit?.dirty||dvmEdit?.saving||dvmBusy){event.preventDefault();event.returnValue='';}
    });
    window.setInterval?.(checkDvmChanges,30_000);
    const host=$('dvm-working-content');
    host.addEventListener('click',async event=>{
      const b=event.target.closest('button');if(!b||dvmBusy||activeView!=='dvm'||!dvmState)return;
      const cmd=(action,course,expectedRevision,extra={})=>({action,year:appliedYear,course,expectedRevision,commandId:crypto.randomUUID(),...extra});
      if(b.hasAttribute('data-dvm-retry')&&dvmPending){await sendDvmCommand(dvmPending);return;}
      if(b.hasAttribute('data-dvm-discard')){dvmPending=null;dvmEdit=null;await loadDvmWorking();return;}
      if(dvmPending)return;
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
          dvmEdit={pi,ti,links:result.links,slots:task.confirmedSlots??'',assignments:task.assignments.map(a=>({facultyId:a.facultyId,teachingRole:a.teachingRole}))};
          const draft=task.draft;
          if(draft&&draft.sourceVersion===task.source.version){
            const i=result.links.findIndex(r=>r.id===draft.reference?.id&&r.version===draft.reference.version);
            Object.assign(dvmEdit,{assignments:structuredClone(draft.assignments),slots:draft.slots,selectedLink:i<0?'':String(i)});
          }
          renderDvmWorking();
        }catch(error){if(dvmCurrent(request))setStatus(apiError(error),true);}return;
      }
      if(!dvmEdit)return;
      if(b.hasAttribute('data-dvm-close')){
        if(dvmEdit.failed){
          if(!window.confirm('Discard unsaved changes and reload the latest saved plan?'))return;
          dvmEdit=null;await loadDvmWorking();return;
        }
        await saveDraft(dvmEdit);if(!dvmEdit||dvmEdit.dirty)return;dvmEdit=null;renderDvmWorking();return;}
      if(b.hasAttribute('data-dvm-add')||b.dataset.dvmRemove!==undefined){
        captureDvmEdit();if(b.hasAttribute('data-dvm-add'))dvmEdit.assignments.push({facultyId:'',teachingRole:''});else dvmEdit.assignments.splice(Number(b.dataset.dvmRemove),1);
        renderDvmWorking();const select=host.querySelector('[data-dvm-save] [name=link]');if(select&&dvmEdit.selectedLink!==undefined)select.value=dvmEdit.selectedLink;queueDraft();return;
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
      if(!link||!Number.isInteger(Number(slots))||Number(slots)<1||assignments.length>Number(slots)||assignments.some(a=>!uuid.test(a.facultyId)||!a.teachingRole)){queueDraft();setStatus('Review the PAWS reference, staffing count and Faculty roles.',true);return;}
      await sendDvmCommand({action:'assign',year:appliedYear,course:plan.course,commandId:crypto.randomUUID(),expectedRevision:plan.revision,sourceId:task.source.id,sourceVersion:task.source.version,pawsId:link.id,pawsVersion:link.version,referenceKind:link.kind??'session',requiredInstructors:Number(slots),assignments});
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
    dvmAllowed=false;dvmState=null;dvmEdit=null;dvmPending=null;dvmBusy=false;dvmPolling=false;$('dvm-working-tab')?.remove?.();$('dvm-working-content').textContent='';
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
