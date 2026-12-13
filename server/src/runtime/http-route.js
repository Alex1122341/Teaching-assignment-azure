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

function apiResponse(result) {
  return { status: result.status, jsonBody: result.body };
}

function methodNotAllowed(allow, message = `${allow} required.`) {
  return {
    status: 405,
    headers: { Allow: allow },
    jsonBody: { error: { code: 'METHOD_NOT_ALLOWED', message } }
  };
}

function serviceUnavailable() {
  return {
    status: 503,
    jsonBody: { error: { code: 'SERVICE_UNAVAILABLE', message: 'The service is temporarily unavailable.' } }
  };
}

function invalidJson(message = 'Request JSON is invalid.') {
  return { status: 400, jsonBody: { error: { code: 'INVALID_JSON', message } } };
}

async function readJson(request) {
  try {
    return typeof request.json === 'function' ? await request.json() : request.body;
  } catch (_) {
    return null;
  }
}

async function getApiResponse(request, api, token, searchParams, [action, ...keys]) {
  if (request.method !== 'GET') return methodNotAllowed('GET');
  const args = keys.length ? [Object.fromEntries(keys.map(key => [key, searchParams.get(key)]))] : [];
  return apiResponse(await api[action](token, ...args));
}

module.exports = { apiResponse, bearer, getApiResponse, invalidJson, methodNotAllowed, readByAcademicYear, readJson, serviceUnavailable };
