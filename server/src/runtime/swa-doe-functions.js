'use strict';
const { apiResponse, bearer, getApiResponse, invalidJson, methodNotAllowed, readJson } = require('./http-route');

const PREFIX = '/api/v1/doe';
const READS = new Map([
  ['/manual-scope-suggestions', ['manualScopeSuggestions', 'academicYear']],
  ['/write-capabilities', ['writeCapabilities']],
  ['/policy-version', ['policyVersion', 'policyVersionId']],
  ['/history', ['policyHistory', 'academicYear']],
  ['/policy', ['activePolicy', 'academicYear']],
  ['/worksheet', ['worksheet', 'academicYear', 'facultyId']],
  ['/worksheets', ['listWorksheets', 'academicYear']]
]);
const OBJECT_POSTS = new Map([
  ['/policies/draft', 'createPolicyDraft'],
  ['/policies/copy', 'copyPolicy'],
  ['/recalculate', 'recalculate']
]);
const POLICY_ACTIONS = {
  validate: 'validatePolicyDraft',
  impact: 'previewPolicyImpact',
  publish: 'publishPolicyDraft',
  archive: 'archivePolicy',
  draft: 'savePolicyDraft'
};
const routeNotFound = () => ({ status: 404, jsonBody: { error: { code: 'NOT_FOUND', message: 'Route not found.' } } });

function createDoeFunctions({ api } = {}) {
  if (!api) throw new TypeError('DOE API is required.');
  return async request => {
    try {
      const url = new URL(request.url);
      const path = url.pathname.replace(/\/+$/, '') || '/';
      if (!path.startsWith(PREFIX + '/')) return routeNotFound();
      const route = path.slice(PREFIX.length);
      const token = bearer(request);
      const method = request.method;

      const read = READS.get(route);
      if (read) return await getApiResponse(request, api, token, url.searchParams, read);

      const post = OBJECT_POSTS.get(route);
      const policy = /^\/policies\/([^/]+)\/(validate|impact|publish|archive|draft)$/.exec(route);
      if (post || policy) {
        const allowed = policy?.[2] === 'draft' ? 'PUT' : 'POST';
        if (method !== allowed) return methodNotAllowed(allowed);
        const payload = await readJson(request);
        if (!payload || typeof payload !== 'object') return invalidJson();
        if (post) return apiResponse(await api[post](token, payload));
        const [, policyId, action] = policy;
        return apiResponse(await api[POLICY_ACTIONS[action]](token, decodeURIComponent(policyId), payload));
      }

      const manual = /^\/manual-assignments(?:\/([^/]+))?$/.exec(route);
      if (manual) {
        const id = manual[1] ? decodeURIComponent(manual[1]) : '';
        const allowed = id ? ['PATCH', 'DELETE'] : ['POST'];
        if (!allowed.includes(method)) return methodNotAllowed(allowed.join(', '), 'Unsupported manual DOE method.');
        return apiResponse(await api.saveManualAssignment(token, await readJson(request), id, method === 'DELETE'));
      }

      if (route === '/preview' || route === '/workflow-preview') {
        if (method !== 'POST') return methodNotAllowed('POST');
        const payload = await readJson(request);
        if (route === '/preview') {
          if (payload === null) return invalidJson();
          return apiResponse(await api.preview(token, payload));
        }
        if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return invalidJson();
        return apiResponse(await api.previewWorkflow(token, payload));
      }

      const assignment = /^\/assignments\/([^/]+)$/.exec(route);
      if (route === '/assignments' || assignment) {
        const allowed = assignment ? ['PATCH', 'DELETE'] : ['POST'];
        if (!allowed.includes(method)) return methodNotAllowed(allowed.join(', '), 'Unsupported DOE assignment method.');
        const payload = await readJson(request);
        if (payload == null) return invalidJson();
        if (method === 'POST') return apiResponse(await api.saveAssignment(token, payload));
        const id = decodeURIComponent(assignment[1]);
        const result = method === 'PATCH'
          ? await api.saveAssignment(token, payload, { assignmentFactId: id })
          : await api.deactivateAssignment(token, payload, id);
        return apiResponse(result);
      }

      const target = /^\/targets\/([^/]+)$/.exec(route);
      if (target) {
        if (method !== 'PUT') return methodNotAllowed('PUT');
        const payload = await readJson(request);
        if (payload == null) return invalidJson();
        return apiResponse(await api.saveTargetOverride(token, decodeURIComponent(target[1]), payload));
      }
      return routeNotFound();
    } catch (_) {
      return { status: 503, jsonBody: { error: { code: 'SERVICE_UNAVAILABLE', message: 'The DOE service is temporarily unavailable.' } } };
    }
  };
}

module.exports = { createDoeFunctions, DOE_PREFIX: PREFIX };
