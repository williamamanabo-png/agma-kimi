import fs from 'fs';
const sleep = ms=>new Promise(r=>setTimeout(r, ms));
const ORIG_CDP='http://127.0.0.1:9224';
const REP_CDP='http://127.0.0.1:9205';
const ORIG_PAGE_ID='334DF8E97090191DD8BDFFEF2E82368E';

async function getWs(cdp, predicate){
  const list = await (await fetch(cdp+'/json/list')).json();
  const t = list.find(predicate);
  if(!t) throw new Error('not found');
  return t.webSocketDebuggerUrl;
}
async function connect(wsUrl){
  const ws = new WebSocket(wsUrl);
  let id=0; const pend=new Map();
  ws.onmessage=ev=>{ const m=JSON.parse(ev.data); if(m.id&&pend.has(m.id)){pend.get(m.id)(m); pend.delete(m.id);} };
  await new Promise(r=>ws.onopen=r);
  const send=(method,params={})=>new Promise(r=>{const i=++id; pend.set(i,r); ws.send(JSON.stringify({id:i,method,params}));});
  await send('Runtime.enable');
  await send('Page.enable');
  return {ws, send};
}
async function evalJs(send, expr){
  const res = await send('Runtime.evaluate', {expression: expr, returnByValue: true, awaitPromise:true});
  return res.result.result.value;
}
const STRIP=`(() => {
  const strip = () => document.querySelectorAll('[data-livemate-overlay]').forEach(el=>el.remove());
  strip();
  if(!window.__overlayObs){ window.__overlayObs=new MutationObserver(strip); window.__overlayObs.observe(document.documentElement,{childList:true,subtree:true});}
})();`;

(async()=>{
  // ORIG spectate
  const origWsUrl = await getWs(ORIG_CDP, t=>t.id===ORIG_PAGE_ID);
  console.log('ORIG', origWsUrl);
  const orig = await connect(origWsUrl);
  await evalJs(orig.send, STRIP);
  // click spectate eye button — real agma has spectate button?
  // In original menu, spectate is eye button near PLAY
  await evalJs(orig.send, `(() => {
    // find spectate: look for eye / spectate
    const btns = Array.from(document.querySelectorAll('button,a')).filter(el=>/spectate|eye/i.test(el.textContent+el.id+el.className));
    // real agma: button with eye icon maybe not text, try selector from capture
    // There is a spectate button in mainPanel? Look for svg eye or title Spectate
    const eye = document.querySelector('#spectateBtn, .spec2, [title*=\"Spectate\" i]');
    if(eye) eye.click();
    else if(btns[0]) btns[0].click();
    return true;
  })();`);
  await sleep(3000);
  await evalJs(orig.send, STRIP);
  let origShot = await orig.send('Page.captureScreenshot', {format:'png'});
  fs.writeFileSync('/tmp/orig_spectate_1x.png', Buffer.from(origShot.result.data,'base64'));
  console.log('saved orig spectate');

  // capture original state attempt via canvas? Real agma doesn't have probe, but we can capture bot positions via reading canvas? Skip.
  orig.ws.close();

  // REP spectate — replica
  const repWsUrl = await getWs(REP_CDP, t=>t.url==='about:blank' || t.url.includes('3001'));
  console.log('REP', repWsUrl);
  const rep = await connect(repWsUrl);
  await rep.send('Emulation.setDeviceMetricsOverride', {width:1440, height:900, deviceScaleFactor:1, mobile:false});
  await rep.send('Page.navigate', {url:'http://localhost:3001/'});
  await sleep(3500);
  await evalJs(rep.send, STRIP);
  await evalJs(rep.send, `(() => { const b=document.getElementById('spectateBtn'); if(b) b.click(); return true; })();`);
  await sleep(2000);
  // freeze for snapshot fidelity
  await evalJs(rep.send, `(() => { if(window.__freeze) window.__freeze(); return true; })();`);
  await sleep(500);
  let repShot = await rep.send('Page.captureScreenshot', {format:'png'});
  fs.writeFileSync('/tmp/rep_spectate_1x.png', Buffer.from(repShot.result.data,'base64'));
  console.log('saved rep spectate');
  // get probe state
  const state = await evalJs(rep.send, `(() => { if(window.__compareProbeRaw) return JSON.stringify(window.__compareProbeRaw()); else return null; })();`);
  if(state) fs.writeFileSync('/tmp/rep_state.json', state);
  await evalJs(rep.send, `(() => { if(window.__unfreeze) window.__unfreeze(); return true; })();`);
  rep.ws.close();
})();
