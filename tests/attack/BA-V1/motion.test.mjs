import assert from 'node:assert/strict';
import test from 'node:test';
import { badges, levels, residencies } from '../../../site/data/badges.js';
import { animations, byId, parsed, read, sheet, styles, time } from '../../public/svg.mjs';

function matchesPart(element, part) {
  if (part === '*') return true;
  if (part.startsWith('#')) return element.attributes.get('id') === part.slice(1);
  if (part.startsWith('.')) return (element.attributes.get('class') ?? '').split(/\s+/).includes(part.slice(1));
  return element.name === part;
}

function matches(element, selector) {
  const parts = selector.split(/\s+/);
  if (!matchesPart(element, parts.pop())) return false;
  for (const part of parts.reverse()) {
    element = element.parent;
    while (element && !matchesPart(element, part)) element = element.parent;
    if (!element) return false;
  }
  return true;
}

test('every timeline reaches an SVG element that also receives a reduced-motion reset', () => {
  for (const [folder, items] of [['badges', badges], ['levels', levels], ['residency', residencies]]) {
    for (const { id } of items) {
      const path = 'site/art/' + folder + '/' + id + '.svg';
      const svg = read(path);
      const { elements } = parsed(path, svg);
      const css = sheet(styles(svg));
      for (const rule of css.rules.filter(rule => animations(rule.decls).length)) {
        for (const selector of rule.selectors) {
          const targets = elements.filter(element => matches(element, selector));
          assert.ok(targets.length, id + ': no artwork matches ' + selector);
          for (const element of targets) {
            const decls = css.reduced.filter(r => r.selectors.some(s => matches(element, s))).flatMap(r => r.decls);
            assert.ok(decls.some(([key, value]) => key === 'animation' && value === 'none'), id + ': ' + selector);
          }
        }
      }
    }
  }
});

test('All-rounder advances one third of a turn and finishes on its resting dash pattern', () => {
  const path = 'site/art/badges/all-rounder.svg';
  const svg = read(path);
  const { elements } = parsed(path, svg);
  const ring = byId(elements).get('all-rounder-ring');
  const css = sheet(styles(svg));
  const decls = css.rules.filter(r => r.selectors.some(s => matches(ring, s))).flatMap(r => r.decls);
  const [timeline] = animations(decls);
  const offsets = css.frames.filter(f => f.selectors[0].split(' ')[1] === timeline.name)
    .map(f => Number(new Map(f.decls).get('stroke-dashoffset')));
  const period = ring.attributes.get('stroke-dasharray').split(/[\s,]+/).reduce((sum, size) => sum + Number(size), 0);
  const shift = Math.max(...offsets) - Math.min(...offsets);
  assert.equal(shift * 3, Number(ring.attributes.get('pathLength')));
  assert.equal(shift % period, 0);
});

test('Guardian lights its separate crest segments in spatial order and settles before the rest third', () => {
  const path = 'site/art/badges/guardian.svg';
  const svg = read(path);
  const css = sheet(styles(svg));
  const glyph = byId(parsed(path, svg).elements).get('glyph');
  const glints = glyph.children.filter(e => e.attributes.has('stroke-dashoffset')).map(element => {
    const decls = css.rules.filter(r => r.selectors.some(s => matches(element, s))).flatMap(r => r.decls);
    const settings = new Map(decls);
    const [animation] = animations(decls);
    const delay = time(settings.get('animation-delay') ?? '0s');
    const stops = css.frames.filter(f => f.selectors[0].split(' ')[1] === animation.name)
      .flatMap(f => {
        const opacity = Number(new Map(f.decls).get('stroke-opacity'));
        return f.selectors.map(s => [parseFloat(s.split(' ').at(-1)), opacity]);
      })
      .sort(([a], [b]) => a - b);
    const peak = stops.findLastIndex(([, opacity]) => opacity > 0);
    assert.ok(peak >= 0 && peak + 1 < stops.length);
    assert.ok(delay + stops[peak + 1][0] * animation.ms / 100 <= animation.ms * 2 / 3);
    assert.equal(Number(element.attributes.get('stroke-opacity')), 0);
    const along = -Number(element.attributes.get('stroke-dashoffset'));
    return { along, peak: delay + stops[peak][0] * animation.ms / 100 };
  }).sort((a, b) => a.along - b.along);
  assert.ok(glints.length > 1);
  for (let i = 1; i < glints.length; i++) {
    assert.ok(glints[i].along > glints[i - 1].along && glints[i].peak > glints[i - 1].peak);
  }
});
