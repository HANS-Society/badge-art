import assert from 'node:assert/strict';
import test from 'node:test';
import { badges, levels, residencies } from '../../../site/data/badges.js';

// The gallery module builds its page on import. Record its elements without fetching images from a browser.
class Element extends EventTarget {
  constructor(tag) {
    super();
    this.tag = tag;
    this.dataset = {};
    this.attributes = new Map();
    this.children = [];
    this.className = '';
    this.classList = { add: name => { this.className += ' ' + name; } };
  }

  append(...children) {
    this.children.push(...children);
  }

  setAttribute(name, value) {
    this.attributes.set(name, value);
  }

  all(tag) {
    return this.children.flatMap(child => [...(child.tag === tag ? [child] : []), ...child.all(tag)]);
  }
}

test('the gallery uses the same badge at each size and counts a failed asset only once across its copies', async t => {
  const sections = new Map(['#badges', '#levels', '#residency', '#count'].map(id => [id, new Element('section')]));
  const media = Object.assign(new EventTarget(), { matches: false });
  const document = { createElement: tag => new Element(tag), querySelector: id => sections.get(id) };
  const oldDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const oldMatchMedia = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia');
  t.after(() => {
    if (oldDocument) Object.defineProperty(globalThis, 'document', oldDocument);
    else delete globalThis.document;
    if (oldMatchMedia) Object.defineProperty(globalThis, 'matchMedia', oldMatchMedia);
    else delete globalThis.matchMedia;
  });
  globalThis.document = document;
  globalThis.matchMedia = query => {
    assert.equal(query, '(prefers-reduced-motion: reduce)');
    return media;
  };
  await import('../../../site/gallery.js');

  const count = sections.get('#count');
  assert.equal(count.textContent, '21 of 21 pictures shown');
  for (const [i, badge] of badges.entries()) {
    const card = sections.get('#badges').children[i];
    assert.equal(card.dataset.badge, badge.id);
    const figures = card.all('figure');
    const sizes = [160, 56, 28, 160, 56, 28, ...(badge.tiers ? [56, 56, 56] : [])];
    assert.equal(figures.length, sizes.length);
    for (const [j, figure] of figures.entries()) {
      const [image] = figure.all('img');
      assert.equal(image.src, 'art/badges/' + badge.id + '.svg');
      assert.deepEqual([image.width, image.height], [sizes[j], sizes[j]]);
      assert.equal(figure.className.split(/\s+/).includes('is-locked'), j >= 3 && j < 6);
    }
  }
  for (const [folder, records] of [['levels', levels], ['residency', residencies]]) {
    const rows = sections.get('#' + folder).children;
    assert.equal(rows.length, records.length);
    for (const [i, row] of rows.entries()) {
      const images = row.all('img');
      assert.deepEqual(images.map(image => [image.width, image.height]), [[20, 20], [40, 40]]);
      assert.ok(images.every(image => image.src === 'art/' + folder + '/' + records[i].id + '.svg'));
    }
  }
  const first = sections.get('#badges').children.find(card => card.dataset.badge === 'first-task');
  for (const image of first.all('img')) {
    image.dispatchEvent(new Event('error'));
    assert.equal(count.textContent, '20 of 21 pictures shown');
    assert.equal(image.src, '../reference/badge-frame.svg');
  }
  media.matches = true;
  media.dispatchEvent(new Event('change'));
  assert.equal(count.textContent, '20 of 21 pictures shown · reduced motion is on');
});
