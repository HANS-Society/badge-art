import assert from 'node:assert/strict';
import test from 'node:test';
import { badges, levels, residencies } from '../../../site/data/badges.js';
import { byId, canonical, declarations, HEX_ID, ids, parsed, read, uncomment, within } from '../../public/svg.mjs';

function artwork(group, id) {
  const path = 'site/art/' + group + '/' + id + '.svg';
  const text = read(path);
  return { ...parsed(path, text), text, path };
}

const frameFile = 'reference/badge-frame.svg';
const frame = parsed(frameFile, read(frameFile));
const frameParts = byId(frame.elements);

test('T2: the complete ordered frame remains identical with its definitions and painted parts in place', () => {
  for (const { id } of badges) {
    const { elements, root } = artwork('badges', id);
    const found = elements.filter(node => frameParts.has(node.attributes.get('id')));
    assert.deepEqual(ids(found), [...frameParts.keys()], id);
    for (const part of found) {
      const key = part.attributes.get('id');
      const reference = frameParts.get(key);
      if (reference.parent === frame.root) assert.equal(part.parent, root, id + ' ' + key);
      else assert.equal(part.parent.name, reference.parent.name, id + ' ' + key);
      const fixed = key === 'glyph' ? { ...part, children: [] } : part;
      assert.equal(canonical(fixed), canonical(reference), id + ' ' + key);
    }
  }
});

test('F3 and F5: keep the two still glyph elements and the inherited line treatment throughout all badges', () => {
  const still = 'reference/first-task.svg';
  const original = byId(parsed(still, read(still)).elements);
  for (const { id } of badges) {
    const { elements } = artwork('badges', id);
    const named = byId(elements);
    const glyph = named.get('glyph');
    if (id === 'first-task') {
      for (const [key, part] of original) {
        assert.equal(named.get(key)?.name, part.name, key);
        if (within(part, original.get('glyph'))) assert.ok(within(named.get(key), glyph), key);
      }
    }
    for (const node of elements.filter(element => within(element, glyph))) {
      assert.notEqual(node.name, 'text', id);
      const paint = new Map([...node.attributes, ...declarations(node.attributes.get('style') ?? '')]);
      for (const key of ['stroke-linecap', 'stroke-linejoin']) {
        if (paint.has(key)) assert.ok(['round', 'inherit'].includes(paint.get(key)), id + ' ' + key);
      }
      const width = paint.get('stroke-width');
      if (width !== undefined && width !== 'inherit') assert.equal(Number(width.replace(/px$/, '')), 3, id);
    }
  }
});

test('T3, F4 and I2: every reference resolves once in its own file and new ids belong to their artwork', () => {
  const groups = [['badges', badges], ['levels', levels], ['residency', residencies]];
  for (const [group, records] of groups) {
    for (const { id } of records) {
      const { elements, text, path } = artwork(group, id);
      const named = byId(elements);
      assert.equal(named.size, ids(elements).length, path);
      for (const key of named.keys()) {
        const shared = (group === 'badges' && frameParts.has(key))
          || (group === 'levels' && ['step-1', 'step-2', 'step-3'].includes(key))
          || (id === 'visitor' && ['ring', 'needle'].includes(key));
        assert.ok(shared || key.startsWith(id + '-'), path + ' ' + key);
        assert.doesNotMatch(key, HEX_ID, path);
      }
      const clean = uncomment(text).replace(/\/\*[\s\S]*?\*\//g, '');
      for (const [, , key] of clean.matchAll(/\burl\(\s*(['"]?)#([^'"\s)]+)\1\s*\)/gi)) {
        assert.ok(named.has(key), path + ' references ' + key);
      }
      for (const node of elements) {
        for (const attr of ['href', 'xlink:href']) {
          const value = node.attributes.get(attr);
          if (value !== undefined) assert.ok(value.startsWith('#') && named.has(value.slice(1)), path);
        }
        const clip = node.attributes.get('clip-path')?.match(/^url\(\s*(['"]?)#([^'"\s)]+)\1\s*\)$/i);
        if (clip) assert.equal(named.get(clip[2])?.name, 'clipPath', path + ' ' + clip[2]);
      }
    }
  }
});

test('F3: every directly painted shape belongs to the frame or glyph and only one glyph subtree starts a fill', () => {
  const shapes = new Set(['path', 'rect', 'circle', 'line', 'ellipse', 'polyline', 'polygon', 'use', 'text']);
  const resources = new Set(['defs', 'clipPath', 'mask', 'symbol', 'pattern', 'marker', 'filter']);
  for (const { id } of badges) {
    const { elements } = artwork('badges', id);
    const named = byId(elements);
    const parts = [...frameParts.keys()].map(key => named.get(key));
    const definitions = elements.filter(node => resources.has(node.name));
    const glyph = named.get('glyph');
    const fill = new Map();
    let accents = 0;
    for (const node of elements) {
      if (definitions.some(definition => within(node, definition))) continue;
      if (shapes.has(node.name)) assert.ok(parts.some(part => within(node, part)), id + ' ' + node.name);
      if (!within(node, glyph)) continue;
      const attributes = new Map([...node.attributes, ...declarations(node.attributes.get('style') ?? '')]);
      const parentFilled = fill.get(node.parent) ?? false;
      const value = attributes.get('fill');
      const painted = value && value !== 'inherit' ? !['none', 'transparent'].includes(value) : parentFilled;
      if (painted && !parentFilled) accents++;
      fill.set(node, painted);
    }
    assert.ok(accents <= 1, id + ' has ' + accents + ' separate filled accents');
  }
});
