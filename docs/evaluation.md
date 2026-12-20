# Can fewer edits separate the printed lines?

On five held-out synthetic charts, selective repair matched fixed patterns on 84 correct crops and changed two series instead of twelve. Both missed every Switchbacks crop. The original and palette rule avoided all edits but left 62 crops unanswered.

|Policy|Correct / eligible|Wrong / accepted|Abstained / eligible|Excluded|Controls edited (of 1)|Mean series edited|Geometry or key failures|A/B changed pixels by chart|
|---|---|---|---|---|---|---|---|---|
|original | 44/106 | 0/44 | 62/106 | 26 | 0 | 0 | 0 | 0/0/6222/0/0|
|palette | 44/106 | 0/44 | 62/106 | 26 | 0 | 0 | 0 | 0/0/6222/0/0|
|fixed | 84/106 | 0/84 | 22/106 | 26 | 1 | 2.4 | 0 | 4917/4599/5615/0/10632|
|selective | 84/106 | 0/84 | 22/106 | 26 | 0 | 0.4 | 0 | 4328/3968/6222/0/0|

A/B compares two 840 × 460 G8 renders after swapping the first two score sequences with styles held constant. The order is Crossing, Parallel, Control, Overlap, Switchbacks. A pixel difference alone cannot prove recognition. Fixed changed 10,632 pixels on Switchbacks but abstained even on N at x=156. Selective requested review there. All 22 Overlap windows and four crossing windows failed the isolation check. Overlap had zero eligible crops, so its rates are **undefined**. Selective refused to edit it. Every policy was checked against the source geometry and exact ≥80 answer.

## Reproduction

After [setup](../README.md), run from the project root. The recorded run took 1.649 seconds wall time including browser startup and serialization on Apple M2, macOS 26.6.2, Node 24.19.0, Playwright 1.66.0 and Chromium 160.0.8195.19. Rendering may vary across systems.

```sh
node scripts/verify-results.js
node scripts/heldout.js dist/replay.json
node scripts/verify-results.js dist/replay.json
```

Use a fresh output path for each replay. [Saved rows](heldout.json) include chart inputs, settings, predictions, thresholds and checks. [Development cases](development.md) are separate. We froze the model at 0e4151f and reserved entire chart families and label orders before rendering variations. No tuning followed scoring.

* For each style set, train seven-nearest-neighbours from 48 generated legend strips per class (seed 41), varying angle, width, phase and degradation. Features include ink colour, peak darkness, visible columns, gaps and ink mass in 40 × 20 windows. Text, coordinates and names are absent from features.
* Each chart uses its own calibration subset to choose a vote margin and separate validation locations to rank edits. Reject identical strokes, fewer than ten visible columns or insufficient margin. A repair needs coverage of every series, no accepted validation errors and a gain without losing correct crops. The answer comes from the numeric rows alone.
* Original uses the classifier without edits. Palette keeps the inks and matches the darkest pixel, declining ties or sparse ink. Fixed patterns and marks apply to every line. Selective tries limited edits. Original and palette share images. Other policies use matched positions and degradation settings from the [frozen plan](../scripts/heldout.js). Test centres and settings differ from validation, but nearby windows may share underlying pixels. These are correlated machine measurements on five charts, with no classroom or learning outcomes.

## A4 print check

In Quiz choose Preview photocopy and Print worksheet, then Repair for print and Print worksheet again. Chromium printed each student view to a single A4 PDF using CSS page size. PyMuPDF rasterized both at 150 dpi. These matching crops show all three legend marks survived. Cedar and Maple start with indistinguishable solid strokes. Cedar becomes dashed. This check covers exported PDFs only.

![Before repair, two solid legend marks and one dotted line](before.png)
![After repair, dashed Cedar, solid Maple and dotted Pine](after.png)

## A second lesson

Import [1970–1979 hemispheric anomalies](hemispheres.csv), select At or above and set 0.1. Which hemisphere first reached +0.10 °C relative to its 1951–1980 mean during this decade? South in 1972 (+0.20), then North in 1977 (+0.12). The lesson uses temperature anomalies even though the default quiz uses points. Both [North](https://data.giss.nasa.gov/gistemp/tabledata_v4/NH.Ts+dSST.csv) and [South](https://data.giss.nasa.gov/gistemp/tabledata_v4/SH.Ts+dSST.csv) have all twelve months and a numeric J–D value for every matched year. We used the published annual means, retaining signs. This import check is outside the benchmark.

GISTEMP Team, 2026. [GISS Surface Temperature Analysis, version 4](https://data.giss.nasa.gov/gistemp/). NASA Goddard Institute for Space Studies. Accessed 2026-12-20. Lenssen, N., G. A. Schmidt, M. Hendrickson, P. Jacobs, M. Menne and R. Ruedy (2024). [A GISTEMPv4 observational uncertainty ensemble](https://doi.org/10.1029/2023JD040179). JGR Atmospheres 129(17), e2023JD040179.
