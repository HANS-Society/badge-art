Kind: bug
Severity: low
Rule: SPEC.md M2 limits glyph travel to eight SVG units from rest.
Target: BA-1
Test: tests/attack/BA-V1/BA-V1-1.test.mjs

The round end that draws the First task check travels more than eight units from rest. At rest the whole check
is drawn, from (49.5, 61), through (56.5, 68), to (70.5, 52.5). Its first dash is 32 units long. Between
34% and 46% of the six-second loop, the dash offset increases continuously from 0 to 34. As the check retracts,
the visible end passes (63.5, 60.25), halfway along the second leg. Its distances from the two resting ends are
14.02 and 10.44 units. The same end passes that point again as the check redraws.
