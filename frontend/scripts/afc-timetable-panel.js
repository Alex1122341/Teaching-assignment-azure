'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const panel = $('afc-panel');
  const content = $('afc-panel-content');
  const title = $('afc-panel-title');
  const closeButton = $('afc-panel-close');
  const teachingButton = $('my-teaching-btn');
  const requestButton = $('afc-request-btn');
  const historyButton = $('my-change-history-btn');
  const changesButton = $('cal-changes-btn');
  let historyView = null, panelGeneration = 0;
  let previousFocus = null;
  let backgroundState = [];

  if (!panel || !content || !closeButton || !teachingButton || !requestButton || !historyButton || !window.UCVM_AFC) return;

  window.UCVM_AFC.mount({ panelId: 'afc-panel-content', mode: 'timetable' });

  function setActive(view) {
    requestButton.classList.toggle('active', view === 'afc');
    historyButton.classList.toggle('active', view === 'history');
    changesButton?.classList.toggle('active', view === 'timetable-history');
  }

  function containBackground() {
    backgroundState = [...(document.body?.children || [])]
      .filter(element => element !== panel)
      .map(element => ({ element, inert: element.inert }));
    for (const state of backgroundState) state.element.inert = true;
  }

  function restoreBackground() {
    for (const state of backgroundState) state.element.inert = state.inert;
    backgroundState = [];
  }

  function focusableElements() {
    const selector = 'a[href],button,input,select,textarea,summary,[tabindex],[contenteditable="true"]';
    return [...panel.querySelectorAll(selector)].filter(element => {
      if (element.disabled || element.hidden || element.inert || element.getAttribute?.('aria-hidden') === 'true') return false;
      if (typeof element.tabIndex === 'number' && element.tabIndex < 0) return false;
      if (element.closest?.('[hidden],[inert],[aria-hidden="true"]')) return false;
      if (element.closest?.('details:not([open])') && String(element.tagName).toUpperCase() !== 'SUMMARY') return false;
      const style = window.getComputedStyle?.(element);
      if (style && (style.display === 'none' || style.visibility === 'hidden')) return false;
      return typeof element.getClientRects !== 'function' || element.getClientRects().length > 0;
    });
  }

  async function showPanel(view,requestView) {
    const generation = ++panelGeneration;
    if (panel.hidden) {
      previousFocus = document.activeElement;
      containBackground();
    }
    panel.hidden = false;
    panel.setAttribute('aria-hidden', 'false');
    setActive(view);
    historyView?.destroy();historyView=null;
    if (view === 'history' || view === 'timetable-history') {
      title.textContent = view === 'history' ? 'My Change History' : 'Calendar Changes';
      content.innerHTML = '';
      const profile = window.UCVM_PAGE_DATA?.profile?.();
      if (view === 'history' && profile && !profile.facultyId) {
        content.textContent = 'My Change History requires a linked faculty profile.';
        closeButton.focus();
        return;
      }
      const identity = () => {
        const user = window.UCVM_PAGE_DATA?.profile?.();
        return JSON.stringify([user?.uid,user?.role,user?.facultyId,window.PAWS_SUPPORT?.contextId?.()]);
      };
      const owner = identity();
      if (!window.PAWS_CHANGE_HISTORY) {
        content.textContent = 'Loading change history…';
        closeButton.focus();
      }
      try {
        const historyModule = window.PAWS_CHANGE_HISTORY || await window.UCVM_ASSETS.loadScriptOnce('change-history.js','PAWS_CHANGE_HISTORY');
        if (generation !== panelGeneration || panel.hidden || owner !== identity()) return;
        historyView = historyModule.mount(content, { api: window.UCVM_PAWS_DATA, scope: view === 'history' ? 'mine' : 'timetable',academicYear:window.UCVM_PAGE_DATA?.academicYear?.() });
      } catch (_) {
        if (generation === panelGeneration && owner === identity()) content.textContent = 'Change history could not be loaded. Close and reopen to retry.';
      }
    } else {
      title.textContent = window.PAWS_PRESENTATION?.isStandard?.() ? 'Absence from Campus (AFC) Requests' : 'AFC Request';
      window.UCVM_AFC.resetView?.(requestView);
      const event = new Event('ucvm:afc-open');
      event.ucvmForce = true;
      dispatchEvent(event);
    }
    closeButton.focus();
  }

  function close() {
    if (panel.hidden) return;
    panelGeneration++;
    panel.hidden = true;
    panel.setAttribute('aria-hidden', 'true');
    setActive('');
    historyView?.destroy();historyView=null;
    restoreBackground();
    const returnFocus = previousFocus;
    previousFocus = null;
    if (returnFocus?.focus) returnFocus.focus();
  }

  function showTeaching() {
    close();
    dispatchEvent(new Event('ucvm:show-teaching'));
  }

  teachingButton.onclick = showTeaching;
  requestButton.onclick = () => showPanel('afc');
  historyButton.onclick = () => showPanel('history');
  if(changesButton)changesButton.onclick = () => showPanel('timetable-history');
  closeButton.onclick = close;
  if (document.addEventListener) document.addEventListener('keydown', event => {
    if (panel.hidden) return;
    if (event.key === 'Escape') { close(); return; }
    if (event.key !== 'Tab') return;
    const focusable = focusableElements();
    if (!focusable.length) { event.preventDefault(); closeButton.focus(); return; }
    const first = focusable[0], last = focusable[focusable.length - 1], active = document.activeElement;
    if (event.shiftKey && (active === first || !panel.contains(active))) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && (active === last || !panel.contains(active))) { event.preventDefault(); first.focus(); }
  });

  window.UCVM_AFC_TIMETABLE_PANEL = {
    open: requestView => showPanel('afc',requestView),
    close,
    isOpen: () => !panel.hidden
  };
})();
