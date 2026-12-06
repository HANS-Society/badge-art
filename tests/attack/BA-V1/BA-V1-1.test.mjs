import assert from 'node:assert/strict';
import test from 'node:test';
import { animations, byId, parsed, read, sheet, styles } from '../../public/svg.mjs';

test('M2: a dash end drawing the check stays within eight units of a resting end', () => {
  const path = 'site/art/badges/first-task.svg';
  const svg = read(path);
  const check = byId(parsed(path, svg).elements).get('first-task-check');
  const d = check.attributes.get('d') ?? '';
  const tokens = d.match(/[+-]?(?:\d*\.\d+|\d+\.?)(?:e[+-]?\d+)?|[a-z]/gi) ?? [];
  if (tokens.length !== 8 || tokens[0] !== 'M' || tokens[3] !== 'l') return;
  const [dx1, dy1, dx2, dy2] = tokens.slice(4).map(Number);
  if (![dx1, dy1, dx2, dy2].every(Number.isFinite)) return;
  const first = Math.hypot(dx1, dy1);
  const second = Math.hypot(dx2, dy2);
  const middle = first + second / 2;
  const css = sheet(styles(svg));
  const rules = css.rules.filter(rule => rule.selectors.includes('#first-task-check'));
  for (const { name } of rules.flatMap(rule => animations(rule.decls))) {
    const frames = css.frames.filter(frame => frame.selectors[0].split(' ')[1] === name);
    const declarations = [...rules, ...frames].flatMap(rule => rule.decls);
    if (declarations.some(([key, value]) => /opacity|visibility|display/.test(key) || /step-|steps\(/.test(value))) {
      continue;
    }
    const patterns = new Set(frames.flatMap(frame => frame.decls.filter(([k]) => k === 'stroke-dasharray')
      .map(([, value]) => value)));
    if (patterns.size !== 1) continue;
    const [dash, gap] = [...patterns][0].trim().split(/[\s,]+/).map(Number);
    const offsets = frames.map(frame => new Map(frame.decls).get('stroke-dashoffset'))
      .filter(value => value !== undefined).map(Number);
    // The full check at rest is a single uninterrupted dash. Its only round ends are at the two path endpoints.
    if (dash < first + second || gap < first + second || !offsets.includes(0)) continue;
    const requiredOffset = dash - middle;
    if (requiredOffset < Math.min(...offsets) || requiredOffset > Math.max(...offsets)) continue;
    // The moving dash ends halfway along the second leg when offset = dash - middle.
    const fromStart = Math.hypot(dx1 + dx2 / 2, dy1 + dy2 / 2);
    const fromEnd = second / 2;
    const nearest = Math.min(fromStart, fromEnd);
    assert.ok(nearest <= 8, 'the visible end is ' + nearest.toFixed(2) + ' units from the nearest resting end');
  }
});
