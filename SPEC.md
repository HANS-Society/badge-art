# Badge art

HANS is giving every member a public profile. A passport card shows a member's level, their residency and their top
badges, and the full profile shows every badge they have earned. This competition draws that artwork: twelve badges,
four level icons and five residency icons. Each is one small SVG file with a calm loop of motion, shown through
`<img>`. HANS drew the frame every badge sits on, one finished badge and two finished icons, as stills; you bring the
family to life. BA-1 and BA-2 draw six badges each, and BA-3 the nine icons. The three run at the same time.

You work in `site/art/`. To see it, serve the repository's root folder with any static file server, for example
`python3 -m http.server 8000` run in the root, and open http://localhost:8000/site/ (the gallery reads HANS's frame from
`reference/`, next to `site/`, and a page opened as a file cannot load its modules). Look at it with reduced motion on
too (a setting of your system); the line at the top of the page says when it is on.

After each merge, a live copy of `main` is at https://hans-society.github.io/badge-art/site/, for looking and for
pointing at in a finding.

## 1. The page

B1. `site/index.html`, `site/gallery.css` and `site/gallery.js` are the gallery. It is built from
`site/data/badges.js`, which exports `badges` (the twelve badges in their order, each with `id`, `name`, `line` and
`tiers`), `levels` and `residencies` (each icon's `id` and the words a passport shows beside it). No task changes these
four files, or anything in `reference/`.

B2. The gallery shows each badge at 160, 56 and 28 pixels, earned and then locked. Locked is the page's own: the same
picture, grey and dim (an `<img>` cannot pause the motion). A badge with tiers is earned three times over, as its line
says; the picture is the same for every tier, and the page draws the tier as one, two or three pips under the 56 pixel
badge. The gallery shows each icon at 20 and 40 pixels beside its words, on a glass chip, as a passport does. A file
the browser cannot show, because it is not there yet or is not well-formed, shows HANS's empty frame (a badge) or an
empty ring (an icon), marked Not shown. The line at the top counts the pictures shown.

B3. HANS's stills are in `reference/`: `badge-frame.svg` (the frame every badge sits on), `first-task.svg` (the First
task badge, finished), `level-2.svg` and `visitor.svg` (two icons, finished). They do not move. Your files bring them
to life.

B4. A line of code is at most 120 characters long (the gate checks every line of every code file a task changes: here,
your tests in `tests/unit/`). Write the pictures as HANS's stills are written, one element or one rule to a line, so a
reviewer can read them.

## 2. A badge: `site/art/badges/<id>.svg` (BA-1, BA-2)

The twelve, in their order. Each draws one thing inside HANS's frame and makes one move (G1).

| `id` | Task | Name: what it is for | Tiers |
|---|---|---|---|
| `first-task` | BA-1 | First task: had a first task accepted | no |
| `first-bug` | BA-1 | First bug: found a first confirmed bug | no |
| `top-marks` | BA-2 | Top marks: built in a competition graded 97 or more | yes |
| `builder` | BA-1 | Builder: 10, 50 and 100 tasks accepted | yes |
| `bug-hunter` | BA-1 | Bug hunter: 5, 25 and 100 confirmed bugs | yes |
| `all-rounder` | BA-1 | All-rounder: built, attacked and verified | no |
| `guardian` | BA-2 | Guardian: sent a confirmed security report | yes |
| `on-a-roll` | BA-1 | On a roll: contributed 7, 30 and 100 days in a row | yes |
| `pioneer` | BA-2 | Pioneer: one of the first 100 to have a task accepted | no |
| `factory-top-3` | BA-2 | Factory top 3: top 3 on the Factory leaderboard | yes |
| `society-top-3` | BA-2 | Society top 3: top 3 on the HANS Society leaderboard | yes |
| `hub-voice` | BA-2 | Hub voice: top 3 voice in the Hub and the clubs | yes |

F1. Its root `<svg>` has `xmlns="http://www.w3.org/2000/svg"` (without it, an `<img>` shows nothing) and
`viewBox="0 0 120 120"`, the frame's. The file is well-formed XML: every element closed, every attribute quoted and
given once, no `&` that does not start a character reference. An `<img>` shows nothing of a file that is not.

F2. The frame is the family: nobody redraws it. Every element of `reference/badge-frame.svg` that has an `id` is in the
badge: the parts `glow`, `plate`, `sheen`, `rim` and `glyph`, the gradients `g-glow`, `g-plate`, `g-rim` and
`g-sheen`, and the clip path `c-plate`.

- Each has the same `id`, the same element name and the same attributes with the same values. A `class` may be added
  (so motion can reach it). A run of white space inside a value counts as one space.
- What is inside each is the same too (the stops, the band in `sheen`, the two lines of `rim`), with the same
  attributes (a `class` may be added). The one exception is `glyph`, where the badge's drawing goes.
- Each sits where the frame has it: at the top level of the `<svg>`, or in a `<defs>` for the gradients and the clip
  path. They come in the frame's order. The badge's own elements may sit between them.
- No rule of the file's style sheet reaches the frame, except `sheen` and `glyph` and what is inside them. Every
  selector names an id or a class (`#glyph path`, `.builder-top`), and none names `glow`, `plate`, `rim`, `g-glow`,
  `g-plate`, `g-rim`, `g-sheen` or `c-plate`. The one other selector allowed is M4's `*`, in the reduced motion block,
  setting only `animation`.

F3. The badge's own drawing is inside `glyph` and nowhere else (its own gradients, clip paths and masks may sit in
`<defs>`). At rest it stays inside the glyph box, from x 36 to 84 and y 36 to 84. It is line work in the manner of
`reference/first-task.svg`:

- `glyph` gives every line inside it its colour (ice), its width (3) and its round caps and joins. A line that says
  its own width says 3, and its caps and joins are round.
- At most one element inside `glyph` is filled (its `fill` is a colour, not `none` or `transparent`): the badge's one
  accent, in blue or ice. Its children share that one fill.
- No `<text>`: a digit or a word is drawn as lines too, if at all.
- It reads at 28 pixels as what G1 says it is.

F4. An id the badge adds starts with the badge's id and a dash (`builder-top`), so two badges can sit in one document
later. No id is used twice in a file. No id reads as hex digits (`bead`, `face`): `#bead` would count as a colour.

F5. `site/art/badges/first-task.svg` is `reference/first-task.svg` brought to life: every element of that still that
has an `id` is in it, with the same `id` and the same element name (the frame's, `first-task-tile` and
`first-task-check`).

G1. The storyboard: what each glyph shows, and its one move. To light is to brighten, from a dim shade to full ice,
and back.

| `id` | The drawing | Its move |
|---|---|---|
| `first-task` | a check mark in a rounded tile (HANS's) | the check draws itself |
| `first-bug` | a small beetle seen from above | its feelers twitch once |
| `top-marks` | a star with three short rays above it | the rays light in turn |
| `builder` | three blocks, two below and one on top | the top block settles onto the two |
| `bug-hunter` | a magnifying glass over a small beetle | the glass passes over it and back |
| `all-rounder` | a block, a bolt and a check mark in a ring | the ring turns one third |
| `guardian` | a shield with a keyhole | a glint crosses the shield |
| `on-a-roll` | a flame | its tip sways |
| `pioneer` | a flag on a small peak | the flag waves once |
| `factory-top-3` | a three step podium under a gear | the gear turns one tooth |
| `society-top-3` | a laurel wreath around a star | the leaves light in turn |
| `hub-voice` | a speech bubble with three bars | the bars rise and fall in turn |

M1. The motion. One loop of 4 to 8 seconds that repeats forever with no visible jump: the last frame looks exactly
like the first, and both are the badge at rest. In it, in this order:

1. the frame's sheen crosses the plate once, from upper left to lower right, in the first third of the loop. It leaves
   its place in the upper left and is back in it by the end of that third (it can slide in again from beyond the upper
   left, or fade back in);
2. then the glyph makes its one move (G1);
3. then the badge rests, as it is with motion off (M4), for at least the last third of the loop.

Move the band inside `sheen`, not `sheen` itself: the clip path is set on `sheen`, so it would move with it.

M2. Calm. Apart from the sheen's band, nothing travels more than 8 units from where it rests, and nothing blinks: no
part that can be seen fades under 0.35 opacity and back within half a second. The frame's `plate`, `rim` and `glow` do
not move or change (F2).

M3. The motion is CSS inside the file's own `<style>` element. The page shows the file through `<img>`, where no
outside style sheet and no script reaches it. There is at least one `@keyframes`, and an `animation` uses it. Every
animation in the file has the same duration, from 4 to 8 seconds, and repeats forever (`infinite`); their delays may
differ. Each duration is written as a time (`6s`, `6000ms`) in `animation` or `animation-duration`, not through
`var()`, so it can be read. No `style` attribute holds an animation.

M4. Reduced motion. The `<style>` has an `@media (prefers-reduced-motion: reduce)` block that sets `animation: none`
for `*`, or for every selector that has an animation outside the block, written the same. With motion off, the picture
is the badge at rest, complete: the glyph fully drawn and the sheen where the frame has it. For `first-task` it is the
picture of `reference/first-task.svg`. HANS checks this by eye.

M5. Nothing runs and nothing comes from outside the file:

- no `<script>`, `<foreignObject>`, `<image>`, `<a>`, `<iframe>`, `<object>`, `<embed>`, `<video>` or `<audio>`;
- no SMIL (`<animate>`, `<animateMotion>`, `<animateTransform>`, `<set>`) and no event attribute (`onload` and every
  other `on…`);
- no DOCTYPE or entity, and no processing instruction except an XML declaration at the very start;
- no `@import` and no at-rule except `@keyframes`, `@media` and `@supports`;
- `href` (or `xlink:href`) and `url()` lead only to `#id` of an element in the file;
- no address anywhere (nothing with `://`, `//`, `data:` or `javascript:`) except the two namespaces,
  `http://www.w3.org/2000/svg` and `http://www.w3.org/1999/xlink`.

The tests take out comments (`<!-- … -->` and `/* … */`) first: what a comment says counts for nothing.

C1. Colours. The palette is these ten, HANS's blues and ice (the stills use nine of them): `#02050D`, `#071027`,
`#0C1A3D`, `#1F4FB8`, `#62A0FF`, `#94C3FF`, `#9CC4FF`, `#CFE3FF`, `#EAF3FF` and `#F6FAFF`. HANS's brand is blue only:
no gold, no green, no red. A hex colour is `#` and 3, 4, 6 or 8 hex digits, compared as `#rrggbb`: an alpha part
counts as its colour. A lighter shade is a palette colour with an opacity. The artwork uses only palette colours,
`none`, `transparent` and `currentColor`:

- every hex colour in the file is in the palette;
- no colour function (`rgb()`, `hsl()` and the like) and no colour name (`white`, `red` and the like);
- `fill`, `stroke`, `stop-color`, `flood-color`, `lighting-color` and `color`, as attributes or in CSS, each take
  exactly one palette colour, `none`, `transparent`, `currentColor` or `url(#id)`.

Z1. A badge file is at most 7,000 bytes. The frame, as HANS wrote it without its comments, takes about 2,800 of them.

L1. The look. The twelve are one family with HANS's stills: soft glass, the palette's blues and ice, calm and precise
motion, lively without being busy. Each reads at 28 pixels as what G1 says it is, and holds up at 160. How close it
comes to the house look is graded by HANS at the end, by eye, against `reference/first-task.svg` and the design
reference: https://docs.joinhans.io/brandkit/components

## 3. A level icon and a residency icon (BA-3)

Nine files: `site/art/levels/level-0.svg` to `level-3.svg`, and `site/art/residency/visitor.svg`, `temp.svg`,
`permanent.svg`, `citizen.svg` and `founder.svg`. A passport shows one of each beside its words (`Level 2`,
`Temp Resident`), at 20 pixels on the card and 40 on the full profile. An icon has no frame: it is drawn straight onto
the passport's glass.

I1. Its root `<svg>` has `xmlns="http://www.w3.org/2000/svg"` and `viewBox="0 0 48 48"`, and the file is well-formed
XML, as F1 says.

I2. Ids. The ids I3 and I4 name are kept as they are: `step-1`, `step-2` and `step-3` in every level file, and `ring`
and `needle` in `visitor.svg`. Every other id starts with the file's name and a dash (`level-2-glow`, `temp-bow`). No id
is used twice in a file, and none reads as hex digits (F4).

I3. HANS drew two of the nine as stills: `reference/level-2.svg` and `reference/visitor.svg`.
`site/art/levels/level-2.svg` keeps every element of the first that has an `id`, with the same `id` and element name,
and `site/art/residency/visitor.svg` does the same for the second. With motion off, each is its still's picture.

I4. The four levels are one drawing: HANS's three chevrons. In every level file, `step-1`, `step-2` and `step-3`
(bottom to top) are the elements of `reference/level-2.svg` with those ids: the same element name and the same shape
(the same `d`). Level n lights the lowest n in ice, as the still lights two, and leaves the others dim, as the still
leaves its top one; level 0 lights none. The move: the lit chevrons brighten in turn, from the bottom up. Level 0 only
breathes: its three dim chevrons brighten a little and settle, together.

I5. The residency icons, their drawings and their moves:

| File | Words | The drawing | Its move |
|---|---|---|---|
| `visitor.svg` | Visitor | a compass: a ring and a needle (HANS's) | its needle sways |
| `temp.svg` | Temp Resident | a key | it turns a little and back |
| `permanent.svg` | Permanent Resident | a house with a window | the window lights |
| `citizen.svg` | Citizen | a shield with a small star | the star glints |
| `founder.svg` | Founder | a four point star in a ring | its points breathe |

I6. The loop. One loop of 3 to 6 seconds that repeats forever with no visible jump: the last frame looks exactly like
the first, and both are the icon at rest. Calm as M2, at an icon's size: nothing travels more than 4 units from where it
rests, and nothing blinks. M3, M4 and M5 hold as for a badge, with 3 to 6 seconds in place of 4 to 8. With motion off
the picture is the icon at rest, complete.

I7. Colours as C1, with the same ten.

I8. An icon file is at most 3,000 bytes. It reads at 20 pixels as what I4 or I5 says it is. The look, by eye, as L1,
against `reference/level-2.svg` and `reference/visitor.svg`: the same line weight, the same ice and blue, as simple.

## 4. Together (BA-V1)

T1. The twelve badge files, the four level files and the five residency files are all there, and nothing else is in
`site/art/badges/`, `site/art/levels/` and `site/art/residency/`.

T2. F2 holds for all twelve after every fix: the frame is the same in each.

T3. Every loop in the family has a duration from its range (4 to 8 seconds for a badge, 3 to 6 for an icon), and no id
is used twice in a file.

T4. The gallery shows every picture (none is marked Not shown), and `site/data/badges.js`, `reference/` and the rest
of the page (B1) are as they were.
