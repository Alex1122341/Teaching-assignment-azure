'use strict';
const { readByAcademicYear } = require('./http-route');

// The dashboard path supports Developer Support and keeps its own directory scope.
const PATH = '/api/v1/dashboard/leadership-directory';
function createLeadershipDirectoryFunctions({ api } = {}) {
  return readByAcademicYear({ api, path: PATH, missingApi: 'Leadership directory API required.',
    invalidQuery: 'Select a valid academic year.', unavailable: 'The HICC–CC and VISC lists are temporarily unavailable.' });
}

module.exports = { createLeadershipDirectoryFunctions, PATH };
