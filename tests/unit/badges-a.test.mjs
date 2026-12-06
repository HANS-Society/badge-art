import assert from 'node:assert/strict';
import test from 'node:test';
import { animations, byId, parsed, read, sheet, styles, within } from '../public/svg.mjs';

const names = ['first-task', 'first-bug', 'builder', 'bug-hunter', 'all-rounder', 'on-a-roll'];
const framePath = 'reference/badge-frame.svg';
const frame = parsed(framePath, read(framePath));
const frameParts = byId(frame.elements);

for (const name of names) {
  const path = 'site/art/badges/' + name + '.svg';

  test(name + ' keeps the reference drawing order and its definitions in place', () => {
    const { elements, root } = parsed(path, read(path));
    const shared = elements.filter(element => frameParts.has(element.attributes.get('id')));
    assert.deepEqual(shared.map(element => element.attributes.get('id')), [...frameParts.keys()]);
    for (const element of shared) {
      const original = frameParts.get(element.attributes.get('id'));
      if (original.parent === frame.root) assert.equal(element.parent, root);
      else assert.equal(element.parent.name, original.parent.name);
    }
  });

  test(name + ' inherits the glyph line weight, rounded ends and joins and has at most one fill accent', () => {
    const { elements } = parsed(path, read(path));
    const glyph = byId(elements).get('glyph');
    const inside = elements.filter(element => element !== glyph && within(element, glyph));
    const accents = [];
    for (const { name: tag, attributes } of inside) {
      assert.notEqual(tag, 'text');
      if (attributes.has('stroke-width')) assert.equal(Number(attributes.get('stroke-width')), 3);
      for (const style of ['stroke-linejoin', 'stroke-linecap']) {
        if (attributes.has(style)) assert.equal(attributes.get(style), 'round');
      }
      const fill = attributes.get('fill');
      if (fill && !['none', 'transparent'].includes(fill)) accents.push(fill);
    }
    assert.ok(accents.length <= 1, 'glyph has multiple filled elements');
  });

  test(name + ' holds each animated property still through the last third of the loop', () => {
    const css = sheet(styles(read(path)));
    const used = new Set(css.rules.flatMap(rule => animations(rule.decls)).map(animation => animation.name));
    assert.ok(used.size > 0);
    const tracks = new Map();
    for (const { selectors: [head, ...rest], decls } of css.frames) {
      const [, animation, first] = /^@keyframes\s+(\S+)\s+(.+)$/i.exec(head);
      if (!used.has(animation)) continue;
      for (const stop of [first, ...rest]) {
        const percent = stop === 'from' ? 0 : stop === 'to' ? 100 : Number.parseFloat(stop);
        for (const [property, value] of decls) {
          if (property === 'animation-timing-function') continue;
          const key = animation + ' ' + property;
          if (!tracks.has(key)) tracks.set(key, new Map());
          tracks.get(key).set(percent, value);
        }
      }
    }
    assert.ok(tracks.size > 0);
    for (const [track, values] of tracks) {
      const stops = [...values].sort(([a], [b]) => a - b);
      for (let index = 1; index < stops.length; index += 1) {
        const [percent, value] = stops[index];
        if (percent > 200 / 3) assert.equal(value, stops[index - 1][1], track + ' still changes at ' + percent + '%');
      }
    }
  });
}

test('reduced motion stops each animated selector at the same specificity', () => {
  for (const name of names) {
    const css = sheet(styles(read('site/art/badges/' + name + '.svg')));
    const stopsAnimation = ([key, value]) => key === 'animation' && value === 'none';
    const stopped = css.reduced.filter(rule => rule.decls.some(stopsAnimation));
    const selectors = new Set(stopped.flatMap(rule => rule.selectors));
    for (const rule of css.rules.filter(rule => animations(rule.decls).length)) {
      for (const selector of rule.selectors) assert.ok(selectors.has(selector), name + ' still moves on ' + selector);
    }
  }
});

// M2: a dashed ring may only seem to turn. Follow every round dash end through the whole sweep and require it to
// stay within eight units of some resting dash end, since the dashes look alike.
test('all-rounder ring dash ends stay within eight units of a resting end throughout the sweep', () => {
  const path = 'site/art/badges/all-rounder.svg';
  const text = read(path);
  const { elements } = parsed(path, text);
  const glyph = byId(elements).get('glyph');
  const css = sheet(styles(text));
  let checked = 0;
  for (const element of elements.filter(item => item.name === 'circle' && within(item, glyph))) {
    const attrs = element.attributes;
    const pattern = (attrs.get('stroke-dasharray') ?? '').split(/[ ,]+/).filter(Boolean).map(Number);
    if (pattern.length !== 2) continue;
    const [dash, gap] = pattern;
    const period = dash + gap;
    const radius = Number(attrs.get('r'));
    const length = Number(attrs.get('pathLength') ?? 2 * Math.PI * radius);
    const rest = Number(attrs.get('stroke-dashoffset') ?? 0);
    const selector = '#' + attrs.get('id');
    const rules = css.rules.filter(rule => rule.selectors.includes(selector));
    const names = new Set(rules.flatMap(rule => animations(rule.decls)).map(animation => animation.name));
    const offsets = css.frames.filter(frame => names.has(frame.selectors[0].split(' ')[1]))
      .map(frame => new Map(frame.decls).get('stroke-dashoffset')).filter(value => value !== undefined).map(Number);
    if (!offsets.length) continue;
    const low = Math.min(rest, ...offsets), high = Math.max(rest, ...offsets);
    const restingEnds = [0, dash];
    for (let step = 0; step <= 400; step += 1) {
      const shift = rest - (low + (high - low) * step / 400);
      for (const end of restingEnds) {
        const nearest = Math.min(...restingEnds.map(other => {
          const wrapped = (((end + shift - other) % period) + period) % period;
          return Math.min(wrapped, period - wrapped);
        }));
        const displacement = 2 * radius * Math.sin(Math.PI * nearest / length);
        assert.ok(displacement <= 8, 'a dash end is ' + displacement.toFixed(2) + ' units from any resting end');
      }
    }
    checked += 1;
  }
  assert.ok(checked > 0, 'no animated dashed ring was checked');
});
