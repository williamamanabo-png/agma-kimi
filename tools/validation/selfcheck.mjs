// Self-verification helper for fidelity subagents.
// Captures the replica at a given state and diffs a named region against a real reference.
//
// Usage (from a subagent):
//   node tools/validation/selfcheck.mjs \
//     --real=/tmp/real_live.png \
//     --region=login:190:111:352:590 \
//     --navigate=menu           # or ingame / spectate
//   -> prints chromeIoU% + palette% for that region, and saves /tmp/selfcheck_rep.png
//
// The subagent's loop: make a change -> run this -> if the region score rose, keep it;
// else revert. Iterate until the region is as close as achievable. REQUIRES the CDP
// browser on :9224 and the replica dev server on :3001.
import { loadPng, paletteMatch, pixelOverlap } from './compare.mjs';
import fs from 'node:fs';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = a.match(/^--([^=]+)=(.*)$/);
    return m ? [m[1], m[2]] : [a, true];
  }),
);

const realPath = args.real;
const region = (args.region ?? '').split(':'); // name:x:y:w:h
const navigate = args.navigate ?? 'menu';
if (!realPath || region.length !== 5) {
  console.error('need --real=<png> --region=name:x:y:w:h [--navigate=menu|ingame|spectate]');
  process.exit(2);
}
const [rname, rx, ry, rw, rh] = [region[0], ...region.slice(1).map(Number)];

const CDP = process.env.CDP ?? 'http://127.0.0.1:9224';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const list = await (await fetch(CDP + '/json')).json();
  let page = list.find((t) => t.url.includes('3001') && t.type === 'page');
  if (!page) {
    const created = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json();
    page = created;
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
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
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:3001/' });
  await sleep(3200);
  if (navigate === 'ingame') {
    await send('Runtime.evaluate', { expression: `document.getElementById('playBtn')?.click()` });
    await sleep(1500);
  } else if (navigate === 'spectate') {
    await send('Runtime.evaluate', { expression: `document.getElementById('spectateBtn')?.click()` });
    await sleep(1500);
  }
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('/tmp/selfcheck_rep.png', Buffer.from(shot.result.data, 'base64'));
  ws.close();

  const real = loadPng(realPath);
  const rep = loadPng('/tmp/selfcheck_rep.png');
  if (real.width !== rep.width || real.height !== rep.height) {
    console.log(`SIZE MISMATCH real ${real.width}x${real.height} vs replica ${rep.width}x${rep.height} — capture at same DPR`);
  }
  // chrome IoU on the region (structure)
  function chromeIoU(a, b, x, y, w, h) {
    let inter = 0, union = 0;
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      const oa = (j * a.width + i) * 4, ob = (j * b.width + i) * 4;
      const la = 0.299 * a.data[oa] + 0.587 * a.data[oa + 1] + 0.114 * a.data[oa + 2];
      const lb = 0.299 * b.data[ob] + 0.587 * b.data[ob + 1] + 0.114 * b.data[ob + 2];
      const ca = la < 90 ? 1 : 0, cb = lb < 90 ? 1 : 0;
      if (ca || cb) union++;
      if (ca && cb) inter++;
    }
    return union ? inter / union : 0;
  }
  const struct = chromeIoU(rep, real, rx, ry, rw, rh);
  const pal = paletteMatch(rep, real, rx, ry, rw, rh);
  const ov = pixelOverlap(rep, real, rx, ry, rw, rh, 40);
  console.log(`${rname}: structure(chromeIoU)=${(struct * 100).toFixed(1)}% palette=${(pal * 100).toFixed(1)}% overlap=${(ov * 100).toFixed(1)}%`);
  console.log(`replica capture: /tmp/selfcheck_rep.png`);
}
main().catch((e) => {
  console.error('ERR', e.message);
  process.exit(1);
});
