# Pattern Relay

Two answer keys. One photocopy.

Explore the synthetic quiz worksheet or open the separate [original simulator](simulator/README.md).
See [provenance](PROVENANCE.md) for the boundary between inherited and new work.

Use Node 24.24.0 LTS and pnpm 11.24.0. Set up once, then run locally.

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm test
pnpm dev
```

Open http://127.0.0.1:43187/ and follow the simulator link in a second tab.
Restart the preview after editing. `pnpm build` recreates the static dist/ directory.
Only the browser tests need Playwright. Both pages use local assets.

Source modules are grouped under src/ by data, render, model and repair as
each feature lands. Evaluation fixtures belong in tests/ outside the build.

## Reproduce the ambiguity

Choose Cedar or Maple, then blink between the originals. The hypothetical
example swaps the two complete score sequences in a separate copy. Switch to
Photocopy, then dash Maple to see how a non-colour cue changes the result.
The cursor marks the interval between recorded weeks 3 and 4. Answers use
only recorded values and compare JavaScript numbers without display rounding.

G8 is a controlled simulation. Before drawing, each sRGB stroke and legend
sample becomes an 8-bit grey using round((299R + 587G + 114B) / 1000).
Cedar (#0066cc) and Maple (#d31a2c) both become 83. Two independent 840 × 460
SVG rasterizations include the axes and legend. A pixel counts once if any
RGBA channel differs. Counts can vary by browser. Zero means the two images
match in this rendering, with no guarantee about physical printers or readers.

Check the points compares the displayed SVG paths, identifiers, titles, raw
pairs and threshold results against a fresh reference and shows a SHA-256
digest of the saved data. Use localhost or HTTPS for Web Crypto.

Import only synthetic UTF-8 CSV. The first column holds increasing numeric x
values. Edit a score and apply, undo once or reset. Custom data stays in
memory. Only the fixed example offers the hypothetical swap. The other
samples demonstrate distinct strokes, coincident lines and a different crossing.
