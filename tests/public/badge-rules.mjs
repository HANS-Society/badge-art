// The public tests of one badge (SPEC.md section 2), shared by badges-a.test.mjs (BA-1) and badges-b.test.mjs (BA-2).
// A fair sample of each rule; the held-back tests try the whole of it. No task changes this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NAMESPACES, HEX_ID, byId, bytes, canonical, checkColours, checkMotion, checkSafe, ids, parse, parsed, read, squash,
  within,
} from './svg.mjs';

export const FRAME = 'reference/badge-frame.svg';
const frame = parse(read(FRAME));
const parts = frame.elements.filter((e) => e.attributes.has('id'));
const frameIds = new Set(ids(parts));
const SHAPES = /^(?:path|rect|circle|ellipse|line|polyline|polygon|use|text|image)$/;
const HOLDERS = /^(?:defs|clipPath|mask|symbol|pattern|marker|filter|linearGradient|radialGradient)$/;
/** An element's attributes, `class` left out, values squashed: [[name, value]] in name order. */
const plain = (e) => [...e.attributes].filter(([k]) => k !== 'class').map(([k, v]) => [k, squash(v)])
  .sort(([a], [b]) => (a < b ? -1 : 1));

/** Registers the public tests of each badge in `list`. */
export function badgeTests(list) {
  for (const id of list) {
    const path = `site/art/badges/${id}.svg`;

    test(`${id}: F1, F2: it sits on HANS's frame, kept as it is`, () => {
      const { root, elements } = parsed(path, read(path));
      assert.equal(root.name, 'svg', `${path}: the file starts with its <svg> element`);
      assert.equal(root.attributes.get('xmlns'), NAMESPACES[0], `${path}: xmlns`);
      assert.equal(root.attributes.get('viewBox'), frame.root.attributes.get('viewBox'), `${path}: viewBox`);
      const mine = byId(elements);
      for (const part of parts) {
        const name = part.attributes.get('id');
        const got = mine.get(name);
        assert.ok(got, `${path}: no <${part.name} id="${name}">`);
        assert.equal(got.name, part.name, `${path}: ${name} is a <${got.name}>, not a <${part.name}>`);
        assert.deepEqual(plain(got), plain(part), `${path}: ${name} has not the frame's attributes`);
        if (name !== 'glyph') {
          assert.equal(canonical(got), canonical(part), `${path}: what is inside ${name} is not the frame's`);
        }
      }
    });

    test(`${id}: F3, F4: its own drawing is in glyph, and the ids it adds are its own`, () => {
      const { elements } = parsed(path, read(path));
      const glyph = byId(elements).get('glyph');
      assert.ok(glyph?.children.length, `${path}: glyph is empty`);
      const all = ids(elements);
      assert.deepEqual(all.filter((x, i) => all.indexOf(x) !== i), [], `${path}: ids used twice`);
      for (const x of all.filter((name) => !frameIds.has(name))) {
        assert.ok(x.startsWith(`${id}-`), `${path}: the id "${x}" does not start with "${id}-"`);
        assert.doesNotMatch(x, HEX_ID, `${path}: the id "${x}" reads as hex digits`);
      }
      // A shape is drawn where it is: in a part of the frame, in glyph, or in something that is never drawn by itself.
      const mine = byId(elements);
      const holders = [...[...frameIds].map((x) => mine.get(x)), ...elements.filter((e) => HOLDERS.test(e.name))];
      const loose = elements.filter((e) => SHAPES.test(e.name) && !holders.some((h) => h && within(e, h)));
      assert.deepEqual(loose.map((e) => e.attributes.get('id') ?? `<${e.name}>`), [], `${path}: drawing outside glyph`);
    });

    test(`${id}: M3, M4: it moves by CSS in one loop of 4 to 8 seconds, and reduced motion stops it`, () => {
      checkMotion(path, read(path), 4000, 8000);
    });

    test(`${id}: M5, Z1: it is small and safe`, () => {
      const text = read(path);
      assert.ok(bytes(path) <= 7000, `${path}: ${bytes(path)} bytes; at most 7,000`);
      checkSafe(path, text);
    });

    test(`${id}: C1: only the palette`, () => {
      checkColours(path, read(path));
    });
  }
}
