'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {
  validatePolicy, deriveFiles, attestBuild, checkApprovals, nativeRelease, checkRecoveryOrigin, digest, verifyBundle, packageRecord,
  assertDeploymentProtection, assertPriorNativeRelease, expectedLiveFiles, checkPublicFiles
} = require('../tools/recovery/firebase-origin-recovery');

const site = 'https://tester-teaching.web.app';
const oldOrigin = 'https://paws-old-fixture.trycloudflare.com';
const newOrigin = 'https://paws-new-fixture.trycloudflare.com';
const sha = 'b'.repeat(40);
const apiRelease = 'a'.repeat(40);
const anchor = 'c'.repeat(40);
const gate = 'd'.repeat(64);
const fakeTime = new Date('2026-12-10T20:10:00Z');

function fixture() {
  return {
    policyPr: 200, expiresAt: '2026-12-10T21:10:00Z',
    source: { commit: sha, runId: '10', artifactId: '20', artifactSha256: 'e'.repeat(64),
      buildReceiptId: '21', buildReceiptSha256: 'f'.repeat(64), origin: oldOrigin, liveOrigin: oldOrigin,
      hostingVersion: '9c3b830c760e02ab', hostingRelease: '1796409617841000',
      hostingConfigSha256: '7'.repeat(64) },
    runtime: { release: apiRelease, gate },
    tunnel: { origin: newOrigin, loopback: 'http://127.0.0.1:18787',
      hostReceiptSha256: '8'.repeat(64), observedAt: '2026-12-10T20:04:00Z' }
  };
}

function originFile(origin) {
  return Buffer.from("Object.freeze({ apiOrigin: '" + origin + "', releaseLabel: 'existing' });\n");
}

function baseline() {
  return new Map([['index.html', Buffer.from('known good page')], ['paws-api-origin.js', originFile(oldOrigin)]]);
}

function checksumList(files) {
  return [...files].map(([file, buffer]) => digest(buffer) + '  app/' + file).join('\n') + '\n';
}

test('requires an exact, approved HTTPS input for the same production loopback', () => {
  validatePolicy(fixture(), fakeTime);
  for (const value of [undefined, oldOrigin, 'https://not-cloudflare.example.invalid', newOrigin + ':443',
    newOrigin + '/x', newOrigin + '?x=1', newOrigin + '#x', newOrigin + '\n', newOrigin.replace('https://', 'https://token@')]) {
    const policy = fixture();
    policy.tunnel.origin = value;
    assert.throws(() => validatePolicy(policy, fakeTime), /origin/i);
  }
  const policy = fixture();
  policy.tunnel.loopback = 'http://127.0.0.1:8787';
  assert.throws(() => validatePolicy(policy, fakeTime), /loopback/i);
  assert.throws(() => validatePolicy(fixture(), new Date('2026-12-10T21:10:01Z')), /expir/i);
});

test('verifies the whole released Git inventory against immutable CI file receipts before deriving a single field', () => {
  const files = baseline();
  const out = deriveFiles(fixture(), files, checksumList(files));
  assert.ok(out.get('index.html').equals(files.get('index.html')));
  assert.ok(out.get('paws-api-origin.js').equals(originFile(newOrigin)));
  for (const bad of ['', checksumList(files).replace('index.html', 'other.html'),
    checksumList(files) + checksumList(files),
    checksumList(files).replace(digest(files.get('index.html')), '0'.repeat(64)),
    checksumList(files) + '0'.repeat(64) + '  app/../index.html\n']) {
    assert.throws(() => deriveFiles(fixture(), files, bad));
  }
});

test('accepts exactly the reviewed prior live origin overlay, rejects drift, and derives the new origin from immutable CI bytes', async () => {
  const policy = fixture();
  const currentOrigin = 'https://paws-current-fixture.trycloudflare.com';
  policy.source.liveOrigin = currentOrigin;
  validatePolicy(policy, fakeTime);
  const source = baseline();
  const live = expectedLiveFiles(policy, source);
  const patched = deriveFiles(policy, source, checksumList(source));
  assert.deepEqual(live.get('paws-api-origin.js'), originFile(currentOrigin));
  assert.deepEqual(patched.get('paws-api-origin.js'), originFile(newOrigin));
  assert.deepEqual([...patched.keys()].filter(k => !patched.get(k).equals(live.get(k))), ['paws-api-origin.js']);
  const serve = files => async url => new Response(files.get(decodeURIComponent(new URL(url).pathname.slice(1))));
  await checkPublicFiles(live, serve(live));
  await assert.rejects(checkPublicFiles(live, serve(source)), /live static asset mismatch/);
  await assert.rejects(checkPublicFiles(live, serve(new Map([...live, ['index.html', Buffer.from('drift')]]))), /live static asset mismatch/);
  await assert.rejects(checkPublicFiles(live, serve(new Map([...live, ['paws-api-origin.js', Buffer.from(originFile(currentOrigin).toString() + '// drift')]]))), /live static asset mismatch/);
  policy.tunnel.origin = currentOrigin;
  assert.throws(() => validatePolicy(policy, fakeTime), /origin/i);
  delete policy.source.liveOrigin;
  assert.throws(() => validatePolicy(policy, fakeTime), /origin/i);
});

test('binds historical main run, retained receipt artifact, and original CI package digest', () => {
  const policy = fixture();
  function receipts() {
    return {
      run: { id: 10, repository: { full_name: 'Alex1122341/Teaching-assignment-azure' },
        path: '.github/workflows/azure-beta-build.yml', head_branch: 'main', head_sha: sha,
        event: 'push', status: 'completed', conclusion: 'success' },
      receipt: { id: 21, expired: false, name: 'beta-build-receipt-' + sha, digest: 'sha256:' + 'f'.repeat(64),
        workflow_run: { id: 10, head_sha: sha } },
      build: { commit: sha, runId: '10', artifactId: '20', artifactSha256: 'e'.repeat(64) }
    };
  }
  const good = receipts();
  attestBuild(policy, good.run, good.receipt, good.build);
  for (const alter of [
    r => { r.run.event = 'pull_request'; }, r => { r.run.head_branch = 'staging'; },
    r => { r.receipt.expired = true; }, r => { r.receipt.workflow_run.id += 1; },
    r => { r.build.artifactSha256 = '0'.repeat(64); }
  ]) {
    const bad = receipts();
    alter(bad);
    assert.throws(() => attestBuild(policy, bad.run, bad.receipt, bad.build));
  }
});

test('an admin bypass or self-approval cannot release Firebase credentials', () => {
  const environment = { name: 'paws-beta-origin-recovery-live' };
  const approved = { state: 'approved', user: { login: 'reviewer' }, environments: [environment] };
  checkApprovals([approved], ['operator']);
  assert.throws(() => checkApprovals([], ['operator']));
  assert.throws(() => checkApprovals([approved], ['reviewer']));
  assert.throws(() => checkApprovals([{ ...approved, state: 'rejected' }], ['operator']));
  assert.throws(() => checkApprovals([approved, { ...approved, state: 'rejected' }], ['operator']));
  assert.throws(() => checkApprovals([{ ...approved, environments: [{ name: 'other' }] }], ['operator']));
});

test('Firebase native metadata identifies the fixed site and live channel', () => {
  const channel = { name: 'projects/tester-teaching/sites/tester-teaching/channels/live', url: site,
    release: { name: 'projects/tester-teaching/sites/tester-teaching/channels/live/releases/1796409617841000',
      version: { name: 'projects/tester-teaching/sites/tester-teaching/versions/9c3b830c760e02ab' } } };
  const data = { status: 'success', result: { channels: [channel] } };
  assert.deepEqual(nativeRelease(data), { version: '9c3b830c760e02ab', release: '1796409617841000' });
  assert.throws(() => nativeRelease({ ...data, result: { channels: [{ ...channel, name: channel.name + '-preview' }] } }));
  assert.throws(() => nativeRelease({ ...data, result: { channels: [channel, channel] } }));
  assert.throws(() => nativeRelease(data, 'expected run'));
  channel.release.message = 'expected run';
  assert.equal(nativeRelease(data, 'expected run').version, '9c3b830c760e02ab');
});

test('protected-only environment fails closed when main has no protection', () => {
  const environment = {
    name: 'paws-beta-origin-recovery-live',
    deployment_branch_policy: { protected_branches: true },
    protection_rules: [{ type: 'required_reviewers', prevent_self_review: true, reviewers: [{}] }]
  };
  assertDeploymentProtection(environment, { name: 'main', protected: true });
  assert.throws(() => assertDeploymentProtection(environment, { name: 'main', protected: false }), /main must/);
  assert.throws(() => assertDeploymentProtection(environment, { name: 'other', protected: true }), /wrong deployment branch/);
});

test('fresh prior release check rejects changes in either native identifier', () => {
  const { source } = fixture();
  const prefix = 'projects/tester-teaching/sites/tester-teaching/';
  function readback(release, version) {
    const name = prefix + 'channels/live';
    return { status: 'success', result: { channels: [{ name, url: site,
      release: { name: name + '/releases/' + release, version: { name: prefix + 'versions/' + version } } }] } };
  }
  assertPriorNativeRelease(readback(source.hostingRelease, source.hostingVersion), source);
  assert.throws(() => assertPriorNativeRelease(readback('1796409617841009', source.hostingVersion), source), /release changed/);
  assert.throws(() => assertPriorNativeRelease(readback(source.hostingRelease, '0000000000000001'), source), /version changed/);
});

function mockedFetch(changes = {}) {
  return async (url, options) => {
    assert.equal(options.redirect, 'error');
    assert.equal(new URL(url).origin, newOrigin);
    const part = new URL(url).pathname;
    if (options.method === 'OPTIONS') {
      const allow = options.headers.Origin === site ? (changes.cors ?? site) : changes.untrusted;
      return new Response(null, { status: 204, headers: {
        ...(allow ? { 'Access-Control-Allow-Origin': allow } : {}),
        'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type'
      } });
    }
    if (part === '/api/v1/me') return new Response(null, { status: changes.anon ?? 401 });
    if (part === '/api/health/sql') return Response.json({ status: 'ok', service: 'paws-beta-sql-runtime' },
      { status: changes.sql ?? 200 });
    assert.equal(part, '/api/health/runtime');
    return Response.json({ status: 'ok', service: 'paws-university-api', authority: 'vetmed-ops-sql',
      releaseFingerprint: digest(changes.release ?? apiRelease), anchorFingerprint: digest(anchor),
      gateFingerprint: changes.gate ?? gate });
  };
}

test('pinned runtime, SQL, anonymous guard and strict CORS fail closed', async () => {
  await checkRecoveryOrigin(fixture(), anchor, mockedFetch());
  for (const changes of [{ sql: 503 }, { gate: '0'.repeat(64) }, { anon: 200 }, { cors: '*' },
    { untrusted: 'https://paws-origin-denial.invalid' }, { release: '0'.repeat(40) }]) {
    await assert.rejects(checkRecoveryOrigin(fixture(), anchor, mockedFetch(changes)));
  }
  await assert.rejects(checkRecoveryOrigin(fixture(), anchor, async () => { throw Error('redirect rejected'); }));
});

test('checks the paired recovery artifact and rejects partial or mixed assets and altered receipts', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'paws-origin-stage-'));
  try {
    const context = { policy: fixture(), policySha: '9'.repeat(64) };
    const material = { files: baseline(), config: Buffer.from('{"hosting":{"public":".firebase-production/app"}}') };
    const files = deriveFiles(context.policy, material.files, checksumList(material.files));
    const target = path.join(directory, '.firebase-production', 'app');
    fs.mkdirSync(target, { recursive: true });
    fs.writeFileSync(path.join(directory, 'firebase.hosting-only.json'), material.config);
    for (const [name, bytes] of files) fs.writeFileSync(path.join(target, name), bytes);
    const record = packageRecord(context, material, files);
    const receipt = path.join(directory, 'recovery.json');
    fs.writeFileSync(receipt, JSON.stringify(record));
    assert.equal(verifyBundle(directory, context, material).record.origin, newOrigin);
    fs.writeFileSync(path.join(target, 'paws-api-origin.js'), originFile(oldOrigin));
    assert.throws(() => verifyBundle(directory, context, material), /unexpected staged file/);
    fs.writeFileSync(path.join(target, 'paws-api-origin.js'), originFile(newOrigin));
    fs.unlinkSync(path.join(target, 'index.html'));
    assert.throws(() => verifyBundle(directory, context, material), /inventory/);
    fs.writeFileSync(path.join(target, 'index.html'), files.get('index.html'));
    fs.writeFileSync(receipt, JSON.stringify({ ...record, origin: oldOrigin }));
    assert.throws(() => verifyBundle(directory, context, material), /receipt mismatch/);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('separate workflow is manual-only, dry at default, and environment-protected before secret use', () => {
  const text = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'firebase-hosting-origin-recovery.yml'), 'utf8');
  assert.match(text, /\bworkflow_dispatch:/);
  assert.doesNotMatch(text, /^\s{2}(pull_request|push):/m);
  assert.match(text, /publish:[\s\S]+?default: false/);
  assert.match(text, /group: firebase-hosting-live/);
  assert.match(text, /environment: paws-beta-origin-recovery-live/);
  assert.ok(text.indexOf('Verify independent environment approval') < text.indexOf('secrets.FIREBASE_SERVICE_ACCOUNT_TESTER_TEACHING'));
  assert.match(text, /"\$firebase" deploy --only hosting/);
});

test('current recovery pair rebuilds the real Hosting files and rejects another API or release', () => {
  const { approvedPair, verifyPair, sourceMaterial } = require('../tools/recovery/firebase-origin-recovery');
  const policy = structuredClone(approvedPair);
  verifyPair(policy);
  const material = sourceMaterial(policy);
  assert.equal(material.files.size, 87);
  assert.equal(digest(material.files.get('timetable.js')), 'ddf03bb64e5330a53d2834f4760730a407ec8cbd9ca0b363b471ecc3ff161e59');
  for (const [section, key] of [['source', 'commit'], ['runtime', 'release'], ['runtime', 'gate'],
    ['source', 'buildReceiptSha256'], ['source', 'hostingVersion'], ['source', 'hostingRelease']]) {
    const altered = structuredClone(policy);
    altered[section][key] = '0';
    assert.throws(() => verifyPair(altered), /pinned/);
  }
});

test('read-only inspection binds the public origin file before sending any API request', async () => {
  const { readLiveOrigin } = require('../tools/recovery/firebase-origin-recovery');
  const bytes = Buffer.from("apiOrigin: '" + oldOrigin + "'");
  const read = async () => new Response(bytes);
  assert.equal(await readLiveOrigin(digest(bytes), read), oldOrigin);
  await assert.rejects(readLiveOrigin('0'.repeat(64), read), /digest/);
  const bad = Buffer.from("apiOrigin: 'https://example.invalid'");
  await assert.rejects(readLiveOrigin(digest(bad), async () => new Response(bad)));
});

test('the default dispatch checks Live without creating or publishing a rotation', () => {
  const workflow = fs.readFileSync(path.join(__dirname, '../.github/workflows/firebase-hosting-origin-recovery.yml'), 'utf8');
  assert.match(workflow, /prepare_rotation:[\s\S]*?default: false/);
  assert.match(workflow, /if \[\[ "\$PREPARE_ROTATION" != true \]\]; then\s+node .* verify-live\s+exit 0/);
  assert.equal(workflow.split('if: ${{ inputs.prepare_rotation }}').length - 1, 3);
  assert.ok(workflow.includes('if: ${{ inputs.prepare_rotation && inputs.publish }}'));
});
