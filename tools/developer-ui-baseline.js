'use strict';
// Developer UI regression baseline (Faculty UX improvements, PR 1 onward).
//
// Lists the Developer-visible static controls of each page: navigation and
// action buttons, links, tabs, labels, filters (selects and their options),
// headings and table headings, with their ids and text. Elements marked
// data-paws-standard-only (revised interface only) and everything inside them
// are excluded: they are hidden for the Developer by paws-presentation.css.
//
//   node tools/developer-ui-baseline.js --write   regenerate the fixture
//   node tools/developer-ui-baseline.js           compare (exit 1 on drift)
//
// The committed fixture was generated from main before PR 1. Regenerate it
// only for an intentional, Owner-approved Developer interface change.
const fs = require('node:fs');
const path = require('node:path');

const PAGES = ['index.html', 'faculty-admin.html', 'teaching-assignments.html', 'user-management.html', 'password.html'];
const TAGS = new Set(['button', 'a', 'label', 'select', 'option', 'summary', 'h1', 'h2', 'h3', 'h4', 'th', 'legend', 'input', 'details', 'nav', 'section', 'dialog', 'table']);
const VOID = new Set(['input', 'img', 'br', 'hr', 'meta', 'link', 'source', 'col', 'area', 'base', 'wbr', 'embed', 'param', 'track']);
const FIXTURE = path.join(__dirname, '..', 'tests', 'fixtures', 'developer-ui-baseline.json');

const decode = value => String(value).replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'");
const squash = value => decode(value).replace(/\s+/g, ' ').trim();
function attrs(source) {
  const out = {};
  for (const m of source.matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) out[m[1].toLowerCase()] = m[3] ?? m[4] ?? m[5] ?? '';
  return out;
}

// A small tolerant tag walker: enough for the hand-written page shells.
function controls(html) {
  const body = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<style\b[\s\S]*?<\/style>/gi, '');
  const stack = [], items = [];
  let hiddenDepth = 0;
  const re = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([^>]*)>|([^<]+)/g;
  let m;
  while ((m = re.exec(body))) {
    if (m[4] !== undefined) { if (!hiddenDepth) for (const open of stack) if (open.item) open.item.text += m[4]; continue; }
    const closing = m[1] === '/', tag = m[2].toLowerCase(), a = closing ? {} : attrs(m[3]);
    if (closing) {
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag !== tag) continue;
        const [open] = stack.splice(i);
        if (open.standardOnly) hiddenDepth--;
        if (open.item) open.item.text = squash(open.item.text);
        break;
      }
      continue;
    }
    const standardOnly = Object.prototype.hasOwnProperty.call(a, 'data-paws-standard-only');
    let item = null;
    if (!hiddenDepth && !standardOnly && TAGS.has(tag)) {
      item = { tag, ...(a.id ? { id: a.id } : {}), ...(a['data-tab'] ? { tab: a['data-tab'] } : {}), ...(a.for ? { for: a.for } : {}),
        ...(a.type && (tag === 'input' || tag === 'button') ? { type: a.type } : {}), ...(a.placeholder ? { placeholder: squash(a.placeholder) } : {}),
        ...(a['aria-label'] ? { ariaLabel: squash(a['aria-label']) } : {}), ...(a.value !== undefined && tag === 'option' ? { value: a.value } : {}),
        ...(a.href && tag === 'a' ? { href: a.href } : {}), ...(Object.prototype.hasOwnProperty.call(a, 'hidden') ? { hidden: true } : {}),
        ...(a.class && /\bhidden\b/.test(a.class) ? { hiddenClass: true } : {}), text: '' };
      items.push(item);
    }
    if (VOID.has(tag) || /\/\s*$/.test(m[3])) { if (item) item.text = ''; continue; }
    if (standardOnly) hiddenDepth++;
    stack.push({ tag, item, standardOnly });
  }
  for (const item of items) item.text = squash(item.text);
  return items.filter(item => item.tag !== 'input' || item.id || item.placeholder || item.ariaLabel);
}

function pageSource(root, page) { return fs.readFileSync(path.join(root, 'frontend', 'pages', page), 'utf8'); }
function snapshot(read = page => pageSource(path.join(__dirname, '..'), page)) {
  return Object.fromEntries(PAGES.map(page => [page, controls(read(page))]));
}
function compare(expected, actual) {
  const problems = [];
  for (const page of PAGES) {
    const a = JSON.stringify(expected[page] || []), b = JSON.stringify(actual[page] || []);
    if (a === b) continue;
    const want = expected[page] || [], got = actual[page] || [];
    const n = Math.max(want.length, got.length);
    for (let i = 0; i < n; i++) if (JSON.stringify(want[i]) !== JSON.stringify(got[i])) { problems.push({ page, index: i, expected: want[i] || null, actual: got[i] || null }); break; }
  }
  return problems;
}

module.exports = { PAGES, FIXTURE, controls, snapshot, compare };

if (require.main === module) {
  const current = snapshot();
  if (process.argv.includes('--write')) {
    fs.mkdirSync(path.dirname(FIXTURE), { recursive: true });
    fs.writeFileSync(FIXTURE, JSON.stringify(current, null, 1) + '\n');
    console.log(`wrote ${FIXTURE}: ${PAGES.map(p => `${p} ${current[p].length}`).join(', ')}`);
  } else {
    const problems = compare(JSON.parse(fs.readFileSync(FIXTURE, 'utf8')), current);
    if (problems.length) { console.error(JSON.stringify(problems, null, 1)); process.exit(1); }
    console.log('Developer UI baseline unchanged.');
  }
}
