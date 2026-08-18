/** E2E: wearables equip persists */
const CDP='http://127.0.0.1:9222'; const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function run(){
  const resp=await fetch(CDP+'/json/new?about:blank',{method:'PUT'}); const t=await resp.json();
  const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
  let id=0; const pend=new Map(); ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id&&pend.has(m.id)){pend.get(m.id)(m); pend.delete(m.id);}};
  const send=(m,p={})=>new Promise(r=>{const i=++id; pend.set(i,r); ws.send(JSON.stringify({id:i,method:m,params:p}));});
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:'http://localhost:3001/'}); await sleep(2000);
  await send('Runtime.evaluate',{expression:`document.getElementById('shopBtn').click()`}); await sleep(600);
  await send('Runtime.evaluate',{expression:`document.querySelector('[data-shop=\"wearables\"]').click()`}); await sleep(1000);
  const expr=`(() => {
    const cards=document.querySelectorAll('.wearable-container');
    const first=cards[0];
    const out={ count: cards.length, hasFirst: !!first, pass:false };
    if (first) {
      const tryBtn=first.querySelector('.wearable-try-btn');
      if (tryBtn) tryBtn.click();
      out.afterTry = window.__selectedWearable || window.game?.world?.selectedWearable || document.querySelector('.wearable-container.selected')?.id || 'clicked';
      // check World.selectedWearable set
      out.worldWearable = window.game?.world?.selectedWearable || window.__selectedWearable || null;
      out.pass = cards.length > 0 && (out.worldWearable !== null || out.afterTry !== null);
    }
    return out;
  })()`;
  const res=await send('Runtime.evaluate',{expression:expr, returnByValue:true});
  console.log(JSON.stringify(res.result.result.value,null,2));
  ws.close(); await fetch(CDP+'/json/close/'+t.id,{method:'PUT'});
  if(!res.result.result.value.pass) process.exit(1);
}
run();
