# Social Security Breakeven (US)

Large-print, zero-advisor-spam cumulative payout curve comparing claiming US Social Security retirement benefits at age **62** (reduced), **67** (Full Retirement Age), and **70** (+8%/yr delayed retirement credits), with optional real investment return and spousal/survivor protection modeling.

- **Region Scope**: **(A) Hard Region-Restricted (`US`)** — built specifically for US Social Security Administration (SSA) rules (FRA 67 for workers born 1960+, 2026 reference).
- **Release Stage**: `v001 · Beta` (US English `en-US` interface).
- **Privacy**: 100% client-side calculation. Zero server uploads, zero advisor lead forms, zero runtime CDN dependencies.

> **Disclaimer**: Local estimate only — not legal, tax, or financial advice. Based on US SSA Full Retirement Age 67 rules in inflation-adjusted today's dollars, before taxes or Medicare premiums.

## Features

- Interactive cumulative payout curve (drag, tap, or arrow keys to inspect any age).
- Exact breakeven crossover ages (`67 vs 62`, `70 vs 62`, `70 vs 67`).
- Optional **real investment return** (opportunity cost / portfolio compounding).
- Optional **spousal & survivor scenario** modeling (50% spousal top-up while both living once primary files; 100% survivor protection).
- Shareable scenario links (`#pia=...` fragment only, zero server storage).
- One-click **Reset defaults** with a 4.5-second **Undo** toast.

## Updates and offline use

Browser tabs check for updates on open/reload. Installed Home Screen apps update manually via **? → Check for updates and install**. Save a standalone portable snapshot via `Ctrl+S` / `⌘S` or **? → Download offline HTML**.

## Development

Use Node.js 22.15+ or 24+ and Git from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/state-test.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
