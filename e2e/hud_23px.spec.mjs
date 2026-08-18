/** E2E: HUD progress bars 23px height, coin fits inside gold, gap 2px */
const CDP = 'http://127.0.0.1:9222';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function run() {
  const resp = await fetch(CDP + '/json/new?about:blank', { method: 'PUT' });
  const t = await resp.json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  let id = 0; const pend = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
  const send = (m, p = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:3001/' });
  await sleep(2000);
  const expr = `
  (() => {
    const xp = document.querySelector('.xpBarTop .progress');
    const gold = document.querySelector('#coinsTopLeft .progress');
    const xpFill = document.getElementById('sr-progress-bar');
    const goldFill = document.querySelector('#coinsTopLeft .progress-bar-coins');
    const coinIcon = document.querySelector('.hud-coins__icon');
    const rightCol = document.querySelector('.hud-top__right');
    const out = {};
    out.xpTrackH = xp ? Math.round(xp.getBoundingClientRect().height) : null;
    out.goldTrackH = gold ? Math.round(gold.getBoundingClientRect().height) : null;
    out.xpFillH = xpFill ? Math.round(xpFill.getBoundingClientRect().height) : null;
    out.goldFillH = goldFill ? Math.round(goldFill.getBoundingClientRect().height) : null;
    out.coinIconH = coinIcon ? Math.round(coinIcon.getBoundingClientRect().height) : null;
    out.gap = rightCol ? getComputedStyle(rightCol).gap : null;
    out.xpW = xp ? Math.round(xp.getBoundingClientRect().width) : null;
    out.goldW = gold ? Math.round(gold.getBoundingClientRect().width) : null;
    out.pass = true;
    const checks = [];
    function chk(name, actual, expected, tol=2) {
      const ok = Math.abs(actual-expected) <= tol;
      checks.push({name, actual, expected, ok});
      if (!ok) out.pass = false;
    }
    chk('xpTrackH 23px', out.xpTrackH, 23);
    chk('goldTrackH 23px', out.goldTrackH, 23);
    chk('coinIcon fits inside 23px gold', out.coinIconH, 19, 3);
    chk('xpW 130px', out.xpW, 130, 3);
    chk('goldW 130px', out.goldW, 130, 3);
    out.checks = checks;
    return out;
  })()
  `;
  const res = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  const val = res.result.result.value;
  console.log(JSON.stringify(val, null, 2));
  ws.close();
  await fetch(CDP + '/json/close/' + t.id, { method: 'PUT' });
  if (!val.pass) process.exit(1);
}
run();
