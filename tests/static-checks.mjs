import { readFile, readdir, stat } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { parse } from 'parse5';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pages = ['index.html', 'login.html', 'register.html', 'profile.html'];
const appScripts = ['core.js', 'script.js', 'login.js', 'register.js', 'profile.js'];
const failures = [];
const passes = [];

function pass(message) {
  passes.push(message);
}

function fail(message) {
  failures.push(message);
}

async function read(name) {
  return readFile(path.join(root, name), 'utf8');
}

function walk(node, visit) {
  visit(node);
  if (node.childNodes) {
    node.childNodes.forEach((child) => walk(child, visit));
  }
}

function attributes(node) {
  const map = {};
  (node.attrs || []).forEach((attr) => {
    map[attr.name] = attr.value;
  });
  return map;
}

function lineOf(source, needle) {
  const index = source.indexOf(needle);
  if (index === -1) return '?';
  return source.slice(0, index).split('\n').length;
}

async function checkSyntax() {
  const entries = await readdir(root, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.js'))
    .map((entry) => entry.name)
    .sort();
  for (const file of files) {
    const result = spawnSync(process.execPath, ['--check', path.join(root, file)], {
      encoding: 'utf8'
    });
    if (result.status !== 0) {
      fail(`JS syntax: ${file}\n${result.stderr.trim()}`);
    } else {
      pass(`JS syntax: ${file}`);
    }
  }

  const testFiles = (await readdir(path.join(root, 'tests')))
    .filter((name) => name.endsWith('.mjs'))
    .sort();
  for (const file of testFiles) {
    const result = spawnSync(process.execPath, ['--check', path.join(root, 'tests', file)], {
      encoding: 'utf8'
    });
    if (result.status !== 0) {
      fail(`JS syntax: tests/${file}\n${result.stderr.trim()}`);
    } else {
      pass(`JS syntax: tests/${file}`);
    }
  }
}

async function checkPages() {
  for (const page of pages) {
    const source = await read(page);
    const errors = [];
    const document = parse(source, {
      onParseError(error) {
        errors.push(`${error.code} at ${error.startLine}:${error.startCol}`);
      }
    });
    if (errors.length) {
      fail(`HTML parse: ${page}\n${errors.join('\n')}`);
    } else {
      pass(`HTML parse: ${page}`);
    }

    let hasCsp = false;
    let hasStyles = false;
    const scripts = [];
    const references = [];

    walk(document, (node) => {
      if (!node.tagName) return;
      const attrs = attributes(node);

      if (node.tagName === 'meta' && attrs['http-equiv'] === 'Content-Security-Policy') {
        hasCsp = true;
        const policy = attrs.content || '';
        ['default-src', "script-src 'self'", "object-src 'none'", "base-uri 'none'"].forEach((token) => {
          if (!policy.includes(token)) {
            fail(`CSP: ${page} is missing "${token}"`);
          }
        });
      }

      if (node.tagName === 'link' && attrs.rel === 'stylesheet') {
        if (attrs.href === 'styles.css') hasStyles = true;
        references.push(attrs.href);
      }
      if (node.tagName === 'script') {
        scripts.push(attrs.src || '');
        references.push(attrs.src);
      }
      if (node.tagName === 'img') references.push(attrs.src);
      if (node.tagName === 'a') references.push(attrs.href);

      Object.keys(attrs).forEach((name) => {
        if (/^on/i.test(name)) {
          fail(`Inline handler: ${page} uses ${name}`);
        }
        if (name === 'style') {
          fail(`Inline style: ${page} uses a style attribute`);
        }
        if (/^\s*javascript:/i.test(attrs[name])) {
          fail(`Unsafe URL: ${page} uses a javascript: URL`);
        }
      });
    });

    if (!source.toLowerCase().includes('<!doctype html>')) {
      fail(`Doctype: ${page} has no HTML5 doctype`);
    }
    if (!hasCsp) {
      fail(`CSP: ${page} has no Content-Security-Policy meta tag`);
    }
    if (!hasStyles) {
      fail(`Styles: ${page} does not link styles.css`);
    }
    if (!scripts.includes('core.js')) {
      fail(`Scripts: ${page} does not load core.js`);
    } else {
      pass(`Core script: ${page}`);
    }
    if (scripts.some((src) => !src)) {
      fail(`Scripts: ${page} contains an inline script`);
    }

    for (const reference of references) {
      if (!reference || reference.startsWith('#') || reference.startsWith('http://') || reference.startsWith('https://') || reference.startsWith('mailto:') || reference.startsWith('data:')) {
        continue;
      }
      const clean = reference.split('?')[0].split('#')[0];
      if (!clean) continue;
      const target = path.resolve(root, clean);
      try {
        const info = await stat(target);
        if (!info.isFile()) {
          fail(`Reference: ${page} points to ${clean} which is not a file`);
        }
      } catch {
        fail(`Reference: ${page} points to missing ${clean}`);
      }
    }
  }
}

async function checkXssSinks() {
  const sinks = [
    { pattern: /\.innerHTML\b/, label: 'innerHTML' },
    { pattern: /\.outerHTML\b/, label: 'outerHTML' },
    { pattern: /insertAdjacentHTML/, label: 'insertAdjacentHTML' },
    { pattern: /document\.write\s*\(/, label: 'document.write' },
    { pattern: /\beval\s*\(/, label: 'eval' },
    { pattern: /new\s+Function\s*\(/, label: 'new Function' },
    { pattern: /(?:^|[^.\w])(?:alert|confirm)\s*\(/, label: 'native dialog' },
    { pattern: /set(?:Timeout|Interval)\s*\(\s*['"`]/, label: 'string timer' }
  ];

  for (const file of appScripts) {
    const source = await read(file);
    for (const sink of sinks) {
      if (sink.pattern.test(source)) {
        fail(`XSS sink: ${file} contains ${sink.label}`);
      }
    }
    pass(`XSS sink audit: ${file}`);
  }

  for (const page of pages) {
    const source = await read(page);
    if (/javascript\s*:/i.test(source)) {
      fail(`XSS scheme: ${page} contains a javascript: URL`);
    }
    if (/<script(?![^>]*\bsrc=)[^>]*>/i.test(source)) {
      fail(`Inline script: ${page} contains an inline script block`);
    }
  }
}

function dictionaryKeys(source, lang) {
  const start = source.indexOf(`    ${lang}: {`);
  if (start === -1) return null;
  const end = source.indexOf('\n    },', start);
  if (end === -1) return null;
  const block = source.slice(start, end);
  const keys = [];
  block.split('\n').forEach((line) => {
    const match = line.match(/^\s{6}'([^']+)':/);
    if (match) keys.push(match[1]);
  });
  return keys;
}

async function checkTranslations() {
  const core = await read('core.js');
  const en = dictionaryKeys(core, 'en');
  const uk = dictionaryKeys(core, 'uk');
  if (!en || !uk) {
    fail('i18n: could not read the EN/UA dictionaries');
    return;
  }

  const duplicates = (keys) => keys.filter((key, index) => keys.indexOf(key) !== index);
  if (duplicates(en).length) fail(`i18n: duplicate EN keys ${duplicates(en).join(', ')}`);
  if (duplicates(uk).length) fail(`i18n: duplicate UA keys ${duplicates(uk).join(', ')}`);

  const enSet = new Set(en);
  const ukSet = new Set(uk);
  for (const key of enSet) {
    if (!ukSet.has(key)) fail(`i18n: UA is missing "${key}"`);
  }
  for (const key of ukSet) {
    if (!enSet.has(key)) fail(`i18n: EN is missing "${key}"`);
  }

  const used = new Set();
  for (const page of pages) {
    const source = await read(page);
    const pattern = /data-i18n(?:-placeholder|-aria|-title)?="([^"]+)"/g;
    let match;
    while ((match = pattern.exec(source))) used.add(match[1]);
  }
  for (const file of appScripts) {
    const source = await read(file);
    const pattern = /\bt\(\s*'([^']+)'/g;
    let match;
    while ((match = pattern.exec(source))) used.add(match[1]);
  }

  for (const key of used) {
    if (!enSet.has(key)) fail(`i18n: unknown key "${key}" used by the UI`);
  }
  pass(`i18n: ${en.length} keys in EN, ${uk.length} keys in UA, ${used.size} static keys checked`);
}

async function checkManifest() {
  const raw = await read('package.json');
  try {
    JSON.parse(raw);
    pass('JSON syntax: package.json');
  } catch (error) {
    fail(`JSON syntax: package.json ${error.message}`);
  }

  const workflow = await read('.github/workflows/ci.yml');
  if (!workflow.includes('npm run check') || !workflow.includes('actions/setup-node')) {
    fail('CI: workflow does not run npm run check with a Node setup');
  } else {
    pass('CI: workflow runs static checks');
  }
}

async function checkHeroAndMedia() {
  const home = await read('index.html');
  if (home.includes('id="spotlight"')) {
    pass('Spotlight button: index.html exposes the random pick control');
  } else {
    fail('Spotlight button: index.html does not expose the random pick control');
  }
  if (home.includes('id="similar-grid"')) {
    pass('Similar films: index.html exposes the similar grid container');
  } else {
    fail('Similar films: index.html does not expose the similar grid container');
  }

  const script = await read('script.js');
  if (script.includes('quickToggle') && script.includes("'/users/favorites/'") && script.includes("'/users/watchlist/'")) {
    pass('Card quick actions: script.js wires the favorite and watchlist toggles');
  } else {
    fail('Card quick actions: script.js does not wire the favorite and watchlist toggles');
  }

  const core = await read('core.js');
  if (core.includes('poster-fallback')) {
    pass('Poster fallback: core.js builds the cyber-glass cover');
  } else {
    fail('Poster fallback: core.js does not build the cyber-glass cover');
  }
}

async function checkCatalogCoverage() {
  const e2e = await read('tests/e2e.mjs');
  if (e2e.includes('seed.length === 50')) {
    pass('Catalog: e2e expects the fifty movie seed');
  } else {
    fail('Catalog: e2e does not expect the fifty movie seed');
  }
}

await checkSyntax();
await checkPages();
await checkXssSinks();
await checkTranslations();
await checkManifest();
await checkHeroAndMedia();
await checkCatalogCoverage();

console.log('');
passes.forEach((message) => console.log(`PASS  ${message}`));
if (failures.length) {
  console.log('');
  failures.forEach((message) => console.log(`FAIL  ${message}`));
  console.log(`\n${failures.length} check(s) failed.`);
  process.exit(1);
}
console.log(`\nAll ${passes.length} checks passed.`);
