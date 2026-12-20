# Pattern Relay

**Which group first reached 80 points?** Two colour originals give different answers. Their simulated photocopies can be identical.

![The Quiz worksheet with Cedar, Maple and Pine and local teacher tools](docs/sample.png)

|Reused from the [MIT baseline](https://github.com/rishav-raj-genx/Color-Blindness-Simulator/tree/ec1ca8a9a111381b8d083fc0fc28f2eb2e7e08c1)|Built for Pattern Relay|
|---|---|
|Image upload, four colour simulations, side-by-side previews and PNG export, preserved in the [original simulator](simulator/README.md)|Structured CSV worksheets, two-original proof, numeric answer keys, learned stroke recognition, selective repairs, point verification and separate A4 outputs|

## Start locally

Tested on Apple M2, macOS 26.6.2, Node 24.19.0, pnpm 11.24.0 and Playwright Chromium 160.0.8195.19. No account, key or backend required.

```sh
git clone https://github.com/rishav-raj-genx/Pattern-Relay.git
cd Pattern-Relay
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm test
pnpm dev
```

Open [Quiz](http://127.0.0.1:43187/). Restart the preview after changes. For a portable worksheet, run `pnpm build` and open **dist/Pattern-Relay.html** directly. It embeds the styles and model code. The separate legacy simulator is available in the local server version.

## Try it in one minute

1. Preview photocopy. Choose a group, then Show the other original. Blink between originals and toggle Photocopy. Reveal teacher answers to see why the first week stays the same.
2. Return to the worksheet. Inspect stroke evidence, choose Repair for print and Check the points. Compare the worksheet with the separate teacher key.
3. Edit or import CSV. Change Cedar’s 81 to 79 and apply. Reveal the teacher answer for the week-five tie. Undo change. Try Coincident to see why a table is necessary.

The browser renders local chart swatches, fits a nearest-neighbour classifier to the legend, uses validation errors to select guarded styling changes and prints the verified chart. Only the recorded numbers determine the answer.

[Model report, failure case, PDF crops and NASA lesson](docs/evaluation.md) · [Raw results](docs/heldout.json)

After building, run `node scripts/verify-results.js` to check recorded counts. Reproduce with `node scripts/heldout.js dist/replay.json` and `node scripts/verify-results.js dist/replay.json`. The separate `pnpm evaluate` regenerates development results.

## Interpretation

G8 is a controlled simulation. Before drawing, each sRGB stroke and legend
sample becomes an 8-bit grey using round((299R + 587G + 114B) / 1000).
Cedar (#0066cc) and Maple (#d31a2c) both become 83. Two independent 840 × 460
SVG rasterizations include the axes and legend. A pixel counts once if any
RGBA channel differs. Counts can vary by browser. Zero means the two images
match in this rendering, with no guarantee about physical printers or readers.

Check the points compares the displayed SVG paths, identifiers, titles, raw
pairs and threshold results against a fresh reference and shows a SHA-256
digest of the saved data. Use the standalone file, localhost or HTTPS for Web Crypto.

Import synthetic or public UTF-8 CSV without personal information. The first column holds increasing numeric x
values. Edit a score and apply, undo once or reset. Custom data stays in
memory. Only the fixed example offers the hypothetical swap. The other
samples demonstrate distinct strokes, coincident lines and a different crossing.

## Credits

[Provenance](PROVENANCE.md) · [MIT license](LICENSE) · [Earlier project](https://github.com/rishav-raj-genx/Color-Blindness-Simulator)

OpenAI Codex assisted implementation, testing and documentation. [Papa Parse](https://www.papaparse.com/) handles CSV, [TypeScript](https://www.typescriptlang.org/) and [esbuild](https://esbuild.github.io/) build the app, and [Playwright](https://playwright.dev/) drives browser checks. PyMuPDF and FFmpeg produced the PDF crops. Design references include W3C guidance on [colour cues](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) and [complex images](https://www.w3.org/WAI/tutorials/images/complex/). Machine checks cannot establish accessibility or learning outcomes.
