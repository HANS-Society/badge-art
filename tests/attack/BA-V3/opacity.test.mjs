import assert from 'node:assert/strict';
import test from 'node:test';
import { animations, byId, parsed, read, sheet, styles, time } from '../../public/svg.mjs';

test('M2: an underlay-to-ink handoff cannot make the entire check disappear and a segment return within 500ms', () => {
  const path = 'site/art/badges/first-task.svg';
  const svg = read(path);
  const { elements } = parsed(path, svg);
  const check = byId(elements).get('first-task-check');
  const css = sheet(styles(svg));
  const parts = elements.filter(e => e.name === 'path' && e.attributes.get('d') === check.attributes.get('d'));
  const tracks = parts.map(part => {
    const selectors = (part.attributes.get('class') ?? '').split(/\s+/).filter(Boolean).map(c => '.' + c);
    if (part.attributes.has('id')) selectors.push('#' + part.attributes.get('id'));
    const decls = css.rules.filter(r => r.selectors.some(s => selectors.includes(s))).flatMap(r => r.decls);
    const [motion] = animations(decls);
    const delay = time(new Map(decls).get('animation-delay') ?? '0s');
    const stops = css.frames.filter(f => f.selectors[0].split(' ')[1] === motion?.name).flatMap(f => {
      const value = new Map(f.decls).get('stroke-opacity');
      if (value === undefined) return [];
      return f.selectors.map(s => {
        const stop = s.split(' ').at(-1);
        const fraction = stop === 'from' ? 0 : stop === 'to' ? 1 : parseFloat(stop) / 100;
        return { at: delay + fraction * motion.ms, alpha: Number(value) };
      });
    }).sort((a, b) => a.at - b.at);
    return { part, stops, rest: Number(part.attributes.get('stroke-opacity') ?? 1) };
  });
  const base = tracks.find(track => track.part === check);
  // A visible full-length check establishes that every segment was seen before the handoff.
  if (check.attributes.has('stroke-dasharray') || !base.stops.length || parts.length < 2) return;
  const times = [...new Set(tracks.flatMap(track => track.stops.map(stop => stop.at)))].sort((a, b) => a - b);
  function bounds(track, at) {
    const left = track.stops.findLast(stop => stop.at <= at);
    const right = track.stops.find(stop => stop.at >= at);
    if (!left || !right) return [track.rest, track.rest];
    return [Math.min(left.alpha, right.alpha), Math.max(left.alpha, right.alpha)];
  }
  for (const mid of times) {
    // Count every segment even if it paints a different place. If the sum is under the limit, all of them are dim.
    if (tracks.reduce((sum, track) => sum + bounds(track, mid)[1], 0) >= .35) continue;
    const before = times.findLast(at => at < mid && bounds(base, at)[0] >= .35);
    const after = times.find(at => at > mid && tracks.some(track => bounds(track, at)[0] >= .35));
    if (before !== undefined && after !== undefined) {
      assert.ok(after - before > 500, 'check visible, then dim at ' + mid + 'ms, and visible again by ' + after + 'ms');
    }
  }
});
