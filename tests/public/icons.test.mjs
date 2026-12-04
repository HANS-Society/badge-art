import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NAMESPACES, HEX_ID, byId, bytes, checkColours, checkMotion, checkSafe, ids, parse, parsed, read, squash,
} from './svg.mjs';

// SPEC.md section 3 (BA-3): four level icons and five residency icons.
const LEVELS = ['level-0', 'level-1', 'level-2', 'level-3'];
const RESIDENCY = ['visitor', 'temp', 'permanent', 'citizen', 'founder'];
const FILES = [...LEVELS.map((n) => [n, `site/art/levels/${n}.svg`]),
  ...RESIDENCY.map((n) => [n, `site/art/residency/${n}.svg`])];
const level2 = parse(read('reference/level-2.svg'));
const visitor = parse(read('reference/visitor.svg'));
// I2: the ids I3 and I4 name are kept as they are; every other id starts with the file's name and a dash.
const STEPS = ['step-1', 'step-2', 'step-3'];
const kept = (name) => (name.startsWith('level-') ? STEPS : name === 'visitor' ? ids(visitor.elements) : []);

for (const [name, path] of FILES) {
  test(`${name}: I1, I2: its root, and the ids it adds are its own`, () => {
    const { root, elements } = parsed(path, read(path));
    assert.equal(root.name, 'svg', `${path}: the file starts with its <svg> element`);
    assert.equal(root.attributes.get('xmlns'), NAMESPACES[0], `${path}: xmlns`);
    assert.equal(root.attributes.get('viewBox'), '0 0 48 48', `${path}: viewBox`);
    const all = ids(elements);
    assert.deepEqual(all.filter((x, i) => all.indexOf(x) !== i), [], `${path}: ids used twice`);
    for (const x of all.filter((id) => !kept(name).includes(id))) {
      assert.ok(x.startsWith(`${name}-`), `${path}: the id "${x}" does not start with "${name}-"`);
      assert.doesNotMatch(x, HEX_ID, `${path}: the id "${x}" reads as hex digits`);
    }
  });

  test(`${name}: I6: it moves by CSS in one loop of 3 to 6 seconds, and reduced motion stops it`, () => {
    checkMotion(path, read(path), 3000, 6000);
  });

  test(`${name}: M5, I8: it is small and safe`, () => {
    const text = read(path);
    assert.ok(bytes(path) <= 3000, `${path}: ${bytes(path)} bytes; at most 3,000`);
    checkSafe(path, text);
  });

  test(`${name}: I7: only the palette`, () => {
    checkColours(path, read(path));
  });
}

test('I3, I4: the four levels are HANS\'s three chevrons, each with its shape', () => {
  const reference = byId(level2.elements);
  for (const name of LEVELS) {
    const path = `site/art/levels/${name}.svg`;
    const mine = byId(parsed(path, read(path)).elements);
    for (const step of STEPS) {
      const want = reference.get(step);
      assert.equal(mine.get(step)?.name, want.name, `${path}: no <${want.name} id="${step}">`);
      assert.equal(squash(mine.get(step).attributes.get('d') ?? ''), squash(want.attributes.get('d')),
        `${path}: ${step} has not the shape of the reference's`);
    }
  }
});

test('I3: visitor keeps the reference\'s ring and needle', () => {
  const path = 'site/art/residency/visitor.svg';
  const mine = byId(parsed(path, read(path)).elements);
  for (const part of visitor.elements.filter((e) => e.attributes.has('id'))) {
    const id = part.attributes.get('id');
    assert.equal(mine.get(id)?.name, part.name, `${path}: no <${part.name} id="${id}">`);
  }
});
