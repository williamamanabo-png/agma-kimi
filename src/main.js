import { CONFIG } from './config.js';
import { World } from './world/World.js';
import { Camera } from './core/Camera.js';
import { Input } from './core/Input.js';
import { GameLoop } from './core/GameLoop.js';
import { Renderer } from './render/Renderer.js';
import { Hud } from './render/Hud.js';
import { Menu } from './ui/menu.js';
import { installProbe } from './probe.js';

const world = new World();
world.populate();

const camera = new Camera();
const renderer = new Renderer(document.getElementById('canvas'), camera);
const input = new Input(renderer.canvas);
const hud = new Hud(world);

let inGame = false;
let ejectAcc = 0;
let splitAcc = 0;

// per-life stats for the death screen
let runStats = { massEaten: 0, cellsEaten: 0, spawnedAt: 0, bestRank: 0 };

// world-space mouse target, updated each frame from camera
const playerTarget = { x: CONFIG.world.width / 2, y: CONFIG.world.height / 2 };
world.playerTarget = playerTarget;

function startGame({ name, color, serverLabel }) {
  world.spawnPlayer(name, color);
  document.body.classList.remove('menu-mode');
  hud.setSkin(color);
  hud.show();
  hud.hideDeath();
  document.getElementById('chatStatus').textContent = `Agma.io : Connected to server ${serverLabel}`;
  runStats = { massEaten: 0, cellsEaten: 0, spawnedAt: performance.now() / 1000, bestRank: 0 };
  const c = world.playerCentroid();
  camera.snapTo(c.x, c.y, playerRadiusSum(), renderer.viewW, renderer.viewH);
  inGame = true;
}

const menu = new Menu(startGame);
menu.show();
document.body.classList.add('menu-mode');
// HUD stays visible behind the menu — real agma shows the live game
// (leaderboard/minimap/stats/chat) behind the panels.
hud.show();

// spectate camera for the menu background live game
let spectateTarget = null; // bot being followed
let spectateTimer = 0;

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

// top-left "menu" button: back to menu WITHOUT ending the game state
// (game keeps simulating; respawn happens fresh on next PLAY)
document.getElementById('menuReturnBtn').addEventListener('click', () => {
  returnToMenu();
});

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
        coins: world.player?.coins ?? 0,
      });
    } else if (ev.type === 'ateCell' && ev.eater === world.player?.name) {
      runStats.cellsEaten++;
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
        alive.sort((a, b) => b.totalMass - a.totalMass);
        spectateTarget = alive[Math.floor(Math.random() * Math.min(5, alive.length))] ?? null;
      }
      if (spectateTarget) {
        const c = spectateTarget.centroid;
        const sumR = spectateTarget.cells.reduce((s, cl) => s + cl.radius, 0);
        camera.update(dt, c.x, c.y, sumR, renderer.viewW, renderer.viewH);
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

// --- shop modal wiring ---
const SHOP_ITEMS = {
  general: [
    { name: '(NEW) Ripple Virus', sub: '(10 ejects only)', price: 24000, img: '/img/store/ripple-virus.png', tip: 'Eject up to 10 ripple viruses.' },
    { name: 'Recombine Powerup', sub: '(max 10 per day)', price: 9000, img: '/img/store/recombine-min.png', tip: 'Merge all your cells instantly.' },
    { name: '2x Speed Powerup', sub: '(max 15 per day)', price: 5900, img: '/img/store/speed-min.png', tip: 'Double movement speed for 10s.' },
    { name: 'Growth Potion', sub: '(+1000 Mass)', price: 8000, img: '/img/growth.png', tip: '+1000 mass to your cell.' },
    { name: 'Push Enemies', sub: '(360 Shot)', price: 3000, img: '/img/push_lo.png', tip: 'Push all nearby enemies away.' },
    { name: 'Freeze Opponents', sub: '(max 15 per day)', price: 8000, img: '/img/inv_freeze2.png', tip: 'Freeze opponents for 3s.' },
    { name: 'Spawn Virus', sub: '', price: 38000, img: '/img/store/virus3.png', tip: 'Place a virus on the map.' },
    { name: 'Spawn Mothercell', sub: '', price: 38000, img: '/img/store/mothercell3.png', tip: 'Spawn a mothercell.' },
    { name: 'Spawn Portal', sub: '', price: 39000, img: '/img/store/portal.png', tip: 'Teleports players to a random location.' },
    { name: 'Spawn Gold Block', sub: '', price: 45000, img: '/img/store/goldore.png', tip: 'Drop a gold block on the map.' },
    { name: 'Wheel of Fortune', sub: '(+1 spin ability)', price: 16000, img: '/img/store/wheel_fortune_plusone.png', tip: '+1 fortune wheel spin.' },
    { name: 'Frozen Virus', sub: '(Ejected. Split and Freeze opponent)', price: 25000, img: '/img/store/frozen_virus.png', tip: 'Split + freeze whoever eats it.' },
    { name: 'Shield Powerup', sub: '(Protects against viruses and portals)', price: 15000, img: '/img/inv_shield5.png', tip: 'Blocks one virus split.' },
    { name: 'Coin Generator', sub: '(max 5 per day)', price: 1000, img: '/img/gen_cash.png', tip: 'Generates coins over time.' },
  ],
  skins: [
    { name: 'Free Skins', sub: '', price: 0, img: '/img/agmalogo_a.png', tip: 'Browse the free skin catalog.' },
    { name: 'Level Skins', sub: '', price: 0, img: '/img/agmalogo_a.png', tip: 'Unlocked by leveling up.' },
  ],
  wearables: [
    { name: 'Hats', sub: '(coming soon)', price: 5000, img: '/img/agmalogo_a.png', tip: 'Wearable hats for your cell.' },
    { name: 'Crowns', sub: '(coming soon)', price: 12000, img: '/img/agmalogo_a.png', tip: 'Royal crowns.' },
  ],
  abilities: [
    { name: 'Max Split (Z)', sub: '', price: 0, img: '/img/store/speed-min.png', tip: 'Split to the max instantly.' },
    { name: 'Double Split (D)', sub: '', price: 0, img: '/img/store/speed-min.png', tip: 'Split into 4 pieces.' },
    { name: 'Triple Split (T)', sub: '', price: 0, img: '/img/store/speed-min.png', tip: 'Split 3 times in a line.' },
    { name: 'Cursor Freeze (C)', sub: '', price: 0, img: '/img/store/speed-min.png', tip: 'Freeze your cursor in place.' },
  ],
  minions: [
    { name: '10 Free Bots', sub: '(daily)', price: 0, img: '/img/store/mothercell3.png', tip: 'Start your free 10 bots.' },
    { name: '50 Bots', sub: '', price: 25000, img: '/img/store/mothercell3.png', tip: 'A bot army.' },
  ],
  coins: [
    { name: '1,000 Coins', sub: '', price: 0, img: '/img/coinShop.png', tip: 'Watch advert reward.' },
    { name: 'Coin Pack S', sub: '', price: 0, img: '/img/coinShop.png', tip: '$1.99' },
    { name: 'Coin Pack M', sub: '', price: 0, img: '/img/coinShop.png', tip: '$4.99' },
  ],
};

const shopModal = document.getElementById('shopModal');
const shopItems = document.getElementById('shopItems');
let currentShopTab = 'general';

function renderShopItems() {
  shopItems.innerHTML = '';
  for (const item of SHOP_ITEMS[currentShopTab] ?? []) {
    const div = document.createElement('div');
    div.className = 'shopItem';
    div.title = item.tip;
    div.innerHTML = `<img src="${item.img}" alt=""><h4>${item.name}</h4><div class="sub">${item.sub}</div><div class="price">${item.price ? item.price.toLocaleString() : 'FREE'}</div><button class="buyBtn">Buy</button>`;
    div.querySelector('.buyBtn').addEventListener('click', () => {
      hud.addChatLine(`<span class="sys">Purchased ${item.name}!</span>`);
    });
    shopItems.appendChild(div);
  }
}

document.querySelectorAll('.shopTab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.shopTab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    currentShopTab = tab.dataset.shop;
    renderShopItems();
  });
});
document.getElementById('shopClose').addEventListener('click', () => {
  shopModal.hidden = true;
});
shopModal.addEventListener('click', (e) => {
  if (e.target === shopModal) shopModal.hidden = true;
});
document.getElementById('shopBtn').addEventListener('click', () => {
  shopModal.hidden = false;
  renderShopItems();
});
// in-game action-bar shop button also opens it
document.getElementById('abShop').addEventListener('click', () => {
  shopModal.hidden = false;
  renderShopItems();
});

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
