import assert from 'node:assert/strict';
import test from 'node:test';
import { byId, parsed, read, sheet, split, styles, time } from '../../public/svg.mjs';

// SPEC.md M2: "nothing blinks: no part that can be seen fades under 0.35 opacity and back within half a second".
// The check of First task is drawn by several elements on the same path: the check itself and the strokes laid on it.
// A part of the check is seen through all of them: its opacity is 1 - (1 - a)(1 - b)... of the elements that draw it.

const PATH = 'site/art/badges/first-task.svg';
const CURVES = { linear: [0, 0, 1, 1], ease: [0.25, 0.1, 0.25, 1], 'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1], 'ease-in-out': [0.42, 0, 0.58, 1] };

const WORDS = new Set(['infinite', 'normal', 'reverse', 'alternate', 'alternate-reverse', 'none', 'forwards',
  'backwards', 'both', 'running', 'paused', 'step-start', 'step-end']);
const isCurve = (t) => t in CURVES || /^(?:cubic-bezier|steps)\(/.test(t) || t === 'step-start' || t === 'step-end';

const inside = (element) => element.children.flatMap((child) => [child, ...inside(child)]);
function names(selector, element) {
  if (selector.startsWith('#')) return element.attributes.get('id') === selector.slice(1);
  if (selector.startsWith('.')) return split(element.attributes.get('class') ?? '', ' ').includes(selector.slice(1));
  return false;
}
/** An element's animation from the plain rules: { name, ms, delay, curve }, or null. */
function motionOf(css, element) {
  let name = null, ms = null, delay = 0, curve = 'ease';
  for (const rule of css.rules.filter((r) => r.selectors.some((s) => names(s, element)))) {
    for (const [property, value] of rule.decls) {
      if (property === 'animation') {
        const tokens = split(value, ' ');
        [ms = null, delay = 0] = tokens.map(time).filter((t) => t !== null);
        curve = tokens.find(isCurve) ?? 'ease';
        name = tokens.find((t) => time(t) === null && !isCurve(t) && !WORDS.has(t) && !/^[\d.]+$/.test(t)) ?? null;
      } else if (property === 'animation-name') name = value;
      else if (property === 'animation-delay') delay = time(value);
      else if (property === 'animation-duration') ms = time(value);
      else if (property === 'animation-timing-function') curve = value;
    }
  }
  return name && name !== 'none' && ms ? { name, ms, delay, curve } : null;
}
/** The stops of a @keyframes that set `property`: [{ at, value, curve }] (curve: the stop's own, or null), in order. */
function stops(css, name, property) {
  const out = [];
  for (const frame of css.frames.filter((f) => f.selectors[0].split(' ')[1] === name)) {
    const decls = new Map(frame.decls);
    const value = decls.get(property);
    if (value === undefined) continue;
    for (const o of [frame.selectors[0].split(' ').slice(2).join(' '), ...frame.selectors.slice(1)]) {
      const at = o === 'from' ? 0 : o === 'to' ? 1 : Number.parseFloat(o) / 100;
      out.push({ at, value: Number(value), curve: decls.get('animation-timing-function') ?? null });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}
/** A CSS timing curve: the eased progress at progress x (steps are taken as linear: the stops stay exact). */
function eased(curve, x) {
  const bezier = /^cubic-bezier\(([^)]*)\)$/.exec(curve ?? '');
  const points = bezier ? bezier[1].split(',').map(Number) : CURVES[curve];
  if (!points || points.length !== 4 || !points.every(Number.isFinite)) return x;
  const [x1, y1, x2, y2] = points;
  const at = (a, b, s) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
  let lo = 0, hi = 1;
  for (let i = 0; i < 40; i += 1) { const mid = (lo + hi) / 2; if (at(x1, x2, mid) < x) lo = mid; else hi = mid; }
  return at(y1, y2, (lo + hi) / 2);
}
/** An element's opacity at time t (ms), in the loop's steady state (after the first loop). */
function opacityAt(element, motion, t) {
  let total = 1;
  for (const property of ['opacity', 'stroke-opacity']) {
    const base = Number(element.attributes.get(property) ?? 1);
    const list = motion ? stops(motion.css, motion.name, property) : [];
    if (!list.length) { total *= base; continue; }
    if (list[0].at > 0) list.unshift({ at: 0, value: base });
    if (list.at(-1).at < 1) list.push({ at: 1, value: base });
    const x = ((((t - motion.delay) % motion.ms) + motion.ms) % motion.ms) / motion.ms;
    const k = list.findLastIndex((s) => s.at <= x);
    const [a, b] = [list[k], list[Math.min(k + 1, list.length - 1)]];
    const p = b.at > a.at ? eased(a.curve ?? motion.curve, (x - a.at) / (b.at - a.at)) : 0;
    total *= a.value + (b.value - a.value) * p;
  }
  return total;
}
/** The stretch of the path, as a share of it, that an element draws: [from, to]. */
function span(element) {
  const length = Number(element.attributes.get('pathLength'));
  const dashes = element.attributes.get('stroke-dasharray');
  if (!dashes || dashes.trim() === 'none' || !(length > 0)) return [0, 1];
  const [dash] = dashes.trim().split(/[\s,]+/).map(Number);
  const start = 0 - Number(element.attributes.get('stroke-dashoffset') ?? 0);
  return [start / length, (start + dash) / length];
}

test('M2: no part of the First task check fades under 0.35 opacity and back within half a second', () => {
  const svg = read(PATH);
  const elements = byId(parsed(PATH, svg).elements);
  const check = elements.get('first-task-check');
  const d = check.attributes.get('d');
  const css = sheet(styles(svg));
  const drawers = inside(elements.get('glyph')).filter((e) => e.name === 'path' && e.attributes.get('d') === d)
    .map((e) => ({ element: e, span: span(e), motion: motionOf(css, e) }))
    .map((x) => ({ ...x, motion: x.motion && { ...x.motion, css } }));
  const loop = drawers.find((x) => x.motion)?.motion.ms;
  if (!loop) return;
  const step = 5;
  for (let part = 0; part < 12; part += 1) {
    const at = (part + 0.5) / 12;
    const here = drawers.filter((x) => x.span[0] <= at && at <= x.span[1]);
    const seen = [];
    for (let t = loop; t < 3 * loop; t += step) {
      seen.push(1 - here.reduce((hidden, x) => hidden * (1 - opacityAt(x.element, x.motion, t)), 1));
    }
    // every stretch under 0.35 that has the part seen on both sides of it
    let under = null;
    for (let i = 0; i < seen.length; i += 1) {
      if (seen[i] < 0.35 && under === null && i > 0 && seen[i - 1] >= 0.35) under = i;
      if (seen[i] >= 0.35 && under !== null) {
        const ms = (i - under) * step;
        assert.ok(ms >= 500, `the part at ${(at * 100).toFixed(1)}% of the check is under 0.35 opacity for ${ms} ms`
          + ` from ${((under * step) % loop) / 1000} s of the loop, then seen again`);
        under = null;
      }
    }
  }
});
