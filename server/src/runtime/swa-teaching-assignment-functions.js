'use strict';
const { apiResponse, bearer, getApiResponse, invalidJson, methodNotAllowed, readJson } = require('./http-route');

const PREFIX = '/api/v1/teaching-assignments';
const READS = new Map([
  ['/write-capabilities', ['writeCapabilities']],
  ['/work-queue', ['workQueue', 'academicYear']],
  ['/contribution-targets', ['contributionTargets', 'academicYear']],
  ['/published', ['published', 'academicYear']],
  ['/publications/history', ['publicationHistory', 'academicYear']]
]);

function createTeachingAssignmentFunctions({ api }) {
  return async request => {
    try {
      const url = new URL(request.url);
      const pathname = url.pathname.replace(/\/+$/, '') || '/';
      const token = bearer(request);
      const route = pathname.startsWith(PREFIX + '/') ? pathname.slice(PREFIX.length) : '';
      const read = READS.get(route);
      if (read) return await getApiResponse(request, api, token, url.searchParams, read);

      if (route === '/publications') {
        if (request.method !== 'POST') return methodNotAllowed('POST');
        const payload = await readJson(request);
        if (payload === null) return invalidJson();
        return apiResponse(await api.publish(token, payload));
      }

      const match = /^\/packages\/([^/]+)(?:\/(draft|contributions|submit|reviews|final-submit|finalization|history))?$/.exec(route);
      if (!match) return { status: 404, jsonBody: { error: { code: 'NOT_FOUND', message: 'Route not found.' } } };
      let packageId;
      try {
        packageId = decodeURIComponent(match[1]);
      } catch (_) {
        return { status: 400, jsonBody: { error: { code: 'INVALID_PACKAGE_ID', message: 'The package identifier is invalid.' } } };
      }

      const action = match[2];
      if (!action || action === 'history') {
        if (request.method !== 'GET') return methodNotAllowed('GET');
        const result = action ? await api.history(token, packageId) : await api.getPackage(token, packageId);
        return apiResponse(result);
      }
      if (request.method !== 'POST') return methodNotAllowed('POST');
      const payload = await readJson(request);
      if (payload === null) return invalidJson();
      if (action === 'draft') return apiResponse(await api.saveDraft(token, { ...payload, packageId }));
      if (action === 'contributions') return apiResponse(await api.addContribution(token, packageId, payload));
      if (action === 'submit') return apiResponse(await api.submit(token, packageId, payload));
      if (action === 'reviews') return apiResponse(await api.review(token, packageId, payload));
      if (action === 'final-submit') return apiResponse(await api.finalSubmit(token, packageId, payload));
      return apiResponse(await api.saveFinalization(token, packageId, payload));
    } catch (_) {
      return { status: 503, jsonBody: { error: { code: 'SERVICE_UNAVAILABLE', message: 'The workflow service is temporarily unavailable.' } } };
    }
  };
}

module.exports = { createTeachingAssignmentFunctions };
