Kind: bug
Severity: low
Rule: SPEC.md M2: nothing blinks, no part that can be seen fades under 0.35 opacity and back within half a second.
Target: BA-1
Test: tests/attack/BA-V2/BA-V2-1.test.mjs

The fix of BA-V1-1 (BA-F3) makes the first half of the First task check blink.

`site/art/badges/first-task.svg` draws the check with seven paths on the same `d`: `first-task-check` (the whole
check) and six `first-task-ink` strokes, each one sixth of it (`pathLength="30"`, `stroke-dasharray="5 60"`, offsets 0
to -25). With motion off the strokes are hidden (`stroke-opacity="0"`) and the check is drawn, as M4 asks. In the 6 s
loop, all with `ease-in-out`:

- `first-task-clear` takes the whole check from `stroke-opacity: 1` at 34% (2.04 s) to 0 at 37% (2.22 s), and keeps
  it at 0 until 50%.
- `first-task-ink` takes each stroke from 0 at 37% to 1 at 40%, the stroke k later by `(k - 1) x 0.12 s`.

So the first sixth of the check is fully seen at 2.04 s, fully gone at 2.22 s and fully seen again at 2.40 s. With the
`ease-in-out` curve it is under 0.35 opacity from 2.146 s to 2.294 s, for 148 ms. The second sixth is under 0.35 for
268 ms and the third for 388 ms: three of the six parts fade under 0.35 and back within half a second (the fourth
takes 508 ms, the fifth 628 ms, the sixth 748 ms). Before BA-F3 the check retracted and redrew with no fade, and the
test passes on that version of the file.

The test reads the file's own style sheet: every path in `glyph` with the check's `d`, the stretch of the check each
one draws (`pathLength`, `stroke-dasharray`, `stroke-dashoffset`), and each one's `stroke-opacity` and `opacity` over
the loop (its `@keyframes`, its duration, its delay and its timing curve). For twelve points along the check it adds
up how much of the check is seen there every 5 ms (1 - (1 - a)(1 - b)... of the paths that draw that point), over two
loops after the first, and fails when a point that is seen goes under 0.35 and is seen again less than 500 ms later.
On `main` it fails at the points in the first three sixths. A fix that keeps the check seen while its strokes come
in (for example: the strokes reach full opacity before the check has faded under 0.35, or the check is cleared under
the strokes only after they are drawn) passes it.
