# Agma Replica — Comprehensive Tech Spec

Single-page agma.io replica. One full-window `<canvas>` renders the world in **all** states; DOM overlays provide the menu, HUD, shop, and modals. Grounded in: `src/main.js`, `index.html`, `src/config.js`, `src/world/World.js`, `src/ui/shop.js`, `src/ui/menu.js`, `src/render/Hud.js` (+ supporting reads of Input/Camera/Cell/Virus/Food/Bot/Renderer/actionbar/skins-data/probe and all CSS).

**Tags:** `[DYNAMIC]` = random/live value, changes per session/frame. `[bundle-verified]` = confirmed against real agma client bundle. `[guessed]` = tuned by feel (agma is server-authoritative; physics never reach its client).

**State model:** `body.menu-mode` class + `inGame`/`spectateMode` flags in main.js. The world simulates and renders **continuously**, even behind the menu.

```
agma replica
│
├── BOOT & GLOBAL STATE
│   ├── world.populate() at boot: 700 food, 40 viruses, 18 bots — before any user action
│   ├── wallet starts at 400 session coins [matches real agma menu coin count]
│   ├── inventory (persists across lives, like an account):
│   │   speed:1, recombine:1, growth:0, freeze:1, push:1, virus:0,
│   │   shield:0, portal:0, frozenVirus:0, goldBlock:0, mothercell:0
│   ├── menu shown at boot; body gets .menu-mode; HUD also shown behind menu
│   ├── renderer.render(world, true) runs EVERY frame in both menu and game modes
│   ├── RNG: mulberry32, seed = Date.now()^0x9e3779b9 [DYNAMIC]; pinnable via __setSeed
│   └── eval probe (localhost/127.0.0.1/__ENABLE_COMPARE_PROBE only):
│       __compareProbeRaw(), __disableBots(), __growPlayer(t), __killPlayer(),
│       __setSeed(n), __equipWearable(path), __AGMA_CONFIG, __debugZoom(), __debugCells()
│
├── WORLD CANVAS (always rendering)
│   ├── white bg #ffffff; alternating rounded-square tiles (#f5f5f5 / #eaeaea,
│   │   240u squares, 260u pitch, 26u corner radius); grid fades out 24–36 screen-px/tile
│   ├── world border: red #f44336 rect, ~6px screen width — NO center line
│   │   (verified against live capture 2026-08-05)
│   ├── food pellets: 8-color palette (#de4f2a #ff8a00 #ffd668 #72ed4a #67bef9
│   │   #9323e7 #dd3462 #2c5fe8), darker rim; ejected = #7ecfff + blue outline ring
│   ├── gold blocks/coins: spin on z-axis — horizontal scale = |cos(t·4.5 + phase)|,
│   │   min 0.12, one full spin ≈ 1.4s, per-position phase offset, white face glint
│   ├── virus: 30-tooth buzz-saw (flat #2ee62e fill, #19b319 rim ~2.5px);
│   │   teeth: tip at +0.55·step leaning clockwise, valley ~0.83r at +0.86·step,
│   │   concave trailing + convex leading quad curves; slow pulse ±3.5% at 1.8 rad/s
│   ├── cells: radial gradient (12% lighter center-top), 1.5px 12%-black ring,
│   │   spawn ease-in 0.22s from 0.55 scale with fade, NO eat-pop
│   ├── cell text gate [bundle-verified]: drawn when screenR > (singleCell?10:20)
│   │   AND (radius>60 OR single&&radius≥30); mass line only when radius>90;
│   │   font = min(max(12, r·0.36), 64/zoom), bold Ubuntu, 12% stroke
│   ├── skin image cells: image clipped to circle + highlight overlay
│   ├── wearable ring (some bots): metallic band ~7% of r at ~1.035r —
│   │   4 strokes (dark groove, metal band, top-left bevel, bottom-right shadow)
│   ├── wearable image (halo/hat…): width 1.2r, centered ~0.5r above cell center,
│   │   drawn per-cell (each split piece gets a scaled copy)
│   └── draw order: tiles → border → foods → viruses → cells (small first)
│
├── CAMERA
│   ├── zoom target [bundle-verified]: (Σr > 64 ? (64/Σr)^(1/2.5) : 1)
│   │   × max(h/1080, w/1920) × userZoom        — exponent 1/2.5 = 0.4
│   ├── smoothing [bundle-verified]: frame-normalized exp lerp
│   │   J = (1000/60)/clamp(dtMs,1,1000); zoom k=9 (~150ms), pan k=3 (~50ms)
│   ├── wheel [bundle-verified]: userZoom ×= exp(deltaY·0.0008780042971485523)
│   │   = ×(10/9) per 120-delta notch; clamped [0.08, 4/viewScale]
│   ├── wheel normalization: Firefox lines ×33, pages ×800; pinch = ctrlKey wheel
│   │   ×4 (preventDefault, blocks browser zoom); Safari gesture events ×400
│   ├── keyboard zoom: Equal/NumpadAdd = IN, Minus/NumpadSubtract = OUT
│   └── snapTo() on spawn/respawn/spectate-switch (no smooth glide)
│
├── MENU (3 translucent panels over the LIVE spectate game; .menu-panel = 352px
│   wide, min-height 560px, rgba(22,25,30,0.78), radius 6px; gap 3px;
│   logo agmalogo_a.png 240px centered top)
│   │
│   ├── SPECTATE BACKGROUND (menu-mode loop behavior)
│   │   ├── bots keep simulating; retarget every 6s OR when target dies
│   │   ├── target pool: alive bots, prefer centroid > 900u from all borders;
│   │   │   sorted by mass desc, uniform-random from top 5 [DYNAMIC]
│   │   └── camera target clamped so red border NEVER shows: margin =
│   │       min(world/2, halfView/zoom + 100) on each axis
│   │
│   ├── loginPanel (LEFT) — transparent middle section; dark segmented control
│   │   top + dark form card + shoutout card pinned to panel bottom (margin-top:auto)
│   │   ├── Login/Register tabs: full-width bleed control, #101014 bar, inset shadow,
│   │   │   inactive #131318, active #1c1e24, 15px font, 12px vertical padding
│   │   ├── loginForm: Username (maxlength 20) + Password (maxlength 25)
│   │   │   inputs 44px tall, #16161a, inner shadow, focus border #64c9ff
│   │   │   ├── Login button: orangeBtn full-width 46px, flat #e25e13, 17px/700
│   │   │   ├── links: "REGISTER NOW" (switches to regForm), "Click to Reset" (dead #)
│   │   │   └── play as guest: subtle link-style button (green tint border), focuses
│   │   │       #nick + smooth-scrolls it into center — does NOT spawn
│   │   ├── regForm (hidden default): Username / Password / Confirm password
│   │   │   (20/25/25 maxlengths) + Register orangeBtn + "LOGIN" back-link
│   │   ├── login/register are VISUAL ONLY — no auth; guest play needs no account
│   │   └── shoutout card: #1e1e2f, gold border+glow — "🎉 Random G-Member
│   │       Shoutout Of the Day:" + [Boxing] (gold gradient, glow) + [Gift $]
│   │       (green gradient, glow) — both decorative [name is static "Boxing"]
│   │
│   ├── mainPanel (CENTER) — 603px tall, self-start, margin-top -9px
│   │   ├── #menuGrid 3×3 (315px wide; cols 1fr 1fr 76px; rows 38/38/48px; gap 10/8px)
│   │   │   ├── nick (col 1-2, row 1): "Nickname", maxlength 24, #282934,
│   │   │   │   centered text; Enter = PLAY
│   │   │   ├── Skins circleBtn (col 3, row 1): 68px circle, dark rgba(30,33,40,.9),
│   │   │   │   thin ring, gold text — opens SHOP on skins tab (fallback: skins modal)
│   │   │   ├── PLAY (col 1, row 2): flat #e25e13, #ffeb3b uppercase 19px/800,
│   │   │   │   letter-spacing .13em → startGame(name||'Guest', color, serverLabel)
│   │   │   ├── spectate eye button (col 2, row 2): flat #e17232, #ffeb2f eye SVG
│   │   │   │   → spectate mode (no player spawn)
│   │   │   ├── "?" circleBtn qBtn (col 3, rows 2-3): 62px, orange #ff9800, 30px glyph
│   │   │   │   → How-to-play modal
│   │   │   └── shopRow (col 1-2, row 3): shopBtn (shopButton2.png) + vipBtn
│   │   │       (becomeGold2.png) — pure image buttons, 48px, hover scale 1.15;
│   │   │       shopBtn opens shop; vipBtn has NO handler
│   │   ├── menuNews (pinned bottom): "Click to see more" + "16 Feb 2026: FPS++,
│   │   │   Mobile+, Secret World & Steal Pows,Bots" [static]
│   │   ├── mobileNav: green Login (#4caf50) / blue Servers (#2196f3) buttons
│   │   │   (display:none on desktop; ≤980px only)
│   │   ├── socialRow: 38px squares YT #c62828 / DC #5c6bc0 / FB #283593 /
│   │   │   IG #ad1457 / TT #212121 — decorative (no hrefs)
│   │   └── menuFooter: "FAQ?/Help · Terms · Privacy ⚙" — decorative
│   │
│   ├── serverPanel (RIGHT)
│   │   ├── tabs: Servers | Hiscores | Settings (mTab; active = orange #ff9800 bold)
│   │   ├── Servers page: region tabs Europe(active default, blue #64c9ff) /
│   │   │   North America / Asia + table (Server | Players | Game Mode);
│   │   │   row click selects (orange highlight), does NOT connect
│   │   │   ├── EU (14 rows, mirrors live capture): Infection (Beta) 16/150,
│   │   │   │   Battle Royale 5/200, TEAM Selffeed Royale 9/200,
│   │   │   │   CRAZY 2 Dynamic Map 28/150 ← DEFAULT SELECTED, PopSplit Paradise
│   │   │   │   10/150, Instant 35/150, Supersonic/Minions 6/150, SlowSplit
│   │   │   │   VirusFarm 11/150, Gigantic 7/150, Gig 2 [128x] 26/150, Gig 3
│   │   │   │   [No Pows] 24/150, MegaSplit 54/150, Selffeed On Redbull 23/150,
│   │   │   │   Selffeed EU 30/100 [player counts static strings]
│   │   │   ├── NA (7 rows), AS (5 rows) — plausible variants
│   │   │   └── selection only changes the label used in chatStatus on PLAY
│   │   ├── Hiscores page: User|Level header; 10 static rows (SURAJ Lvl 212 …
│   │   │   Nom nom Lvl 114); top 3 gold + 🥇🥈🥉 counters; note "Inactive users
│   │   │   past 4 months are not shown"
│   │   └── Settings page: checkboxes toggle body classes live
│   │       ├── Visual: showNames✓ showMass✓ showGrid✓ showSkins✓ showMinimap✓
│   │       │   transparentVirus✗ darkTheme✗ → classes no-names/no-mass/no-grid/
│   │       │   no-skins/no-minimap/transparent-viruses/dark-map
│   │       ├── Performance: lowGraphics✗ animations✓ showFps✓ → low-graphics/
│   │       │   no-animations/no-fps (negative-polarity: class ON when unchecked)
│   │       └── Controls key table (DISPLAY ONLY — see IN-GAME for real binds):
│   │           Split SPACE, Feed W, Autosplit Z, Double split D, Triple split T,
│   │           Freeze cell F, Recombine E, 2x Speed S   ⚠ F/E/S are NOT bound
│   │
│   ├── skinsModal (fallback only — used when openShop not wired): 5 tabs
│   │   (Free/Level/Buy/Gold/Custom), 4-col grid, 8 per page, Prev/Next pager
│   │   BELOW grid, subcategory label; colors set menu skin color, emoji tiles
│   │   render as text (not equippable as images)
│   │
│   ├── howToModal: ✕ close (also backdrop click); 8 language buttons (visual,
│   │   English active); sections Controls (htBlue) / Powerups (htGreen) /
│   │   Servers (htPurple) / Friends (htGold) / Advanced (htRed)
│   │
│   └── MOBILE (≤980px): panels stack; ONLY mainPanel visible by default;
│       mobileNav Login/Servers toggle .mobile-show-login/.mobile-show-server
│       (hides nav while shown); HUD furniture hidden in menu-mode except
│       statsLeft scaled 0.8
│
├── SHOP MODAL (#shopModal, z 45; #shopCard min(880px,94vw), max-h 86vh,
│   dark gradient rgba(34,37,46,.98)→rgba(20,22,28,.98), GOLD-RIM border
│   1px rgba(255,166,0,.35), radius 10px; opens with 0.3s fade+slide-down;
│   ✕ close #ff6d8d + backdrop click)
│   ├── header: WOODEN bar (gradient #6b3410→#4a1f06→#331504, 2px #2a1204
│   │   border, inset highlights) + SHOP title image (shop_03-min.png, ≤190px)
│   ├── 6 tabs (labels rewritten by JS, icons via css ::before on data-shop):
│   │   General(chest.png) Skins(shopskin.png) Wearables(santa_hat.png)
│   │   Abilities(abilities.png) Minions/Bots(minions_store.png) Coins(coins1.png);
│   │   active tab = orange gradient bg + bold; hover lifts/scales
│   ├── LEFT RAIL (200px, all tabs)
│   │   ├── Coins row: live wallet count (starts 400) [DYNAMIC]
│   │   ├── Announcement carousel: 3 messages rotate every 5000ms, pause on
│   │   │   hover, ‹ › manual arrows reset timer; 34px icon + text, fade anim
│   │   │   ("Gold Blocks now drop bonus coins!" / "NEW: Ripple Virus…" /
│   │   │   "Wheel of Fortune: spin daily…")
│   │   ├── slBtn column: Bots / Coins / Items / Gold Membership (mini icons via
│   │   │   JS-added classes) — decorative, no handlers
│   │   └── slBtn green "[+1K Coins] Watch Advert" + yellow "[Free Rewards]
│   │       Invite Friends" — decorative, no handlers
│   ├── shared card anatomy (.shopItem): horizontal blue-gradient card
│   │   (#809fdd→#a5c7df→#9db8a2→#b4b25f→#c0b556), 2px #4a6a9a border, radius 8px,
│   │   hover lift -3px + blue glow; 70px itemArt (hover scale 1.08); name 13px/800
│   │   #1a2a3a; italic 2-line-clamped sub #33506a; gold stroked price w/ coin icon
│   │   (green #2e7d32 when FREE); Buy = wooden plank image buy.png, text #ffcd2e,
│   │   full text-column width, 100%×100% background-size
│   │   ├── buy success: wallet -= price, coin count updates, 0.65s buyPulse
│   │   │   (brightness+hue flash), chat "Purchased <name>!"
│   │   ├── insufficient funds: button → "Not enough coins", red .denied shake
│   │   │   0.4s, reverts after 900ms (NO wallet change)
│   │   ├── grant==null → chat "<name> is not available in this replica yet."
│   │   └── hover tooltip: styled div (.shopTooltip, dark/gold), anchored
│   │       above card center; tab switch hides it; 0.28s tabEnter slide anim
│   │
│   ├── TAB: General — 19 item cards (grid auto-fill minmax(240px,1fr), gap 14):
│   │   ├── (NEW) Ripple Virus (10 ejects only) 24,000 — grant null
│   │   ├── Recombine Powerup (max 10/day) 9,000 → +1 recombine
│   │   ├── 2x Speed Powerup (max 15/day) 5,900 → +1 speed
│   │   ├── Growth Potion (+1000 Mass) 8,000 → +1 growth
│   │   ├── Push Enemies (360 Shot) 3,000 → +1 push
│   │   ├── Freeze Opponents (max 15/day) 8,000 → +1 freeze
│   │   ├── Spawn Virus 38,000 → +1 virus
│   │   ├── Spawn Mothercell 38,000 → +1 mothercell
│   │   ├── Spawn Portal 39,000 → +1 portal
│   │   ├── Spawn Gold Block 45,000 → +1 goldBlock
│   │   ├── Megaphone Shout (all servers) 29,000 — button label "SHOUT", grant null
│   │   ├── Zombie to Human (Infection vaccine) 75,000 — null
│   │   ├── 100 Walls Infection Mode 100,000 — null
│   │   ├── Anti-Recombine 30,000 — null
│   │   ├── Anti-Freeze (15s protect) 30,000 — null
│   │   ├── Wheel of Fortune (+1 spin) 16,000 — null
│   │   ├── Frozen Virus (ejected; split+freeze) 25,000 → +1 frozenVirus
│   │   ├── Shield Powerup (vs viruses/portals) 15,000 → +1 shield
│   │   └── Coin Generator (max 5/day) 1,000 → wallet += 100 immediately
│   │       (net +900 after the 1,000 price)
│   │
│   ├── TAB: Skins — catalog browser (replaces item cards entirely)
│   │   ├── sub-tab row ABOVE grid: Free | Level | Buy | Gold | Custom
│   │   │   (flex-equal buttons; active = orange gradient + bold)
│   │   ├── 6-col grid of circular tiles (aspect 1:1, 3px ring, #222 bg, 10px
│   │   │   name); hover scale 1.06 gold ring; selected = #ffd700 ring + glow
│   │   ├── 24 per page; orange pager BELOW grid: First/Prev/Page X/Y/Next/Last
│   │   │   (gradient #ff9d2e→#e07b00→#b95f00, min-width 58px, disabled 40% opacity)
│   │   ├── catalog (skins-data.js): free = 8 COLOR_SKINS + 39 ids (0-39) = 47;
│   │   │   level = 21 ids (40-60); buy = 101 ids (1317-1420); gold = 40 ids
│   │   │   (10000-10039); images /skins/<id>_lo.png; names "Skin <id>" [placeholders]
│   │   ├── Custom tab: upload tile (dashed "+" circle) → file picker, image/*
│   │   │   only, ≤ 2MB, stored as data URL {id:'custom'}; violations → chat
│   │   │   system message; equipped custom skin shows as gold-ringed preview tile
│   │   └── clicking any tile sets selectedSkin; next PLAY uses its img as the
│   │       cell skin (color comes from menu pick; img overrides visually)
│   │
│   ├── TAB: Wearables — 74-item catalog (ids 1-75, no 18; real names e.g.
│   │   Santa Hat 12,000 / Angel Wings 29,000 / Googly Eyes 5,000)
│   │   ├── 4-col vertical cards on the same parchment base (60px art, centered)
│   │   ├── 16 per page + same orange pager (border-top separated)
│   │   ├── Buy: price check → wallet -= price → "Owned: n" badge (top-right,
│   │   │   green) → world.equipWearable(img) IMMEDIATELY + chat "Equipped…" +
│   │   │   "Purchased…"; wearable persists across respawn
│   │   └── buyBtn on wearables: auto width, padding 8px 26px, contain size
│   │
│   ├── TAB: Abilities — 4 FREE blue-gradient cards (price 0 → "FREE" green):
│   │   Max Split (Z) / Double Split (D) / Triple Split (T) / Cursor Freeze (C)
│   │   — all grant null ("not available" chat); they document existing keybinds
│   │
│   ├── TAB: Minions/Bots — 2 cards: "10 Free Bots (daily)" FREE + "50 Bots"
│   │   25,000 — both grant null. Real agma opens bots.php?camp=5 in a NEW TAB;
│   │   replica keeps inert cards (no functionality)
│   │
│   └── TAB: Coins — 3 cards: "1,000 Coins" (grant coinPack1000: wallet += 1000,
│   │   the only working one), Coin Pack S $1.99 (null), Coin Pack M $4.99 (null)
│   │   — no real-money flow; real site shows "please login" popup
│
├── IN-GAME
│   ├── START (PLAY): spawnPlayer(name||'Guest', {color, img?}) → 1 cell @ mass 120
│   │   (radius 10√120 ≈ 109.5), random pos ≥300u from borders; menu hidden,
│   │   .menu-mode removed; HUD skin dot set; camera snapTo; chatStatus =
│   │   "Agma.io : Connected to server <label>"; runStats reset
│   │   (massEaten, cellsEaten, spawnedAt, bestRank)
│   │
│   ├── MOVEMENT: each cell steers toward world-space mouse target
│   │   ├── speed = cellSpeed(r) = 550 × (1 − min(1,r/700)×(1−0.32))  [guessed]
│   │   │   → biggest cells (r≥700) crawl at 176 u/s (0.32× base)
│   │   ├── proximity brake: smoothstep over 200u (slowNearMouse) — cell centers
│   │   │   under cursor with soft asymptotic settle, no overshoot
│   │   ├── impulse velocity (splits/knockback) decays exp(-4.6·dt)
│   │   └── position clamped to [r, 10000−r] both axes
│   │
│   ├── CONTROLS (all suppressed while typing in INPUT/TEXTAREA)
│   │   ├── SPACE — split (once on keydown; HELD repeats every 60ms macro)
│   │   ├── W — eject toward cursor (once; HELD = autofeed every 90ms)
│   │   ├── Z — HELD autosplit (same 60ms repeat; no keydown fire)
│   │   ├── C — HELD freeze-cursor: target snaps to own centroid, cells brake
│   │   │   to a stop (hold, not toggle)
│   │   ├── V — burst eject: 8 pellets in 360° ring [bundle-verified "W360"];
│   │   │   requires mass ≥ 2×minEject (72) per cell
│   │   ├── D — double split (2× splitOwner same tick → 4-way) [agma tips doc]
│   │   ├── T or X — triple split (3× splitOwner same tick)
│   │   ├── M — respawn (only when dead)
│   │   ├── wheel/pinch/+/− — zoom (see CAMERA)
│   │   └── window blur clears all held-key flags
│   │
│   ├── SPLIT RULES: per cell mass ≥ 64 (minSplit); halves; new cell launched at
│   │   1250 u/s toward target (pop distance ≈ impulse/friction ≈ 272u);
│   │   both halves get mergeTimer = min(22, 10 + mass×0.012); hard cap
│   │   16 cells/owner [maxCells confirmed in bundle strings]
│   ├── EJECT RULES: cell needs mass ≥ 36 (minEject); costs 16 mass; pellet
│   │   worth 14; spawns at r+20 offset, impulse 1300 u/s decaying at 4.0/s
│   ├── EAT RULES [guessed]: eater must exceed prey by factor 1.18 (mass OR
│   │   radius) AND eater center within (eaterR − preyR×0.35) of prey center;
│   │   biggest eats first per tick; eating grants prey mass + floor(preyMass/50)
│   │   coins to player wallet
│   ├── FOOD GRAVITY-SINK: overlapping food is grabbed, accelerates into eater
│   │   at 5200 u/s² × (t+0.03), absorbed when center within 0.45×cellR or after
│   │   0.32s; NO scale-pop on eater (real agma behavior)
│   ├── MERGE-BACK: own cells solid while either mergeTimer > 0 (repel to
│   │   edge-touch, stiffness 12/s); once both ready, attract at 260 u/s within
│   │   1.6×(r1+r2); merge when centers < 0.75×(r1+r2) or smaller center inside
│   │   bigger; larger absorbs smaller
│   ├── DECAY: mass > 1000 → lose 0.16%/s of current mass
│   ├── VIRUS RULES (radius 110, mass 121):
│   │   ├── touch test: dist < cellR×0.8 + virusR×0.5
│   │   ├── shield charge → consumes charge, blocks virus (shieldBlocked event)
│   │   ├── cellR > virusR×1.25 AND at 16-cell cap → eats virus outright (+121)
│   │   ├── cellR > virusR×0.9 → POP: eats virus + multiSplit into
│   │   │   min(room, max(4, floor(mass/64))) pieces at 0.8× split impulse,
│   │   │   random-angle ring, each with its own merge cooldown
│   │   └── consumed virus respawns elsewhere (population kept at 40)
│   ├── COINS: gold food eaten → +25 (goldEaten); plain non-ejected pellet →
│   │   5% chance +1 (coinDrip); eating a cell → floor(mass/50); wallet is
│   │   session-scoped, shown in statsLeft + shop
│   ├── BOTS (18)
│   │   ├── names from fixed 27-name list by index [DYNAMIC personalities, static
│   │   │   names]: 'agma fan','blob','sweatlord','no scope','fedor','teaming?',
│   │   │   'solo yolo','masstaken','split decision','virus bae','W spam',
│   │   │   'pro_player','xX slug Xx','tiny tim','big bertha','gobbler','micro',
│   │   │   'macro','circle','orb','cell mate','eat me','not food','lag switch',
│   │   │   'zoomer','boomer blob','sir eatsalot'
│   │   ├── spawn mass 60–400 [DYNAMIC]; color = playerSkins[i % 8]; ~25% get a
│   │   │   name color (#ffd668/#64c9ff/#ff6d8d/#73ffd0); ~20% get metallic ring
│   │   │   (3:1 gold:silver) [DYNAMIC]
│   │   ├── personality per life [DYNAMIC]: aggression/caution/greed ∈ [0,1) →
│   │   │   style hunter (≥.66) / farmer (≤.33) / opportunist; re-rolled on respawn
│   │   ├── think every 0.35s: flee (range 1100×(1+0.7·caution) + threat radius
│   │   │   +120+250·caution margin, jitter ±0.45 rad, border-panic steer) →
│   │   │   chase (range 1500×(0.35+0.85·aggr), lead target 0.4×v, split-attack
│   │   │   odds 0.15×(0.15+1.7·aggr) when <4 cells, mass>128, prey within
│   │   │   350×(0.7+0.6·aggr)) → farm (4+round(4·greed) food samples, wander
│   │   │   150+(1−greed)×600)
│   │   └── death → respawnTimer 3s → respawnBot fresh personality
│   ├── DEATH FLOW: player cells == 0 → dead=true + playerDied event →
│   │   K.O. overlay (see HUD) → respawnBtn / M key / deathMenuBtn;
│   │   respawn = fresh 120-mass cell, stats reset, camera snap
│   ├── MENU RETURN (☰ menu, top-left): back to menu WITHOUT killing player —
│   │   world keeps simulating; next PLAY spawns fresh
│   └── SPECTATE MODE (eye button): no player spawn; spectateBanner +
│       "Agma Minions" (no-op placeholder) / "Start bots" (sets botsEnabled=true
│       + chat "Bots started!") green pills; chatStatus "Agma.io : Spectating
│       <label>"; camera roams exactly like menu background; banner text
│       "Press Q to switch spectate mode, or click on a player to spectate"
│       (⚠ Q/click-to-spectate NOT implemented — hint only)
│
├── HUD (DOM, #hud; visible in ALL states incl. behind menu; .menu-mode hides
│   only #actionBar + #massLabel)
│   ├── statsLeft (top-left): ☰ menu button (gold overline caption) under blue
│   │   level badge "1" (#389ace gradient, stacked) + wide gold coin bar
│   │   (🪙 live wallet [DYNAMIC]) + Mass label (top 40px/left 62px, small,
│   │   0.75 opacity, pulses >+5 mass/tick) [DYNAMIC]
│   ├── statsTop (top, left 204px): dark 2×2 grid — FPS [DYNAMIC real],
│   │   Top Mass [DYNAMIC], Ping 8–17ms [DYNAMIC simulated], Cells count
│   │   [DYNAMIC]; values green except Cells red
│   ├── dailyChallenge (left, top 104px, 280px): translucent slate-violet card
│   │   rgba(36,56,80,.8) — ★ header + collapse ‹ (no handler), task "Teleport
│   │   through a portal 20 times" [STATIC], Progress, 0/20 count, timer
│   │   "14h 17m" [STATIC], rewards +1★/+10🪙/+2% xp, 0% + bar (always 0),
│   │   "Check Reward" button (no handler) — fully static demo card
│   ├── topRight: friendsBtn (40px dark square, people SVG, no handler) +
│   │   leaderboard card (200px, rgba(0,0,0,.52), radius 10px, swirl dot icon)
│   │   ├── refresh 4Hz; top 10 rows "N. name" + badge: 👑 for #1, colored
│   │   │   cell-color dot otherwise; own row pink #ff6d8d; rank ≥ 10 → own row
│   │   │   appended below; new-to-top-10 rows slide-in [ALL DYNAMIC]
│   ├── minimap (bottom-right, 150×150 canvas): dark 5×5 sector grid labeled
│   │   A1–E5; current camera sector highlighted blue; LOCAL RADAR only —
│   │   entities within 1.5× view radius (fallback 1500u): green virus dots,
│   │   yellow gold dots (gold shown map-wide), top-6 leaderboard owners as
│   │   colored 2.2px dots, self 2.8px dot on top; NO viewport rectangle
│   │   (real agma doesn't draw one) [ALL DYNAMIC]
│   ├── chatBox (bottom-left, 400px)
│   │   ├── chatStatus line (green): server label or spectate label [DYNAMIC]
│   │   ├── chatLog: 84px scroll, max 12 lines, auto-scroll [DYNAMIC]
│   │   ├── tabs row: 👁 + Public(active green)/Party/Private (visual only) + 🔧
│   │   │   (no handler)
│   │   ├── input: "Press Enter To Chat", maxlength 80, 50% opacity → 100% on
│   │   │   focus; Enter sends + blurs; Escape blurs
│   │   ├── emoji button: 24-emoji popover (6-col grid), inserts at caret,
│   │   │   respects maxlength, click-outside closes
│   │   ├── "?" button + /help → command panel table
│   │   └── SIMULATED BOT CHAT: every 6–12s [DYNAMIC] (skipped when tab hidden
│   │       or death overlay up): random live bot name (fallback 8-name list) ×
│   │       20 phrases ("nice split","lol","come here","gg","teams?","trick
│   │       split","rekt","ez",…); 30% get 👑/💀 role icon, 20% emoji prefix,
│   │       40% colored name (pink/blue)
│   ├── CHAT COMMANDS (all output as local system lines; escaping applied)
│   │   ├── /help — opens command panel
│   │   ├── /claim — wallet += 2000, streak counter, broadcast-style line
│   │   │   "📣 <name> just claimed +2000 free coins… Daily login streak: N days"
│   │   │   [DYNAMIC streak, no daily gate]
│   │   ├── /level — "<name> is level 1!" (static 1)
│   │   ├── /rank — real leaderboard rank [DYNAMIC]
│   │   ├── /hours — "played for 1 hour total" (static)
│   │   ├── /stats — "0 wins, 0 kills in Battle Royale" (static)
│   │   ├── /coins — live wallet [DYNAMIC]
│   │   ├── /pm <user> <msg> — echoes "(PM → user): msg" locally
│   │   ├── /party <msg> — echoes "(Party) name: msg" locally
│   │   ├── /ping — current displayed ping; /fps — current FPS
│   │   ├── /spin, /shake — flavor lines only (no cell animation)
│   │   └── unknown → "Unknown command. Try /help"
│   ├── actionBar (bottom-center; hidden in menu-mode)
│   │   ├── actionSkin: 40px circle — skin image (cover) or color of current life
│   │   ├── ＋ abAdd → openShop(); abSlots: one 40px slot per OWNED powerup
│   │   │   (count > 0), img icon + orange count badge + hover tooltip
│   │   │   "Label ×n"; new purchase → pop-in anim; use → badge bounce
│   │   ├── abShop cart button → openShop(); badge = total owned items
│   │   └── slot click guard: inGame && player alive → inventory--, effect fires
│   ├── POWERUPS (effect implementations in World)
│   │   ├── ⚡ 2x Speed — speedBoostTimer 15s: all cells move at 2× (shop tip
│   │   │   says 10s; code = 15s ⚠)
│   │   ├── 🧲 Recombine — all own mergeTimers → 0 instantly
│   │   ├── 🧪 Growth — +1000 mass split equally across own cells
│   │   ├── ❄ Freeze — 8s: bots within 1200u of player centroid get frozenTimer
│   │   │   8s (drift only, no steering); shop tip says 3s ⚠
│   │   ├── 💥 Push 360° — enemy cells within 900u get 900 u/s outward impulse
│   │   ├── 🦠 Spawn Virus — new virus 250u toward cursor from centroid
│   │   ├── 🧊 Frozen Virus — Spawn Virus + bots within 1200u frozen 3s
│   │   ├── 🛡 Virus Shield — first cell gets 1 shieldCharge (blocks one virus
│   │   │   pop; consumed on contact)
│   │   ├── 🌀 Portal — all own cells teleport to one random point (≥300u
│   │   │   margins, ±40u scatter, velocity zeroed)
│   │   ├── 🟨 Gold Block — stationary gold food (mass 50, radius 90) at random
│   │   │   spot ≥400u from borders; eater gets 50 mass + 25 coins
│   │   └── 🔴 Mothercell — stationary pink food (mass 200, radius 160), same
│   │       placement rules
│   └── DEATH OVERLAY (#deathOverlay, 70% black)
│       ├── "K.O." title (pink, letterspaced)
│       ├── level badge "1" + XP bar: pct = clamp(((massEaten + coins×10)
│       │   mod 1000)/10, 3, 100) [DYNAMIC derived]
│       ├── stats grid [ALL DYNAMIC]: Time played m:ss · Your rank #N (best rank
│       │   tracked; falls back to final leaderboard rank) · Mass eaten · Cells
│       │   eaten · Coins earned (gold +25, drips +1)
│       └── buttons: menu (logout_user.svg) → hideDeath + returnToMenu;
│           Wheel of Fortune + Friendlist (both disabled); respawn
│           (user_respawn.svg, green) → respawn
│
└── MECHANICS CONSTANTS (config.js; [bundle-verified] unless noted)
    ├── world: 10000 × 10000; sectors 5×5 of 2000u (A1–E5); foodTarget 700
    │   [guessed]; foodPerSecond 40 [guessed]; virusTarget 40 [guessed];
    │   botCount 18 [guessed]
    ├── mass = size²/100 ⇔ radius = 10·√mass   (massToRadius/radiusToMass)
    ├── mass: playerStart 120 · botStart 60–400 · food 3.2±30% · eject value 14,
    │   cost 16, min 36 [guessed] · minSplit 64 [guessed] · maxCells 16
    │   [confirmed bundle strings] · decay >1000 @ 0.0016/s [guessed] ·
    │   virusMinEatRadius ×1.25 [guessed]
    ├── virus radius 110 [guessed — sized so spawn cells pop, not eat]
    ├── speed: base 550, minFactor 0.32 at r=700, slowNearMouse 200,
    │   splitImpulse 1250 / friction 4.6 (pop ≈272u), ejectImpulse 1300 / 4.0
    │   [all guessed — server-side in real agma]
    ├── merge: cooldown 10s + 0.012×mass, cap 22s; overlap 0.75; repel 12/s;
    │   attract 260 u/s within 1.6×rSum [guessed]
    ├── eat: sizeFactor 1.18, reachFactor 0.35 [guessed]
    ├── camera: zoom (64/Σr)^0.4 threshold 64; aspect ×max(h/1080,w/1920);
    │   smoothing zoom k=9 pan k=3; wheel ×(10/9)/notch, clamp [0.08, 4/viewScale]
    ├── bots: think 0.35s; chase 1500; flee 1100; splitChaseOdds 0.15; respawn 3s
    ├── anim (render-only): spawn 0.22s from 0.55 scale; virus pulse 1.8 rad/s
    │   ±3.5%; eat sink 0.16s @ 5200 u/s²
    ├── hold-repeat intervals (main.js): eject 90ms, split macro 60ms [bundle:
    │   60ms split timer]
    └── fonts: UI "Aller Bold"/Segoe UI/Ubuntu; canvas Ubuntu
```

## Fidelity notes / known intentional gaps (for testers)

- Settings table lists F (freeze cell), E (recombine), S (2x speed) — **display only**; those keys are unbound. Real binds: Space/W/Z/C/V/D/T/X/M, wheel, +/−.
- Abilities shop tab items, Minions tab, vipBtn, friendsBtn, 🔧 wrench, daily-challenge buttons, social icons, footer links, login/register submit are **inert by design**.
- Spectate banner mentions Q / click-to-spectate — hint text only, not implemented.
- Shop "2x Speed (10s)" and "Freeze (3s)" tips disagree with code (15s / 8s freeze, 3s frozen-virus) — code is authoritative.
- Chat is local echo + simulated bot lines; no networking anywhere.
- Menu-mode HUD: leaderboard/minimap/stats/chat stay live behind the panels (real agma behavior); only action bar + mass label hide.
