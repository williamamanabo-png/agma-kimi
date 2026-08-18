#!/usr/bin/env node
// Captures original (Mac 9224 agma.io page 334DF8E9) vs replica (OLD headless 9205 localhost:3001) per shop tab
// Strategy: hook ONE warm tab, click tab, poll until item cards populate, then Page.captureScreenshot

const ORIG_CDP = process.env.ORIG_CDP || 'http://127.0.0.1:9224';
const REP_CDP = process.env.REP_CDP || 'http://127.0.0.1:9205';
const ORIG_PAGE_ID = '334DF8E97090191DD8BDFFEF2E82368E'; // warm human-opened agma tab

import fs from 'fs';

const sleep = ms => new Promise(r=>setTimeout(r, ms));

async function getWs(cdp, predicate) {
  const list = await (await fetch(cdp+'/json/list')).json();
  let target = null;
  if (predicate) target = list.find(predicate);
  else target = list[0];
  if (!target) throw new Error('no target found for '+cdp+' predicate');
  return target.webSocketDebuggerUrl;
}

async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id=0;
  const pend=new Map();
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  };
  await new Promise(r=>ws.onopen=r);
  const send = (method, params={}) => new Promise(r=>{
    const i=++id;
    pend.set(i, r);
    ws.send(JSON.stringify({id:i, method, params}));
  });
  await send('Runtime.enable');
  await send('Page.enable');
  return {ws, send};
}

async function evalJs(send, expr) {
  const res = await send('Runtime.evaluate', {expression: expr, returnByValue: true, awaitPromise: true});
  if (res.result.exceptionDetails) {
    console.error('eval exception', res.result.exceptionDetails);
    return null;
  }
  return res.result.result.value;
}

// Strip livemate overlay
const STRIP_OVERLAY_JS = `
(() => {
  const strip = () => document.querySelectorAll('[data-livemate-overlay]').forEach(el=>el.remove());
  strip();
  if(!window.__overlayObs){
    window.__overlayObs = new MutationObserver(strip);
    window.__overlayObs.observe(document.documentElement, {childList:true, subtree:true});
  }
})();
`;

async function captureOriginalPerTab() {
  const wsUrl = await getWs(ORIG_CDP, t=>t.id===ORIG_PAGE_ID);
  console.log('[ORIG] connecting to', wsUrl);
  const {ws, send} = await connect(wsUrl);
  await evalJs(send, STRIP_OVERLAY_JS);

  // Ensure shop modal is open — click #shop link if not already .in
  await evalJs(send, `
(() => {
  const modal = document.querySelector('.bs-example-modal-lg.in');
  if(!modal){
    const shopLink = document.querySelector('#shop');
    if(shopLink) shopLink.click();
  }
  return true;
})();
`);
  await sleep(1500);
  await evalJs(send, STRIP_OVERLAY_JS);

  // Tabs to capture: mapping real ids to logical names
  const tabs = [
    { id: 'generalTab', pane: 'menuhot', logical: 'general', selector: '#generalTab a' },
    { id: 'skinsTab', pane: 'menugold', logical: 'skins', selector: '#skinsTab a' },
    { id: 'wearablesTab', pane: 'menuhoner', logical: 'wearables', selector: '#wearablesTab a' },
    { id: 'abilitiesTab', pane: 'menuabilities', logical: 'abilities', selector: '#abilitiesTab a' },
    // Minions opens new tab, Coins opens coinsXopen popup
  ];

  const results = [];
  for (const tab of tabs) {
    console.log(`[ORIG] activating ${tab.logical} via ${tab.selector}`);
    await evalJs(send, `
(() => {
  const el = document.querySelector('${tab.selector}');
  if(el) el.click();
  else { const fallback = document.querySelector('#${tab.id}'); if(fallback) fallback.click(); }
  return true;
})();
`);
    // poll until item cards populate
    let populated = false;
    for (let i=0;i<50;i++){
      const count = await evalJs(send, `
(() => {
  const pane = document.querySelector('#${tab.pane}');
  if(!pane) return 0;
  // verify active
  const isActive = pane.classList.contains('active') || pane.classList.contains('in');
  if(!isActive) return 0;
  const visible = pane.offsetParent!==null || pane.classList.contains('active');
  if(!visible) return 0;
  const containers = pane.querySelectorAll('.skin-container, .wearable-container, .title_prch, .shop-item');
  return containers.length;
})();
`);
      if (count>0){ populated=true; console.log(`[ORIG] ${tab.logical} populated with ${count} items`); break; }
      await sleep(200);
    }
    if (!populated) console.warn(`[ORIG] ${tab.logical} NOT populated after wait (empty pane?)`);
    await sleep(1200); // extra for images
    await evalJs(send, STRIP_OVERLAY_JS);
    const shot = await send('Page.captureScreenshot', {format:'png', captureBeyondViewport:false});
    const buf = Buffer.from(shot.result.data, 'base64');
    const outPath = `/tmp/orig_shop_${tab.logical}_1x.png`;
    fs.writeFileSync(outPath, buf);
    console.log(`[ORIG] saved ${outPath} ${buf.length}`);
    results.push({tab: tab.logical, path: outPath});
  }

  ws.close();
  return results;
}

async function captureReplicaPerTab() {
  const wsUrl = await getWs(REP_CDP, t=>t.url.includes('3001') && t.type==='page');
  console.log('[REP] connecting to', wsUrl);
  const {ws, send} = await connect(wsUrl);
  await send('Emulation.setDeviceMetricsOverride', {width:1440, height:900, deviceScaleFactor:1, mobile:false});
  await send('Page.navigate', {url: 'http://localhost:3001/'});
  await sleep(3500);
  await evalJs(send, STRIP_OVERLAY_JS);

  // Open shop
  await evalJs(send, `
(() => {
  const btn = document.getElementById('shopBtn');
  if(btn) btn.click();
  else if(window.openShopRef) window.openShopRef('general');
  else {
    // fallback via menu.js openShop
    const el = document.querySelector('.shopBtn');
    if(el) el.click();
  }
  return true;
})();
`);
  await sleep(1000);

  const tabs = ['general','skins','wearables','abilities','coins'];
  const results=[];
  for (const logical of tabs) {
    console.log(`[REP] activating ${logical}`);
    await evalJs(send, `
(() => {
  const tab = document.querySelector('.shopTab[data-shop="${logical}"]');
  if(tab) tab.click();
  return !!tab;
})();
`);
    // poll until cards populate
    let populated=false;
    for (let i=0;i<50;i++){
      const count = await evalJs(send, `
(() => {
  const modal = document.getElementById('shopModal');
  if(!modal || modal.hidden) return 0;
  const tabActive = document.querySelector('.shopTab[data-shop="${logical}"].active');
  if(!tabActive) return 0;
  const shopItems = document.getElementById('shopItems');
  if(!shopItems) return 0;
  const containers = shopItems.querySelectorAll('.skin-container, .wearable-container, .shopItem, .shopItemRim');
  // also for skins: table td
  return containers.length;
})();
`);
      if (count>0){ populated=true; console.log(`[REP] ${logical} populated ${count}`); break; }
      await sleep(200);
    }
    if (!populated) console.warn(`[REP] ${logical} not populated`);
    await sleep(2000); // wait for images
    const shot = await send('Page.captureScreenshot', {format:'png'});
    const buf = Buffer.from(shot.result.data, 'base64');
    const outPath = `/tmp/rep_shop_${logical}_1x.png`;
    fs.writeFileSync(outPath, buf);
    console.log(`[REP] saved ${outPath} ${buf.length}`);
    results.push({tab: logical, path: outPath});
  }
  ws.close();
  return results;
}

(async()=>{
  try{
    const orig = await captureOriginalPerTab();
    const rep = await captureReplicaPerTab();
    console.log('Done', {orig, rep});
  }catch(e){
    console.error(e);
    process.exit(1);
  }
})();
