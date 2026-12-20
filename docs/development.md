# Stroke recognition development run

Run `pnpm evaluate` with local Playwright Chromium. Seed 41, 48 legend strips per series, seven neighbours. Synthetic G8 charts only. Quiz and Transfer cross, Parallel has two series and Coincident completely overlaps two of three lines. These are development measurements. Shifted windows can share pixels with validation on the same chart.

Validation picks the smallest odd vote lead with zero accepted calibration errors. Candidates need correct examples for every class, zero accepted mistakes and a strict gain without losing any previously correct crop. Ties favour one edit and then list order. Palette compares the darkest pixel to each ink and abstains on a tie. It keeps the original palette. Fixed adds patterns to every series. All other policies use the fitted recognizer.

Correct is shown over accepted. Abstentions use eligible crops as denominator. Excluded windows may touch another stroke. The pixel count compares a swap of the first two series with the same styles. See [crop rows and settings](development.json).

|Chart|Policy|Correct|Wrong accepted|Abstained|Excluded|Edits|False change|Geometry or key failures|A/B pixels|
|---|---|---|---|---|---|---|---|---|---|
|Steep|original|undefined|0|11/11|11|0|0|0|0|
|Steep|palette|undefined|0|11/11|11|0|0|0|0|
|Steep|fixed|undefined|0|11/11|11|2|0|0|16418|
|Steep|selective|undefined|0|11/11|11|0|0|0|0|
|Quiz|original|11/11|0|8/19|14|0|0|0|0|
|Quiz|palette|11/11|0|8/19|14|0|0|0|0|
|Quiz|fixed|19/19|0|0/19|14|3|0|0|4632|
|Quiz|selective|19/19|0|0/19|14|1|0|0|3978|
|Control|original|25/25|0|0/25|8|0|0|0|6194|
|Control|palette|25/25|0|0/25|8|0|0|0|6194|
|Control|fixed|25/25|0|0/25|8|3|1|0|5577|
|Control|selective|25/25|0|0/25|8|0|0|0|6194|
|Coincident|original|11/11|0|0/11|22|0|0|0|0|
|Coincident|palette|11/11|0|0/11|22|0|0|0|0|
|Coincident|fixed|11/11|0|0/11|22|3|0|0|0|
|Coincident|selective|11/11|0|0/11|22|0|0|0|0|
|Parallel|original|undefined|0|22/22|0|0|0|0|0|
|Parallel|palette|undefined|0|22/22|0|0|0|0|0|
|Parallel|fixed|22/22|0|0/22|0|2|0|0|4685|
|Parallel|selective|22/22|0|0/22|0|1|0|0|4070|
|Transfer|original|10/10|0|12/22|11|0|0|0|0|
|Transfer|palette|10/10|0|12/22|11|0|0|0|0|
|Transfer|fixed|22/22|0|0/22|11|3|0|0|4506|
|Transfer|selective|22/22|0|0/22|11|1|0|0|3962|

original got 57 of 110 eligible crops correct with 0 wrong accepted and 0 series edits.

palette got 57 of 110 eligible crops correct with 0 wrong accepted and 0 series edits.

fixed got 99 of 110 eligible crops correct with 0 wrong accepted and 16 series edits.

selective got 99 of 110 eligible crops correct with 0 wrong accepted and 3 series edits.

Both pattern policies abstained on every eligible Steep crop, including North at x = 155. A visible raster change alone was insufficient. On Coincident all 22 overlapping windows were excluded. Only Pine was scored. Selective repair kept both charts under review and matched fixed coverage with fewer edits.
