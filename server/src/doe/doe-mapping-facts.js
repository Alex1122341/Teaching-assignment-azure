'use strict';

function invalid(message) {
  return Object.assign(new Error(message), { code: 'MAPPING_INVALID' });
}

function readMappingFacts(row) {
  const stored = row.mappingFactsJson;
  const value = stored == null || stored === '' ? row.mappingFacts : stored;
  if (value == null || value === '') return {};
  let facts;
  try { facts = typeof value === 'string' ? JSON.parse(value) : value; }
  catch (_) { throw invalid('Mapping facts must be a JSON object.'); }
  if (!facts || typeof facts !== 'object' || Array.isArray(facts)) {
    throw invalid('Mapping facts must be a JSON object.');
  }
  if (facts.aliases != null && !Array.isArray(facts.aliases)) {
    throw invalid('Mapping aliases must be a JSON array.');
  }
  return facts;
}

module.exports = { readMappingFacts };
