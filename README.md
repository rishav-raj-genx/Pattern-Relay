# Pattern Relay

Two answer keys. One photocopy.

Phase A includes the local landing page and a separate [original simulator](simulator/README.md).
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
