import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PALETTE, byId, colour, declarations as cssDeclarations, parsed, read, sheet, styles,
} from '../../public/svg.mjs';

const badges = ['first-task', 'first-bug', 'builder', 'bug-hunter', 'all-rounder', 'on-a-roll'];
const paint = new Set(['fill', 'stroke', 'stop-color', 'flood-color', 'lighting-color', 'color']);

for (const badge of badges) {
  test(badge + ' uses a single permitted paint in each SVG and CSS declaration', () => {
    const path = 'site/art/badges/' + badge + '.svg';
    const source = read(path);
    const { elements } = parsed(path, source);
    const ids = byId(elements);
    const css = sheet(styles(source));
    const declarations = [
      ...elements.flatMap(element => [
        ...element.attributes, ...cssDeclarations(element.attributes.get('style') ?? ''),
      ]),
      ...[...css.rules, ...css.frames, ...css.reduced].flatMap(rule => rule.decls),
    ];
    for (const [property, raw] of declarations) {
      if (!paint.has(property.toLowerCase())) continue;
      const value = raw.trim();
      if (/^(?:none|transparent|currentcolor)$/i.test(value)) continue;
      const ref = /^url\(\s*(['"]?)#([^\s)'"]+)\1\s*\)$/i.exec(value);
      if (ref) {
        assert.ok(ids.has(ref[2]), badge + ' missing paint reference ' + ref[2]);
        continue;
      }
      const hex = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(value);
      assert.ok(hex && PALETTE.includes(colour(hex[1])), badge + ' ' + property + '=' + value);
    }
  });
}
