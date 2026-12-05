import assert from 'node:assert/strict';
import test from 'node:test';
import { blocks, parsed, read, styles, uncomment } from '../../public/svg.mjs';

const names = ['top-marks', 'guardian', 'pioneer', 'factory-top-3', 'society-top-3', 'hub-voice'];
const externalElements = new Set(['a', 'image', 'iframe', 'object', 'embed', 'video', 'audio']);
const namespaces = new Map([
  ['xmlns', 'http://www.w3.org/2000/svg'],
  ['xmlns:xlink', 'http://www.w3.org/1999/xlink'],
]);

for (const name of names) {
  test(name + ' is a standalone drawing with only the permitted CSS at-rules', () => {
    const path = 'site/art/badges/' + name + '.svg';
    const text = read(path);
    const { elements } = parsed(path, text);
    for (const { name: tag, attributes } of elements) {
      assert.ok(!externalElements.has(tag), tag);
      for (const [key, value] of attributes) {
        if (namespaces.get(key) === value) continue;
        assert.doesNotMatch(value, /\/\/|\b(?:data|javascript):/i, tag + ' ' + key);
      }
    }
    const markup = uncomment(text).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^<\?xml\s[^?]*\?>/, '');
    assert.doesNotMatch(markup, /<\?|<!DOCTYPE\b|<!ENTITY\b/i);
    const css = styles(text);
    assert.doesNotMatch(css, /@import\b|\/\/|\b(?:data|javascript):/i);
    function checkRules(source) {
      for (const { head, body } of blocks(source)) {
        if (!head.startsWith('@')) continue;
        assert.match(head, /^@(keyframes|media|supports)\b/i, head);
        checkRules(body);
      }
    }
    checkRules(css);
  });
}
