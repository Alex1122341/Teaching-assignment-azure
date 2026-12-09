'use strict';
const { bearer, invalidJson, methodNotAllowed } = require('./http-route');

const { createRequestTiming } = require('../perf/request-timing');

const SESSION_BATCH_WRITES = new Map([
  ['/api/v1/sessions/batch', 'createSessionBatch'],
  ['/api/v1/sessions/batch-edit', 'updateExistingSessionBatch']
]);

function response(status, body, timing) {
  const value = timing && timing.serverTiming();
  if (!value) return { status, jsonBody: body };
  return {
    status,
    jsonBody: body,
    headers: {
      'Server-Timing': value,
      'Access-Control-Expose-Headers': 'Server-Timing'
    }
  };
}

function createSwaFunctions({ api, createTiming = createRequestTiming }) {
  return async request => {
    let timing = null;
    try {
      const url = new URL(request.url);
      const token = bearer(request);
      const path = url.pathname;
      const batchAction = SESSION_BATCH_WRITES.get(path);
      const session = /^\/api\/v1\/sessions\/([^/]+)(\/assignments)?\/?$/.exec(path);
      const create = path === '/api/v1/sessions' && request.method === 'POST';
      let r;
      if (batchAction || session || create) {
        const method = session && !batchAction ? 'PATCH' : 'POST';
        if (request.method !== method) return methodNotAllowed(method);
        let sessionId;
        if (method === 'PATCH') {
          try { sessionId = decodeURIComponent(session[1]); }
          catch (_) { return response(400, { error: { code: 'INVALID_SESSION_ID', message: 'The session id is invalid.' } }, timing); }
        }
        let payload;
        try { payload = typeof request.json === 'function' ? await request.json() : request.body; }
        catch (_) { return invalidJson(); }
        if (method === 'PATCH') {
          const action = session[2] ? 'replaceSessionAssignments' : 'updateExistingSession';
          r = await api[action](token, sessionId, payload);
        } else {
          r = await api[batchAction || 'createSession'](token, payload);
        }
      } else if (request.method !== 'GET') {
        r = { status: 405, body: { error: { code: 'METHOD_NOT_ALLOWED', message: 'GET required.' } } };
      } else if (url.pathname === '/api/health/sql') {
        r = await api.health();
      } else if (url.pathname === '/api/v1/me') {
        timing = createTiming();
        r = await api.currentUser(token, timing);
      } else if (url.pathname === '/api/v1/sessions') {
        r = await api.sessions(token, { start: url.searchParams.get('start'), end: url.searchParams.get('end') });
      } else {
        r = { status: 404, body: { error: { code: 'NOT_FOUND', message: 'Route not found.' } } };
      }
      const outgoing = response(r.status, r.body, timing);
      if (r.headers) outgoing.headers = { ...(outgoing.headers || {}), ...r.headers };
      return outgoing;
    } catch (_) {
      return response(503, { error: { code: 'SERVICE_UNAVAILABLE', message: 'The service is temporarily unavailable.' } }, timing);
    }
  };
}

module.exports = { createSwaFunctions };
