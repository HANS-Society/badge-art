// Shared by the public tests: an SVG file read as text, never run (SPEC.md sections 2 and 3). No task changes it.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const ROOT = new URL('../../', import.meta.url);

/** A file of the repository as text; the test fails here when it is not there yet. */
export function read(path) {
  const url = new URL(path, ROOT);
  assert.ok(existsSync(url), `${path} is missing`);
  return readFileSync(url, 'utf8');
}
export const bytes = (path) => readFileSync(new URL(path, ROOT)).length;

// C1 and I7: the ten colours of the palette, as #rrggbb.
export const PALETTE = Object.freeze(['#02050d', '#071027', '#0c1a3d', '#1f4fb8', '#62a0ff', '#94c3ff', '#9cc4ff',
  '#cfe3ff', '#eaf3ff', '#f6faff']);
export const NAMESPACES = Object.freeze(['http://www.w3.org/2000/svg', 'http://www.w3.org/1999/xlink']);
// A colour is # and 3, 4, 6 or 8 hex digits, compared as #rrggbb (an alpha part counts as its colour).
export const HEX = /#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/gi;
export const colour = (digits) => `#${(digits.length <= 4 ? [...digits].map((d) => d + d).join('') : digits)
  .slice(0, 6).toLowerCase()}`;
export const HEX_ID = /^(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

/** The text without its comments: what a comment says counts for nothing, in either direction. */
export const uncomment = (text) => text.replace(/<!--[\s\S]*?-->/g, '');
/** An attribute's value with its runs of white space as one space (a line break inside a path counts as a space). */
export const squash = (value) => value.replace(/\s+/g, ' ').trim();

const NAME = '[A-Za-z_][\\w:.-]*';
const TOKEN = new RegExp(['<!\\[CDATA\\[[\\s\\S]*?\\]\\]>', '<\\?[\\s\\S]*?\\?>', '<![^>]*>', `</(${NAME})\\s*>`,
  `<(${NAME})((?:\\s+[^\\s=/<>]+\\s*=\\s*(?:"[^"]*"|'[^']*'))*)\\s*(/?)>`, '<'].join('|'), 'g');
const ATTRIBUTE = /([^\s=/<>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
const LOOSE_AMPERSAND = /&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);)/i;

/**
 * The file read as XML, comments taken out: { root, elements, problem }. Each element is { name, attributes (a Map),
 * children, parent }, in document order. `problem` names the first thing that is not well-formed: an <img> shows
 * nothing of such a file.
 */
export function parse(text) {
  const doc = uncomment(text);
  const elements = [];
  const stack = [];
  let root = null;
  let at = 0;
  const failed = (problem) => ({ root: null, elements, problem });
  for (const m of doc.matchAll(TOKEN)) {
    const between = doc.slice(at, m.index);
    at = m.index + m[0].length;
    if (LOOSE_AMPERSAND.test(between)) return failed('an & that is not a character reference');
    if (!stack.length && between.trim()) return failed('text outside the root element');
    if (m[0] === '<') return failed('a < that starts no tag');
    if (m[0].startsWith('<?')) {
      if (m.index !== 0 || !/^<\?xml\s/.test(m[0])) return failed('a processing instruction');
      continue;
    }
    if (m[0].startsWith('<![CDATA[')) {
      if (!stack.length) return failed('CDATA outside the root element');
      continue;
    }
    if (m[0].startsWith('<!')) return failed('a declaration (<!DOCTYPE or <!ENTITY)');
    if (m[1]) {
      const open = stack.pop();
      if (!open || open.name !== m[1]) return failed(`</${m[1]}> closes ${open ? `<${open.name}>` : 'nothing'}`);
      continue;
    }
    const attributes = new Map();
    for (const a of m[3].matchAll(ATTRIBUTE)) {
      const value = a[2] ?? a[3];
      if (attributes.has(a[1])) return failed(`<${m[2]}> has ${a[1]} twice`);
      if (value.includes('<') || LOOSE_AMPERSAND.test(value)) return failed(`<${m[2]} ${a[1]}> holds a < or a loose &`);
      attributes.set(a[1], value);
    }
    if (!stack.length && root) return failed(`a second root element <${m[2]}>`);
    const element = { name: m[2], attributes, children: [], parent: stack.at(-1) ?? null };
    element.parent?.children.push(element);
    root ??= element;
    elements.push(element);
    if (!m[4]) stack.push(element);
  }
  if (stack.length) return failed(`<${stack.at(-1).name}> is not closed`);
  if (doc.slice(at).trim()) return failed('text after the root element');
  if (!root) return failed('no element');
  return { root, elements, problem: null };
}

/** The parsed file; the test fails here when it is not well-formed XML. */
export function parsed(path, text) {
  const doc = parse(text);
  assert.equal(doc.problem, null, `${path} is not well-formed XML: ${doc.problem}`);
  return doc;
}
export const ids = (elements) => elements.filter((e) => e.attributes.has('id')).map((e) => e.attributes.get('id'));
export const byId = (elements) => new Map(elements.filter((e) => e.attributes.has('id'))
  .map((e) => [e.attributes.get('id'), e]));
/** Whether `element` is `ancestor` or inside it. */
export function within(element, ancestor) {
  for (let e = element; e; e = e.parent) if (e === ancestor) return true;
  return false;
}
/** An element and all inside it as one line: names and attributes (values squashed, `class` left out), in order. */
export function canonical(element) {
  const attributes = [...element.attributes].filter(([k]) => k !== 'class').sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, v]) => ` ${k}="${squash(v)}"`).join('');
  return `<${element.name}${attributes}>${element.children.map(canonical).join('')}</${element.name}>`;
}

/** The text of every <style> element: comments and CDATA marks taken out. */
export function styles(text) {
  return [...uncomment(text).matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n')
    .replace(/<!\[CDATA\[|\]\]>/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
}
/** The blocks at one level of a style sheet: [{ head, body }]. */
export function blocks(css) {
  const out = [];
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i);
    if (open === -1) break;
    let depth = 0, k = open;
    for (; k < css.length; k += 1) {
      if (css[k] === '{') depth += 1;
      else if (css[k] === '}' && (depth -= 1) === 0) break;
    }
    out.push({ head: css.slice(i, open).trim(), body: css.slice(open + 1, k) });
    i = k + 1;
  }
  return out;
}
export const declarations = (body) => body.split(';').map((d) => {
  const at = d.indexOf(':');
  if (at < 0) return null;
  return [d.slice(0, at).trim().toLowerCase(), d.slice(at + 1).replace(/!\s*important\s*$/i, '').trim()];
}).filter(Boolean);
/** Splits at the commas (or spaces) that are not inside brackets. */
export function split(value, by) {
  const parts = [];
  let depth = 0, part = '';
  for (const ch of value) {
    if (ch === '(') depth += 1;
    if (ch === ')') depth -= 1;
    if (!depth && (by === ',' ? ch === ',' : /\s/.test(ch))) { parts.push(part.trim()); part = ''; } else part += ch;
  }
  parts.push(part.trim());
  return parts.filter(Boolean);
}
/** A time in milliseconds, or null: `6s`, `.5s` and `600ms` are times; `var(--loop)` is not. */
export const time = (t) => {
  const m = /^(-?\d*\.?\d+)(ms|s)$/i.exec(t);
  return m ? Number(m[1]) * (m[2].toLowerCase() === 's' ? 1000 : 1) : null;
};
const KEYWORDS = new Set(['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out', 'step-start', 'step-end', 'normal',
  'reverse', 'alternate', 'alternate-reverse', 'none', 'forwards', 'backwards', 'both', 'running', 'paused',
  'infinite']);
/** One rule's animations, after its longhands: [{ name, ms (null: none written as a time), infinite }]. */
export function animations(decls) {
  let names = [], durations = [], counts = [];
  for (const [property, value] of decls) {
    if (property === 'animation') {
      const items = split(value, ',').map((item) => split(item, ' '));
      names = items.map((tokens) => tokens.find((t) => !KEYWORDS.has(t) && time(t) === null && !/^[\d.]+$/.test(t)
        && !t.includes('(')) ?? 'none');
      durations = items.map((tokens) => time(tokens.find((t) => time(t) !== null) ?? ''));
      counts = items.map((tokens) => tokens.find((t) => t === 'infinite' || /^[\d.]+$/.test(t)) ?? '1');
    } else if (property === 'animation-name') names = split(value, ',');
    else if (property === 'animation-duration') durations = split(value, ',').map(time);
    else if (property === 'animation-iteration-count') counts = split(value, ',');
  }
  return names.map((name, i) => ({
    name,
    ms: durations.length ? durations[i % durations.length] : null,
    infinite: counts.length ? counts[i % counts.length] === 'infinite' : false,
  })).filter((a) => a.name !== 'none');
}
/**
 * The style sheet read: the plain rules, the rules inside @media (prefers-reduced-motion: reduce), the frames of every
 * @keyframes (each as a rule), the names of the @keyframes, and any other at-rule.
 */
export function sheet(css) {
  const rules = [], reduced = [], frames = [], atRules = [], keyframes = new Set();
  const rule = (head, body) => ({ selectors: head.split(',').map((s) => s.trim().replace(/\s+/g, ' ')),
    decls: declarations(body) });
  const visit = (list, inReduced) => {
    for (const { head, body } of list) {
      const named = /^@(?:-webkit-)?keyframes\s+([\w-]+)/i.exec(head);
      if (named) {
        keyframes.add(named[1]);
        for (const f of blocks(body)) frames.push(rule(`${head} ${f.head}`, f.body));
      } else if (/^@(?:media|supports)\b/i.test(head)) {
        visit(blocks(body), inReduced || /prefers-reduced-motion\s*:\s*reduce/i.test(head));
      } else if (head.startsWith('@')) atRules.push(head);
      else (inReduced ? reduced : rules).push(rule(head, body));
    }
  };
  visit(blocks(css), false);
  return { rules, reduced, frames, atRules, keyframes };
}

/**
 * M3 and I6 (with M4): the motion is CSS; at least one @keyframes that an animation uses; every animation has its
 * @keyframes, one duration from `min` to `max` ms written as a time, the same for all, and repeats forever; and the
 * reduced motion block sets animation: none for * or for every selector that moves.
 */
export function checkMotion(path, text, min, max) {
  const { rules, reduced, keyframes } = sheet(styles(text));
  const all = rules.flatMap((r) => animations(r.decls));
  assert.ok(all.some((a) => keyframes.has(a.name)), `${path}: no @keyframes that an animation uses`);
  for (const a of all) {
    assert.ok(keyframes.has(a.name), `${path}: the animation ${a.name} has no @keyframes`);
    assert.ok(a.ms !== null, `${path}: ${a.name} has no duration written as a time (such as 6s; not var())`);
    assert.ok(a.ms >= min && a.ms <= max, `${path}: ${a.name} lasts ${a.ms} ms; from ${min / 1000} to ${max / 1000} s`);
    assert.equal(a.ms, all[0].ms, `${path}: ${a.name}: every animation has the same duration`);
    assert.ok(a.infinite, `${path}: ${a.name} does not repeat forever`);
  }
  const stopped = new Set(reduced.filter((r) => r.decls.some(([p, v]) => /^animation(?:-name)?$/.test(p)
    && v.toLowerCase() === 'none')).flatMap((r) => r.selectors));
  assert.ok(reduced.length, `${path}: no @media (prefers-reduced-motion: reduce) block`);
  for (const r of rules.filter((x) => animations(x.decls).length)) {
    for (const s of r.selectors) {
      assert.ok(stopped.has('*') || stopped.has(s), `${path}: "${s}" moves under reduced motion`);
    }
  }
}

/** M5's first lines: nothing runs and nothing comes from outside the file (a sample; the held-back tests do more). */
export function checkSafe(path, text) {
  const svg = uncomment(text);
  assert.doesNotMatch(svg, /<script\b/i, `${path}: a <script>`);
  assert.doesNotMatch(svg, /<foreignObject\b/i, `${path}: a <foreignObject>`);
  assert.doesNotMatch(svg, /<(?:animate\w*|set)\b/i, `${path}: SMIL; motion is CSS`);
  const { elements } = parsed(path, text);
  const known = new Set(ids(elements));
  for (const e of elements) {
    for (const [key, value] of e.attributes) {
      assert.doesNotMatch(key, /^on/i, `${path}: <${e.name} ${key}>`);
      if (/(?:^|:)href$/i.test(key)) {
        assert.ok(value.startsWith('#') && known.has(value.slice(1)), `${path}: ${key}="${value}"`);
      }
    }
  }
  for (const m of svg.matchAll(/url\(([^)]*)\)/gi)) {
    const target = /^\s*(['"]?)#([\w-]+)\1\s*$/.exec(m[1]);
    assert.ok(target && known.has(target[2]), `${path}: url(${m[1]})`);
  }
}

/** C1 and I7: every hex colour is a palette colour, and there is no colour function (a sample). */
export function checkColours(path, text) {
  const svg = uncomment(text);
  for (const m of svg.matchAll(HEX)) {
    assert.ok(PALETTE.includes(colour(m[1])), `${path}: #${m[1]} is not in the palette`);
  }
  assert.doesNotMatch(svg, /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\(/i,
    `${path}: a colour function`);
}
