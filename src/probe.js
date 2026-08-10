import { CONFIG } from './config.js';
import { setSeed } from './utils.js';

// Eval-harness probe + test hooks. Guarded to localhost / 127.0.0.1 /
// window.__ENABLE_COMPARE_PROBE so it never ships as gameplay.
// Contract: tools/comparing-game-replicas/references/probe-contract.md

export function installProbe({ world, camera }) {
  const enabled =
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1' ||
    !!window.__ENABLE_COMPARE_PROBE;
  if (!enabled) return;

  let _last = null;
  let _lastT = 0;

  window.__compareProbeRaw = function () {
    const p = world.player;
    const cells = (p?.cells ?? []).map((c) => ({ x: c.x, y: c.y, r: c.radius }));
    const mass = cells.length ? (p.cells.reduce((s, c) => s + c.mass, 0)) : 0;

    // area-weighted centroid
    let cx = 0;
    let cy = 0;
    if (cells.length) {
      let wsum = 0;
      for (const c of p.cells) {
        const w = c.radius * c.radius;
        cx += c.x * w;
        cy += c.y * w;
        wsum += w;
      }
      cx /= wsum;
      cy /= wsum;
    }

    // velocity by displacement tracking (must NOT be a constant 0)
    const now = performance.now();
    let velocity = { x: 0, y: 0 };
    if (_last && now > _lastT) {
      const dt = (now - _lastT) / 1000;
      velocity = { x: (cx - _last.x) / dt, y: (cy - _last.y) / dt };
    }
    if (cells.length) {
      _last = { x: cx, y: cy };
      _lastT = now;
    }

    // entities for steerToNearest: viruses + larger cells, with screen coords
    const viewW = window.innerWidth;
    const viewH = window.innerHeight;
    const entities = [];
    const ownMaxR = cells.reduce((m, c) => Math.max(m, c.r), 0);
    const rangeSq = 1600 * 1600;
    for (const v of world.viruses) {
      const dx = v.x - cx;
      const dy = v.y - cy;
      if (dx * dx + dy * dy > rangeSq) continue;
      entities.push({
        x: v.x,
        y: v.y,
        r: v.radius,
        type: 'virus',
        sx: camera.toScreenX(v.x, viewW),
        sy: camera.toScreenY(v.y, viewH),
      });
    }
    for (const c of world.allCells()) {
      if (p && c.owner === p) continue;
      const dx = c.x - cx;
      const dy = c.y - cy;
      if (dx * dx + dy * dy > rangeSq) continue;
      entities.push({
        x: c.x,
        y: c.y,
        r: c.radius,
        type: c.radius > ownMaxR * 1.25 ? 'cell' : 'cell',
        sx: camera.toScreenX(c.x, viewW),
        sy: camera.toScreenY(c.y, viewH),
      });
    }
    // a few foods for context (cheap)
    let foodCount = 0;
    for (const f of world.foods) {
      if (foodCount >= 40) break;
      const dx = f.x - cx;
      const dy = f.y - cy;
      if (dx * dx + dy * dy > rangeSq) continue;
      entities.push({
        x: f.x,
        y: f.y,
        r: f.radius,
        type: 'food',
        sx: camera.toScreenX(f.x, viewW),
        sy: camera.toScreenY(f.y, viewH),
      });
      foodCount++;
    }

    return { mass, cells, velocity, zoom: camera.zoom, entities };
  };

  // ---- test hooks ----
  window.__disableBots = function () {
    world.botsEnabled = false;
    // make disable durable: clear existing bots and prevent respawn
    for (const b of world.bots) { b.dead = true; b.cells = []; }
    world.bots = [];
  };
  window.__growPlayer = function (target) {
    if (!world.player) return;
    if (!world.player.cells.length) world.respawnPlayer();
    const t = (typeof target === 'number' && Number.isFinite(target)) ? target : 600;
    const per = t / Math.max(1, world.player.cells.length);
    for (const c of world.player.cells) c.mass = Math.max(c.mass, per);
  };
  window.__killPlayer = function () {
    if (!world.player) return;
    world.player.cells = [];
  };
  // NOTE: VB bug was __growPlayer called INSIDE statePrePost window,
  // corrupting massDropsOnEject (pre=mass before grow, post=mass after grow+eject = net increase).
  // The correct harness order is: grow in a PRIOR step, then eject in VB. Our default above
  // ensures grow is idempotent if mass already >= target.
  window.__setSeed = function (n) {
    setSeed(n);
  };
  window.__equipWearable = function (path) {
    world.equipWearable(path);
  };

  // expose CONFIG for harness diagnostics (read-only usage)
  window.__AGMA_CONFIG = CONFIG;
  // debug: zoom internals (localhost-only)
  window.__debugZoom = function () {
    return {
      userZoom: +camera.userZoom.toFixed(4),
      zoom: +camera.zoom.toFixed(4),
      target: +camera.computeTarget(109.5, window.innerWidth, window.innerHeight).toFixed(4),
      userZoomMin: CONFIG.camera.userZoomMin,
    };
  };

  // debug: player cell merge timers / positions (localhost-only, for fidelity tuning)
  window.__debugCells = function () {
    return (world.player?.cells ?? []).map((c) => ({
      id: c.id, x: Math.round(c.x), y: Math.round(c.y),
      r: Math.round(c.radius), mergeTimer: +c.mergeTimer.toFixed(2),
    }));
  };
}
