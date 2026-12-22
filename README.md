# Pattern Relay

**Can you still follow the blue line on a black-and-white worksheet?**

Cedar reaches 80 points first. Swap Cedar’s scores with Maple’s and the answer changes. In the photocopy preview, the two graphs still look exactly the same.

I built Pattern Relay so teachers can catch this before printing a class set. You can change the question, give a line a pattern, or show the scores in a table.

[Download the offline worksheet](https://github.com/rishav-raj-genx/Pattern-Relay/releases/tag/forge-2026) · [Watch the 2:50 demo](https://www.youtube.com/watch?v=NbDPjtHKp7I) · [ForgeHacks entry](https://devpost.com/software/pattern-relay)

![Quiz worksheet showing Cedar, Maple and Pine over six weeks with teacher controls on the right](docs/sample.png)

## Try it in a minute

Under **Assets**, download **Pattern-Relay.html** and open it in Chrome. The worksheet runs in your browser, even offline. You don’t need an account.

1. Click **Preview photocopy** and pick the group you think won. Click **Show the other original** and switch between the graphs. Reveal both answers. Cedar wins one and Maple wins the other. In both graphs, the first group reaches 80 in week four.
2. Click **Repair for print**. Follow Cedar’s dashed line through the crossing. **Check the points** verifies that all 18 scores stayed in place. Use **Compare original** to see the difference.
3. Open **Edit or import CSV**, change Cedar’s 81 to 79 and click **Apply CSV**. Open **Reveal teacher answer**. Now Cedar and Maple tie in week five.
4. Click **Print worksheet** for the student page and **Teacher key** for the answers. You can save either as a PDF. **Student HTML** and **Chart SVG** download separate files.

**Reset** brings back the quiz. Try **Transfer** for a different crossing, **Control** for a graph that needs no changes and **Coincident** for two lines that overlap every week. When one line hides another, use **Source values** or **Alternative view** to see each group on the same scale.

## Use your own scores

Paste a CSV or load a UTF-8 file up to 100 KB. Use public or made-up data. The first column must contain increasing numbers. Add two to four score columns, 3 to 40 data rows and distinct headings of up to 24 characters. The browser keeps edits in memory.

```csv
Week,Cedar,Maple,Pine
1,45,70,38
2,57,74,43
3,72,76,48
4,81,77,56
5,86,82,62
6,90,85,73
```

Try setting the target to 81. **At or above** counts Cedar’s 81 in week four. **Strictly above** makes it a tie in week five. The option to swap scores is specific to the built-in quiz.

## How the checker picks a pattern

The browser learns from 48 examples of each line in the legend. For each small piece of the graph, the seven closest examples vote on which line it belongs to. The checker can skip a piece when the votes are too close. It tries different patterns and checks the result before recommending a change. The answer key always comes from the scores.

On the quiz, the checker recognised 9 of 16 pieces before the fix and all 16 afterwards. **Inspect stroke evidence** shows the votes and the patterns it tried.

On five separate test graphs, 26 of 132 pieces were too close to crossings or overlaps to score. Of the 106 left, the original and colour-only versions got 44 right. Changing two lines across the five graphs worked as well as changing all twelve. Both approaches got 84 right and skipped all 22 pieces of a steep zigzag.

These results measure what the software can recognise. I haven’t tested a physical photocopier or measured how students read the graphs.

[Read the tests and failure cases](docs/evaluation.md) · [See the recorded results](docs/heldout.json)

## Run from source

Tested with Node.js 24.24.0 and pnpm 11.24.0.

```sh
git clone https://github.com/rishav-raj-genx/Pattern-Relay.git
cd Pattern-Relay
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm test
pnpm dev
```

Open [the local worksheet](http://127.0.0.1:43187/). Stop with Ctrl+C and restart after changing the code. To make the standalone file, run `pnpm build` and open `dist/Pattern-Relay.html`.

To repeat the five-graph test after building, run these commands.

```sh
node scripts/heldout.js dist/replay.json
node scripts/verify-results.js dist/replay.json
```

Use `pnpm evaluate` for the separate development examples.

### What the checks mean

The G8 preview converts each stroke and legend sample to grey with `round((299R + 587G + 114B) / 1000)`. Cedar (#0066cc) and Maple (#d31a2c) both become 83. The browser draws each graph separately at 840 × 460 pixels, including axes and legend. Each pixel counts once if any RGBA channel differs. In the tested browser, 6,175 pixels differed in colour and zero differed in grey. Other browsers and printers may give different results.

**Check the points** compares SVG paths, identifiers, titles, score pairs and threshold results with a fresh reference. It shows a SHA-256 digest of the saved data. Web Crypto needs the standalone file, localhost or HTTPS.

## What I built for ForgeHacks

I built the worksheet, CSV editor, graph comparison, line checker, repairs, answer keys, exports and tests for ForgeHacks December 2026.

My [earlier simulator](simulator/README.md) already supported image uploads, side-by-side previews, four colour filters and PNG downloads. The local server links to it in the footer. The single HTML download contains just the classroom tool.

## Credits

[Provenance](PROVENANCE.md) · [MIT license](LICENSE) · [Earlier project](https://github.com/rishav-raj-genx/Color-Blindness-Simulator)

OpenAI Codex assisted implementation, testing, documentation and recording. The demo uses a synthetic Kokoro voice. [Papa Parse](https://www.papaparse.com/) handles CSV, [TypeScript](https://www.typescriptlang.org/) and [esbuild](https://esbuild.github.io/) build the app, and [Playwright](https://playwright.dev/) drives browser checks. PyMuPDF and FFmpeg produced the PDF crops. Design references include W3C guidance on [colour cues](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) and [complex images](https://www.w3.org/WAI/tutorials/images/complex/). Machine checks cannot establish accessibility or learning outcomes.
