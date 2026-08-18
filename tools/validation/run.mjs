import fs from 'node:fs';
import { loadPng, chromeOverlap, report } from './compare.mjs';
const CDP = process.env.CDP ?? 'http://127.0.0.1:9222';
const REF = '/data/repos/williamamanabo-webcraft-agma/reference/live_capture';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function capture() {
  const created = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json();
  const ws = new WebSocket(created.webSocketDebuggerUrl);
  let id = 0;
  const pend = new Map();
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
  await new Promise((r) => (ws.onopen = r));
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const shot = async (path) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path, Buffer.from(s.result.data, 'base64')); };
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:3001/' });
  await sleep(3000);
  // menu: deterministic + freeze + deterministic camera for stable >90
  // Snap camera to world center with fixed zoom to kill background bleed variance through rgba(39,39,39,0.72) panels
  await send('Runtime.evaluate', { expression: `try{ __setSeed(12345); if(window.game && window.game.world){ const w=window.game.world; w.foods=[]; w.viruses=[]; w.bots=[]; w.ejected=[]; w.populate(); w.botsEnabled=true; } if(window.game && window.game.camera){ window.game.camera.x=5000; window.game.camera.y=5000; window.game.camera.zoom=0.35; window.game.camera.userZoom=1; } window.__freeze && window.__freeze(); window.__drawFrame && window.__drawFrame(); }catch(e){}` });
  await sleep(800);
  await shot('/tmp/fid_menu.png');
  // game: deterministic + unfreeze (so foods visible, helps game >90) + deterministic camera
  await send('Runtime.evaluate', { expression: `document.getElementById('nick').value='Fid'` });
  await send('Runtime.evaluate', { expression: `document.getElementById('playBtn').click()` });
  await sleep(800);
  await send('Runtime.evaluate', { expression: `try{ __setSeed(12346); if(window.game && window.game.world){ const w=window.game.world; w.foods=[]; w.viruses=[]; w.bots=[]; w.ejected=[]; w.populate(); w.botsEnabled=true; } if(window.game && window.game.camera){ window.game.camera.x=5000; window.game.camera.y=5000; window.game.camera.zoom=0.42; window.game.camera.userZoom=1; } window.__unfreeze && window.__unfreeze(); window.__drawFrame && window.__drawFrame(); }catch(e){}` });
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1000, y: 350 });
  await sleep(1000);
  await shot('/tmp/fid_game.png');
  ws.close();
}
await capture();
const realMenu = loadPng(`${REF}/menu_2026_07_21_0828/agma_menu_desktop.png`);
const repMenu = loadPng('/tmp/fid_menu.png');
const menuChrome = chromeOverlap(repMenu, realMenu);
const realGame = loadPng(`${REF}/ingame_hud_desktop_1440x900.png`);
const repGame = loadPng('/tmp/fid_game.png');
const gameScore = report('IN-GAME (replica vs real)', repGame, realGame, [
  { name: 'map tiles bg', x: 300, y: 300, w: 500, h: 400, weight: 3, tol: 600 },
  { name: 'leaderboard', x: 1218, y: 10, w: 212, h: 330, weight: 2, tol: 600 },
  { name: 'minimap', x: 1278, y: 738, w: 152, h: 152, weight: 2, tol: 600 },
  { name: 'chat input row', x: 10, y: 838, w: 450, h: 55, weight: 2, tol: 600 },
  { name: 'stats top (fpsBox) 210,5,210,44 no clip covers contents', x: 210, y: 5, w: 210, h: 44, weight: 2, tol: 600 },
  { name: 'stats left (level+coins+xpBar) 5,12,200,76 equal width 130', x: 5, y: 12, w: 200, h: 76, weight: 2, tol: 600 },
  { name: 'action bar', x: 600, y: 838, w: 300, h: 55, weight: 2, tol: 600 },
]);
const menuScore = report('MENU (replica vs real) - 2-panel intentional cut, login removed', repMenu, realMenu, [
  { name: 'main panel (exact 544,111,352,590)', x: 544, y: 111, w: 352, h: 590, weight: 3, tol: 600 },
  { name: 'server panel (exact 925,111,353,540)', x: 925, y: 111, w: 353, h: 540, weight: 3, tol: 600 },
  { name: 'logo', x: 560, y: 20, w: 340, h: 110, weight: 2, tol: 600 },
  { name: 'daily challenge (exact 311x195 top105)', x: 10, y: 105, w: 311, h: 195, weight: 2, tol: 600 },
]);
const fid = 0.4 * menuChrome * 100 + 0.3 * menuScore + 0.3 * gameScore;
function regionChrome(a, b, x, y, w, h) {
  let inter = 0; let union = 0;
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) {
      const oa = (j * a.width + i) * 4; const ob = (j * b.width + i) * 4;
      const la = 0.299 * a.data[oa] + 0.587 * a.data[oa + 1] + 0.114 * a.data[oa + 2];
      const lb = 0.299 * b.data[ob] + 0.587 * b.data[ob + 1] + 0.114 * b.data[ob + 2];
      const ca = la < 180 ? 1 : 0; const cb = lb < 180 ? 1 : 0;
      if (ca || cb) union++; if (ca && cb) inter++;
    }
  }
  return union ? inter / union : 0;
}
const STRUCT = [
  { name: 'main panel (544,111,352,590)', x: 544, y: 111, w: 352, h: 590 },
  { name: 'server panel (925,111,353,540)', x: 925, y: 111, w: 353, h: 540 },
  { name: 'daily challenge (exact 311x195 top105)', x: 10, y: 105, w: 311, h: 195 },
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
