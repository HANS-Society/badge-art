import assert from 'node:assert/strict';
import test from 'node:test';
import { animations, byId, parsed, read, sheet, styles, within } from '../../public/svg.mjs';

// Bound the length of an open sequence of relative quadratic curves by its control polygon.
function quadraticSpan(d) {
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d*\.)?\d+/g) ?? [];
  if (tokens[0] !== 'M' || tokens[3] !== 'q' || tokens.length < 8 || (tokens.length - 4) % 4) return null;
  const coordinates = tokens.slice(4).map(Number);
  if (!coordinates.every(Number.isFinite)) return null;
  let dx = 0, dy = 0, upperLength = 0;
  for (let i = 0; i < coordinates.length; i += 4) {
    const [cx, cy, x, y] = coordinates.slice(i, i + 4);
    upperLength += Math.hypot(cx, cy) + Math.hypot(x - cx, y - cy);
    dx += x;
    dy += y;
  }
  return { chord: Math.hypot(dx, dy), upperLength };
}

test('one continuously advancing glint cannot visit points over sixteen units apart', () => {
  const path = 'site/art/badges/guardian.svg';
  const text = read(path);
  const { elements } = parsed(path, text);
  const glyph = byId(elements).get('glyph');
  const css = sheet(styles(text));
  for (const element of elements.filter(e => e.name === 'path' && within(e, glyph))) {
    const attrs = element.attributes;
    const pattern = attrs.get('stroke-dasharray');
    const span = quadraticSpan(attrs.get('d') ?? '');
    if (!span || !pattern || attrs.has('pathLength')) continue;
    const [dash, gap] = pattern.split(/[ ,]+/).map(Number);
    if (!(dash > 0 && gap > span.upperLength)) continue;
    const selectors = (attrs.get('class') ?? '').split(/\s+/).map(name => '.' + name);
    selectors.push('#' + attrs.get('id'));
    const rules = css.rules.filter(rule => rule.selectors.some(selector => selectors.includes(selector)));
    for (const rule of rules) {
      if (rule.decls.some(([, value]) => /step-|steps\(/.test(value))) continue;
      for (const animation of animations(rule.decls)) {
        const frames = css.frames.filter(frame => frame.selectors[0].split(' ')[1] === animation.name);
        if (frames.some(frame => frame.decls.some(([key]) => key !== 'stroke-dashoffset'))) continue;
        const offsets = frames.flatMap(frame => frame.decls.map(([, value]) => Number(value)));
        const first = dash - Math.max(...offsets), last = dash - Math.min(...offsets);
        if (first > 2 || last < span.upperLength - 2) continue;
        // At two points of this sweep, the leading end is 2 units along the path from each endpoint.
        // Their distance is at least the endpoint chord minus 4, irrespective of the bend in the path.
        assert.ok(span.chord - 4 <= 16, 'visible glint visits points at least ' + (span.chord - 4) + ' units apart');
      }
    }
  }
});
