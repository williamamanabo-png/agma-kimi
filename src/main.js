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

// --- functional shop: wallet, purchases, inventory, effects ---
const SHOP_ITEMS = {
  general: [
    { key: 'ripple', name: '(NEW) Ripple Virus', sub: '(10 ejects only)', price: 24000, img: '/img/store/ripple-virus.png', tip: 'Eject up to 10 ripple viruses.', grant: null },
    { key: 'recombine', name: 'Recombine Powerup', sub: '(max 10 per day)', price: 9000, img: '/img/store/recombine-min.png', tip: 'Merge all your cells instantly.', grant: 'recombine' },
    { key: 'speed', name: '2x Speed Powerup', sub: '(max 15 per day)', price: 5900, img: '/img/store/speed-min.png', tip: 'Double movement speed for 10s.', grant: 'speed' },
    { key: 'growth', name: 'Growth Potion', sub: '(+1000 Mass)', price: 8000, img: '/img/growth.png', tip: '+1000 mass to your cell.', grant: 'growth' },
    { key: 'push', name: 'Push Enemies', sub: '(360 Shot)', price: 3000, img: '/img/push_lo.png', tip: 'Push all nearby enemies away.', grant: 'push' },
    { key: 'freeze', name: 'Freeze Opponents', sub: '(max 15 per day)', price: 8000, img: '/img/inv_freeze2.png', tip: 'Freeze opponents for 3s.', grant: 'freeze' },
    { key: 'virus', name: 'Spawn Virus', sub: '', price: 38000, img: '/img/store/virus3.png', tip: 'Place a virus on the map.', grant: 'virus' },
    { key: 'mothercell', name: 'Spawn Mothercell', sub: '', price: 38000, img: '/img/store/mothercell3.png', tip: 'Spawn a mothercell.', grant: 'mothercell' },
    { key: 'portal', name: 'Spawn Portal', sub: '', price: 39000, img: '/img/store/portal.png', tip: 'Teleports players to a random location.', grant: 'portal' },
    { key: 'goldBlock', name: 'Spawn Gold Block', sub: '', price: 45000, img: '/img/store/goldore.png', tip: 'Drop a gold block on the map.', grant: 'goldBlock' },
    { key: 'wheel', name: 'Wheel of Fortune', sub: '(+1 spin ability)', price: 16000, img: '/img/store/wheel_fortune_plusone.png', tip: '+1 fortune wheel spin.', grant: null },
    { key: 'frozenVirus', name: 'Frozen Virus', sub: '(Ejected. Split and Freeze opponent)', price: 25000, img: '/img/store/frozen_virus.png', tip: 'Split + freeze whoever eats it.', grant: 'frozenVirus' },
    { key: 'shield', name: 'Shield Powerup', sub: '(Protects against viruses and portals)', price: 15000, img: '/img/inv_shield5.png', tip: 'Blocks one virus split.', grant: 'shield' },
    { key: 'coinGen', name: 'Coin Generator', sub: '(max 5 per day)', price: 1000, img: '/img/gen_cash.png', tip: '+100 coins instantly.', grant: 'coinGen' },
  ],
  skins: [
    { name: 'Free Skins', sub: '', price: 0, img: '/img/agmalogo_a.png', tip: 'Browse the free skin catalog.', grant: null },
    { name: 'Level Skins', sub: '', price: 0, img: '/img/agmalogo_a.png', tip: 'Unlocked by leveling up.', grant: null },
  ],
  wearables: [
    { name: 'Hats', sub: '(coming soon)', price: 5000, img: '/img/agmalogo_a.png', tip: 'Wearable hats for your cell.', grant: null },
    { name: 'Crowns', sub: '(coming soon)', price: 12000, img: '/img/agmalogo_a.png', tip: 'Royal crowns.', grant: null },
  ],
  abilities: [
    { name: 'Max Split (Z)', sub: '', price: 0, img: '/img/store/speed-min.png', tip: 'Split to the max instantly.', grant: null },
    { name: 'Double Split (D)', sub: '', price: 0, img: '/img/store/speed-min.png', tip: 'Split into 4 pieces.', grant: null },
    { name: 'Triple Split (T)', sub: '', price: 0, img: '/img/store/speed-min.png', tip: 'Split 3 times in a line.', grant: null },
    { name: 'Cursor Freeze (C)', sub: '', price: 0, img: '/img/store/speed-min.png', tip: 'Freeze your cursor in place.', grant: null },
  ],
  minions: [
    { name: '10 Free Bots', sub: '(daily)', price: 0, img: '/img/store/mothercell3.png', tip: 'Start your free 10 bots.', grant: null },
    { name: '50 Bots', sub: '', price: 25000, img: '/img/store/mothercell3.png', tip: 'A bot army.', grant: null },
  ],
  coins: [
    { name: '1,000 Coins', sub: '', price: 0, img: '/img/coinShop.png', tip: 'Watch advert reward.', grant: 'coinPack1000' },
    { name: 'Coin Pack S', sub: '', price: 0, img: '/img/coinShop.png', tip: '$1.99', grant: null },
    { name: 'Coin Pack M', sub: '', price: 0, img: '/img/coinShop.png', tip: '$4.99', grant: null },
  ],
};

// inventory lives across lives (like an agma account)
const inventory = { speed: 1, recombine: 1, growth: 0, freeze: 1, push: 1, virus: 0, shield: 0, portal: 0, frozenVirus: 0, goldBlock: 0, mothercell: 0 };

const POWERUP_DEFS = [
  { key: 'speed', icon: '⚡', label: '2x Speed', use: () => world.useSpeedBoost() },
  { key: 'recombine', icon: '🧲', label: 'Recombine', use: () => world.useRecombine() },
  { key: 'growth', icon: '🧪', label: '+1000 Mass', use: () => world.useGrowth() },
  { key: 'freeze', icon: '❄', label: 'Freeze', use: () => world.useFreeze() },
  { key: 'push', icon: '💥', label: 'Push 360°', use: () => world.usePush() },
  { key: 'virus', icon: '🦠', label: 'Spawn Virus', use: () => world.useSpawnVirus() },
  { key: 'frozenVirus', icon: '🧊', label: 'Frozen Virus', use: () => world.useFrozenVirus() },
  { key: 'shield', icon: '🛡', label: 'Virus Shield', use: () => world.useShield() },
  { key: 'portal', icon: '🌀', label: 'Portal', use: () => world.usePortal() },
  { key: 'goldBlock', icon: '🟨', label: 'Gold Block', use: () => world.useGoldBlock() },
  { key: 'mothercell', icon: '🔴', label: 'Mothercell', use: () => world.useMothercell() },
];

const shopModal = document.getElementById('shopModal');
const shopItems = document.getElementById('shopItems');
let currentShopTab = 'general';

function ownedTotal() {
  return Object.values(inventory).reduce((a, b) => a + b, 0);
}

function renderActionBar() {
  const slots = document.getElementById('abSlots');
  slots.innerHTML = '';
  for (const def of POWERUP_DEFS) {
    const n = inventory[def.key] ?? 0;
    if (n <= 0) continue; // real inventory shows owned items only
    const btn = document.createElement('button');
    btn.className = 'abItem';
    btn.title = `${def.label} (${n} left)`;
    btn.innerHTML = `${def.icon}<span class="abCount">${n}</span>`;
    btn.addEventListener('click', () => {
      if (!inGame || !world.player || world.player.dead) return;
      if (inventory[def.key] > 0) {
        inventory[def.key]--;
        def.use();
        renderActionBar();
      }
    });
    slots.appendChild(btn);
  }
  document.getElementById('abShopCount').textContent = String(ownedTotal());
}

function renderShopItems() {
  shopItems.innerHTML = '';
  document.getElementById('shopCoinCount').textContent = world.wallet.toLocaleString();
  for (const item of SHOP_ITEMS[currentShopTab] ?? []) {
    const div = document.createElement('div');
    div.className = 'shopItem';
    div.title = item.tip;
    const priceLabel = item.price ? item.price.toLocaleString() : 'FREE';
    div.innerHTML = `<img src="${item.img}" alt=""><h4>${item.name}</h4><div class="sub">${item.sub}</div><div class="price">${priceLabel}</div><button class="buyBtn">Buy</button>`;
    const buyBtn = div.querySelector('.buyBtn');
    buyBtn.addEventListener('click', () => {
      if (item.price > world.wallet) {
        buyBtn.textContent = 'Not enough coins';
        buyBtn.classList.add('denied');
        setTimeout(() => {
          buyBtn.textContent = 'Buy';
          buyBtn.classList.remove('denied');
        }, 900);
        return;
      }
      world.wallet -= item.price;
      document.getElementById('shopCoinCount').textContent = world.wallet.toLocaleString();
      if (item.grant === 'coinGen') {
        world.useCoinGen();
        document.getElementById('shopCoinCount').textContent = world.wallet.toLocaleString();
      } else if (item.grant === 'coinPack1000') {
        world.wallet += 1000;
        document.getElementById('shopCoinCount').textContent = world.wallet.toLocaleString();
      } else if (item.grant && item.grant in inventory) {
        inventory[item.grant]++;
        renderActionBar();
      } else {
        hud.addChatLine(`<span class="sys">${item.name} is not available in this replica yet.</span>`);
        return;
      }
      hud.addChatLine(`<span class="sys">Purchased ${item.name}!</span>`);
    });
    shopItems.appendChild(div);
  }
}

function openShop(tab = 'general') {
  shopModal.hidden = false;
  currentShopTab = tab;
  document.querySelectorAll('.shopTab').forEach((t) => t.classList.toggle('active', t.dataset.shop === tab));
  renderShopItems();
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
document.getElementById('shopBtn').addEventListener('click', () => openShop());
document.getElementById('abShop').addEventListener('click', () => openShop());
document.getElementById('abAdd').addEventListener('click', () => openShop());
renderActionBar();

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
