'use strict';

const READ_HEADERS = Object.freeze({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });

function bearer(request) {
  const header = request.headers?.get?.('authorization');
  return header && /^Bearer /i.test(header) ? header.slice(7) : '';
}

function readByAcademicYear({ api, path, missingApi, invalidQuery, unavailable }) {
  if (typeof api?.list !== 'function') throw new Error(missingApi);
  const error = (status, code, message, headers = READ_HEADERS) => ({ status, headers, jsonBody: { error: { code, message } } });
  return async request => {
    const url = new URL(request.url);
    if (url.pathname !== path) return error(404, 'NOT_FOUND', 'Route not found.');
    if (request.method !== 'GET') return error(405, 'METHOD_NOT_ALLOWED', 'GET required.', { ...READ_HEADERS, Allow: 'GET' });
    if (url.searchParams.size !== 1 || !url.searchParams.has('academicYear')) return error(400, 'INVALID_QUERY', invalidQuery);
    const token = bearer(request);
    try {
      const result = await api.list(token, { academicYear: url.searchParams.get('academicYear') });
      return { status: result.status, headers: READ_HEADERS, jsonBody: result.body };
    } catch (_) {
      return error(503, 'SERVICE_UNAVAILABLE', unavailable);
    }
  };
}

module.exports = { bearer, readByAcademicYear };
