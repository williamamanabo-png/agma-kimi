import fs from 'fs';
const sleep = ms=>new Promise(r=>setTimeout(r, ms));
const REP_CDP='http://127.0.0.1:9205';

async function getWs(){
  const list = await (await fetch(REP_CDP+'/json/list')).json();
  // find about:blank or localhost:3001 page
  let t = list.find(x=>x.url==='about:blank');
  if(!t) t = list.find(x=>x.url.includes('3001'));
  if(!t) throw new Error('rep not found');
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
  if(res.result.exceptionDetails) console.error('EXC', JSON.stringify(res.result.exceptionDetails).slice(0,1000));
  return res.result.result?.value;
}
const STRIP=`(() => {
  const strip = () => document.querySelectorAll('[data-livemate-overlay]').forEach(el=>el.remove());
  strip();
  if(!window.__overlayObs){ window.__overlayObs=new MutationObserver(strip); window.__overlayObs.observe(document.documentElement,{childList:true,subtree:true});}
})();`;

(async()=>{
  const wsUrl = await getWs();
  console.log('REP ws', wsUrl);
  const {ws, send} = await connect(wsUrl);
  await send('Emulation.setDeviceMetricsOverride', {width:1440, height:900, deviceScaleFactor:1, mobile:false});
  await send('Page.navigate', {url:'http://localhost:3001/'});
  await sleep(3500);
  await evalJs(send, STRIP);
  // open shop
  await evalJs(send, `(() => { const b=document.getElementById('shopBtn'); if(b) b.click(); return true; })();`);
  await sleep(1000);
  const tabs=['general','skins','wearables','abilities','coins'];
  for(const logical of tabs){
    console.log('REP activating', logical);
    await evalJs(send, `(() => { const tab=document.querySelector('.shopTab[data-shop="${logical}"]'); if(tab) tab.click(); return !!tab; })();`);
    for(let i=0;i<40;i++){
      const cnt = await evalJs(send, `(() => {
        const modal=document.getElementById('shopModal');
        if(!modal||modal.hidden) return 0;
        const active=document.querySelector('.shopTab[data-shop="${logical}"].active');
        if(!active) return 0;
        const shopItems=document.getElementById('shopItems');
        if(!shopItems) return 0;
        // Real per-tab lazy: General/Abilities/Minions use li.masterTooltip + div.title_prch, Skins uses td.skin-container, Wearables li.wearable-container
        const sel = '.skin-container,.wearable-container,.shopItem,.shopItemRim,.title_prch,.masterTooltip';
        return shopItems.querySelectorAll(sel).length;
      })();`);
      if(cnt>0){ console.log(logical+' populated '+cnt); break; }
      await sleep(300);
    }
    await sleep(2000);
    const shot = await send('Page.captureScreenshot', {format:'png'});
    const buf = Buffer.from(shot.result.data,'base64');
    const out=`/tmp/rep_shop_${logical}_1x.png`;
    fs.writeFileSync(out, buf);
    console.log('saved', out, buf.length);
  }
  ws.close();
})();
