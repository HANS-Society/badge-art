import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync } from 'node:fs';
import { byId, parsed, read, sheet, split, styles, time } from '../../public/svg.mjs';

const PATH = 'site/art/badges/first-task.svg';
const STILL = 'reference/first-task.svg';

/** The elements inside an element, all levels, in order. */
const inside = (element) => element.children.flatMap((child) => [child, ...inside(child)]);
/** A selector of one class or one id that names this element. */
function names(selector, element) {
  if (selector.startsWith('#')) return element.attributes.get('id') === selector.slice(1);
  if (selector.startsWith('.')) return split(element.attributes.get('class') ?? '', ' ').includes(selector.slice(1));
  return false;
}
/** An element's one animation from the plain rules: { name, ms, delay } (delay in ms), or null. */
function motionOf(css, element) {
  let name = null, ms = null, delay = 0;
  for (const rule of css.rules.filter((r) => r.selectors.some((s) => names(s, element)))) {
    for (const [property, value] of rule.decls) {
      if (property === 'animation') {
        const tokens = split(value, ' ');
        const times = tokens.map(time).filter((t) => t !== null);
        const word = /^(?:infinite|ease|ease-in|ease-out|ease-in-out|linear)$/;
        name = tokens.find((t) => time(t) === null && !word.test(t));
        [ms = null, delay = 0] = times;
      } else if (property === 'animation-delay') delay = time(value);
    }
  }
  return name ? { name, ms, delay } : null;
}
/** The stops of a @keyframes: [{ at (0 to 1), decls: Map }], in order. */
function stops(css, name) {
  const out = [];
  for (const frame of css.frames.filter((f) => f.selectors[0].split(' ')[1] === name)) {
    const offsets = [frame.selectors[0].split(' ').slice(2).join(' '), ...frame.selectors.slice(1)];
    for (const o of offsets) {
      const at = o === 'from' ? 0 : o === 'to' ? 1 : Number.parseFloat(o) / 100;
      out.push({ at, decls: new Map(frame.decls) });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}
const glyphOf = (svg) => byId(parsed(PATH, svg).elements).get('glyph');

test('M1: every move inside the glyph is back at rest before the last third of the loop', () => {
  const svg = read(PATH);
  const css = sheet(styles(svg));
  for (const m of inside(glyphOf(svg)).map((e) => motionOf(css, e)).filter(Boolean)) {
    const list = stops(css, m.name);
    const rest = [...list[0].decls].join(';');
    const last = list.findLastIndex((s) => [...s.decls].join(';') !== rest);
    const back = list[last + 1].at + m.delay / m.ms;
    assert.ok(back <= 2 / 3, `${m.name} with a delay of ${m.delay} ms is back at rest at ${back} of the loop`);
  }
});

test('M4: with motion off the check is the still\'s, fully seen, and an added path is hidden or on the check', () => {
  const svg = read(PATH);
  const still = byId(parsed(STILL, read(STILL)).elements);
  const check = byId(parsed(PATH, svg).elements).get('first-task-check');
  assert.equal(check.attributes.get('d'), still.get('first-task-check').attributes.get('d'));
  for (const property of ['opacity', 'stroke-opacity']) assert.equal(Number(check.attributes.get(property) ?? 1), 1);
  const added = inside(glyphOf(svg)).filter((e) => e.name === 'path' && !still.has(e.attributes.get('id')));
  for (const path of added) {
    const shown = ['opacity', 'stroke-opacity'].map((p) => Number(path.attributes.get(p) ?? 1));
    const onCheck = path.attributes.get('d') === check.attributes.get('d');
    assert.ok(shown.includes(0) || onCheck, 'a path the still does not have is hidden at rest, or lies on the check');
  }
});

test('G1: the strokes laid on the check, if any, lie on it and together draw all of it', () => {
  const svg = read(PATH);
  const d = byId(parsed(PATH, svg).elements).get('first-task-check').attributes.get('d');
  const strokes = inside(glyphOf(svg))
    .filter((e) => e.attributes.get('d') === d && e.attributes.has('stroke-dasharray'));
  if (!strokes.length) return;
  const spans = strokes.map((s) => {
    const length = Number(s.attributes.get('pathLength'));
    const [dash, gap] = split(s.attributes.get('stroke-dasharray'), ' ').map(Number);
    assert.ok(gap >= length, 'one dash only along the path');
    const start = 0 - Number(s.attributes.get('stroke-dashoffset') ?? 0);
    return [start / length, (start + dash) / length];
  }).sort((a, b) => a[0] - b[0]);
  assert.equal(spans[0][0], 0);
  for (let k = 1; k < spans.length; k += 1) assert.ok(spans[k][0] <= spans[k - 1][1], 'no gap between two strokes');
  assert.ok(Math.max(...spans.map(([, end]) => end)) >= 1, 'the strokes reach the end of the check');
});

test('T1: the twenty-one files are there, and nothing else beside them', () => {
  const list = (folder) => readdirSync(new URL(`../../../site/art/${folder}/`, import.meta.url)).sort();
  assert.equal(list('badges').length, 12);
  assert.deepEqual(list('levels'), ['level-0.svg', 'level-1.svg', 'level-2.svg', 'level-3.svg']);
  assert.deepEqual(list('residency'), ['citizen.svg', 'founder.svg', 'permanent.svg', 'temp.svg', 'visitor.svg']);
});
