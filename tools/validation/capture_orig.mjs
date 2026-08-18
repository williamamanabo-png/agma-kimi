import fs from 'fs';
const sleep = ms=>new Promise(r=>setTimeout(r, ms));
const ORIG_CDP='http://127.0.0.1:9224';
const ORIG_PAGE_ID='334DF8E97090191DD8BDFFEF2E82368E';

async function getWs(){
  const list = await (await fetch(ORIG_CDP+'/json/list')).json();
  const t = list.find(x=>x.id===ORIG_PAGE_ID);
  if(!t) throw new Error('orig not found');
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
  if(res.result.exceptionDetails) console.error('EXC', res.result.exceptionDetails);
  return res.result.result.value;
}
const STRIP=`(() => {
  const strip = () => document.querySelectorAll('[data-livemate-overlay]').forEach(el=>el.remove());
  strip();
  if(!window.__overlayObs){ window.__overlayObs=new MutationObserver(strip); window.__overlayObs.observe(document.documentElement,{childList:true,subtree:true});}
})();`;

(async()=>{
  const wsUrl = await getWs();
  console.log('ORIG ws', wsUrl);
  const {ws, send} = await connect(wsUrl);
  await evalJs(send, STRIP);
  // ensure shop open
  await evalJs(send, `(() => { const m=document.querySelector('.bs-example-modal-lg.in'); if(!m){const a=document.querySelector('#shop'); if(a) a.click();} return true; })();`);
  await sleep(1500);
  await evalJs(send, STRIP);
  const tabs=[
    {id:'generalTab', pane:'menuhot', logical:'general', sel:'#generalTab a'},
    {id:'skinsTab', pane:'menugold', logical:'skins', sel:'#skinsTab a'},
    {id:'wearablesTab', pane:'menuhoner', logical:'wearables', sel:'#wearablesTab a'},
    {id:'abilitiesTab', pane:'menuabilities', logical:'abilities', sel:'#abilitiesTab a'},
  ];
  for(const tab of tabs){
    console.log('ORIG activating', tab.logical);
    await evalJs(send, `(() => { const el=document.querySelector('${tab.sel}'); if(el) el.click(); return true; })();`);
    for(let i=0;i<30;i++){
      const cnt = await evalJs(send, `(() => { const pane=document.querySelector('#${tab.pane}'); if(!pane) return 0; const items=pane.querySelectorAll('.skin-container,.wearable-container,.title_prch,.shop-item'); return items.length; })();`);
      if(cnt>0){ console.log(tab.logical+' populated '+cnt); break; }
      await sleep(300);
    }
    await sleep(1200);
    await evalJs(send, STRIP);
    const shot = await send('Page.captureScreenshot', {format:'png'});
    const buf = Buffer.from(shot.result.data,'base64');
    const out=`/tmp/orig_shop_${tab.logical}_1x.png`;
    fs.writeFileSync(out, buf);
    console.log('saved', out, buf.length);
  }
  ws.close();
})();
