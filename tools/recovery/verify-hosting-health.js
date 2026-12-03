'use strict';
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const hash = value => createHash('sha256').update(value).digest('hex');
const exactSha = /^[a-f0-9]{40}$/;
function trustAnchorForRelease(releaseSha) {
  if (!exactSha.test(releaseSha)) throw Error('Invalid release SHA');
  const source = execFileSync('git', ['show', releaseSha + ':tools/beta-freeze.js'], {encoding:'utf8'});
  const anchor = /^const BASELINE_COMMIT\s*=\s*['"]([a-f0-9]{40})['"];$/m.exec(source);
  if (!anchor) throw Error('The tested release has no recognized immutable trust anchor');
  return anchor[1];
}
function verifyHostingHealth(health, expectedSha, expectedAnchor) {
  if (!exactSha.test(expectedSha) || !exactSha.test(expectedAnchor) || health.status !== 'ok' ||
      health.service !== 'paws-university-api' || health.authority !== 'vetmed-ops-sql') {
    throw Error('Invalid runtime identity');
  }
  const fingerprint = /^[a-f0-9]{64}$/;
  if ('gateFingerprint' in health) {
    if (health.releaseFingerprint !== hash(expectedSha) || health.anchorFingerprint !== hash(expectedAnchor) ||
        !fingerprint.test(health.gateFingerprint)) throw Error('Unexpected runtime fingerprints');
    return health.gateFingerprint;
  }
  const gates = health.writeGates;
  if (health.releaseSha !== expectedSha || health.runtimeTrustAnchor !== expectedAnchor ||
      !gates || typeof gates !== 'object' || Array.isArray(gates) || !Object.keys(gates).length ||
      !Object.values(gates).every(value => typeof value === 'boolean')) throw Error('Unexpected runtime identity or gates');
  const ordered = Object.fromEntries(Object.keys(gates).sort().map(key => [key,gates[key]]));
  return hash(JSON.stringify(ordered) + '\n');
}
if (require.main === module) {
  const [file, sha, anchor] = process.argv.slice(2);
  const result = file === '--anchor' ? trustAnchorForRelease(sha)
    : verifyHostingHealth(JSON.parse(readFileSync(file, 'utf8')), sha, anchor);
  process.stdout.write(result);
}
module.exports = { verifyHostingHealth, trustAnchorForRelease };
