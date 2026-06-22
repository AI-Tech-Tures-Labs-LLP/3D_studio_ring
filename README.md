# Ring Studio

A 3D engagement ring configurator for the Indian retail market. Every gem, prong, halo and band is generated procedurally in the browser — there are no 3D model files to host — and every accent stone you see on screen comes from the same plan the pricing engine bills, so the render and the estimate can never drift apart.

Live gold and platinum rates are fetched through a serverless function, adjusted for karat purity and an India market premium, and fed into a full estimate: metal weight from real band geometry, a non-linear per-carat diamond matrix, melee accents, making charges and GST. Customers review their design with a live snapshot, submit an order request through Netlify Forms, and receive a reference number.

## Stack

Vite + React 18, three.js via @react-three/fiber and @react-three/drei (MeshRefractionMaterial gives the centre stone true dispersion, with a physical-glass fallback), zustand for state, self-hosted fonts via Fontsource. Deployment target is Netlify: one function for gold rates, Netlify Forms for orders, everything else static.

## Running locally

```bash
npm install
npm run dev          # UI at http://localhost:5173 — uses fallback/manual gold rate
netlify dev          # optional: also runs the gold-price function for live rates
```

Without `netlify dev` the `/api/gold-price` endpoint isn't available, so the app falls back to the last-known or built-in rate; the ticker shows this honestly, and you can set a manual rate from the pencil icon on the estimate slip. Two test suites are included:

```bash
npm run smoke                  # pricing-engine invariants
node scripts/geom-check.mjs    # headless geometry validation, all shapes
```

## Deploying to Netlify

1. Push this folder to a GitHub repository.
2. In Netlify, choose **Add new site → Import an existing project** and pick the repo. Build settings are auto-detected from `netlify.toml` (build `npm run build`, publish `dist`, functions in `netlify/functions`).
3. Deploy. The first deploy also registers the `ring-orders` form — open **Forms** in the Netlify dashboard and enable email notifications so order requests reach you.

Optional environment variables (Site settings → Environment variables):

```
GOLD_INR_PER_GRAM_24K   # pin the 24K rate (INR/gram) instead of fetching live
INDIA_PREMIUM           # multiplier over international spot, default 1.06
```

The function fetches XAU/XPT spot from gold-api.com and USD→INR from open.er-api.com, caches for 10 minutes, and degrades gracefully: env override → live fetch → last-known rate → built-in fallback → manual entry in the UI.

## Calibrating prices

All commercial numbers live in `src/data/pricing.js` and are deliberately separated from the engine: the natural-diamond per-carat step table, the lab-grown factor (default 12% of natural), colour and clarity multipliers, melee per-carat rates, making charge percentage, setting charges and GST. The metal-weight model derives grams from band width × profile cross-section × ring circumference plus head/accent allowances, sharing its wall-thickness formula with the 3D geometry (`bandThicknessMM` in `src/data/catalog.js`). Adjust the tables against your supplier rates; `npm run smoke` will confirm the invariants still hold.

The product catalog — shapes, settings, mounts, metals, karats, profiles, finishes, presets — is `src/data/catalog.js`. Adding an entry there propagates to the UI, the 3D scene and the pricing automatically.

## Project structure

```
netlify/functions/gold-price.mjs   live metal rates (cache + fallbacks)
src/data/        catalog.js (the offering) · pricing.js (the numbers)
src/three/       gems.js (procedural geometry) · parts.jsx (metalwork)
                 Ring.jsx (assembly) · Scene.jsx (stage) · materials, env
src/components/  Panel, PriceCard, OrderFlow, OrdersDrawer, TopBar, controls
src/lib/         formatting, spec text generator
scripts/         smoke.mjs (pricing) · geom-check.mjs (geometry)
```

## Notes and disclaimers

Metal weights and prices are estimates for quotation, not invoicing — the weight model approximates a CAD/cast reality and diamond pricing is indicative. The UI says so on the slip and in the order flow, and the order is framed as a request your atelier confirms by phone. Engraving is captured in the spec but not yet rendered on the band in 3D.

## Roadmap ideas

3D engraving text on the inner band, payment capture after atelier confirmation, a small backend for order management beyond Netlify Forms, code-splitting the three.js bundle (currently ~307 kB gzipped in one chunk), and ring-box/hand AR preview.
