import assert from 'node:assert/strict';
import test from 'node:test';
import { animations, byId, parsed, read, sheet, styles, within } from '../../public/svg.mjs';

function motion(icon) {
  const path = 'site/art/residency/' + icon + '.svg';
  const text = read(path);
  const { elements } = parsed(path, text);
  const css = sheet(styles(text));
  const parts = byId(elements);
  const tracks = [];
  for (const rule of css.rules) {
    for (const selector of rule.selectors) {
      const part = selector.startsWith('#') ? parts.get(selector.slice(1)) : null;
      if (!part) continue;
      for (const animation of animations(rule.decls)) {
        const stops = new Map();
        for (const frame of css.frames) {
          const [header, ...more] = frame.selectors;
          const [, name, first] = header.split(' ');
          if (name !== animation.name) continue;
          for (const stop of [first, ...more]) {
            const percent = stop === 'from' ? 0 : stop === 'to' ? 100 : parseFloat(stop);
            stops.set(percent, new Map([...(stops.get(percent) ?? []), ...frame.decls]));
          }
        }
        tracks.push({ part, stops, settings: new Map(rule.decls), elements });
      }
    }
  }
  return tracks;
}

test('the held still and the loop seam use the same window and star fill', () => {
  for (const icon of ['permanent', 'citizen']) {
    for (const { part, stops, settings } of motion(icon)) {
      const rest = settings.get('fill') ?? part.attributes.get('fill');
      if (!rest) continue;
      for (const stop of [0, 100]) {
        const fill = stops.get(stop)?.get('fill') ?? rest;
        assert.equal(fill.toLowerCase(), rest.toLowerCase(), icon + ' at ' + stop + '%');
      }
    }
  }
});

test('rotating a needle tip or key bow stays within the four-unit travel limit', () => {
  for (const icon of ['visitor', 'temp']) {
    for (const { part, stops, settings, elements } of motion(icon)) {
      const pivot = /^([.\d-]+)px\s+([.\d-]+)px$/.exec(settings.get('transform-origin') ?? '');
      if (!pivot) continue;
      const [, ox, oy] = pivot.map(Number);
      const radii = [];
      for (const shape of elements.filter(node => within(node, part))) {
        const a = shape.attributes;
        if (shape.name === 'circle') {
          radii.push(Math.hypot(Number(a.get('cx')) - ox, Number(a.get('cy')) - oy) + Number(a.get('r')));
        } else if (shape.name === 'path') {
          const move = /^M([\d.-]+)[ ,]+([\d.-]+)/.exec(a.get('d') ?? '');
          if (move) radii.push(Math.hypot(Number(move[1]) - ox, Number(move[2]) - oy));
        }
      }
      for (const values of stops.values()) {
        const rotate = /^rotate\(([-.\d]+)deg\)$/.exec(values.get('transform') ?? '');
        if (!rotate || radii.length === 0) continue;
        const chord = 2 * Math.max(...radii) * Math.abs(Math.sin(Number(rotate[1]) * Math.PI / 360));
        assert.ok(chord <= 4, icon + ' travels ' + chord + ' units');
      }
    }
  }
});

test('the founder star breathes back to its resting size without changing the surrounding ring', () => {
  for (const { part, stops, elements } of motion('founder')) {
    const scales = [...stops].map(([percent, values]) => [percent, values.get('transform')]);
    if (!scales.some(([, value]) => value?.startsWith('scale('))) continue;
    assert.ok(!elements.some(e => e.name === 'circle' && within(e, part)), 'star scale also moves the ring');
    for (const [percent, value] of scales) {
      if (percent === 0 || percent === 100) assert.match(value, /^(?:none|scale\(1(?:\.0+)?\))$/);
    }
  }
});
