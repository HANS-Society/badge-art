import assert from 'node:assert/strict';
import test from 'node:test';
import { animations, blocks, byId, parsed, read, sheet, styles, within } from '../public/svg.mjs';

const names = ['top-marks', 'guardian', 'pioneer', 'factory-top-3', 'society-top-3', 'hub-voice'];
const reference = parsed('reference/badge-frame.svg', read('reference/badge-frame.svg'));
const frameParts = byId(reference.elements);

// In reduced motion, both the ordinary rules and the accessibility override participate in the cascade.
// Keep their source order and importance, which the public stylesheet helper discards.
function motionRules(css) {
  const rules = [];
  for (const { head, body } of blocks(css)) {
    if (/^@(?:media|supports)\b/i.test(head)) {
      if (!/prefers-reduced-motion\s*:\s*no-preference/i.test(head)) rules.push(...motionRules(body));
    } else if (!head.startsWith('@')) {
      const selectors = head.split(',').map(s => s.trim().replace(/\s+/g, ' '));
      for (const value of body.split(';')) {
        const decl = /^\s*animation(?:-name)?\s*:\s*(.*?)\s*(!\s*important)?\s*$/is.exec(value);
        if (decl) rules.push({ selectors, value: decl[1].trim(), important: Boolean(decl[2]) });
      }
    }
  }
  return rules;
}

for (const name of names) {
  const path = 'site/art/badges/' + name + '.svg';

  test(name + ' disables motion after accounting for selector weight, importance and order', () => {
    const css = styles(read(path));
    const selectors = sheet(css).rules.filter(rule => animations(rule.decls).length).flatMap(rule => rule.selectors);
    const rules = motionRules(css);
    assert.ok(selectors.length > 0);
    for (const selector of new Set(selectors)) {
      let winningWeight = -1;
      let winner;
      for (const rule of rules) {
        const exact = rule.selectors.includes(selector);
        if (!exact && !rule.selectors.includes('*')) continue;
        const weight = (rule.important ? 2 : 0) + (exact ? 1 : 0);
        if (weight >= winningWeight) {
          winningWeight = weight;
          winner = rule.value;
        }
      }
      assert.equal(winner?.toLowerCase(), 'none', 'still animated under reduced motion: ' + selector);
    }
  });

  test(name + ' paints the frame in reference order and keeps every gradient in its definitions', () => {
    const { elements, root } = parsed(path, read(path));
    const parts = elements.filter(element => frameParts.has(element.attributes.get('id')));
    assert.deepEqual(parts.map(element => element.attributes.get('id')), [...frameParts.keys()]);
    for (const part of parts) {
      const original = frameParts.get(part.attributes.get('id'));
      if (original.parent === reference.root) assert.equal(part.parent, root);
      else assert.equal(part.parent.name, original.parent.name);
    }
  });

  test(name + ' keeps the glyph legible with one fill accent and the inherited round line work', () => {
    const { elements } = parsed(path, read(path));
    const glyph = byId(elements).get('glyph');
    const art = elements.filter(element => element !== glyph && within(element, glyph));
    let accents = 0;
    for (const { name: tag, attributes } of art) {
      const fill = attributes.get('fill');
      if (fill && fill !== 'none' && fill !== 'transparent') accents += 1;
      assert.notEqual(tag, 'text');
      if (attributes.has('stroke-width')) assert.equal(Number(attributes.get('stroke-width')), 3);
      for (const key of ['stroke-linecap', 'stroke-linejoin']) {
        if (attributes.has(key)) assert.equal(attributes.get(key), 'round');
      }
    }
    assert.ok(accents <= 1, accents + ' filled glyph elements');
  });
}

// M2: the guardian's glint lights the crest in place; no glyph part slides along a path or moves away from rest.
test('guardian glint travels no more than eight units from rest', () => {
  const path = 'site/art/badges/guardian.svg';
  const text = read(path);
  const { elements } = parsed(path, text);
  const glyph = byId(elements).get('glyph');
  const css = sheet(styles(text));
  let animated = 0;
  for (const element of elements.filter(part => part === glyph || within(part, glyph))) {
    const attrs = element.attributes;
    const selectors = (attrs.get('class') ?? '').split(/\s+/).filter(Boolean).map(name => '.' + name);
    if (attrs.has('id')) selectors.push('#' + attrs.get('id'));
    const decls = css.rules.filter(rule => rule.selectors.some(selector => selectors.includes(selector)))
      .flatMap(rule => rule.decls);
    for (const animation of animations(decls)) {
      animated += 1;
      const frames = css.frames.filter(frame => frame.selectors[0].split(' ')[1] === animation.name);
      assert.ok(frames.length > 0, 'no keyframes for ' + animation.name);
      for (const [key, value] of frames.flatMap(frame => frame.decls)) {
        assert.notEqual(key, 'transform', animation.name + ' moves the glyph with a transform');
        assert.notEqual(key, 'offset-distance', animation.name + ' moves the glyph along a path');
        if (key !== 'stroke-dashoffset') continue;
        // A dash's ends move along the path by the change in offset, which bounds the distance they travel.
        const rest = Number(attrs.get('stroke-dashoffset') ?? 0);
        const travel = Math.abs(Number(value) - rest);
        assert.ok(travel <= 8, animation.name + ' slides a dash ' + travel + ' units from rest');
      }
    }
  }
  assert.ok(animated > 0, 'the guardian glyph has no move');
});
