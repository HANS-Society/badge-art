Kind: bug
Severity: low
Rule: SPEC.md M2 limits travel outside the sheen band to eight units from rest.
Target: BA-1
Test: tests/attack/BA-1/BA-A1-1.test.mjs

# The All-rounder ring's dash ends move more than eight units

The ring has radius 21.5 and a path length of 120. Each repeated dash covers 34 of 40 path units. The
animation shifts its dash offset from 0 at 34% to -40 at 63% of the six-second cycle. At its midpoint
(2.91 seconds), each visible round end is at least 14 path units from the nearest resting round end.
That is 42 degrees around the circle, or 15.41 SVG units in a straight line. M2 allows eight SVG units.
The first and last frames match because the pattern repeats after 40 path units.
