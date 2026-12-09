'use strict';
const { readByAcademicYear } = require('./http-route');

function createCccScheduleFunctions({ api } = {}) {
  return readByAcademicYear({ api, path: '/api/v1/ccc-schedule', missingApi: 'CCC API required.',
    invalidQuery: 'Invalid CCC schedule filters.', unavailable: 'CCC schedule is temporarily unavailable.' });
}

module.exports = { createCccScheduleFunctions };
