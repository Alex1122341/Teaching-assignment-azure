'use strict';

const { repositoryPath } = require('../tools/build/frontend-paths');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const buildScriptPath = repositoryPath(__dirname, '..', 'tools', 'build-university-api.js');

test('University API builder copies locked package inputs, server source, and reviewed PDF into only its root bundle path', (t) => {
  const buildScript = fs.readFileSync(buildScriptPath, 'utf8');
  assert.match(buildScript, /module\.exports\s*=\s*\{\s*buildUniversityApi, universityApiInputs\s*\}/);
  const { buildUniversityApi } = require(buildScriptPath);
  assert.equal(typeof buildUniversityApi, 'function');

  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'p3b4-university-api-bundle-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const sourceDir = repositoryPath(root, 'server');
  const serverSourceDir = repositoryPath(root, 'server', 'src');
  const templateRelativePath = path.join('afc', 'assets', 'absence-from-campus-app.pdf');
  fs.mkdirSync(path.join(serverSourceDir, 'afc', 'assets'), { recursive: true });
  fs.mkdirSync(path.join(serverSourceDir, 'runtime'), { recursive: true });
  fs.mkdirSync(sourceDir, { recursive: true });

  fs.writeFileSync(path.join(sourceDir, 'package.json'), '{"name":"fixture-api"}\n');
  fs.writeFileSync(path.join(sourceDir, 'package-lock.json'), '{"name":"fixture-api","lockfileVersion":3}\n');
  fs.writeFileSync(path.join(serverSourceDir, 'runtime', 'university-api.js'), 'module.exports = "copied";\n');
  const templateBytes = Buffer.from('%PDF-1.7 fixture template bytes');
  fs.writeFileSync(path.join(serverSourceDir, templateRelativePath), templateBytes);

  const expectedOutput = repositoryPath(root, '.azure-production', 'api');
  const result = buildUniversityApi({ root });
  assert.equal(path.resolve(result.output), path.resolve(expectedOutput));
  assert.equal(fs.readFileSync(path.join(expectedOutput, 'server/package.json'), 'utf8'), '{"name":"fixture-api"}\n');
  assert.equal(fs.readFileSync(path.join(expectedOutput, 'server/package-lock.json'), 'utf8'), '{"name":"fixture-api","lockfileVersion":3}\n');
  assert.equal(fs.readFileSync(path.join(expectedOutput, 'server', 'src', 'runtime', 'university-api.js'), 'utf8'), 'module.exports = "copied";\n');

  const copiedTemplate = fs.readFileSync(path.join(expectedOutput, 'server', 'src', templateRelativePath));
  assert.deepEqual(copiedTemplate, templateBytes);
  assert.equal(
    crypto.createHash('sha256').update(copiedTemplate).digest('hex'),
    crypto.createHash('sha256').update(templateBytes).digest('hex'),
  );
  assert.equal(fs.existsSync(repositoryPath(root, '.azure-production', 'unexpected-output')), false);

  fs.rmSync(expectedOutput, {recursive:true});
  const unrelated = path.join(root, 'unrelated');
  fs.mkdirSync(unrelated);
  fs.writeFileSync(path.join(unrelated, 'keep.txt'), 'keep');
  fs.symlinkSync(unrelated, expectedOutput, 'junction');
  assert.throws(() => buildUniversityApi({root}), /cannot be a symbolic link/);
  assert.equal(fs.readFileSync(path.join(unrelated,'keep.txt'),'utf8'),'keep');
});
