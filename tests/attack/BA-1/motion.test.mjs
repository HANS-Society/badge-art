import assert from 'node:assert/strict';
import test from 'node:test';
import { animations, read, sheet, styles } from '../../public/svg.mjs';

const badges = ['first-task', 'first-bug', 'builder', 'bug-hunter', 'all-rounder', 'on-a-roll'];

function tracks(frames, name) {
  const properties = new Map();
  for (const frame of frames) {
    const [header, ...rest] = frame.selectors;
    const [, owner, first] = header.split(' ');
    if (owner !== name) continue;
    for (const stop of [first, ...rest]) {
      const percent = stop === 'from' ? 0 : stop === 'to' ? 100 : parseFloat(stop);
      for (const [property, value] of frame.decls) {
        if (property === 'animation-timing-function') continue;
        if (!properties.has(property)) properties.set(property, new Map());
        properties.get(property).set(percent, value);
      }
    }
  }
  return [...properties.values()].map(values => [...values].sort(([a], [b]) => a - b));
}

test('the sheen completes its changes within the first third of every badge cycle', () => {
  for (const badge of badges) {
    const css = sheet(styles(read('site/art/badges/' + badge + '.svg')));
    const band = css.rules.filter(rule => rule.selectors.some(selector => selector.includes('#sheen ')));
    const motion = band.flatMap(rule => animations(rule.decls));
    assert.ok(motion.length, badge);
    for (const animation of motion) {
      let changes = 0;
      for (const values of tracks(css.frames, animation.name)) {
        for (let i = 1; i < values.length; i++) {
          if (values[i][1] === values[i - 1][1]) continue;
          changes++;
          assert.ok(values[i][0] <= 100 / 3, badge + ' sheen still changing into the glyph phase');
        }
        assert.equal(values[0][1], values.at(-1)[1], badge + ' sheen fails to return to rest');
      }
      assert.ok(changes, badge + ' sheen never changes');
    }
  }
});

test('glyph changes start after the sheen phase and finish before the final rest', () => {
  for (const badge of badges) {
    const css = sheet(styles(read('site/art/badges/' + badge + '.svg')));
    const bandRules = css.rules.filter(rule => rule.selectors.some(selector => selector.includes('#sheen ')));
    const changes = bandRules.flatMap(rule => animations(rule.decls)).flatMap(({ name }) =>
      tracks(css.frames, name).flatMap(values => values.filter((stop, i) => i && stop[1] !== values[i - 1][1])));
    const sheenEnd = Math.max(...changes.map(([percent]) => percent));
    const glyphRules = css.rules.filter(rule => rule.selectors.every(selector => !selector.includes('#sheen ')));
    const motion = glyphRules.flatMap(rule => animations(rule.decls));
    assert.ok(motion.length, badge);
    for (const animation of motion) {
      let changes = 0;
      for (const values of tracks(css.frames, animation.name)) {
        for (let i = 1; i < values.length; i++) {
          if (values[i][1] === values[i - 1][1]) continue;
          changes++;
          assert.ok(values[i - 1][0] >= sheenEnd, badge + ' glyph starts during the sheen phase');
          assert.ok(values[i][0] <= 200 / 3, badge + ' glyph extends into the rest phase');
        }
      }
      assert.ok(changes, badge + ' glyph never changes');
    }
  }
});

test('reduced-motion declarations come after the equal-specificity normal animations', () => {
  for (const badge of badges) {
    const css = styles(read('site/art/badges/' + badge + '.svg'));
    const media = css.search(/@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/);
    assert.ok(media >= 0, badge);
    const after = sheet(css.slice(media));
    assert.ok(after.reduced.some(rule => new Map(rule.decls).get('animation') === 'none'), badge);
    const resumed = after.rules.flatMap(rule => animations(rule.decls));
    assert.equal(resumed.length, 0, badge + ' declares a normal animation after the motion override');
  }
});
