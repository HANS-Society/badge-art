// The gallery: every badge at 160, 56 and 28 pixels, earned and locked, with one, two and three tier pips for the
// badges that have tiers; and every level and residency icon at 20 and 40 pixels beside its words, on a glass chip,
// as a passport shows them. Built from data/badges.js. No task changes this file (SPEC.md B1).
import { badges, levels, residencies } from './data/badges.js';

// HANS's empty frame stands in for a badge the browser cannot show. It sits in reference/, next to site/, so the page
// is served from the repository's root folder (SPEC.md).
const FRAME = '../reference/badge-frame.svg';
const SIZES = [160, 56, 28];
const $ = (selector) => document.querySelector(selector);
const total = badges.length + levels.length + residencies.length;
const unshown = new Set();
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function count() {
  const motion = reduced.matches ? ' · reduced motion is on' : '';
  $('#count').textContent = `${total - unshown.size} of ${total} pictures shown${motion}`;
}

const make = (tag, className = '', text = '') => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
};

// One picture. A file the browser cannot show (not there yet, or not well-formed) marks its holder: a badge shows
// HANS's empty frame instead, an icon an empty ring.
function picture(src, size, holder, kind) {
  const img = make('img');
  Object.assign(img, { src, width: size, height: size, alt: '', decoding: 'async' });
  img.addEventListener('error', () => {
    unshown.add(src);
    holder.classList.add('is-unshown');
    count();
    if (kind === 'badge') img.src = FRAME;
    else img.replaceWith(make('i', 'ga-ring'));
  }, { once: true });
  return img;
}

// The tier pips the page draws under a badge: n of three lit.
function pips(n) {
  const holder = make('span', 'ga-pips');
  holder.setAttribute('aria-label', `Tier ${n} of 3`);
  for (const k of [1, 2, 3]) holder.append(make('i', k <= n ? 'on' : ''));
  return holder;
}

function figure(src, size, card, { locked = false, tier = 0 } = {}) {
  const fig = make('figure', locked ? 'ga-fig is-locked' : 'ga-fig');
  fig.append(picture(src, size, card, 'badge'));
  if (tier) fig.append(pips(tier));
  fig.append(make('figcaption', '', tier ? `Tier ${tier}` : `${size}`));
  return fig;
}

function row(label, figures) {
  const div = make('div', 'ga-row');
  div.append(make('span', 'ga-label', label), ...figures);
  return div;
}

function badgeCard({ id, name, line, tiers }) {
  const src = `art/badges/${id}.svg`;
  const card = make('article', 'ga-badge hv-glass');
  card.dataset.badge = id;
  const head = make('header', 'ga-badge-head');
  head.append(make('h3', '', name), make('p', '', line), make('span', 'ga-tag', 'Not shown'));
  card.append(head);
  card.append(row('Earned', SIZES.map((size) => figure(src, size, card))));
  card.append(row('Locked', SIZES.map((size) => figure(src, size, card, { locked: true }))));
  if (tiers) card.append(row('Tiers', [1, 2, 3].map((tier) => figure(src, 56, card, { tier }))));
  return card;
}

function iconRow(folder, { id, name }) {
  const src = `art/${folder}/${id}.svg`;
  const holder = make('div', 'ga-icon');
  holder.dataset.icon = id;
  for (const size of [20, 40]) {
    const chip = make('span', size === 40 ? 'ga-chip ga-chip-lg hv-glass' : 'ga-chip hv-glass');
    chip.append(picture(src, size, holder, 'icon'), make('span', '', name));
    holder.append(chip);
  }
  holder.append(make('span', 'ga-tag', 'Not shown'));
  return holder;
}

$('#badges').append(...badges.map(badgeCard));
$('#levels').append(...levels.map((level) => iconRow('levels', level)));
$('#residency').append(...residencies.map((residency) => iconRow('residency', residency)));
reduced.addEventListener('change', count);
count();
