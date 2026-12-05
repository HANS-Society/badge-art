import assert from 'node:assert/strict';
import { test } from 'node:test';
import { byId, ids, parse, read, sheet, styles } from '../../public/svg.mjs';

const badges = ['first-task', 'first-bug', 'builder', 'bug-hunter', 'all-rounder', 'on-a-roll'];
const frame = parse(read('reference/badge-frame.svg'));
const frameIds = ids(frame.elements);
const reference = byId(frame.elements);

test('F2: the frame parts retain their paint order and their places on the SVG or in defs', () => {
  for (const badge of badges) {
    const { elements, root } = parse(read('site/art/badges/' + badge + '.svg'));
    const parts = elements.filter(node => reference.has(node.attributes.get('id')));
    assert.deepEqual(ids(parts), frameIds, badge);
    for (const node of parts) {
      const id = node.attributes.get('id');
      if (reference.get(id).parent === frame.root) assert.equal(node.parent, root, badge + ' ' + id);
      else assert.equal(node.parent?.name, 'defs', badge + ' ' + id);
    }
  }
});

test('F2: stylesheet selectors name ids or classes and leave the fixed frame parts alone', () => {
  const fixedIds = new Set(frameIds.filter(id => id !== 'glyph' && id !== 'sheen'));
  for (const badge of badges) {
    const css = sheet(styles(read('site/art/badges/' + badge + '.svg')));
    for (const rule of [...css.rules, ...css.reduced]) {
      for (const selector of rule.selectors) {
        if (selector === '*') {
          assert.ok(css.reduced.includes(rule), badge + ' has an unrestricted universal selector');
          assert.ok(rule.decls.every(([key]) => key === 'animation'), badge + ' resets unrelated properties');
        } else {
          assert.match(selector, /[#.][\w-]+/, badge + ': ' + selector);
          for (const [, id] of selector.matchAll(/#([\w-]+)/g)) assert.ok(!fixedIds.has(id), badge + ': ' + selector);
        }
      }
    }
  }
});
