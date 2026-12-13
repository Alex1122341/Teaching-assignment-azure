'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { sourcePathAtCommit } = require('../build/frontend-paths');
const api = require('../beta-api-freeze');
const { trustAnchorForRelease, verifyHostingHealth } = require('./verify-hosting-health');

const repo = 'Alex1122341/Teaching-assignment-azure';
const site = 'tester-teaching';
const siteUrl = 'https://tester-teaching.web.app';
const environment = 'paws-beta-origin-recovery-live';
const policyPath = 'tools/recovery/approved-firebase-origin-recovery.json';
// Public provenance only. Rotation authority is a separate, short-lived receipt.
const liveOriginDigest = 'd0c0daada05e38d91986b3a174166c4939292814d19f548fa1159d5f7737b12a';
const approvedPair = {
  source: {
    commit: '5557029236ea7e368fa05f039cfa0d310de23329', runId: '49015459008',
    artifactId: '16634431416', artifactSha256: '63550d7842613aaac1dfb3a2f2ab59b55ffbe4240953995c3f577ca30fc16b12',
    buildReceiptId: '16634436390', buildReceiptSha256: '71e829c6e1364c5a2cc4bb0336269867a5fe918df6585732ddb375324db631bf',
    hostingConfigSha256: '39f3f867919aec3cbd8a09b2ca24971dc47e8838697a653927cc3c65f3a46a8b',
    hostingVersion: '3aceeb0b0f4550cf', hostingRelease: '1797103468034000'
  },
  runtime: {
    release: '77cb6964fc996c094172561ecd581629a8bfd45f',
    gate: '567ada182ce0c1147b8a931d9dff8423701385758d0614ce668b3402f0a2dd45'
  }
};
const originFile = 'paws-api-origin.js';
const configFile = 'firebase.hosting-only.json';
const sha1 = /^[a-f0-9]{40}$/;
const sha256 = /^[a-f0-9]{64}$/;
const id = /^[1-9][0-9]{0,19}$/;
const siteVersion = /^[a-f0-9]{16}$/;
const flatFile = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;
const tunnelUrl = /^https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.trycloudflare\.com$/;

const digest = data => createHash('sha256').update(data).digest('hex');
const expected = (a, b, label) => assert.ok(a === b, label);
function check(value, expression, label) {
  assert.ok(typeof value === 'string' && expression.test(value), label);
}

function strictOrigin(value) {
  check(value, tunnelUrl, 'invalid Quick Tunnel origin');
  expected(new URL(value).origin, value, 'origin must be canonical HTTPS');
}

function validatePolicy(policy, clock = new Date()) {
  const { source, runtime, tunnel } = policy;
  assert.ok(Number.isSafeInteger(policy.policyPr) && policy.policyPr > 0, 'reviewed receipt PR required');
  check(source.commit, sha1, 'invalid historical commit');
  for (const number of [source.runId, source.artifactId, source.buildReceiptId, source.hostingRelease]) {
    check(number, id, 'invalid release or build identifier');
  }
  for (const sum of [source.artifactSha256, source.buildReceiptSha256, source.hostingConfigSha256,
    runtime.gate, tunnel.hostReceiptSha256]) check(sum, sha256, 'required SHA-256 missing');
  check(source.hostingVersion, siteVersion, 'invalid native Hosting version');
  check(runtime.release, sha1, 'invalid pinned API release');
  strictOrigin(source.origin);
  strictOrigin(source.liveOrigin);
  strictOrigin(tunnel.origin);
  assert.ok(source.liveOrigin !== tunnel.origin, 'origin rotation still points to the old live origin');
  expected(tunnel.loopback, 'http://127.0.0.1:18787', 'unapproved loopback');
  const observed = Date.parse(tunnel.observedAt);
  const until = Date.parse(policy.expiresAt);
  assert.ok(observed <= clock.getTime() && clock.getTime() < until &&
    until - observed <= 4 * 60 * 60 * 1000, 'receipt is future-dated, expired, or outside the maintenance window');
}

function attestBuild(policy, run, receipt, build) {
  const s = policy.source;
  expected(String(run.id), s.runId, 'wrong source run');
  expected(run.repository?.full_name, repo, 'wrong build repository');
  expected(run.path, '.github/workflows/azure-beta-build.yml', 'wrong build workflow');
  expected(run.head_branch, 'main', 'source is not main');
  expected(run.head_sha, s.commit, 'wrong source SHA');
  expected(run.event, 'push', 'source CI is not a main push');
  expected(run.status, 'completed', 'source CI is incomplete');
  expected(run.conclusion, 'success', 'source CI is unsuccessful');
  expected(String(receipt.id), s.buildReceiptId, 'wrong retained receipt ID');
  expected(receipt.expired, false, 'retained receipt expired');
  expected(receipt.name, 'beta-build-receipt-' + s.commit, 'wrong retained receipt name');
  expected(receipt.digest, 'sha256:' + s.buildReceiptSha256, 'tampered retained receipt');
  expected(String(receipt.workflow_run?.id), s.runId, 'receipt belongs to another run');
  expected(receipt.workflow_run?.head_sha, s.commit, 'receipt belongs to another commit');
  if (build === undefined) return;
  expected(build.commit, s.commit, 'retained build commit mismatch');
  expected(String(build.runId), s.runId, 'retained build run mismatch');
  expected(String(build.artifactId), s.artifactId, 'retained original artifact mismatch');
  expected(build.artifactSha256, s.artifactSha256, 'retained original artifact digest mismatch');
}

function deriveFiles(policy, files, checksums) {
  const sums = new Map();
  for (const line of checksums.split(/\r?\n/)) {
    if (!line || !line.includes('  app/')) continue;
    const entry = /^([a-f0-9]{64})  app\/([a-zA-Z0-9][a-zA-Z0-9._-]*)$/.exec(line);
    assert.ok(entry && !entry[2].includes('..') && !sums.has(entry[2]), 'invalid or duplicate static receipt entry');
    sums.set(entry[2], entry[1]);
  }
  expected(sums.size, files.size, 'retained CI static inventory differs');
  for (const [file, data] of files) expected(sums.get(file), digest(data), 'retained static hash differs for ' + file);
  return replaceOrigin(policy, files);
}

function replaceOrigin(policy, files, targetOrigin = policy.tunnel.origin) {
  strictOrigin(targetOrigin);
  const bytes = files.get(originFile);
  assert.ok(Buffer.isBuffer(bytes), 'source origin file missing');
  const text = bytes.toString('utf8');
  assert.ok(bytes.equals(Buffer.from(text)), 'source origin file is not valid UTF-8');
  const literal = "apiOrigin: '" + policy.source.origin + "'";
  expected(text.split(literal).length, 2, 'source must contain exactly the approved old origin field');
  const output = new Map(files);
  output.set(originFile, Buffer.from(text.replace(literal, "apiOrigin: '" + targetOrigin + "'")));
  return output;
}

// Reconstruct the exact independently reviewed prior Live origin overlay.
function expectedLiveFiles(policy, files) {
  return replaceOrigin(policy, files, policy.source.liveOrigin);
}

function checkApprovals(records, dispatchers) {
  assert.ok(dispatchers.length && dispatchers.every(Boolean), 'cannot identify the release operators');
  const people = new Set(dispatchers.map(name => name.toLowerCase()));
  const relevant = records.filter(record => record.environments?.some(entry => entry.name === environment));
  assert.ok(!relevant.some(record => record.state === 'rejected') && relevant.some(record =>
    record.state === 'approved' && record.user?.login && !people.has(record.user.login.toLowerCase())),
  'this run has no independent recovery-environment approval');
}

function nativeRelease(data, message) {
  expected(data.status, 'success', 'Firebase Hosting readback failed');
  const prefix = 'projects/' + site + '/sites/' + site + '/';
  const channels = data.result.channels.filter(entry => entry.name === prefix + 'channels/live');
  expected(channels.length, 1, 'Firebase live channel missing or ambiguous');
  const [channel] = channels;
  expected(channel.url, siteUrl, 'wrong Firebase site');
  if (message !== undefined) expected(channel.release.message, message, 'native release message belongs to another publication');
  const release = channel.release.name;
  const version = channel.release.version.name;
  const releaseIds = [prefix + 'channels/live/releases/', prefix + 'releases/'];
  const matching = releaseIds.find(p => release.startsWith(p));
  assert.ok(matching && version.startsWith(prefix + 'versions/'), 'unexpected native resource name');
  const result = { release: release.slice(matching.length), version: version.slice((prefix + 'versions/').length) };
  check(result.release, id, 'invalid native release');
  check(result.version, siteVersion, 'invalid native version');
  return result;
}

function assertPriorNativeRelease(data, source) {
  const live = nativeRelease(data);
  expected(live.release, source.hostingRelease, 'Firebase live release changed since independent approval');
  expected(live.version, source.hostingVersion, 'Firebase live version changed since independent approval');
}

async function checkRecoveryOrigin(policy, anchor, fetcher = fetch) {
  const origin = policy.tunnel.origin;
  strictOrigin(origin);
  function request(route, method = 'GET', headers = {}) {
    return fetcher(origin + route, { method, headers, redirect: 'error', signal: AbortSignal.timeout(15000) });
  }
  const untrusted = 'https://paws-origin-denial.invalid';
  function preflight(source) {
    return request('/api/health/runtime', 'OPTIONS', { Origin: source,
      'Access-Control-Request-Method': 'GET', 'Access-Control-Request-Headers': 'authorization,content-type' });
  }
  const [runtime, sql, anonymous, cors, denied] = await Promise.all([
    request('/api/health/runtime'), request('/api/health/sql'), request('/api/v1/me'),
    preflight(siteUrl), preflight(untrusted)
  ]);
  expected(runtime.status, 200, 'runtime health failed');
  expected(sql.status, 200, 'SQL health failed');
  const sqlBody = await sql.json();
  expected(sqlBody.status, 'ok', 'invalid SQL health');
  expected(sqlBody.service, 'paws-beta-sql-runtime', 'wrong SQL runtime');
  expected(verifyHostingHealth(await runtime.json(), policy.runtime.release, anchor), policy.runtime.gate,
    'runtime gates do not match the reviewed live fingerprint');
  expected(anonymous.status, 401, 'anonymous endpoint did not deny access');
  expected(cors.status, 204, 'approved CORS preflight failed');
  expected(cors.headers.get('access-control-allow-origin'), siteUrl, 'CORS origin is not exact');
  const allows = (field, name) => (cors.headers.get('access-control-allow-' + field) || '')
    .toLowerCase().split(',').map(x => x.trim()).includes(name);
  assert.ok(allows('methods', 'get') && allows('methods', 'options') &&
    allows('headers', 'authorization') && allows('headers', 'content-type'), 'unexpected CORS methods or headers');
  const deniedOrigin = denied.headers.get('access-control-allow-origin');
  assert.ok(deniedOrigin === null || deniedOrigin === siteUrl, 'unapproved origin was granted access');
}

const git = (...args) => execFileSync('git', args, { maxBuffer: 32 * 1024 * 1024 });
const apiGet = endpoint => JSON.parse(execFileSync('gh', ['api', '--method', 'GET', 'repos/' + repo + endpoint],
  { encoding: 'utf8' }));

function verifyPair(policy) {
  for (const [section, fields] of Object.entries(approvedPair)) {
    for (const [key, value] of Object.entries(fields)) {
      expected(policy[section][key], value, 'wrong pinned ' + section + '.' + key);
    }
  }
}

async function readLiveOrigin(hash, fetcher = fetch) {
  const response = await fetcher(siteUrl + '/' + originFile + '?verify=' + Date.now(),
    { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(15000) });
  expected(response.status, 200, 'could not read origin');
  const bytes = Buffer.from(await response.arrayBuffer());
  expected(digest(bytes), hash, 'live origin digest changed');
  const origin = bytes.toString().match(/apiOrigin: '([^']+)'/)?.[1];
  strictOrigin(origin);
  return origin;
}

function assertCheckout() {
  expected(process.env.GITHUB_REPOSITORY, repo, 'wrong recovery repository');
  expected(process.env.GITHUB_REF, 'refs/heads/main', 'recovery runs only from main');
  expected(git('rev-parse', 'HEAD').toString().trim(), process.env.GITHUB_SHA, 'workflow checkout differs from the triggering SHA');
}

function openPolicy() {
  assertCheckout();
  assert.ok(git('ls-tree', '--name-only', 'HEAD', '--', policyPath).length, 'fresh recovery receipt required');
  const raw = git('show', 'HEAD:' + policyPath);
  const policy = JSON.parse(raw);
  validatePolicy(policy);
  verifyPair(policy);
  return { policy, policySha: digest(raw) };
}

function attestPolicyReview(policy) {
  const endpoint = '/pulls/' + policy.policyPr;
  const pr = apiGet(endpoint);
  expected(pr.merged, true, 'origin receipt PR was not merged');
  expected(pr.base?.ref, 'main', 'origin receipt PR targeted another branch');
  expected(pr.base?.repo?.full_name, repo, 'receipt belongs to another repository');
  check(pr.merge_commit_sha, sha1, 'receipt merge commit invalid');
  git('merge-base', '--is-ancestor', pr.merge_commit_sha, 'HEAD');
  const version = git('rev-parse', 'HEAD:' + policyPath).toString().trim();
  expected(git('rev-parse', pr.merge_commit_sha + ':' + policyPath).toString().trim(), version, 'receipt changed after approval');
  const files = apiGet(endpoint + '/files?per_page=100');
  assert.ok(files.length < 100 && files.some(file => file.filename === policyPath && file.sha === version),
    'independent review did not cover this exact receipt');
  const reviews = apiGet(endpoint + '/reviews?per_page=100');
  assert.ok(reviews.length < 100, 'too many reviews to evaluate completely');
  const decisions = new Map();
  for (const review of reviews) {
    if (review.user?.login && ['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED'].includes(review.state)) {
      decisions.set(review.user.login, review);
    }
  }
  assert.ok([...decisions.values()].some(review => review.state === 'APPROVED' &&
    review.commit_id === pr.head?.sha && review.user.login !== pr.user?.login &&
    ['OWNER', 'MEMBER', 'COLLABORATOR'].includes(review.author_association)), 'independent exact receipt approval is missing');
}

function sourceMaterial(policy) {
  const source = policy.source.commit;
  const runtime = policy.runtime.release;
  git('merge-base', '--is-ancestor', source, 'HEAD');
  git('merge-base', '--is-ancestor', runtime, source);
  const protectedPaths = commit => api.baselineRuntimeFiles({ root: process.cwd(), baselineCommit: commit }).sort();
  const runtimeFiles = protectedPaths(runtime);
  assert.deepEqual(protectedPaths(source), runtimeFiles, 'protected API inventory differs');
  git('diff', '--quiet', runtime, source, '--',
    ...new Set([...runtimeFiles, ...api.NATIVE_BUILD_FILES, ...api.BUILD_DEFINITION_FILES, ...api.REPOSITORY_INPUT_FILES]));
  const manifest = JSON.parse(git('show', source + ':tools/static-assets.json'));
  assert.ok(Array.isArray(manifest) && manifest.length > 0 && new Set(manifest).size === manifest.length,
    'source manifest invalid');
  const files = new Map(manifest.map(file => {
    check(file, flatFile, 'invalid static filename');
    assert.ok(!file.includes('..'), 'unsafe static filename');
    return [file, git('show', source + ':' + sourcePathAtCommit(process.cwd(), source, file))];
  }));
  const config = git('show', source + ':' + configFile);
  expected(digest(config), policy.source.hostingConfigSha256, 'Hosting envelope differs from reviewed source');
  const hosting = JSON.parse(config).hosting;
  expected(hosting.public, '.firebase-production/app', 'unexpected Hosting envelope path');
  assert.ok(!hosting.target && (hosting.site === undefined || hosting.site === site), 'Hosting envelope targets another site');
  return { files, config };
}

function verifyControlBuild(runId) {
  check(runId, id, 'exact-main control build run required');
  const run = apiGet('/actions/runs/' + runId);
  expected(String(run.id), runId, 'wrong control build');
  expected(run.repository?.full_name, repo, 'wrong control build repository');
  expected(run.path, '.github/workflows/azure-beta-build.yml', 'wrong control workflow');
  expected(run.event, 'push', 'control CI must be a main push');
  expected(run.head_branch, 'main', 'control CI is not from main');
  expected(run.head_sha, process.env.GITHUB_SHA, 'control CI is not for this exact main SHA');
  expected(run.status, 'completed', 'control CI did not finish');
  expected(run.conclusion, 'success', 'control CI did not pass');
}

function historicalProof(policy) {
  const s = policy.source;
  return [apiGet('/actions/runs/' + s.runId), apiGet('/actions/artifacts/' + s.buildReceiptId)];
}

function assertDeploymentProtection(data, branch) {
  expected(data.name, environment, 'recovery environment missing');
  expected(branch.name, 'main', 'wrong deployment branch protection result');
  expected(branch.protected, true, 'main must have effective GitHub branch protection');
  assert.ok(data.deployment_branch_policy?.protected_branches === true, 'recovery environment must restrict protected branches');
  assert.ok(data.protection_rules?.some(rule => rule.type === 'required_reviewers' &&
    rule.prevent_self_review === true && rule.reviewers?.length), 'independent environment approval and self-review protection required');
}

function verifyEnvironment() {
  assertDeploymentProtection(apiGet('/environments/' + environment), apiGet('/branches/main'));
}

function packageRecord(context, material, files) {
  const { policy, policySha } = context;
  return {
    policySha, originalCommit: policy.source.commit, originalArtifactSha256: policy.source.artifactSha256,
    originalBuildReceiptId: policy.source.buildReceiptId, apiRelease: policy.runtime.release,
    gate: policy.runtime.gate, origin: policy.tunnel.origin, priorLiveOrigin: policy.source.liveOrigin,
    priorHostingVersion: policy.source.hostingVersion, priorHostingRelease: policy.source.hostingRelease,
    hostingConfigSha256: digest(material.config),
    appSha256: Object.fromEntries([...files].map(([name, bytes]) => [name, digest(bytes)]))
  };
}

function verifyBundle(directory, context, material) {
  const app = path.join(directory, '.firebase-production', 'app');
  assert.ok(fs.lstatSync(app).isDirectory(), 'staged app is not a directory');
  const files = replaceOrigin(context.policy, material.files);
  const entries = fs.readdirSync(app, { withFileTypes: true });
  expected(entries.length, files.size, 'mixed staged static inventory');
  for (const entry of entries) {
    assert.ok(entry.isFile() && files.get(entry.name)?.equals(fs.readFileSync(path.join(app, entry.name))),
      'unexpected staged file ' + entry.name);
  }
  const config = path.join(directory, configFile);
  assert.ok(fs.lstatSync(config).isFile() && material.config.equals(fs.readFileSync(config)), 'staged Hosting config changed');
  const record = packageRecord(context, material, files);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(directory, 'recovery.json'))), record, 'staged receipt mismatch');
  return { files, record };
}

async function checkPublicFiles(files, fetcher = fetch) {
  const entries = [...files];
  const run = Date.now();
  for (let index = 0; index < entries.length; index += 8) {
    await Promise.all(entries.slice(index, index + 8).map(async ([name, bytes]) => {
      const response = await fetcher(siteUrl + '/' + encodeURIComponent(name) + '?originRecovery=' + run,
        { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(15000) });
      expected(response.status, 200, 'could not read live static asset ' + name);
      assert.ok(bytes.equals(Buffer.from(await response.arrayBuffer())), 'live static asset mismatch: ' + name);
    }));
  }
}

async function main([command, first, second]) {
  if (command === 'verify-live') {
    assertCheckout();
    expected(process.env.REQUEST_PUBLISH, 'false', 'inspection cannot publish');
    verifyControlBuild(process.env.CONTROL_CI_RUN_ID);
    attestBuild(approvedPair, ...historicalProof(approvedPair));
    const material = sourceMaterial(approvedPair);
    const liveOrigin = await readLiveOrigin(liveOriginDigest);
    const origin = material.files.get(originFile).toString().match(/apiOrigin: '([^']+)'/)?.[1];
    strictOrigin(origin);
    const policy = { ...approvedPair, source: { ...approvedPair.source, origin, liveOrigin }, tunnel: { origin: liveOrigin } };
    await checkPublicFiles(expectedLiveFiles(policy, material.files));
    await checkRecoveryOrigin(policy, trustAnchorForRelease(policy.runtime.release));
    console.log('Verified public Hosting assets and runtime:', material.files.size, policy.runtime.release);
    return;
  }
  const context = openPolicy();
  const { policy } = context;
  if (command === 'approval') {
    expected(process.env.GITHUB_RUN_ATTEMPT, '1', 'recovery publication requires a fresh approved run');
    verifyEnvironment();
    check(first, id, 'invalid current recovery run');
    expected(first, process.env.GITHUB_RUN_ID, 'approval is for another run');
    checkApprovals(apiGet('/actions/runs/' + first + '/approvals'),
      [process.env.GITHUB_ACTOR, process.env.RECOVERY_TRIGGERING_ACTOR]);
    return;
  }
  if (command === 'inspect') {
    verifyControlBuild(process.env.CONTROL_CI_RUN_ID);
    attestPolicyReview(policy);
    attestBuild(policy, ...historicalProof(policy));
    sourceMaterial(policy);
    if (process.env.REQUEST_PUBLISH === 'true') {
      expected(process.env.GITHUB_RUN_ATTEMPT, '1', 'dispatch a fresh independently approved recovery run');
      verifyEnvironment();
    }
    process.stdout.write(JSON.stringify({ sourceRunId: policy.source.runId, receiptId: policy.source.buildReceiptId }) + '\n');
    return;
  }
  if (command === 'confirm-before-write') {
    assertPriorNativeRelease(JSON.parse(fs.readFileSync(first)), policy.source);
    return;
  }
  const material = sourceMaterial(policy);
  expected(digest(expectedLiveFiles(policy, material.files).get(originFile)), liveOriginDigest, 'wrong prior origin overlay');
  const anchor = trustAnchorForRelease(policy.runtime.release);
  if (command === 'assemble') {
    const build = JSON.parse(fs.readFileSync(path.join(first, 'build.json')));
    attestBuild(policy, ...historicalProof(policy), build);
    const files = deriveFiles(policy, material.files, fs.readFileSync(path.join(first, 'files.sha256'), 'utf8'));
    await checkRecoveryOrigin(policy, anchor);
    await checkPublicFiles(expectedLiveFiles(policy, material.files));
    fs.mkdirSync(second);
    const app = path.join(second, '.firebase-production', 'app');
    fs.mkdirSync(app, { recursive: true });
    for (const [file, bytes] of files) fs.writeFileSync(path.join(app, file), bytes, { flag: 'wx' });
    fs.writeFileSync(path.join(second, configFile), material.config, { flag: 'wx' });
    fs.writeFileSync(path.join(second, 'recovery.json'),
      JSON.stringify(packageRecord(context, material, files), null, 2) + '\n', { flag: 'wx' });
    verifyBundle(second, context, material);
    return;
  }
  assert.ok(command === 'before' || command === 'after', 'unsupported recovery command');
  const staged = verifyBundle(first, context, material);
  const data = JSON.parse(fs.readFileSync(second));
  if (command === 'before') {
    assertPriorNativeRelease(data, policy.source);
    await checkPublicFiles(expectedLiveFiles(policy, material.files));
    await checkRecoveryOrigin(policy, anchor);
    return;
  }
  const message = 'PAWS origin recovery run ' + process.env.GITHUB_RUN_ID + '/' + process.env.GITHUB_RUN_ATTEMPT;
  const live = nativeRelease(data, message);
  assert.ok(live.version !== policy.source.hostingVersion && live.release !== policy.source.hostingRelease,
    'Firebase has not switched to a new recovery release');
  await checkPublicFiles(staged.files);
  await checkRecoveryOrigin(policy, anchor);
  process.stdout.write(JSON.stringify({ ...staged.record, ...live, site, channel: 'live',
    rollbackOrigin: policy.tunnel.origin, rollbackApiRelease: policy.runtime.release,
    deploymentRun: process.env.GITHUB_RUN_ID, deploymentRunAttempt: process.env.GITHUB_RUN_ATTEMPT }) + '\n');
}

if (require.main === module) main(process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});

module.exports = { approvedPair, verifyPair, sourceMaterial, readLiveOrigin, validatePolicy, deriveFiles, attestBuild, checkApprovals, nativeRelease, checkRecoveryOrigin,
  digest, verifyBundle, packageRecord, assertDeploymentProtection, assertPriorNativeRelease, expectedLiveFiles, checkPublicFiles };
