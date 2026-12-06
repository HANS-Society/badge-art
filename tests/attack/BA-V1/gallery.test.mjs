import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { badges, levels, residencies } from '../../../site/data/badges.js';

const root = new URL('../../../', import.meta.url);

test('T1: every gallery entry has exactly one regular SVG and the art folders contain nothing else', () => {
  const groups = [
    { folder: 'badges', entries: badges, count: 12 },
    { folder: 'levels', entries: levels, count: 4 },
    { folder: 'residency', entries: residencies, count: 5 },
  ];
  for (const { folder, entries, count } of groups) {
    const directory = new URL('site/art/' + folder + '/', root);
    const files = readdirSync(directory, { withFileTypes: true });
    const expected = entries.map(entry => entry.id + '.svg');
    assert.equal(new Set(expected).size, count, folder);
    assert.deepEqual(files.map(file => file.name).sort(), expected.sort(), folder);
    assert.ok(files.every(file => file.isFile()), folder);
  }
});

test('T4: the gallery, catalog and reference stills match the initial competition commit', () => {
  const paths = ['site/index.html', 'site/gallery.css', 'site/gallery.js', 'site/data/badges.js'];
  for (const name of readdirSync(new URL('reference/', root))) paths.push('reference/' + name);
  const digest = createHash('sha256');
  for (const path of paths.sort()) {
    digest.update(path).update('\0').update(readFileSync(new URL(path, root))).update('\0');
  }
  // Seed commit 2cf33ac, using sorted repository-relative paths and the original tracked bytes.
  assert.equal(paths.length, 8);
  assert.equal(digest.digest('hex'), '12f5217cd44b8fe11b1603bd8b3b2a2e1461f69873ad489adde177d2af51cb45');
});
