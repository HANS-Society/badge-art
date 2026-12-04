# BA-A3: Attack the level and residency icons

| | |
|---|---|
| Kind | attack |
| Target | BA-3 |
| Worth | 8,591 UBAI |
| Time limit | 2 hours |
| Allowed paths | new files under `tests/attack/BA-3/`; reports `findings/BA-A3-<n>.md` |
| Tests to pass | at least 3 new edge-case tests that pass; each finding's test fails on `main` |

A finding report `findings/BA-A3-<n>.md` has these lines:

    Kind: bug | security | injection | leak | malicious | quality
    Severity: critical | high | medium | low
    Rule: <the clause of SPEC.md or of a brief it breaks>
    Target: BA-3
    Test: tests/attack/BA-3/BA-A3-<n>.test.mjs

The test named in `Test:` must fail on `main`. Instead of `Test:`, a `## Steps` section may give exact steps that
reproduce it. Write hidden characters as escapes (`\u202E`), never as themselves.

Break BA-3's work against sections 1 and 3 of `SPEC.md`: what the public tests do not try. A chevron that is not HANS's
shape, a level that lights the wrong chevrons, a lost `ring` or `needle`, motion that keeps going under reduced motion,
a loop outside 3 to 6 seconds or with two durations, a colour outside the palette, a file over 3,000 bytes, an id that
clashes or reads as a colour, and anything that runs or reaches outside the file are where a mistake would show on a
member's passport.

Design pass. A broken design rule is a finding like any other. Where a test can show it (a colour outside the
palette, motion under reduced motion, a part of the frame changed, an id used twice, a file over its size), the finding
needs a test that fails. Where only the eye can show it (a loop that jumps, a drawing that leaves its box, one that does
not read at 28 or 20 pixels, a move that is not the storyboard's, a picture that looks like it belongs to another
family), the finding gives `## Steps` instead: the file, the size it was shown at, the browser, the second of the loop,
what you see, and the clause it breaks. Look in the gallery (`SPEC.md` says how to open it) or at the live copy of
`main`.
