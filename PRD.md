# Agma Replica — PRD

## Overview
Single-page agar.io-style replica replica (agar.io-style MMO). One full-window `<canvas>` renders world in all states; DOM overlays menu, HUD, shop, modals. Vanilla JS ES modules + Canvas2D + Vite 5 on http://localhost:3001. Bots simulate multiplayer (18 bots, personalities hunter/farmer/opportunist). No backend, no ads, no recaptcha.

## Original
- URL: original agar.io-style game (reference)
- Category: multiplayer agar.io clone, Canvas 2D, dark translucent UI over live game

## Routes / States (requiredStates)
- `menu` — 3 panels over live spectate game: loginPanel (transparent, #101014 bar, #131318 inactive, #1c1e24 active), mainPanel 352px 603px tall #menuGrid 3x3 nick+Skins+PLAY+spectate+?+shop, serverPanel region tabs Europe(active blue #64c9ff)/NA/Asia + 14 EU rows default CRAZY 2 Dynamic Map, hiscores, settings.
- `spectate` — eye button, no player spawn, banner "Press Q to switch spectate mode...", Agma Minions/Start bots green pills, camera roams bot follow clamped so red border never shows.
- `in-game` — PLAY spawns 120-mass cell radius 10√120 random pos ≥300u from border, movement mouse-follow speed 550×(1−min(1,r/700)×0.68) min 0.32 at r=700, proximity brake 200u, merge timers, eat factor 1.18, decay >1000 0.16%/s, virus pop, death K.O. overlay.
- `shop` 6 distinct tabs per R8:
  - General: welcome banner dark navy #283145→#171c2a gold #c9a227 17px, container near-black→bright-blue #2c2e36→#03A9F4 black border, cards gold-rim linear-gradient(#ffd700→#8a750f→#171204) padding 3 3 16 border rgba(0,0,0,.85) inner blue #809fdd→#c0b556 border 2px #4a6a9a radius8 hover lift, 70px art, price gold stroked + coin icon, Buy buy.png wooden plank #ffcd2e font-size0.
  - Skins: sub-tabs Free/Level/Buy/Owned/Gold/Custom flex equal gold #d8a924 inactive active #6b6f78→#43464d white bold, 6-col circular tiles 128px border 1px rgba(0,0,0,.25) shadow 0 0 2px #000 bg #222, hover scale1.06 gold ring selected #ffd700 glow, 24 per page orange pager ABOVE grid First/Prev/Page X/Y/Next/Last gradient #ff9d2e→#e07b00→#b95f00, images /skins/{id}_lo.png, Custom upload dashed +.
  - Wearables: 92 catalog ids 1-139 exact markup li#wearableContainer{id} masterTooltip wearable-container list-style none title lock, div#wearableDiv{id} wear-legend/rare/common 272px, img 150x150, h3 #eee 20px -10px text-shadow, lock p or price span.win-price, btn row flex absolute bottom 0 width100% Try onclick toggleWearable exact args + Buy purchaseWearable(price,id) "Buy " trailing space, Owned badge green top-right, grey container #4D4950→#686868.
  - Abilities: 4 FREE blue cards price 0 FREE green #2e7d32 ribbon Free for Gold members dark gradient gold text #ffd700.
  - Minions/Bots: 2 cards FREE+25k interaction opens bots.php?camp=5 new tab.
  - Coins: login popup overlay rgba(0,0,0,0.28) lighter not blacked out, box #222 border 2px #ff8c00 glow 0 0 20px title #575757 body #797979 OK #b8ddf2 pop anim scale+fade.
- `death` — K.O. overlay pink letterspaced, level badge 1 + XP bar pct=(massEaten+coins*10)%1000, stats Time m:ss Rank best, Mass/cells/coins, buttons menu/wheel disabled/friends disabled/respawn green.

## Tech Details
- World 10000x10000 sectors 5x5 2000u A1-E5, food 700 target 40/sec, virus 40, bots 18.
- Mass=r²/100 ⇔ r=10√mass, playerStart 120, botStart 60-400, food 3.2±30%, eject value14 cost16 min36, minSplit64, maxCells16 bundle-verified.
- Virus radius 110 mass121 touch dist<cellR*0.8+virusR*0.5 shield charge blocks, cellR>virusR*1.25 cap16 eats +121, else POP multiSplit min(room,max(4,floor(mass/64))) at 0.8×1250 impulse random ring.
- Camera zoom (64/Σr)^0.4 threshold64 aspect max(h/1080,w/1920) userZoom, smoothing frame-normalized exp lerp J=(1000/60)/clamp(dt,1,1000) zoom k=9 ~150ms pan k=3 ~50ms, wheel exp(deltaY*0.000878)×(10/9)/notch clamp [0.08,4/viewScale].
- Bots think 0.35s flee range 1100×(1+0.7*caution) margin 120+250*caution jitter ±0.45 rad border-panic, chase 1500×(0.35+0.85*aggr) lead 0.4*v split-attack odds 0.15×(0.15+1.7*aggr) <4 cells mass>128 within 350×(0.7+0.6*aggr), farm 4+round(4*greed) food samples wander 150+(1−greed)*600.

## Assets
- All assets mirrored locally public/img, public/skins, public/wearables (placeholder for missing high-id copied 1_lo.png).
- No outbound links to original domain; self-contained.

## Fidelity Targets
- Important surfaces >90% feel high quality not pixel-perfect.
- Gate 50/70/50 fixed never lower.
- 4-way: structure chromeIoU, appearance palette+overlap, content ≥1 item name+price per tab vs real DOM, state-coverage all requiredStates.

## Deviations Documented (PRD explains intentional)
- Server-authoritative physics guessed (speed/mass/eat/decay) — not in client bundle, tuned by feel.
- Multiplayer simulated via bots, not real server.
- Gold Blocks, Mothercell, Cloak etc powerups stubbed or simplified vs live.
- Q/click-to-spectate hint not implemented, only banner text.
- Live ad interstitial #advertContinue not present (reCAPTCHA-free spectate).

## Setup
See SETUP.md, site.toml, BUILD_PLAN.md, docs/TECH_SPEC.md, docs/fidelity_r4_todo.md.
