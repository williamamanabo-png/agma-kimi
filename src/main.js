import { CONFIG } from './config.js';
import { World } from './world/World.js';
import { Camera } from './core/Camera.js';
import { Input } from './core/Input.js';
import { GameLoop } from './core/GameLoop.js';
import { Renderer } from './render/Renderer.js';
import { Hud } from './render/Hud.js';
import { Menu } from './ui/menu.js';
import { installProbe } from './probe.js';
import { initShop } from './ui/shop.js';
import { initActionBar } from './ui/actionbar.js';

const world = new World();
world.populate();

const camera = new Camera();
const renderer = new Renderer(document.getElementById('canvas'), camera);
const input = new Input(renderer.canvas);
const hud = new Hud(world);
hud.setCamera(camera); // minimap viewport rect + sector highlight
hud.setMinions(() => {
  world.botsEnabled = true;
  hud.addChatLine('<span class="sys">Bots started!</span>');
});

let inGame = false;
let ejectAcc = 0;
let splitAcc = 0;

// per-life stats for the death screen
let runStats = { massEaten: 0, cellsEaten: 0, spawnedAt: 0, bestRank: 0 };

// world-space mouse target, updated each frame from camera
const playerTarget = { x: CONFIG.world.width / 2, y: CONFIG.world.height / 2 };
world.playerTarget = playerTarget;

// spectate camera for the menu background live game + spectate mode
let spectateTarget = null; // bot being followed
let spectateTimer = 0;
let spectateMode = false; // true when the player clicked the spectate (eye) button

function startGame({ name, color, serverLabel, spectate }) {
  if (spectate) {
    spectateMode = true;
    inGame = false;
    document.body.classList.remove('menu-mode');
    hud.show();
    hud.setSpectate(true);
    document.getElementById('chatStatus').textContent = `Agma.io : Spectating ${serverLabel}`;
    return;
  }
  spectateMode = false;
  hud.setSpectate(false);
  const picked = getSelectedSkinRef?.();
  let skin;
  if (picked?.img) {
    skin = { color: picked?.color ?? color, img: picked.img };
  } else if (picked?.color) {
    skin = { color: picked.color, img: null };
  } else {
    skin = { color, img: null };
  }
  const wearable = getSelectedWearableRef?.() || world.selectedWearable || null;
  world.spawnPlayer(name, skin, wearable);
  document.body.classList.remove('menu-mode');
  hud.setSkin(skin.img ?? skin.color);
  hud.show();
  hud.hideDeath();
  document.getElementById('chatStatus').textContent = `Agma.io : Connected to server ${serverLabel}`;
  runStats = { massEaten: 0, cellsEaten: 0, spawnedAt: performance.now() / 1000, bestRank: 0 };
  const c = world.playerCentroid();
  camera.snapTo(c.x, c.y, playerRadiusSum(), renderer.viewW, renderer.viewH);
  inGame = true;
}

// real agma: PLAY fades the menu overlay out (~0.3s CSS opacity fade) instead of
// instantly hiding it — fade first, run the spawn logic once the fade completes
function fadeMenuThen(fn) {
  const menuEl = document.getElementById('menu');
  menuEl.classList.add('menu-fadeout');
  setTimeout(() => {
    menu.hide();
    menuEl.classList.remove('menu-fadeout');
    fn();
  }, 300);
}
const startGameFaded = (opts) => fadeMenuThen(() => startGame(opts));

const menu = new Menu(startGameFaded, { openShop: (tab) => openShopRef(tab) });
menu.show();
document.body.classList.add('menu-mode');
// HUD stays visible behind the menu — real agma shows the live game
// (leaderboard/minimap/stats/chat) behind the panels.
hud.show();

// --- input actions ---
input.onSplit = () => {
  if (inGame && world.player && !world.player.dead) world.splitOwner(world.player);
};
input.onEject = () => {
  if (inGame && world.player && !world.player.dead) world.ejectOwner(world.player);
};
input.onBurstEject = () => {
  if (inGame && world.player && !world.player.dead) world.burstEjectOwner(world.player);
};
input.onWheel = (deltaY) => {
  camera.applyWheel(deltaY);
};
function switchSpectateTarget() {
  // Q switches spectate target, works in spectateMode and also in menu background spectate
  const pool = world.bots.filter((b) => !b.dead && b.cells.length);
  if (!pool.length) return;
  if (!spectateTarget) {
    spectateTarget = pool[Math.floor(Math.random() * pool.length)];
  } else {
    let idx = pool.indexOf(spectateTarget);
    idx = (idx + 1) % pool.length;
    spectateTarget = pool[idx];
  }
  spectateTimer = 6;
  if (spectateTarget) {
    const c = spectateTarget.centroid;
    camera.snapTo(c.x, c.y, spectateTarget.cells.reduce((s, cl) => s + cl.radius, 0), renderer.viewW, renderer.viewH);
  }
}
input.onSpectate = () => {
  // In spectateMode or menu-mode, Q cycles target. In-game playing, Q also enters spectate? Real shows banner hint only, but we implement toggle.
  if (spectateMode || document.body.classList.contains('menu-mode')) {
    switchSpectateTarget();
  } else if (inGame) {
    // Optional: in-game Q could also switch spectate if dead? For now just cycle if spectating, else ignore
    // If player wants to spectate a player, they can click, not Q
  }
};
// click player to spectate – canvas click when spectateMode
renderer.canvas.addEventListener('click', (e) => {
  if (!spectateMode && !document.body.classList.contains('menu-mode')) return;
  // Don't spectate when clicking UI
  if (e.target !== renderer.canvas) return;
  const rect = renderer.canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const wx = camera.toWorldX(x, renderer.viewW);
  const wy = camera.toWorldY(y, renderer.viewH);
  // Find nearest bot under click within 200 units
  let best = null; let bestDist = 200;
  for (const b of world.bots) {
    if (b.dead || !b.cells.length) continue;
    const c = b.centroid;
    const dx = c.x - wx; const dy = c.y - wy;
    const d = Math.hypot(dx, dy);
    if (d < bestDist) { bestDist = d; best = b; }
  }
  if (best) {
    spectateTarget = best;
    spectateTimer = 6;
    const c = best.centroid;
    camera.snapTo(c.x, c.y, best.cells.reduce((s, cl) => s + cl.radius, 0), renderer.viewW, renderer.viewH);
  }
});

// additional agma keybinds (official tips doc): D = double split (4-way),
// T/X = triple split, M = respawn. (Z/C are hold-keys, handled via Input state.)
window.addEventListener('keydown', (e) => {
  if (!inGame || !world.player) return;
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (e.code === 'KeyD') {
    e.preventDefault();
    if (!world.player.dead) {
      world.splitOwner(world.player);
      world.splitOwner(world.player);
    }
  } else if (e.code === 'KeyT' || e.code === 'KeyX') {
    e.preventDefault();
    if (!world.player.dead) {
      world.splitOwner(world.player);
      world.splitOwner(world.player);
      world.splitOwner(world.player);
    }
  } else if (e.code === 'KeyM') {
    e.preventDefault();
    if (world.player.dead) respawn();
  }
});

// hold-repeat intervals (bundle: split macro repeats on a 60ms timer)
const EJECT_INTERVAL = 0.09;
const SPLIT_INTERVAL = 0.06;

// --- respawn / death ---
function respawn() {
  world.respawnPlayer();
  hud.hideDeath();
  runStats = { massEaten: 0, cellsEaten: 0, spawnedAt: performance.now() / 1000, bestRank: 0 };
  const c = world.playerCentroid();
  camera.snapTo(c.x, c.y, playerRadiusSum(), renderer.viewW, renderer.viewH);
}
hud.el.respawnBtn.addEventListener('click', respawn);
document.getElementById('deathMenuBtn').addEventListener('click', () => {
  hud.hideDeath();
  returnToMenu();
});

// top-left "menu" button: only level badge (#level2) is menu – second button removed per user (was duplicate under original)
document.getElementById('menuReturnBtn')?.addEventListener('click', () => {
  returnToMenu();
});
window.topLeftClick = () => returnToMenu();

function returnToMenu() {
  inGame = false;
  document.body.classList.add('menu-mode');
  menu.show();
}

function playerRadiusSum() {
  if (!world.player) return 0;
  return world.player.cells.reduce((s, c) => s + c.radius, 0);
}

// --- death events from the world ---
function drainEvents() {
  for (const ev of world.events) {
    if (ev.type === 'playerDied') {
      const rows = world.leaderboard();
      hud.showDeath({
        mass: runStats.massEaten,
        cellsEaten: runStats.cellsEaten,
        timeAlive: performance.now() / 1000 - runStats.spawnedAt,
        bestRank: runStats.bestRank || rows.findIndex((r) => r.isPlayer) + 1,
        coins: runStats.coinsEarned ?? 0,
      });
    } else if (ev.type === 'ateCell' && ev.eater === world.player?.name) {
      runStats.cellsEaten++;
    } else if (ev.type === 'goldEaten') {
      runStats.coinsEarned = (runStats.coinsEarned ?? 0) + 25;
    } else if (ev.type === 'coinDrip') {
      runStats.coinsEarned = (runStats.coinsEarned ?? 0) + 1;
    }
  }
  world.events.length = 0;
}

// --- main loop ---
const loop = new GameLoop(
  (dt) => {
    if (!inGame) {
      // menu mode: keep simulating bots; spectate camera roams the live game
      world.update(dt, playerTarget);
      drainEvents();

      spectateTimer -= dt;
      if (spectateTimer <= 0 || !spectateTarget || spectateTarget.dead) {
        spectateTimer = 6;
        const alive = world.bots.filter((b) => !b.dead && b.cells.length);
        // prefer bots in open map (not near borders) so the menu background
        // never shows the red world-border cross — real agma menu bg is open gameplay
        const margin = 900;
        const central = alive.filter((b) => {
          const c = b.centroid;
          return c.x > margin && c.x < CONFIG.world.width - margin && c.y > margin && c.y < CONFIG.world.height - margin;
        });
        const pool = central.length ? central : alive;
        pool.sort((a, b) => b.totalMass - a.totalMass);
        spectateTarget = pool[Math.floor(Math.random() * Math.min(5, pool.length))] ?? null;
      }
      if (spectateTarget) {
        const c = spectateTarget.centroid;
        // clamp the camera target so the world BORDER never appears behind the menu.
        // margin must exceed half the current view width/height in world units,
        // else a border still slides into frame at wide zoom.
        const halfViewW = renderer.viewW / 2 / Math.max(camera.zoom, 0.05);
        const halfViewH = renderer.viewH / 2 / Math.max(camera.zoom, 0.05);
        const marginX = Math.min(CONFIG.world.width / 2, halfViewW + 100);
        const marginY = Math.min(CONFIG.world.height / 2, halfViewH + 100);
        const tx = Math.min(CONFIG.world.width - marginX, Math.max(marginX, c.x));
        const ty = Math.min(CONFIG.world.height - marginY, Math.max(marginY, c.y));
        const sumR = spectateTarget.cells.reduce((s, cl) => s + cl.radius, 0);
        camera.update(dt, tx, ty, sumR, renderer.viewW, renderer.viewH);
      }
      hud.update(dt, loop.fps);
      return;
    }

    // convert mouse to world target. C held = freeze tracking: target snaps to
    // the player's own centroid so cells brake to a stop (not drift to old target)
    if (input.freezeHeld) {
      const c = world.playerCentroid();
      playerTarget.x = c.x;
      playerTarget.y = c.y;
    } else {
      playerTarget.x = camera.toWorldX(input.mouseX, renderer.viewW);
      playerTarget.y = camera.toWorldY(input.mouseY, renderer.viewH);
    }

    // autofeed (W held)
    if (input.ejectHeld) {
      ejectAcc += dt;
      if (ejectAcc >= EJECT_INTERVAL) {
        ejectAcc = 0;
        world.ejectOwner(world.player);
      }
    } else {
      ejectAcc = EJECT_INTERVAL; // ready immediately on next press
    }

    // split macro: SPACE held repeats; Z held = autosplit
    if (input.splitHeld || input.autosplitHeld) {
      splitAcc += dt;
      if (splitAcc >= SPLIT_INTERVAL) {
        splitAcc = 0;
        world.splitOwner(world.player);
      }
    } else {
      splitAcc = SPLIT_INTERVAL;
    }

    const massBefore = world.player && !world.player.dead
      ? world.player.cells.reduce((s, c) => s + c.mass, 0)
      : 0;

    world.update(dt, playerTarget);
    drainEvents();

    if (world.player && !world.player.dead && world.player.cells.length) {
      const massAfter = world.player.cells.reduce((s, c) => s + c.mass, 0);
      if (massAfter > massBefore) runStats.massEaten += massAfter - massBefore;
      const c = world.playerCentroid();
      camera.update(dt, c.x, c.y, playerRadiusSum(), renderer.viewW, renderer.viewH);
    }
    hud.update(dt, loop.fps);
  },
  () => {
    // render the world in both menu (spectate) and in-game modes
    renderer.render(world, true);
  },
);

loop.start();

// openShop is wired into Menu above via a late-bound ref (Menu is constructed
// before initShop runs) — the ref is assigned right after initShop returns.
let openShopRef = () => {};
let getSelectedSkinRef = null;
let getSelectedWearableRef = null;

// --- shop + action bar modules (see src/ui/shop.js, src/ui/actionbar.js) ---
// inventory lives across lives (like an agma account)
const inventory = { speed: 1, recombine: 1, growth: 0, freeze: 1, push: 1, virus: 0, shield: 0, portal: 0, frozenVirus: 0, goldBlock: 0, mothercell: 0 };

const { openShop, getSelectedSkin, getSelectedWearable } = initShop({
  world,
  hud,
  inventory,
  onInventoryChanged: () => actionbar.renderActionBar(),
});
openShopRef = openShop;
getSelectedSkinRef = getSelectedSkin;
getSelectedWearableRef = getSelectedWearable;
const actionbar = initActionBar({
  world,
  inventory,
  canUse: () => inGame && world.player && !world.player.dead,
  onOpenShop: () => openShop(),
});
document.getElementById('shopBtn').addEventListener('click', () => openShop());



// --- how to play modal ---
const howToModal = document.getElementById('howToModal');
document.getElementById('howToBtn').addEventListener('click', () => {
  howToModal.hidden = false;
});
document.getElementById('howToClose').addEventListener('click', () => {
  howToModal.hidden = true;
});
howToModal.addEventListener('click', (e) => {
  if (e.target === howToModal) howToModal.hidden = true;
});

// eval-harness probe + test hooks (localhost-guarded)
installProbe({ world, camera });

// Hook for exact map background darkness per task — localhost-guarded
(function(){
  const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1' || !!window.__ENABLE_COMPARE_PROBE;
  if (!isLocal) return;
  window.__getExactMapBg = function(){
    return renderer.getExactMapBgLum();
  };
  window.__renderer = renderer;
})();

// ---- Snapshot fidelity hooks (game variant, localhost-guarded) ----
// Implements __freeze/__unfreeze/__renderSnapshot + __drawFrame/__startLoop + game.setSnapshot
// per webcraft-fidelity-loop/references/snapshot-fidelity.md and snapshot-hooks.example.js
(function installSnapshotHooks() {
  const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1' || !!window.__ENABLE_COMPARE_PROBE;
  if (!isLocal) return;

  function disableAnimations() {
    if (document.getElementById('__freezeCss')) return;
    const s = document.createElement('style');
    s.id = '__freezeCss';
    s.textContent = '*,*::before,*::after{animation:none!important;transition:none!important;animation-play-state:paused!important;scroll-behavior:auto!important;}';
    document.head.appendChild(s);
  }
  function enableAnimations() { document.getElementById('__freezeCss')?.remove(); }
  function pauseVideos(t) {
    document.querySelectorAll('video').forEach((v) => { try { if (t != null) v.currentTime = t; v.pause(); } catch {} });
  }

  window.__freeze = function (opts = {}) {
    window.__frozen = true;
    disableAnimations();
    pauseVideos(opts.videoTime);
    if (typeof window.__drawFrame === 'function') window.__drawFrame();
  };
  window.__unfreeze = function () {
    window.__frozen = false;
    enableAnimations();
    document.querySelectorAll('video').forEach((v) => v.play().catch(() => {}));
    if (typeof window.__startLoop === 'function') window.__startLoop();
  };
  window.__drawFrame = function () {
    renderer.render(world, true);
  };
  window.__startLoop = function () {
    // loop already has rAF alive; just clear frozen flag
    window.__frozen = false;
  };

  // game.setSnapshot used by snapshot example
  window.game = window.game || {};
  window.game.world = world;
  window.game.camera = camera;
  window.game.renderer = renderer;
  window.game.setSnapshot = function (state) {
    world.setSnapshot(state);
    // snap camera to player centroid if exists, else to first entity
    let cx = CONFIG.world.width / 2;
    let cy = CONFIG.world.height / 2;
    let sumR = 0;
    if (world.player && world.player.cells.length) {
      const c = world.playerCentroid();
      cx = c.x; cy = c.y;
      sumR = world.player.cells.reduce((s, cl) => s + cl.radius, 0);
    } else if (state && state.entities && state.entities.length) {
      const first = state.entities[0];
      cx = first.x; cy = first.y;
    }
    camera.snapTo(cx, cy, sumR, renderer.viewW, renderer.viewH);
  };

  window.__renderSnapshot = function (state) {
    window.__freeze((state && state.meta) || {});
    // TODO adapt to YOUR world: clear existing and spawn each captured one at its exact x,y,size,name,color
    if (typeof window.game.setSnapshot === 'function') window.game.setSnapshot(state);
    if (typeof window.__drawFrame === 'function') window.__drawFrame();
  };

  // Optional: boot straight into a snapshot for static capture (?snapshot=<url>)
  const snapUrl = new URLSearchParams(location.search).get('snapshot');
  if (snapUrl) {
    fetch(snapUrl).then(r=>r.json()).then(st=>window.__renderSnapshot(st)).catch(()=>{});
  }
})();
