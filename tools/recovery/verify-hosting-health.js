'use strict';
const { readFileSync } = require('node:fs');
const { createHash } = require('node:crypto');
const hash = value => createHash('sha256').update(value).digest('hex');
function verifyHostingHealth(health, expectedSha) {
  if (!/^[a-f0-9]{40}$/.test(expectedSha) || health.status !== 'ok' ||
      health.service !== 'paws-university-api' || health.authority !== 'vetmed-ops-sql') {
    throw Error('Invalid runtime identity');
  }
  const fingerprint = /^[a-f0-9]{64}$/;
  if ('gateFingerprint' in health) {
    if (health.releaseFingerprint !== hash(expectedSha) || !fingerprint.test(health.anchorFingerprint) ||
        !fingerprint.test(health.gateFingerprint)) throw Error('Unexpected runtime fingerprints');
    return health.gateFingerprint;
  }
  const gates = health.writeGates;
  if (health.releaseSha !== expectedSha || !/^[a-f0-9]{40}$/.test(health.runtimeTrustAnchor) ||
      !gates || typeof gates !== 'object' || Array.isArray(gates) || !Object.keys(gates).length ||
      !Object.values(gates).every(value => typeof value === 'boolean')) throw Error('Unexpected runtime identity or gates');
  const ordered = Object.fromEntries(Object.keys(gates).sort().map(key => [key,gates[key]]));
  return hash(JSON.stringify(ordered) + '\n');
}
if (require.main === module) {
  const [file,sha] = process.argv.slice(2);
  process.stdout.write(verifyHostingHealth(JSON.parse(readFileSync(file,'utf8')),sha));
}
module.exports = { verifyHostingHealth };
