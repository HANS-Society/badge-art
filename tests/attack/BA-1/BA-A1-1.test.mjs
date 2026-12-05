import assert from 'node:assert/strict';
import test from 'node:test';
import { animations, byId, parsed, read, sheet, styles, within } from '../../public/svg.mjs';

test('M2: a moving round dash end stays within eight units of its resting position', () => {
  const path = 'site/art/badges/all-rounder.svg';
  const text = read(path);
  const { elements } = parsed(path, text);
  const glyph = byId(elements).get('glyph');
  const css = sheet(styles(text));
  for (const element of elements.filter(item => item.name === 'circle' && within(item, glyph))) {
    const attrs = element.attributes;
    const pattern = attrs.get('stroke-dasharray');
    if (!pattern) continue;
    const [dash, gap] = pattern.split(/[ ,]+/).map(Number);
    const period = dash + gap;
    const radius = Number(attrs.get('r'));
    const length = Number(attrs.get('pathLength') ?? 2 * Math.PI * radius);
    const rest = Number(attrs.get('stroke-dashoffset') ?? 0);
    const selector = '#' + attrs.get('id');
    const rules = css.rules.filter(rule => rule.selectors.includes(selector));
    const names = new Set(rules.flatMap(rule => animations(rule.decls)).map(animation => animation.name));
    for (const frame of css.frames) {
      if (!names.has(frame.selectors[0].split(' ')[1])) continue;
      const offset = new Map(frame.decls).get('stroke-dashoffset');
      if (offset === undefined) continue;
      // A continuous sweep to this offset passes through its midpoint. Give either resting cap credit.
      const shift = Math.abs(Number(offset) - rest) / 2;
      for (const cap of [0, dash]) {
        const distances = [0, dash].map(other => {
          const wrapped = Math.abs(cap + shift - other) % period;
          return Math.min(wrapped, period - wrapped);
        });
        const angle = Math.min(...distances) * 2 * Math.PI / length;
        const displacement = 2 * radius * Math.sin(angle / 2);
        assert.ok(displacement <= 8, 'nearest resting dash end is ' + displacement.toFixed(2) + ' units away');
      }
    }
  }
});
