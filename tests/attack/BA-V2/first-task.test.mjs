import assert from 'node:assert/strict';
import test from 'node:test';
import { byId, parsed, read, sheet, split, styles, time } from '../../public/svg.mjs';

const PATH = 'site/art/badges/first-task.svg';
const STILL = 'reference/first-task.svg';
const WORDS = new Set(['infinite', 'normal', 'reverse', 'alternate', 'alternate-reverse', 'none', 'forwards',
  'backwards', 'both', 'running', 'paused', 'linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out', 'step-start',
  'step-end']);

/** The elements inside an element, all levels, in order. */
const inside = (element) => element.children.flatMap((child) => [child, ...inside(child)]);
/** A selector of one class or one id that names this element. */
function names(selector, element) {
  if (selector.startsWith('#')) return element.attributes.get('id') === selector.slice(1);
  if (selector.startsWith('.')) return split(element.attributes.get('class') ?? '', ' ').includes(selector.slice(1));
  return false;
}
/** The animation the given rules set: { name, ms, delay } (delay in ms), or null. */
function motionIn(rules) {
  let name = null, ms = null, delay = 0;
  for (const rule of rules) {
    for (const [property, value] of rule.decls) {
      if (property === 'animation') {
        const tokens = split(value, ' ');
        [ms = null, delay = 0] = tokens.map(time).filter((t) => t !== null);
        name = tokens.find((t) => time(t) === null && !WORDS.has(t) && !t.includes('(') && !/^[\d.]+$/.test(t))
          ?? null;
      } else if (property === 'animation-name') name = value;
      else if (property === 'animation-duration') ms = time(value);
      else if (property === 'animation-delay') delay = time(value);
    }
  }
  return name && name !== 'none' && ms ? { name, ms, delay } : null;
}
const motionOf = (css, element) => motionIn(css.rules.filter((r) => r.selectors.some((s) => names(s, element))));
/** The stops of a @keyframes: [{ at (0 to 1), state }] in order; state: what it sets, timing left out. */
function stops(css, name) {
  const out = [];
  for (const frame of css.frames.filter((f) => f.selectors[0].split(' ')[1] === name)) {
    const offsets = [frame.selectors[0].split(' ').slice(2).join(' '), ...frame.selectors.slice(1)];
    const state = frame.decls.filter(([p]) => p !== 'animation-timing-function').map((d) => d.join(':')).join(';');
    for (const o of offsets) out.push({ at: o === 'from' ? 0 : o === 'to' ? 1 : Number.parseFloat(o) / 100, state });
  }
  return out.sort((a, b) => a.at - b.at);
}
/** When a move leaves its rest and when it is back at it, as shares of the loop, its delay counted. */
function window(css, m) {
  const list = stops(css, m.name);
  const rest = list[0].state, shift = m.delay / m.ms;
  const first = list.findIndex((s) => s.state !== rest);
  const last = list.findLastIndex((s) => s.state !== rest);
  if (first < 0) return null;
  return { leaves: list[first - 1].at + shift, back: (list[last + 1] ?? list.at(-1)).at + shift };
}
const glyphOf = (svg) => byId(parsed(PATH, svg).elements).get('glyph');

test('M1: every move inside the glyph is back at rest before the last third of the loop', () => {
  const svg = read(PATH);
  const css = sheet(styles(svg));
  for (const m of inside(glyphOf(svg)).map((e) => motionOf(css, e)).filter(Boolean)) {
    const w = window(css, m);
    if (w) assert.ok(w.back <= 2 / 3, `${m.name} (delay ${m.delay} ms) is back at rest at ${w.back} of the loop`);
  }
});

test('M1: the glyph starts its move only once the sheen is back in its place', () => {
  const svg = read(PATH);
  const css = sheet(styles(svg));
  const sheen = motionIn(css.rules.filter((r) => r.selectors.some((s) => s.startsWith('#sheen'))));
  const crossed = sheen && window(css, sheen);
  if (!crossed) return;
  for (const m of inside(glyphOf(svg)).map((e) => motionOf(css, e)).filter(Boolean)) {
    const w = window(css, m);
    if (w) assert.ok(w.leaves >= crossed.back, `${m.name} leaves at ${w.leaves}; the sheen is back at ${crossed.back}`);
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

test('G1: the strokes laid on the check, if any, together draw all of it', () => {
  const svg = read(PATH);
  const d = byId(parsed(PATH, svg).elements).get('first-task-check').attributes.get('d');
  const strokes = inside(glyphOf(svg)).filter((e) => e.attributes.get('d') === d
    && /\d/.test(e.attributes.get('stroke-dasharray') ?? ''));
  if (!strokes.length || strokes.some((s) => !(Number(s.attributes.get('pathLength')) > 0))) return;
  const spans = strokes.map((s) => {
    const length = Number(s.attributes.get('pathLength'));
    const [dash, gap = dash] = s.attributes.get('stroke-dasharray').trim().split(/[\s,]+/).map(Number);
    const start = 0 - Number(s.attributes.get('stroke-dashoffset') ?? 0);
    // a dash pattern that repeats along the path draws more than one stretch: take the whole path as drawn
    return dash + gap < length ? [0, 1] : [start / length, (start + dash) / length];
  }).sort((a, b) => a[0] - b[0]);
  assert.ok(spans[0][0] <= 0, 'the strokes start at the start of the check');
  let reach = spans[0][1];
  for (const [from, to] of spans.slice(1)) {
    assert.ok(from <= reach, 'no gap between two strokes');
    reach = Math.max(reach, to);
  }
  assert.ok(reach >= 1, 'the strokes reach the end of the check');
});
