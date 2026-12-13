'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('./build/frontend-paths');

function universityApiInputs(repository = ROOT) {
  const inputs = ['server/package.json', 'server/package-lock.json'];
  function collect(directory) {
    for (const entry of fs.readdirSync(path.join(repository, directory), { withFileTypes: true })) {
      const relative = directory + '/' + entry.name;
      if (entry.isDirectory()) collect(relative);
      else if (entry.isFile()) inputs.push(relative);
      else throw new Error('Unexpected University API bundle input: ' + relative);
    }
  }
  collect('server/src');
  inputs.sort();
  for (const file of inputs) {
    if (!fs.lstatSync(path.join(repository, file)).isFile()) throw new Error('Invalid bundle input: ' + file);
  }
  if (!inputs.includes('server/src/runtime/university-api.js')) throw new Error('Missing University API entry point');

  return inputs;
}

function buildUniversityApi({ root = ROOT } = {}) {
  const repository = fs.realpathSync(root);
  const parent = path.join(repository, '.azure-production');
  const output = path.join(parent, 'api');
  fs.mkdirSync(parent, { recursive: true });
  if (fs.lstatSync(parent).isSymbolicLink() || fs.lstatSync(output, { throwIfNoEntry: false })?.isSymbolicLink()) {
    throw new Error('University API bundle output cannot be a symbolic link');
  }
  const inputs = universityApiInputs(repository);
  fs.rmSync(output, { recursive: true, force: true });
  for (const file of inputs) {
    const destination = path.join(output, file);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(path.join(repository, file), destination);
  }
  fs.writeFileSync(path.join(output, 'artifact-inventory.json'), JSON.stringify(inputs, null, 2) + '\n');
  return { output, files: inputs.length };
}

module.exports = { buildUniversityApi, universityApiInputs };
