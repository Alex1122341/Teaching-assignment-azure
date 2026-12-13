'use strict';

const { execFileSync } = require('node:child_process');

// Read immutable Git blobs in one subprocess. A missing/non-blob object never
// becomes an empty valid file. Validate every binary frame before returning.
function readGitBlobs(root, refs) {
  refs = [...new Set(refs)];
  if (!refs.length) return new Map();
  if (refs.some(ref => typeof ref !== 'string' || !ref || /[\r\n\0]/.test(ref))) {
    throw new Error('Invalid Git blob reference');
  }
  const output = execFileSync('git', ['cat-file', '--batch'], {
    cwd: root, input: refs.join('\n') + '\n', maxBuffer: 256 * 1024 * 1024
  });
  const blobs = new Map();
  let offset = 0;
  for (const ref of refs) {
    const end = output.indexOf(10, offset);
    if (end < 0) throw new Error('Incomplete Git blob header');
    const header = output.subarray(offset, end).toString('utf8');
    offset = end + 1;
    if (header === ref + ' missing') continue;
    const match = /^([a-f0-9]{40}|[a-f0-9]{64}) (blob|tree|commit|tag) ([0-9]+)$/.exec(header);
    if (!match) throw new Error('Invalid Git blob header');
    const size = Number(match[3]);
    if (!Number.isSafeInteger(size) || size < 0 || size >= output.length - offset || output[offset + size] !== 10) {
      throw new Error('Incomplete Git blob content');
    }
    if (match[2] === 'blob') blobs.set(ref, output.subarray(offset, offset + size));
    offset += size + 1;
  }
  if (offset !== output.length) throw new Error('Unexpected Git blob content');
  return blobs;
}

function createGitBlobReader(root, files, referenceForFile) {
  const references = new Map();
  for (const file of files) {
    try { references.set(file, referenceForFile(file)); } catch (_) { /* Missing baseline path. */ }
  }
  const blobs = readGitBlobs(root, references.values());
  return ({ file }) => {
    const blob = blobs.get(references.get(file));
    if (!blob) throw new Error('Git baseline blob unavailable: ' + file);
    return blob;
  };
}

module.exports = { readGitBlobs, createGitBlobReader };
