# Agma Fidelity Work — Skill-Update Knowledge Dump (2026-08-04)

Everything learned this session that should flow back into the
`comparing-game-replicas` skill + the webcraft workflow. Source of truth for
the next session.

---

## 1. Bundle-verified mechanics (from `ag306.js` deobfuscation)

Deobfuscated with `webcrack` → `/tmp/agma-deobf/out/deobfuscated.js` (29,967
lines). Full tables in `/tmp/agma-deobf/FINDINGS.md` + `EVIDENCE.md`.

**Key architectural fact: agma is fully server-authoritative.** Client has NO
movement-speed, split-impulse, eject-mass, merge-timer, virus-pop, decay
formulas. Client→server = raw opcodes + cursor world-coords; server→client =
absolute entity state (id, x, y, size, flags).

VERIFIED client-side constants (safe to bake into replica + use as
compare-skill `wideBand` anchors):

| Constant | Value | Compare metric |
|---|---|---|
| Camera zoom target | `Σsize > 64 ? (64/Σsize)^(1/2.5) : 1` (exponent **0.4**, on SUM of own cells' radii) | C1 |
| Zoom aspect mult | `max(h/1080, w/1920) × userZoom` (mobile portrait ×0.85, landscape ×0.9) | C1 |
| Zoom smoothing | frame-normalized exp lerp, time-const **9 frames** (~150ms) | C1 |
| Camera pan smoothing | same lerp, time-const **3 frames** (~50ms) | C1/P3 |
| Wheel zoom | `×(10/9)` per notch (`exp(deltaY·0.0008780042971485523)`); userZoom ≤ `4/viewScale` | C1 |
| Mass↔size | **mass = size²/100**; radius = size exactly (the `size+40` from grss.js is a **frustum-cull margin**, NOT the radius) | growth |
| Cursor dead zone | mouse resent only when moved ≥ 8 world units | P3/P5 |
| World border | default (0,0)-(10000,10000); server-synced | world |
| Small-food threshold | size < 25 | growth/render |
| Name/mass visibility | text when `size·viewScale > (singleCell?10:20)` AND `(size>60 or singleCell&&size≥30)` | render |
| Key→opcode | split=17, eject(W)=21, autosplit(Z)=37, **W360(V)=36**, Q=18, I=28, E=30, S=31, A=32, F=35, X=39; 50ms throttle each | S1/W1 |
| Multi-split macro | SPACE repeats on a **60ms** timer while held | S1 |
| Multi-eject | eject from 1–5 cells (opcode 180 + count) | W1 |
| Split→eject guard | W within **450ms** of split → slow-down warning | S1/W1 |
| Virus render | cellTypes 2/9/22 = spiked; mothercell (11) stroked `size×1.28`; cellType 4 `size×0.83` | V1/render |

**NOT in client (server-side → keep replica values guessed):** movement base
speed + mass→speed damping exponent (P3/P5); split min-mass/impulse/16-cap/cost
(S1); eject mass/cost/min/impulse (W1); **merge/recombine cooldown (S4 — no
client trace)**; virus pop threshold/#pieces/feed-to-grow (V1); decay (growth).

**Surprising corrections vs typical agar-clone assumptions:**
1. Zoom exponent is 1/2.5 = 0.4 on SUM of radii — not 0.439-on-mass, not log₄.
2. `size+40` is a culling margin, not the radius formula — radius is exactly size.
3. mass = size²/100 exactly (score = size²).

---

## 2. Real DOM / CSS ground truth (from menu capture + style17.min.css)

Fetched real stylesheet `css/style17.min.css?version=191` (91KB) → `/tmp/agma_style17.css`.

Key real CSS values (use for replica fidelity):
- `#nick` background = `#282934`
- `.playgame2` (PLAY): `height:38px; width:50%; letter-spacing:.13em; font-size:19px; color:#ffeb3b; background-color:#e25e13; border-radius:4px; text-transform:uppercase`
- `.spec2` (spectate eye): `height:38px; width:48%; background-color:#e17232; border-radius:4px`; eye icon `color:#ffeb2f`
- `#leaderboard`: `position:absolute; top:10px; right:10px; border-radius:2px` (near-transparent, NO heavy dark card)
- `#chtbox` (chat input): `background:#444; color:#fff; height:30px; width:400px; opacity:.5; bottom:10px; left:46px; border-radius:1px`
- `.skin-example`: `top:71px; left:71px; 96×96px; border-radius:50%; box-shadow:0 0 3px #000`
- `#shop` button: `background-image: url(img/shopButton2.png); height:54px; hover scale(1.15)` — an IMAGE, no "SHOP" text
- `#vip` button: `background-image: url(img/becomeGold2.png); hover scale(1.15)` — an IMAGE, no text

Real button images (downloaded to `public/img/`): `shopButton2.png`, `becomeGold2.png`, `agmalogo_a.png`, `shop_03-min.png`.

Real menu has **NO "PLAY AS GUEST" text and NO "SHOP" text** — those are image
buttons; guest play is just nick + PLAY. (Replica initially added both — wrong.)

Body font = "Aller Bold", sans-serif; body bg = `rgb(0,0,0)`; body text = `rgb(181,185,192)`.
Top colors: accent orange `rgb(255,152,0)`, gold `rgb(255,215,0)`.

Real in-game minimap: 5×5 sector grid A1–E5, **white dots** for entities, **bright green dot** for self, sector highlight, viewport rect.

---

## 3. Validation harness (new this session)

`tools/validation/compare.mjs` — pixel-diff vs real captures:
- `regionDiff`, `paletteMatch` (8×8×8 color-histogram intersection),
  `pixelOverlap` (fraction of pixels within color tol).
- `chromeOverlap` — dark-UI-structure IoU (luminance<90 mask); **noise-immune
  structural metric** (ignores always-different live-game content behind panels).
- Baseline menu (2026-08-04): chrome IoU **35.9%**; weighted region score **29.5%**.

`tools/validation/domdiff.mjs` — DOM fidelity: key ids/texts/classes vs real DOM.
Baseline **16/18 = 88.9%** (the 2 "fails" were replica having text the real one
doesn't — real uses image buttons).

**Lesson for the skill:** pixel-diff alone is misleading for canvas games —
separate *structure* (chrome IoU) from *content* (game entities) before scoring.
The skill's `score_similarity.js` should adopt a chrome-IoU metric for UI
structure and treat entity regions as advisory-only.

---

## 4. Subagent orchestration system (worked well)

File-scoped parallel subagents with exclusive ownership, integrator merges.
- Seam refactor first (split style.css into per-module CSS, extract shop/actionbar modules) so no two agents share a file.
- Each agent: exclusive file list, frozen API surfaces, `node --check` required, no server restarts, scope confirmation in final report.
- Integrator (me) owns main.js + index.html + integration wiring.
- **Gotcha:** one agent (Hud polish) wedged mid-write — had to resume it and finish the tail by hand. For overnight runs, add a completion check + auto-resume/fallback.

---

## 5. Environment gotchas (devserver)

- npm direct registry blocked → use `npm install --prefer-offline` (warm cache from reference repo worked for vite) or `--registry=https://registry.npmjs.org`.
- Headless chromium: `~/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome` with `--headless` (old headless; **new headless does NOT deliver CDP `Input.dispatchMouseEvent` to window listeners** — use old headless for input-driven verification).
- CDP verification: create tab via `PUT /json/new?about:blank`, then `Page.navigate` — `/json/new?url` doesn't reliably load.
- agma.io asset fetches work with `-A "Mozilla/5.0" -H "Referer: https://agma.io/"` (no Turnstile on `/img/`, `/css/`, `/js/`).

---

## 6. Remaining fidelity gaps (next subagent rounds)

- Menu: shop/gold buttons should be the real image buttons (assets downloaded, not yet wired).
- Skins/? circle buttons: real positions (skins top-right of main panel, ? below).
- Real minimap sector highlight + viewport rect (done by integrator).
- Real leaderboard: near-transparent, no heavy card.
- Real chat input: 400px wide, opacity .5, background #444.
- Real PLAY/spectate buttons: exact CSS values above.
- Mobile layout: center panel only + green Login / blue Servers buttons.

---

## 7. Fidelity tracking (overnight loop)

Baseline 2026-08-04 ~17:00 PDT (commit 42ecece):
- **FIDELITY 37.7%** (0.4·chromeIoU + 0.3·menuRegions + 0.3·gameRegions)
- menuChrome IoU 35.0% · menu regions 40.9% · game regions 37.9% · DOM 88.9%

Re-measure: `node tools/validation/run.mjs` (needs CDP :9224 + game :3001).
Per-round scores appended here.

| Time | Commit | Fidelity | Notes |
|---|---|---|---|
| 17:00 | 42ecece | 37.7% | baseline after subagent polish round |
| 17:35 | a84a8d0..af1ef49 | STRUCT 47.4% (login 42.3/main 69.4/server 62.6/dc 15.1) | F1/F2/F3 real-CSS round; structural metric added — content-noisy region scores are misleading, STRUCT is primary |
| 18:10 | 0de1f3e..HEAD | skins flow complete | Skins btn→shop(skins tab) w/ real tab icons; catalog browser (202 real skins, pager); selected skin renders on cell + action-bar preview |
| 18:40 | c8677fb..07e2f9d | **STRUCT 63.3%** (login 42.1/main 69.5/server 62.6/dc **79.3**) | G1/G2/G3 round; mobile menu fixed; chrome IoU 38.7% |
| 19:00 | 07e2f9d..9c7026f | **STRUCT 64.0%** (login 37.7/main 71.1/server 68.1/dc 79.0), chrome IoU **43.1%** | G4 geometry (352px/3px). Real panel geometry measured from screenshot: 352w centered, x 190-542/544-896/925-1278. Login still content-light — needs inner-element density, not geometry. |
| 19:35 | 17542ea..HEAD | **STRUCT 68.2%** (login 56.4/main 71.1/server 68.1/dc 77.2), chrome IoU **47.8%**, FIDELITY 43.2% | H1/H2 + login transparency insight. KEY: real login panel is 38% dark (transparent middle), replica was 90% (solid card) — matching DENSITY not just geometry is what moved it. |
| 20:00 | f2f3ba2..add3f14 | STRUCT 68.2% (steady; menu chrome unchanged by H3/H4 which target in-game) | H3 in-game HUD (transparent lb, white minimap dots) + H4 functional settings/hiscores. Menu STRUCT saturated at ~68%; remaining menu gap is content (live game behind panels) not structure. |
| 21:30 | 0bcccc2..d6a3305 | (gameplay round) | Mega-cell lag (font cap 64px screen) + zoom-out 0.08 + merge-back watchdog + minimap real look + wearables (74) + vertical red center line. KEY DEBUG: headless/background tabs throttle rAF → sim froze → merge timers never ticked. Fixed with a setTimeout watchdog in GameLoop. Real agma keeps simulating in background tabs too. |

---

## 8. THE BIG MISS — shop content gap (2026-08-05) — skill lesson

**What happened:** the replica's shop General tab had wrong items/prices/layout for many rounds despite "green" validation. Only caught when a LIVE spectate capture (/tmp/real_ingame.png) showed the real in-game shop.

**Root causes:**
1. Validated against the STALE 2026-07-21 static `shop_main.png` (different shop state), not the live shop.
2. The chrome-IoU structural metric passes a shop with right structure but WRONG content — structure ≠ content.
3. Never captured the live IN-GAME / SPECTATE states; only the menu + default shop.

**The fix — fidelity validation needs THREE orthogonal checks, not one:**
1. **Structure** — chrome-IoU (dark-UI layout mask). Catches geometry/position errors.
2. **Content** — assert the actual item catalog / text / prices match the real DOM (a `shopdiff` that diffs SHOP_ITEMS names+prices against the real shop DOM's item list, not just element ids). Catches wrong-content-right-structure errors (this miss).
3. **State coverage** — capture EVERY distinct UI state (menu, in-game HUD, spectate, each shop tab, settings, hiscores, death, leaderboard) not just the menu. Missing states = unvalidated surface.

**For the skill (`comparing-game-replicas`):**
- `score_similarity.js` should report structure and content as SEPARATE scores so a content gap can't hide behind a good structure score.
- Add a "states to capture" checklist per game (menu/ingame/spectate/shop-tabs/settings/death) and require captures of all before scoring.
- Prefer LIVE reference captures over stale static ones; re-capture when the target may have changed.
- A "content parity" assertion (item names/prices/text vs real DOM) should be a first-class check alongside pixel-diff.

**Meta-lesson for orchestration:** don't trust a single aggregate % — a green number masked a whole wrong catalog. Always have at least one content-level assertion per major UI surface.
