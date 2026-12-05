import assert from 'node:assert/strict';
import { test } from 'node:test';
import { byId, colour, declarations, PALETTE, parsed, read, sheet, styles, within } from '../../public/svg.mjs';

const badges = ['top-marks', 'guardian', 'pioneer', 'factory-top-3', 'society-top-3', 'hub-voice'];
const paintKeys = new Set(['color', 'fill', 'stroke', 'stop-color', 'lighting-color', 'flood-color']);
const frozenIds = new Set(['plate', 'rim', 'glow', 'g-glow', 'g-rim', 'g-plate', 'g-sheen', 'c-plate']);

for (const badge of badges) {
  const path = 'site/art/badges/' + badge + '.svg';

  test(badge + ': page styles cannot directly target the fixed frame or one of its classes', () => {
    const text = read(path);
    const { elements } = parsed(path, text);
    const fixedParts = elements.filter(e => frozenIds.has(e.attributes.get('id')));
    const frameClasses = new Set(elements.filter(e => fixedParts.some(part => within(e, part)))
      .flatMap(e => (e.attributes.get('class') ?? '').split(/\s+/)).filter(Boolean));
    const css = sheet(styles(text));
    for (const rule of [...css.rules, ...css.reduced]) {
      for (const selector of rule.selectors) {
        if (selector === '*') {
          assert.ok(css.reduced.includes(rule) && rule.decls.every(([key]) => key === 'animation'), selector);
          continue;
        }
        assert.match(selector, /[#.][\w-]+/);
        for (const [, id] of selector.matchAll(/#([\w-]+)/g)) assert.ok(!frozenIds.has(id), selector);
        const directClass = /^\.([\w-]+)$/.exec(selector);
        if (directClass) assert.ok(!frameClasses.has(directClass[1]), selector);
      }
    }
  });

  test(badge + ': all paint declarations resolve as a single permitted paint, including reduced mode', () => {
    const text = read(path);
    const { elements } = parsed(path, text);
    const targets = byId(elements);
    const css = sheet(styles(text));
    const values = [...css.rules, ...css.reduced, ...css.frames].flatMap(rule => rule.decls);
    for (const e of elements) values.push(...e.attributes, ...declarations(e.attributes.get('style') ?? ''));
    for (const [name, value] of values) {
      if (!paintKeys.has(name) || ['none', 'transparent', 'currentColor'].includes(value)) continue;
      const target = /^url\(\s*(['"]?)#([\w-]+)\1\s*\)$/.exec(value);
      if (target) assert.ok(targets.has(target[2]), name + ': ' + value);
      else {
        assert.match(value, /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i, name);
        assert.ok(PALETTE.includes(colour(value.slice(1))), name + ': ' + value);
      }
    }
  });
}
