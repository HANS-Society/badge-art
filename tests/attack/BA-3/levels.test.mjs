import assert from 'node:assert/strict';
import test from 'node:test';
import {
  animations, blocks, byId, colour, declarations, parsed, read, sheet, styles, time,
} from '../../public/svg.mjs';

const ids = ['step-1', 'step-2', 'step-3'];
const reference = parsed('reference/level-2.svg', read('reference/level-2.svg'));

function inherited(element, name) {
  for (let node = element; node; node = node.parent) {
    if (node.attributes.has(name)) return node.attributes.get(name);
  }
}

test('all level chevrons retain the line width, caps, joins and fill of the reference', () => {
  for (let level = 0; level <= 3; level += 1) {
    const path = 'site/art/levels/level-' + level + '.svg';
    const mine = byId(parsed(path, read(path)).elements);
    for (const id of ids) {
      for (const key of ['stroke-width', 'stroke-linecap', 'stroke-linejoin', 'fill']) {
        assert.equal(inherited(mine.get(id), key), inherited(byId(reference.elements).get(id), key), path + ': ' + key);
      }
    }
  }
});

// Read the actual pulse times, including the delay in the animation shorthand of each chevron.
function track(css, step, paint) {
  const rule = sheet(css).rules.find(rule => rule.selectors.includes('#' + step) && animations(rule.decls).length);
  if (!rule) return [];
  const [animation] = animations(rule.decls);
  const values = new Map(rule.decls);
  const times = (values.get('animation') ?? '').split(/\s+/).map(time).filter(ms => ms !== null);
  const delay = time(values.get('animation-delay') ?? '') ?? times[1] ?? 0;
  const timeline = blocks(css).find(block => block.head === '@keyframes ' + animation.name);
  assert.ok(timeline, step + ': missing keyframes');
  const frames = [];
  for (const { head, body } of blocks(timeline.body)) {
    const value = new Map(declarations(body)).get(paint);
    if (value === undefined) continue;
    for (const stop of head.split(',').map(s => s.trim())) {
      const pct = stop === 'from' ? 0 : stop === 'to' ? 100 : Number.parseFloat(stop);
      frames.push({ at: (delay + animation.ms * pct / 100) % animation.ms, value });
    }
  }
  return frames.sort((a, b) => a.at - b.at);
}

test('the three dim chevrons breathe together and remain visible throughout level zero', () => {
  const css = styles(read('site/art/levels/level-0.svg'));
  const tracks = ids.map(id => track(css, id, 'stroke-opacity'));
  assert.deepEqual(tracks[1], tracks[0]);
  assert.deepEqual(tracks[2], tracks[0]);
  const values = tracks[0].map(frame => Number(frame.value));
  const rest = Number(inherited(byId(reference.elements).get('step-3'), 'stroke-opacity'));
  assert.equal(values[0], rest);
  assert.equal(Math.min(...values), rest);
  assert.ok(Math.max(...values) > rest && Math.max(...values) < 1);
});

function brightness(stroke) {
  const rgb = colour(stroke.slice(1)).slice(1).match(/../g).map(byte => Number.parseInt(byte, 16));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

test('lit chevrons peak from bottom to top, and unearned chevrons keep their dim stroke', () => {
  for (let level = 1; level <= 3; level += 1) {
    const css = styles(read('site/art/levels/level-' + level + '.svg'));
    let previousPeak = -1;
    for (const [index, id] of ids.entries()) {
      const frames = track(css, id, 'stroke');
      if (index >= level) {
        assert.equal(frames.length, 0, id + ' pulses above level ' + level);
        continue;
      }
      const rest = inherited(byId(reference.elements).get('step-1'), 'stroke');
      const brightest = Math.max(...frames.map(frame => brightness(frame.value)));
      assert.ok(brightest > brightness(rest), id + ' must brighten');
      const peak = frames.find(frame => brightness(frame.value) === brightest);
      assert.ok(peak && peak.at > previousPeak, 'pulse order at level ' + level + ', ' + id);
      previousPeak = peak.at;
    }
  }
});
