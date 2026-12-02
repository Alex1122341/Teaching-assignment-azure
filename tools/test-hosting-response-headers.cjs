'use strict';

const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const configs = [require('../firebase.json'), require('../firebase.hosting-only.json')];
assert.deepEqual(configs[0].hosting.headers, configs[1].hosting.headers);

async function checkHeaders(file) {
  const response = await fetch('http://127.0.0.1:5000' + file);
  assert.equal(response.status, 200, file);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff', file);
  assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin', file);
  const policy = response.headers.get('content-security-policy-report-only') || '';
  assert.match(policy, /script-src 'self'/, file);
  assert.match(response.headers.get('cache-control') || '', /must-revalidate/, file);
  if (file === '/index.html') {
    const html = (await response.text()).replace(/\r\n?/g, '\n');
    const scriptSources = policy.split(';').map(part => part.trim().split(/\s+/))
      .find(([name]) => name === 'script-src');
    for (const [, source] of html.matchAll(/<script>([\s\S]*?)<\/script>/gi)) {
      const hash = createHash('sha256').update(source).digest('base64');
      assert.ok(scriptSources.includes(`'sha256-${hash}'`), 'Calendar inline script missing from report-only policy');
    }
  }
}

(async () => {
  for (const file of ['/', '/index.html', '/change-history.js', '/faculty-admin.html', '/teaching-assignments.html']) {
    await checkHeaders(file);
  }
  console.log('Beta Hosting headers verified on both configurations and five served paths.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
