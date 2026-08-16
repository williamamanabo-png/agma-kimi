# BUILD_PLAN — agma.io fresh replica (agma-kimi)

Fresh, from-scratch build. No reuse of `/data/repos/williamamanabo-webcraft-agma` (read-only reference).
Runs on **http://localhost:3001** (Vite, strictPort, host:true).

## Stack
Vanilla JS (ES modules) + Canvas 2D + Vite 5. No framework, no backend — local bots simulate
multiplayer. All state client-side; no network calls, no ad stack, no recaptcha.

## Architecture (module map)
```
src/
  main.js            entry: boot, menu wiring, game start/respawn loop
  config.js          all tunables (world size, masses, speeds, timers, colors)
  utils.js           RNG (seedable), math helpers, name/mass formatting
  core/
    GameLoop.js      fixed-timestep update + render rAF loop
    Camera.js        follow player centroid, mass-scaled zoom (lerped)
    Input.js         mouse pos, Space (split), W (eject), window blur safety
  entities/
    Cell.js          one blob: pos, radius from mass, velocity, merge timer
    Food.js          pellet (normal + ejected-mass variant with impulse/friction)
    Virus.js         green spiky polygon; splits big cells, eaten when big enough
    Bot.js           AI driver owning a set of Cell(s): wander/chase/flee/virus-avoid
  world/
    World.js         owns all entities: spawn, eat resolution, split, eject,
                     virus multi-split, merge-back, mass decay, respawn queues
  render/
    Renderer.js      canvas: white bg, grid, red equator line, entities, names/mass
    Hud.js           DOM HUD: Mass counter, top stats, leaderboard (top-10, pink
                     self-highlight), 5x5 minimap (A1–E5 sectors), chat stub,
                     action bar, death overlay w/ respawn
  ui/
    menu.js          #mainPanel → #serverPanel flow (loginPanel removed per SETUP.md intentional cut), #nick,
                     #playBtn, skin picker tabs, region/server list
  probe.js           (Prompt 2) localhost-guarded __compareProbeRaw + test hooks
index.html           canvas #canvas + 2 menu panels + HUD DOM (agma-matching ids, login removed)
```

## Mechanics (per reference spec + features.json)
- **Move/eat/grow**: mouse-follow steering with distance-scaled speed; speed falls off with
  radius; eating pellets +mass; mass → radius `r = sqrt(mass)*k` (agma uses size+40-style
  scaling); slow mass decay above threshold.
- **Split (Space)**: each cell ≥ minSplitMass splits into two with forward impulse; hard cap
  16 cells; per-cell merge cooldown before recombine; cells drift toward mouse.
- **Eject (W)**: small mass pellet fired toward mouse with impulse + friction; edible by anyone.
- **Virus**: green spiky ~7-gon. Cell overlapping a virus while big enough → multi-split into
  many small cells (cap 16). Eating virus grants small mass. Ejected mass fed into a virus
  makes it spawn a new virus (agma behavior) — stretch goal.
- **Merge-back**: after cooldown, own cells within overlap distance merge into the larger one.
- **Camera**: follows centroid of own cells; zoom lerps toward `f(totalMass)` so view zooms
  out as you grow.
- **Bots**: N bots with names; wander to food, chase smaller prey in range, flee bigger
  threats, split to chase occasionally. Respawn after death.
- **Death**: all cells eaten → death overlay (mass/score) → respawn back in game.

## UI/HUD (agma layout, dark near-black theme, "Aller Bold"-ish fallback stack)
- Menu: 2-panel flow `#mainPanel` (nick + skin preview, skin tabs pager + PLAY `#playBtn`) → `#serverPanel` (region tabs EU/NA/Asia + mode list Crazy/Selffeed/Battle Royale/Infection). `#loginPanel` **intentionally removed** per SETUP.md Scope Guidance (visual-only non-functional, guest play works, no broken POST). PLAY hides menu, spawns player.
- In-game: top-left Mass + XP/coin line; top-center FPS/Ping/Top Mass/Cells; right
  leaderboard top-10 w/ pink self row; bottom-right minimap 5x5 A1–E5 grid w/ dots;
  bottom-left chat stub (Public/Party/Private + "Press Enter To Chat"); bottom-center
  action bar with skin preview + 8 powerup icons (visual + basic inventory stubs).
- Map: white bg, light-grey rounded-square grid, red horizontal center line.

## Powerups (signature extra — features.json #5)
8 icons (speed, recombine, growth, freeze, virus, shield, portal, push) with coin prices +
daily-limit labels. Coins earned by eating. Implement functional effects for the core set
(speed ×2 15s, recombine instant merge, growth +mass, freeze nearby bots, shield blocks one
virus split, push 360° blast, portal teleport, virus spawn).

## Eval-harness probe (Prompt 2)
`window.__compareProbeRaw()` per `references/probe-contract.md`: mass, cells (world),
velocity via displacement tracking (NOT 0), zoom, entities with screen coords for
viruses/larger cells. Plus `__disableBots()`, `__growPlayer(target)`, `__killPlayer()`,
`__setSeed(n)` — all guarded to localhost/127.0.0.1/`__ENABLE_COMPARE_PROBE`.

## Milestones
1. Scaffold + Vite on :3001 ✅ (this plan)
2. Core loop: world, cells, food, camera, input → playable solo
3. Split/eject/virus/merge + decay
4. Bots + leaderboard + minimap + HUD + menu flow
5. Powerups bar + coins
6. Probe contract + test hooks
7. Verify on :3001, polish feel (zoom/speed/timers) against reference spec
