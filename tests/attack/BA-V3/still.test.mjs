import assert from 'node:assert/strict';
import test from 'node:test';
import { byId, declarations, parsed, read, sheet, styles, within } from '../../public/svg.mjs';

function picture(path) {
  const text = read(path);
  const { elements } = parsed(path, text);
  const css = sheet(styles(text));
  return { elements, named: byId(elements), rules: [...css.rules, ...css.reduced] };
}

const reference = picture('reference/first-task.svg');
const badge = picture('site/art/badges/first-task.svg');

// Resolve the direct class and id rules used on the glyph, plus inherited presentation attributes.
function reducedPaint(picture, node) {
  const parts = [];
  for (let part = node; part; part = part.parent) parts.unshift(part);
  const paint = { fill: 'black', stroke: 'none', fillAlpha: 1, strokeAlpha: 1, width: 1, groupAlpha: 1 };
  for (const part of parts) {
    const names = (part.attributes.get('class') ?? '').split(/\s+/).filter(Boolean).map(name => '.' + name);
    if (part.attributes.has('id')) names.push('#' + part.attributes.get('id'));
    const rules = picture.rules.filter(rule => rule.selectors.some(selector => names.includes(selector)));
    const props = new Map([...part.attributes, ...rules.flatMap(rule => rule.decls),
      ...declarations(part.attributes.get('style') ?? '')]);
    for (const key of ['fill', 'stroke']) if (props.has(key)) paint[key] = props.get(key).toLowerCase();
    for (const [prop, key] of [['fill-opacity', 'fillAlpha'], ['stroke-opacity', 'strokeAlpha'],
      ['stroke-width', 'width']]) {
      if (props.has(prop)) paint[key] = Number(props.get(prop));
    }
    paint.groupAlpha *= props.get('display') === 'none' ? 0 : Number(props.get('opacity') ?? 1);
  }
  return paint;
}

test('M4: the reduced tile and check retain the reference paints through the full chain of parent elements', () => {
  for (const id of ['first-task-tile', 'first-task-check']) {
    assert.deepEqual(reducedPaint(badge, badge.named.get(id)), reducedPaint(reference, reference.named.get(id)), id);
  }
  const glyph = badge.named.get('glyph');
  for (const node of badge.elements.filter(e => e.name === 'path' && within(e, glyph))) {
    if (reference.named.has(node.attributes.get('id'))) continue;
    const paint = reducedPaint(badge, node);
    assert.ok(paint.fill === 'none' || paint.fill === 'transparent' || paint.fillAlpha * paint.groupAlpha === 0,
      'an added stroke fills the interior of the check at rest');
  }
});

test('G1: the dashed ink follows the same two legs, with the same stroke as the reference check', () => {
  const glyph = badge.named.get('glyph');
  const check = reference.named.get('first-task-check');
  const expected = reducedPaint(reference, check);
  const legs = vertices(check.attributes.get('d'));
  const on = (point, a, b) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const [x, y] = [point[0] - a[0], point[1] - a[1]];
    const dot = x * dx + y * dy;
    return Math.abs(x * dy - y * dx) < 0.01 && dot >= -0.01 && dot <= dx * dx + dy * dy + 0.01;
  };
  for (const path of badge.elements.filter(node => node.name === 'path' && within(node, glyph))) {
    if (!path.attributes.has('pathLength') || !path.attributes.has('stroke-dasharray')) continue;
    const points = vertices(path.attributes.get('d'));
    if (points === null) continue;
    for (let i = 1; i < points.length; i++) {
      assert.ok(legs.slice(1).some((b, j) => on(points[i - 1], legs[j], b) && on(points[i], legs[j], b)),
        'the ink segment leaves the check');
    }
    const { stroke, width } = reducedPaint(badge, path);
    assert.equal(stroke, expected.stroke);
    assert.equal(width, expected.width);
  }
});

// The fixed check and its straight segments can use either absolute or relative line coordinates.
function vertices(d) {
  const points = [];
  let x = 0, y = 0;
  for (const [, op, coords] of d.matchAll(/([a-z])([^a-z]*)/gi)) {
    if (!/^[mlhv]$/i.test(op)) return null;
    const values = coords.match(/[-+]?(?:\d*\.)?\d+/g)?.map(Number) ?? [];
    const relative = op === op.toLowerCase();
    for (let i = 0; i < values.length;) {
      if (!/^v$/i.test(op)) x = (relative ? x : 0) + values[i++];
      if (!/^h$/i.test(op)) y = (relative ? y : 0) + values[i++];
      points.push([x, y]);
    }
  }
  return points;
}
