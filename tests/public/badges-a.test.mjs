import test from 'node:test';
import assert from 'node:assert/strict';
import { badgeTests } from './badge-rules.mjs';
import { byId, parse, parsed, read } from './svg.mjs';

// SPEC.md section 2, BA-1's six badges: firsts and counts.
badgeTests(['first-task', 'first-bug', 'builder', 'bug-hunter', 'all-rounder', 'on-a-roll']);

test('first-task: F5: it is HANS\'s still brought to life', () => {
  const path = 'site/art/badges/first-task.svg';
  const mine = byId(parsed(path, read(path)).elements);
  for (const part of parse(read('reference/first-task.svg')).elements.filter((e) => e.attributes.has('id'))) {
    const id = part.attributes.get('id');
    assert.equal(mine.get(id)?.name, part.name, `${path}: no <${part.name} id="${id}">`);
  }
});
