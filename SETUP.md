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
- Menu 2 translucent panels 352px rgba(22,25,30,0.78) over live spectate game (bots keep simulating, camera clamped so red border never shows) — **login/register removed**
- Shop 6 tabs distinct per R8 (General gold-rim blue cards, Skins circular 128px, Wearables vertical 150x150 92 catalog exact markup, Abilities 4 FREE ribbon, Minions self-contained bots, Coins login popup rgba(0,0,0,0.28) lighter)
- In-game HUD: statsLeft Mass+coin+X+level badge, statsTop FPS/Ping/Top Mass/Cells, leaderboard top-10 pink self, minimap 5x5 A1-E5 local radar, chat simulated bot chat 6-12s + commands /claim /level etc, actionBar skin preview + 8 powerup slots with pop-in/bounce, death K.O. overlay.

## Intentional Scope Cuts (per official web-craft Scope Guidance)

Per `web-craft` skill Scope Guidance — Must-Have vs Cuttable:

> OK to cut: Whole routes or pages that don't break main user path. Removing a route requires removing its entry point too — no orphaned nav items, no dead links, no leftover mentions in PRD.md. Anything you can remove cleanly. If you cut it, cut it everywhere — including the PRD and any links.
> Must-have (don't cut): Audio, animations, transitions, self-contained navigation.

**Cut: Login/Register panel (#loginPanel)**

- **Reason:** Visual-only, non-functional (TECH_SPEC: "login/register are VISUAL ONLY — no auth; guest play needs no account"). No backend, no auth flow. Keeping a non-functional login with broken POST is worse than no button (docs: "A clicked button with a broken POST is worse than no button").
- **Main path preserved:** Nickname → PLAY → spawn works without account (Guest). Original agma allows guest play; our replica already supports it.
- **Clean removal:** Deleted `#loginPanel` section from `index.html`, removed `#mobileLoginBtn`, removed `loginTab/regTab/loginForm/regForm/guestBtn` refs and listeners from `src/ui/menu.js` (including `showLoginForm`), removed mobile-show-login toggle. No orphaned nav items, no dead links, no dangling endpoints.
- **PRD updated:** Removed login panel description, changed menu from 3 panels to 2 panels, removed Login/Register tabs description.
- **SETUP documented here:** This intentional cut is noted only in SETUP.md (per PRD hard rules: "Do NOT include a log of what was done or replication notes — those go in SETUP.md").

Other non-functional decorative links (social icons, FAQ/Help, Terms, Privacy) kept as decorative static text without href to avoid broken navigation, per self-contained navigation rule.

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
