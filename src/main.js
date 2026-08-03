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

// world-space mouse target, updated each frame from camera
const playerTarget = { x: CONFIG.world.width / 2, y: CONFIG.world.height / 2 };
world.playerTarget = playerTarget;

function startGame({ name, color, serverLabel }) {
  world.spawnPlayer(name, color);
  hud.setSkin(color);
  hud.show();
  hud.hideDeath();
  document.getElementById('chatStatus').textContent = `Agma.io : Connected to server ${serverLabel}`;
  const c = world.playerCentroid();
  camera.snapTo(c.x, c.y);
  inGame = true;
}

const menu = new Menu(startGame);
menu.show();

// --- input actions ---
input.onSplit = () => {
  if (inGame && world.player && !world.player.dead) world.splitOwner(world.player);
};
input.onEject = () => {
  if (inGame && world.player && !world.player.dead) world.ejectOwner(world.player);
};

// autofeed while W held (agma: hold W = autofeed)
const EJECT_INTERVAL = 0.09;

// --- powerups ---
hud.onUsePowerup = (key) => {
  if (!world.player || world.player.dead) return;
  switch (key) {
    case 'speed': world.useSpeedBoost(); break;
    case 'recombine': world.useRecombine(); break;
    case 'growth': world.useGrowth(); break;
    case 'freeze': world.useFreeze(); break;
    case 'virus': world.useSpawnVirus(); break;
    case 'shield': world.useShield(); break;
    case 'portal': world.usePortal(); break;
    case 'push': world.usePush(); break;
  }
};

// --- respawn ---
hud.el.respawnBtn.addEventListener('click', () => {
  world.respawnPlayer();
  hud.hideDeath();
  const c = world.playerCentroid();
  camera.snapTo(c.x, c.y);
});

// --- death events from the world ---
function drainEvents() {
  for (const ev of world.events) {
    if (ev.type === 'playerDied') {
      hud.showDeath(ev.score);
    } else if (ev.type === 'ateCell' && ev.eaten === world.player?.name) {
      // player lost a cell; no-op (leaderboard reflects it)
    }
  }
  world.events.length = 0;
}

// --- main loop ---
const loop = new GameLoop(
  (dt) => {
    if (!inGame) return;

    // convert mouse to world target
    playerTarget.x = camera.toWorldX(input.mouseX, renderer.viewW);
    playerTarget.y = camera.toWorldY(input.mouseY, renderer.viewH);

    // autofeed
    if (input.ejectHeld) {
      ejectAcc += dt;
      if (ejectAcc >= EJECT_INTERVAL) {
        ejectAcc = 0;
        world.ejectOwner(world.player);
      }
    } else {
      ejectAcc = EJECT_INTERVAL; // ready immediately on next press
    }

    world.update(dt, playerTarget);
    drainEvents();

    if (world.player && !world.player.dead && world.player.cells.length) {
      const c = world.playerCentroid();
      const totalMass = world.player.cells.reduce((s, cl) => s + cl.mass, 0);
      camera.update(dt, c.x, c.y, totalMass);
    }
    hud.update(dt, loop.fps);
  },
  () => {
    renderer.render(world, inGame);
  },
);

loop.start();

// eval-harness probe + test hooks (localhost-guarded)
installProbe({ world, camera });
