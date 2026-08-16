# Agma-kimi Setup

## Overview
Fresh Canvas-2D replica of agar, built per BUILD_PLAN.md, runs on http://localhost:3001 (Vite strictPort host:true).

## Stack
- Vanilla JS ES modules + Canvas2D + Vite 5
- No backend, local bots simulate multiplayer (18 bots, 27-name list, personalities hunter/farmer/opportunist)
- All state client-side, no network calls, no ad stack, no recaptcha

## Install & Run
```bash
npm install
npm run dev   # http://localhost:3001
npm run build # dist/
```

## Structure
```
src/
  main.js            entry boot menu wiring game start/respawn loop
  config.js          tunables (world 10000x10000, masses, speeds)
  utils.js           RNG mulberry32 seedable, math helpers
  core/ GameLoop, Camera, Input
  entities/ Cell, Food, Virus (30-tooth buzz-saw #2ee62e), Bot (AI wander/chase/flee)
  world/ World (spawn, eat 1.18 factor, split, eject, virus multi-split, merge-back, decay, respawn)
  render/ Renderer (white bg #ffffff, tiles #f5f5f5/#eaeaea 240u pitch, red border #f44336, no center line), Hud
  ui/ menu.js, shop.js, actionbar.js, skins-data.js (92 wearables exact)
  probe.js           localhost-guarded __compareProbeRaw + __disableBots/__growPlayer/__killPlayer/__setSeed/__equipWearable
  style.css
```

## Fidelity Loop
- Gate: 50/70/50 fixed, never lower — flags GAMED/self-copy
- Scoring: tools/validation/compare.mjs chromeIoU + paletteMatch + pixelOverlap, plus selfcheck.mjs per-region
- Current: Menu panels structure PASS 66-85%, shop GENERAL full pal 66.6% near 70 bar, shopCard 49.9% borderline, WEARABLES struct 54% PASS pal 44% FAIL ov 13% FAIL — needs exact CSS R1 for gold-rim blue inner.
- R4 todo: docs/fidelity_r4_todo.md with measured before→after, gate compliance log.

## Features
- Menu 3 translucent panels 352px rgba(22,25,30,0.78) over live spectate game (bots keep simulating, camera clamped so red border never shows)
- Shop 6 tabs distinct per R8 (General gold-rim blue cards, Skins circular 128px, Wearables vertical 150x150 92 catalog exact markup, Abilities 4 FREE ribbon, Minions bots.php new tab, Coins login popup rgba(0,0,0,0.28) lighter)
- In-game HUD: statsLeft Mass+coin+X+level badge, statsTop FPS/Ping/Top Mass/Cells, leaderboard top-10 pink self, minimap 5x5 A1-E5 local radar, chat simulated bot chat 6-12s + commands /claim /level etc, actionBar skin preview + 8 powerup slots with pop-in/bounce, death K.O. overlay.

## Deployment
- Live URL: http://localhost:3001 (dev) — for Vercel would need firewall Meta IPs 163.114.128.0/20 + 199.201.64.0/22
- Private by default (localhost). No outbound links to original domain in code (self-contained).

## Narration / Walkthrough Videos
- TODO: record pxl.cl walkthrough with human voice covering menu→play→split/eject/virus→shop per tab→death→respawn.
- Probe hooks enable __freeze/__unfreeze/__renderSnapshot for snapshot fidelity.

## Validation
- Required files: site.toml, SETUP.md (this), .env.example, screenshots/menu.png, PRD.md (see docs/TECH_SPEC.md + docs/PRD.md)
- Run: node tools/validation/run.mjs (needs CDP :9224) and compare.mjs scoring.

## Human TODO
- Claim/import/PRD approval handled in this repo (fresh build, no import).
- Vercel deploy + transfer to aai-webcraft team.
- Voice-over walkthrough pxl.cl link.
