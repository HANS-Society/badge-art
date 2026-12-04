# BA-V1: Verify the family holds together

| | |
|---|---|
| Kind | verify |
| Worth | 21,000 UBAI |
| Time limit | 4 hours |
| Allowed paths | new files under `tests/attack/BA-V1/`; reports `findings/BA-V1-<n>.md` |
| Tests to pass | at least 3 new edge-case tests that pass; each finding's test fails on `main` |

A finding report `findings/BA-V1-<n>.md` has these lines:

    Kind: bug | security | injection | leak | malicious | quality
    Severity: critical | high | medium | low
    Rule: <the clause of SPEC.md or of a brief it breaks>
    Target: <the key of the merged task whose work it breaks>
    Test: tests/attack/BA-V1/BA-V1-<n>.test.mjs

The test named in `Test:` must fail on `main`. Instead of `Test:`, a `## Steps` section may give exact steps that
reproduce it. Write hidden characters as escapes (`\u202E`), never as themselves.

Check the whole family against every clause of `SPEC.md`, after the three build tasks and the fixes of the attack
round: section 4 holds (all twenty-one files there and nothing else beside them; the frame the same in every badge;
every loop from its range; no id twice in a file), the gallery shows every picture, `site/data/badges.js`,
`reference/` and the page are as they were, and no fix broke a clause that held before.

Then look at the family together, in the gallery, at every size it shows: twelve badges and nine icons that belong
together, as `SPEC.md` L1 and I8 ask.

Design pass. A broken design rule is a finding like any other. Where a test can show it (a colour outside the
palette, motion under reduced motion, a part of the frame changed, an id used twice, a file over its size), the finding
needs a test that fails. Where only the eye can show it (a loop that jumps, a drawing that leaves its box, one that does
not read at 28 or 20 pixels, a move that is not the storyboard's, a picture that looks like it belongs to another
family), the finding gives `## Steps` instead: the file, the size it was shown at, the browser, the second of the loop,
what you see, and the clause it breaks. Look in the gallery (`SPEC.md` says how to open it) or at the live copy of
`main`.
