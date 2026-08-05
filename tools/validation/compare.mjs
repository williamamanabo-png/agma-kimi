// Fidelity validation harness: pixel-diff + DOM-diff + palette comparison
// against the real agma captures in the reference repo (read-only).
// Usage: node tools/validation/compare.mjs [--shot=replica.png] [--real=real.png]
// Owns nothing else; safe to run while the dev server is up.
import { PNG } from 'pngjs';
import fs from 'node:fs';

const REF = '/data/repos/williamamanabo-webcraft-agma/reference/live_capture';

export function loadPng(path) {
  return PNG.sync.read(fs.readFileSync(path));
}

// mean per-channel absolute difference in a region, 0 (identical) .. 255
export function regionDiff(a, b, x, y, w, h) {
  let sum = 0;
  let n = 0;
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) {
      const ia = (j * a.width + i) * 4;
      const ib = (j * b.width + i) * 4;
      sum += Math.abs(a.data[ia] - b.data[ib]) + Math.abs(a.data[ia + 1] - b.data[ib + 1]) + Math.abs(a.data[ia + 2] - b.data[ib + 2]);
      n += 3;
    }
  }
  return sum / n;
}

// 8x8x8 color-histogram intersection over a region, 0..1 (1 = same palette)
export function paletteMatch(a, b, x, y, w, h) {
  const ha = new Map();
  const hb = new Map();
  const bucket = (v) => v >> 5; // 8 levels per channel
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) {
      const ia = (j * a.width + i) * 4;
      const ib = (j * b.width + i) * 4;
      const ka = `${bucket(a.data[ia])},${bucket(a.data[ia + 1])},${bucket(a.data[ia + 2])}`;
      const kb = `${bucket(b.data[ib])},${bucket(b.data[ib + 1])},${bucket(b.data[ib + 2])}`;
      ha.set(ka, (ha.get(ka) ?? 0) + 1);
      hb.set(kb, (hb.get(kb) ?? 0) + 1);
    }
  }
  let inter = 0;
  let total = 0;
  for (const [k, v] of ha) {
    inter += Math.min(v, hb.get(k) ?? 0);
    total += v;
  }
  return total ? inter / total : 0;
}

// fraction of pixels whose color distance < tol (structural overlap), 0..1
export function pixelOverlap(a, b, x, y, w, h, tol = 32) {
  let same = 0;
  let n = 0;
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) {
      const ia = (j * a.width + i) * 4;
      const ib = (j * b.width + i) * 4;
      const d = Math.abs(a.data[ia] - b.data[ib]) + Math.abs(a.data[ia + 1] - b.data[ib + 1]) + Math.abs(a.data[ia + 2] - b.data[ib + 2]);
      if (d < tol) same++;
      n++;
    }
  }
  return same / n;
}

export function report(label, a, b, regions) {
  console.log(`\n=== ${label} ===`);
  let weighted = 0;
  let wsum = 0;
  for (const r of regions) {
    const pal = paletteMatch(a, b, r.x, r.y, r.w, r.h);
    const ov = pixelOverlap(a, b, r.x, r.y, r.w, r.h, r.tol ?? 32);
    const score = 0.5 * pal + 0.5 * ov;
    weighted += score * (r.weight ?? 1);
    wsum += r.weight ?? 1;
    console.log(
      `  ${r.name.padEnd(28)} palette=${(pal * 100).toFixed(1)}% overlap=${(ov * 100).toFixed(1)}%  score=${(score * 100).toFixed(1)}%  w=${r.weight ?? 1}`,
    );
  }
  const total = (weighted / wsum) * 100;
  console.log(`  ${'WEIGHTED TOTAL'.padEnd(28)} ${total.toFixed(1)}%`);
  return total;
}

// --- structural comparison: dark UI-chrome mask overlap (noise-immune) ---
// A pixel is "chrome" if it's dark (the panels/cards) — this ignores the
// always-different live-game content and measures pure layout structure.
function chromeMask(png) {
  const m = new Uint8Array(png.width * png.height);
  for (let i = 0; i < m.length; i++) {
    const o = i * 4;
    const lum = 0.299 * png.data[o] + 0.587 * png.data[o + 1] + 0.114 * png.data[o + 2];
    m[i] = lum < 90 ? 1 : 0;
  }
  return m;
}

export function chromeOverlap(a, b) {
  const ma = chromeMask(a);
  const mb = chromeMask(b);
  let inter = 0;
  let union = 0;
  for (let i = 0; i < ma.length; i++) {
    if (ma[i] || mb[i]) union++;
    if (ma[i] && mb[i]) inter++;
  }
  return union ? inter / union : 0;
}

// --- CLI ---
if (process.argv[1].endsWith('compare.mjs')) {
  const realMenu = loadPng(`${REF}/menu_2026_07_21_0828/agma_menu_desktop.png`);
  const repMenu = loadPng(process.argv.find((a) => a.startsWith('--shot='))?.slice(7) ?? '/tmp/v8_menu.png');
  if (realMenu.width !== repMenu.width || realMenu.height !== repMenu.height) {
    console.error(`size mismatch: real ${realMenu.width}x${realMenu.height} vs replica ${repMenu.width}x${repMenu.height}`);
    process.exit(2);
  }
  const chrome = chromeOverlap(repMenu, realMenu);
  console.log(`chrome (dark UI structure) IoU: ${(chrome * 100).toFixed(1)}%`);
  report('MENU (replica vs real)', repMenu, realMenu, [
    { name: 'background (game map)', x: 0, y: 650, w: 400, h: 250, weight: 2 },
    { name: 'logo', x: 560, y: 20, w: 340, h: 110, weight: 3, tol: 48 },
    { name: 'login panel', x: 250, y: 120, w: 300, h: 500, weight: 3, tol: 40 },
    { name: 'main panel', x: 570, y: 120, w: 300, h: 500, weight: 3, tol: 40 },
    { name: 'server panel', x: 890, y: 120, w: 300, h: 500, weight: 3, tol: 40 },
    { name: 'leaderboard', x: 1218, y: 10, w: 212, h: 330, weight: 2, tol: 40 },
    { name: 'minimap', x: 1278, y: 738, w: 152, h: 152, weight: 1, tol: 48 },
    { name: 'chat', x: 10, y: 730, w: 420, h: 160, weight: 2, tol: 48 },
    { name: 'stats top-left', x: 4, y: 8, w: 190, h: 60, weight: 2, tol: 48 },
    { name: 'daily challenge', x: 12, y: 100, w: 250, h: 200, weight: 2, tol: 40 },
  ]);
}
