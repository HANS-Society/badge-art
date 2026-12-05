import assert from 'node:assert/strict';
import test from 'node:test';
import { PALETTE, byId, colour, declarations, parsed, read, sheet, styles } from '../../public/svg.mjs';

const files = [
  ...[0, 1, 2, 3].map(n => 'levels/level-' + n),
  ...['visitor', 'temp', 'permanent', 'citizen', 'founder'].map(id => 'residency/' + id),
];
const paintKeys = new Set(['fill', 'stroke', 'color', 'stop-color', 'flood-color', 'lighting-color']);

for (const file of files) {
  test(file + ' keeps individual paints valid at rest, in the timeline and under reduced motion', () => {
    const path = 'site/art/' + file + '.svg';
    const text = read(path);
    const { elements } = parsed(path, text);
    const targets = byId(elements);
    const css = sheet(styles(text));
    const values = [...css.rules, ...css.reduced, ...css.frames].flatMap(rule => rule.decls);
    for (const part of elements) values.push(...part.attributes, ...declarations(part.attributes.get('style') ?? ''));
    for (const [key, raw] of values) {
      if (!paintKeys.has(key.toLowerCase())) continue;
      const value = raw.trim();
      if (/^(none|currentcolor|transparent)$/i.test(value)) continue;
      const url = /^url\(\s*(['"]?)#([^)'"]+?)\1\s*\)$/i.exec(value);
      if (url) {
        assert.ok(targets.has(url[2]), file + ' has a missing paint reference ' + url[2]);
      } else {
        const hex = /^#([a-f\d]{3}|[a-f\d]{4}|[a-f\d]{6}|[a-f\d]{8})$/i.exec(value);
        assert.ok(hex && PALETTE.includes(colour(hex[1])), file + ' ' + key + '=' + value);
      }
    }
  });
}
