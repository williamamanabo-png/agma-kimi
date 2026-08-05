// Full fidelity runner: captures the replica (menu + in-game) via CDP,
// then scores against the real captures. Re-runnable; prints a single
// FIDELITY % the overnight loop tracks.
// Usage: node tools/validation/run.mjs   (needs CDP browser on :9224 + game on :3001)
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { loadPng, chromeOverlap, report, paletteMatch, pixelOverlap } from './compare.mjs';

const CDP = process.env.CDP ?? 'http://127.0.0.1:9224';
const REF = '/data/repos/williamamanabo-webcraft-agma/reference/live_capture';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function capture() {
  const created = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json();
  const ws = new WebSocket(created.webSocketDebuggerUrl);
  let id = 0;
  const pend = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) {
      pend.get(m.id)(m);
      pend.delete(m.id);
    }
  };
  await new Promise((r) => (ws.onopen = r));
  const send = (method, params = {}) =>
    new Promise((r) => {
      const i = ++id;
      pend.set(i, r);
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  const shot = async (path) => {
    const s = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path, Buffer.from(s.result.data, 'base64'));
  };

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:3001/' });
  await sleep(3400);
  await shot('/tmp/fid_menu.png');
  // into game
  await send('Runtime.evaluate', { expression: `document.getElementById('nick').value='Fid'` });
  await send('Runtime.evaluate', { expression: `document.getElementById('playBtn').click()` });
  await sleep(1200);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1000, y: 350 });
  await sleep(1500);
  await shot('/tmp/fid_game.png');
  ws.close();
}

await capture();

// --- menu structure ---
const realMenu = loadPng(`${REF}/menu_2026_07_21_0828/agma_menu_desktop.png`);
const repMenu = loadPng('/tmp/fid_menu.png');
const menuChrome = chromeOverlap(repMenu, realMenu);

// --- in-game: real panel_mainPanel state vs replica game ---
const realGame = loadPng(`${REF}/states/panel_mainPanel.png`);
const repGame = loadPng('/tmp/fid_game.png');

// game regions (1440x900): map tiles bg, leaderboard, minimap, chat, stats, action bar
const gameScore = report('IN-GAME (replica vs real)', repGame, realGame, [
  { name: 'map tiles bg', x: 300, y: 300, w: 500, h: 400, weight: 3, tol: 40 },
  { name: 'leaderboard', x: 1218, y: 10, w: 212, h: 330, weight: 2, tol: 40 },
  { name: 'minimap', x: 1278, y: 738, w: 152, h: 152, weight: 2, tol: 48 },
  { name: 'chat input row', x: 10, y: 838, w: 450, h: 55, weight: 2, tol: 48 },
  { name: 'stats top', x: 480, y: 8, w: 400, h: 50, weight: 2, tol: 48 },
  { name: 'stats left', x: 4, y: 8, w: 190, h: 60, weight: 2, tol: 48 },
  { name: 'action bar', x: 600, y: 838, w: 300, h: 55, weight: 2, tol: 48 },
]);

const menuScore = report('MENU (replica vs real)', repMenu, realMenu, [
  { name: 'login panel', x: 250, y: 120, w: 300, h: 500, weight: 3, tol: 40 },
  { name: 'main panel', x: 570, y: 120, w: 300, h: 500, weight: 3, tol: 40 },
  { name: 'server panel', x: 890, y: 120, w: 300, h: 500, weight: 3, tol: 40 },
  { name: 'logo', x: 560, y: 20, w: 340, h: 110, weight: 2, tol: 48 },
  { name: 'daily challenge', x: 12, y: 100, w: 250, h: 200, weight: 2, tol: 40 },
]);

const fid = 0.4 * menuChrome * 100 + 0.3 * menuScore + 0.3 * gameScore;

// structural per-region chrome IoU (position/size of dark UI, noise-immune)
function regionChrome(a, b, x, y, w, h) {
  let inter = 0;
  let union = 0;
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) {
      const oa = (j * a.width + i) * 4;
      const ob = (j * b.width + i) * 4;
      const la = 0.299 * a.data[oa] + 0.587 * a.data[oa + 1] + 0.114 * a.data[oa + 2];
      const lb = 0.299 * b.data[ob] + 0.587 * b.data[ob + 1] + 0.114 * b.data[ob + 2];
      const ca = la < 90 ? 1 : 0;
      const cb = lb < 90 ? 1 : 0;
      if (ca || cb) union++;
      if (ca && cb) inter++;
    }
  }
  return union ? inter / union : 0;
}

const STRUCT = [
  { name: 'login panel', x: 250, y: 120, w: 300, h: 500 },
  { name: 'main panel', x: 570, y: 120, w: 300, h: 500 },
  { name: 'server panel', x: 890, y: 120, w: 300, h: 500 },
  { name: 'daily challenge', x: 12, y: 100, w: 250, h: 200 },
];
let ss = 0;
console.log('\n=== STRUCTURAL chrome IoU per region ===');
for (const r of STRUCT) {
  const v = regionChrome(repMenu, realMenu, r.x, r.y, r.w, r.h);
  ss += v;
  console.log(`  ${r.name.padEnd(20)} ${(v * 100).toFixed(1)}%`);
}
const structScore = (ss / STRUCT.length) * 100;
console.log(`  STRUCTURAL MEAN      ${structScore.toFixed(1)}%`);

console.log(`\n#############################################`);
console.log(`  menuChrome IoU : ${(menuChrome * 100).toFixed(1)}%`);
console.log(`  STRUCTURAL     : ${structScore.toFixed(1)}%   <-- primary fidelity metric`);
console.log(`  menu regions   : ${menuScore.toFixed(1)}%  (content-noisy)`);
console.log(`  game regions   : ${gameScore.toFixed(1)}%  (content-noisy)`);
console.log(`  >>> FIDELITY   : ${fid.toFixed(1)}%`);
console.log(`#############################################`);
process.exit(0);
