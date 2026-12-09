'use strict';
const { apiResponse, bearer, getApiResponse, invalidJson, methodNotAllowed } = require('./http-route');

// BETA-R4D-10A — Dashboard HTTP surface.
//
// Kept separate from the existing timetable wrapper so the reviewed timetable
// runtime stays untouched. Both wrappers are mounted by the same Functions app.
//
// Contract:
//   * Existing Dashboard read routes remain GET only. AFC Records and Faculty
//     creation explicitly accept GET + POST; Faculty detail accepts GET + PATCH.
//   * Unauthenticated requests return 401; the API layer decides that, this
//     wrapper only extracts the bearer token.
//   * Unknown paths return 404.

const DASHBOARD_PREFIX = '/api/v1/dashboard/';
const READS = new Map([
  ['summary', ['summary', 'academicYear']],
  ['teaching-summary', ['teachingSummary', 'academicYear']],
  ['roles', ['roles', 'academicYear']],
  ['doe-targets', ['doeTargets', 'academicYear']],
  ['doe-overview', ['doeOverview', 'academicYear']],
  ['afc-records/write-capabilities', ['afcRecordWriteCapabilities']],
  ['faculty-admin/write-capabilities', ['facultyAdminWriteCapabilities']]
]);

function createDashboardFunctions({ api,traineeApi }) {
  return async request => {
    try {
      const url = new URL(request.url);
      const pathname = url.pathname.replace(/\/+$/, '') || '/';

      if (!pathname.startsWith(DASHBOARD_PREFIX.replace(/\/$/, ''))) {
        return { status: 404, jsonBody: { error: { code: 'NOT_FOUND', message: 'Route not found.' } } };
      }
      if(pathname==='/api/v1/dashboard/trainees'||pathname==='/api/v1/dashboard/trainees/export'){
        const headers={'Cache-Control':'private, no-store'};
        if(request.method!=='GET')return{status:405,headers:{...headers,Allow:'GET'},jsonBody:{error:{code:'METHOD_NOT_ALLOWED',message:'GET required.'}}};
        if([...url.searchParams.keys()].some(k=>url.searchParams.getAll(k).length!==1))return{status:400,headers,jsonBody:{error:{code:'INVALID_TRAINEE_FILTER',message:'Duplicate filters are not supported.'}}};
        if(!traineeApi)return{status:503,headers,jsonBody:{error:{code:'TRAINEE_UNAVAILABLE',message:'Trainee records are temporarily unavailable.'}}};
        const exporting=pathname.endsWith('/export'),result=await traineeApi[exporting?'export':'list'](bearer(request),Object.fromEntries(url.searchParams));
        return{status:result.status,headers:{...headers,...result.headers},...(Buffer.isBuffer(result.body)?{body:result.body}:{jsonBody:result.body})};
      }

      const isAfcRecords = pathname === '/api/v1/dashboard/afc-records';
      const isAfcBatch = pathname === '/api/v1/dashboard/afc-records/batch';
      const leaveRead = /^\/api\/v1\/dashboard\/faculty\/([^/]+)\/special-leave\/(source|evaluation)$/.exec(pathname);
      const leaveApply = /^\/api\/v1\/dashboard\/afc-records\/([^/]+)\/special-leave$/.exec(pathname);
      if (leaveRead || leaveApply) {
        const headers = { 'Cache-Control': 'private, no-store' };
        const method = leaveRead ? 'GET' : 'POST';
        if (request.method !== method) return { status:405, headers:{...headers,Allow:method}, jsonBody:{error:{code:'METHOD_NOT_ALLOWED',message:method+' required.'}} };
        let id, payload;
        try {
          id = decodeURIComponent((leaveRead || leaveApply)[1]);
          if (leaveApply) payload = typeof request.json === 'function' ? await request.json() : request.body;
        } catch { return { status:400, headers, jsonBody:{error:{code:'INVALID_JSON',message:'Invalid record or request.'}} }; }
        const token = bearer(request);
        const response = leaveApply ? await api.applyAfcSpecialLeave(token, id, payload)
          : leaveRead[2] === 'source' ? await api.afcSpecialLeaveSource(token, id, url.searchParams.get('academicYear'))
            : await api.afcSpecialLeaveOnDate(token, id, url.searchParams.get('date'));
        return { status:response.status, headers, jsonBody:response.body };
      }
      const batchDocument = /^\/api\/v1\/dashboard\/afc-records\/([^/]+)\/document$/.exec(pathname);
      if (batchDocument) {
        const headers = { 'Cache-Control': 'private, no-store' };
        if (request.method !== 'POST') {
          return { status: 405, headers: { ...headers, Allow: 'POST' }, jsonBody: { error: { code: 'METHOD_NOT_ALLOWED', message: 'POST required.' } } };
        }
        let id, payload;
        try {
          id = decodeURIComponent(batchDocument[1]);
          payload = typeof request.json === 'function' ? await request.json() : request.body;
        } catch {
          return { status: 400, headers, jsonBody: { error: { code: 'INVALID_JSON', message: 'Invalid record or request.' } } };
        }
        const response = await api.linkAfcBatchPdf(bearer(request), id, payload);
        return { status: response.status, headers, jsonBody: response.body };
      }

      const afcChange = /^\/api\/v1\/dashboard\/afc-records\/([^/]+)\/(cancel|dates)$/.exec(pathname);
      if (afcChange) {
        if (request.method !== 'POST') return methodNotAllowed('POST');
        let id, payload;
        try {
          id = decodeURIComponent(afcChange[1]);
          payload = typeof request.json === 'function' ? await request.json() : request.body;
        } catch (_) {
          return invalidJson('Request JSON or record identifier is invalid.');
        }
        const action = afcChange[2] === 'cancel' ? 'cancelAfcRecord' : 'updateAfcRecordDates';
        return apiResponse(await api[action](bearer(request), id, payload));
      }
      const facultyUpdate = /^\/api\/v1\/dashboard\/faculty\/([^/]+)$/.exec(pathname);
      const facultyAction = /^\/api\/v1\/dashboard\/faculty\/([^/]+)\/(restore|deactivate)$/.exec(pathname);
      const rolePeriods = /^\/api\/v1\/dashboard\/roles\/([^/]+)\/periods$/.exec(pathname);
      if (rolePeriods) {
        if (request.method !== 'PUT') return {status:405,headers:{Allow:'PUT'},jsonBody:{error:{code:'METHOD_NOT_ALLOWED',message:'PUT required.'}}};
        let payload; try {payload=await request.json();} catch {return {status:400,jsonBody:{error:{code:'INVALID_JSON',message:'Invalid JSON.'}}};}
        const response=await api.updateRolePeriods(bearer(request),rolePeriods[1],payload);return {status:response.status,jsonBody:response.body};
      }
      const isFacultyCreate = pathname === '/api/v1/dashboard/faculty' && request.method === 'POST';
      const isFacultyWrite = isFacultyCreate || (!!facultyAction && request.method === 'POST') || (!!facultyUpdate && request.method === 'PATCH');
      if ((facultyAction && request.method !== 'POST') || (facultyUpdate && !['GET', 'PATCH'].includes(request.method))) {
        const allow = facultyAction ? 'POST' : 'GET, PATCH';
        return { status: 405, headers: { Allow: allow }, jsonBody: { error: { code: 'METHOD_NOT_ALLOWED', message: `${allow} required.` } } };
      }
      if (isAfcBatch && request.method !== 'POST') {
        return {
          status: 405,
          headers: { Allow: 'POST' },
          jsonBody: { error: { code: 'METHOD_NOT_ALLOWED', message: 'POST required.' } }
        };
      }
      if (request.method !== 'GET' && !(isAfcRecords && request.method === 'POST') && !(isAfcBatch && request.method === 'POST') && !isFacultyWrite) {
        return {
          status: 405,
          headers: { Allow: isAfcBatch ? 'POST' : isAfcRecords ? 'GET, POST' : facultyAction ? 'POST' : facultyUpdate ? 'GET, PATCH' : pathname === '/api/v1/dashboard/faculty' ? 'GET, POST' : 'GET' },
          jsonBody: { error: { code: 'METHOD_NOT_ALLOWED', message: isAfcBatch ? 'POST required.' : isAfcRecords ? 'GET or POST required.' : facultyAction ? 'POST required.' : facultyUpdate ? 'GET or PATCH required.' : pathname === '/api/v1/dashboard/faculty' ? 'GET or POST required.' : 'GET required.' } }
        };
      }

      const token = bearer(request);
      const academicYear = url.searchParams.get('academicYear');

      const read = READS.get(pathname.slice(DASHBOARD_PREFIX.length));
      if (pathname.startsWith(DASHBOARD_PREFIX) && read) return await getApiResponse(request, api, token, url.searchParams, read);

      if (isFacultyWrite) {
        let payload;
        try { payload = typeof request.json === 'function' ? await request.json() : request.body; }
        catch (_) { return invalidJson(); }
        if (isFacultyCreate) return apiResponse(await api.createFaculty(token, payload));
        let facultyId;
        try { facultyId = decodeURIComponent((facultyAction || facultyUpdate)[1]); }
        catch (_) { return { status: 400, jsonBody: { error: { code: 'INVALID_FACULTY_ID', message: 'Faculty id is not a valid identifier.' } } }; }
        const response = facultyAction
          ? await api[facultyAction[2] === 'restore' ? 'restoreFaculty' : 'deactivateFaculty'](token, facultyId, payload)
          : await api.updateFaculty(token, facultyId, payload);
        return apiResponse(response);
      }

      if (isAfcRecords && request.method === 'GET') {
        const active = url.searchParams.get('active');
        return apiResponse(await api.afcRecords(token, {
          search: url.searchParams.get('search'),
          reason: url.searchParams.get('reason'),
          active: active === 'true' ? true : active === 'false' ? false : undefined,
          limit: url.searchParams.get('limit') === null ? undefined : Number(url.searchParams.get('limit'))
        }));
      }
      if (isAfcBatch || isAfcRecords) {
        let payload;
        try { payload = typeof request.json === 'function' ? await request.json() : request.body; }
        catch (_) { return invalidJson(); }
        const action = isAfcBatch ? 'createAfcManualBatch' : 'createAfcRecord';
        return apiResponse(await api[action](token, payload));
      }

      if (pathname === '/api/v1/dashboard/faculty') {
        const limit = url.searchParams.get('limit');
        const response = await api.faculty(token, {
          academicYear,
          search: url.searchParams.get('search'),
          limit: limit === null ? undefined : Number(limit),
          status: url.searchParams.get('status') || 'active'
        });
        return apiResponse(response);
      }

      if (facultyUpdate) {
        let facultyId;
        try {
          facultyId = decodeURIComponent(facultyUpdate[1]);
        } catch (_) {
          return { status: 400, jsonBody: { error: { code: 'INVALID_FACULTY_ID', message: 'Faculty id is not a valid identifier.' } } };
        }
        const response = await api.facultyById(token, facultyId, { academicYear });
        return apiResponse(response);
      }

      return { status: 404, jsonBody: { error: { code: 'NOT_FOUND', message: 'Route not found.' } } };
    } catch (_) {
      return {
        status: 503,
        jsonBody: { error: { code: 'SERVICE_UNAVAILABLE', message: 'The service is temporarily unavailable.' } }
      };
    }
  };
}

module.exports = { createDashboardFunctions, DASHBOARD_PREFIX };
