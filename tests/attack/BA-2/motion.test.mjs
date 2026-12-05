import assert from 'node:assert/strict';
import test from 'node:test';
import { animations, byId, parsed, read, sheet, styles, time, within } from '../../public/svg.mjs';

const families = [
  ['top-marks', 'opacity', ['ray-left', 'ray-center', 'ray-right']],
  ['society-top-3', 'opacity', ['society-leaf']],
  ['hub-voice', 'stroke-dasharray', ['voice-left', 'voice-center', 'voice-right']],
];

// These badges use CSS pulses on the rays, leaves and bars. Resolve the class supplying the shared animation and
// any other class supplying its delay. A redraw using another technique is outside this numeric check.
function pulses(badge, property, classes) {
  const path = 'site/art/badges/' + badge + '.svg';
  const text = read(path);
  const { elements } = parsed(path, text);
  const glyph = byId(elements).get('glyph');
  const css = sheet(styles(text));
  const result = [];
  for (const element of elements.filter(part => within(part, glyph))) {
    const names = (element.attributes.get('class') ?? '').split(/\s+/);
    if (!classes.some(name => names.includes(name))) continue;
    const selectors = names.map(name => '.' + name);
    const decls = css.rules.filter(rule => rule.selectors.some(selector => selectors.includes(selector)))
      .flatMap(rule => rule.decls);
    const [animation] = animations(decls);
    if (!animation) continue;
    const values = new Map();
    for (const frame of css.frames) {
      const [header, ...more] = frame.selectors;
      const [, name, first] = header.split(' ');
      const value = new Map(frame.decls).get(property);
      if (name !== animation.name || value === undefined) continue;
      for (const stop of [first, ...more]) {
        const percent = stop === 'from' ? 0 : stop === 'to' ? 100 : parseFloat(stop);
        values.set(percent, parseFloat(value));
      }
    }
    if (!values.has(0) || !values.has(100)) continue;
    const settings = new Map(decls);
    const delay = time(settings.get('animation-delay') ?? '0s');
    const base = parseFloat(settings.get(property) ?? element.attributes.get(property) ?? '1');
    const timeline = [...values].sort(([a], [b]) => a - b);
    result.push({ base, timeline, delay, duration: animation.ms });
  }
  return result;
}

test('the ray, laurel and bar pulses return to their static artwork at the loop seam', () => {
  for (const family of families) {
    for (const { base, timeline } of pulses(...family)) {
      assert.equal(timeline[0][1], base, family[0] + ' start');
      assert.equal(timeline.at(-1)[1], base, family[0] + ' finish');
    }
  }
});

test('staggered pulses peak in turn, accounting for declared animation delays', () => {
  for (const family of families) {
    const peaks = [];
    for (const { base, timeline, duration, delay } of pulses(...family)) {
      const peak = Math.max(...timeline.map(([, value]) => value));
      assert.ok(peak > base, family[0] + ' must brighten or rise');
      const [percent] = timeline.find(([, value]) => value === peak);
      peaks.push((percent * duration / 100 + delay) % duration);
    }
    assert.equal(new Set(peaks).size, peaks.length, family[0] + ' simultaneous peaks');
  }
});

test('every visible pulse, including the last delayed leaf, has settled for the final third', () => {
  for (const family of families) {
    for (const { base, timeline, duration, delay } of pulses(...family)) {
      const lastMoving = timeline.findLastIndex(([, value]) => value !== base);
      if (lastMoving < 0) continue;
      const [rest] = timeline[lastMoving + 1];
      const localEnd = rest * duration / 100;
      assert.ok((localEnd + delay) % duration <= 2 * duration / 3, family[0] + ' still moving in the last third');
    }
  }
});
