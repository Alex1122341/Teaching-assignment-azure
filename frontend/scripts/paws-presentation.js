// Faculty UX improvements (PR 1 onward): presentation mode by effective role.
//
// The Developer keeps the original interface. Every other role gets the
// revised ("standard") interface. The mode comes from the effective
// authenticated role that /api/v1/me returns: during Developer Support that is
// the target account, so impersonating a Faculty member shows the Faculty
// interface, and returning (which reloads the page) restores the Developer
// interface. A generic administrator check is deliberately not used:
// Developer and ADFAD administrators share components but not presentation.
//
// Until a profile is known (signed out, loading) no mode is set and the
// original markup shows. Revised-only elements carry data-paws-standard-only
// and stay hidden unless the mode is "standard" (see paws-presentation.css);
// elements the revised interface retires carry data-paws-developer-only.
(function (root, factory) {
  'use strict';
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.addEventListener) root.PAWS_PRESENTATION = api;
})(typeof window === 'undefined' ? null : window, function (root) {
  'use strict';
  const DEVELOPER = 'developer', STANDARD = 'standard';
  const listeners = new Set();
  let mode = null;

  // detail is the /api/v1/me body: { profile: { role }, support? }.
  function modeFor(detail) {
    const role = String(detail?.profile?.role || '').trim().toLowerCase();
    if (!role) return null;
    return role === DEVELOPER && !detail?.support ? DEVELOPER : STANDARD;
  }
  function apply(next) {
    if (next === mode) return;
    mode = next;
    const html = root?.document?.documentElement;
    if (html) {
      if (mode) html.setAttribute('data-paws-presentation', mode);
      else html.removeAttribute('data-paws-presentation');
    }
    for (const listener of listeners) { try { listener(mode); } catch (error) { root?.console?.error?.('[presentation]', error); } }
  }
  if (root && root.addEventListener) {
    root.addEventListener('paws-profile', event => apply(modeFor(event.detail)));
  }
  return Object.freeze({
    DEVELOPER, STANDARD, modeFor,
    mode: () => mode,
    isDeveloper: () => mode === DEVELOPER,
    isStandard: () => mode === STANDARD,
    // Text that differs by presentation: the Developer keeps its original wording.
    label: (developerText, standardText) => mode === STANDARD ? standardText : developerText,
    onChange(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    // Tests only.
    _apply: apply
  });
});
