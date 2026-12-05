Kind: bug
Severity: low
Rule: SPEC.md section 2, M2 limits travel outside the sheen band to eight units from rest.
Target: BA-2
Test: tests/attack/BA-2/BA-A2-1.test.mjs

# The Guardian glint sweeps farther than the glyph motion limit

The bright dash follows the shield's open crest. Its path starts at (46.5, 51.5) and ends at (73.5, 51.5).
The dash is five units long, followed by a gap of 42. As its offset changes continuously from 7 to -40, the same
leading end passes a point two path units from the start and another two path units from the finish. The crest is
shorter than 30 units, so both positions are reached and a second dash cannot account for the movement.

The bright dash is outside the visible crest at rest. Its offset is a path parameter.
The endpoints of the crest are 27 SVG units apart. The two visible positions are therefore at least 23 units apart. Even a rest
position exactly between them would leave at least 11.5 units of travel on one side. M2 permits eight units for
the glyph. The separate band over the plate is the sheen exception.
