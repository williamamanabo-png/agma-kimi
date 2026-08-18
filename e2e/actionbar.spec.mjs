/** E2E: bottom center HUD actionBar not butchered */
const CDP='http://127.0.0.1:9222'; const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function run(){
  const resp=await fetch(CDP+'/json/new?about:blank',{method:'PUT'}); const t=await resp.json();
  const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
  let id=0; const pend=new Map(); ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id&&pend.has(m.id)){pend.get(m.id)(m); pend.delete(m.id);}};
  const send=(m,p={})=>new Promise(r=>{const i=++id; pend.set(i,r); ws.send(JSON.stringify({id:i,method:m,params:p}));});
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:'http://localhost:3001/'}); await sleep(2000);
  // hide menu for ingame HUD (body.menu-mode hides actionBar)
  await send('Runtime.evaluate',{expression:`document.getElementById('menu').hidden=true; document.body.classList.remove('menu-mode');`}); await sleep(500);
  const expr=`(() => {
    const ab=document.getElementById('actionBar');
    const items=document.querySelectorAll('.abItem');
    const skin=document.getElementById('actionSkin');
    const cs=getComputedStyle(ab);
    const out={ abBg: cs.backgroundColor, abDisplay: cs.display, itemCount: items.length, hasSkin: !!skin, hasTip: !!document.querySelector('.abTip'), pass:false };
    const firstItem = items[0];
    if (firstItem) {
      const ics=getComputedStyle(firstItem);
      out.firstBg=ics.backgroundColor; out.firstBorder=ics.borderColor; out.firstW=firstItem.getBoundingClientRect().width;
    }
    out.pass = out.itemCount >= 2 && out.abDisplay !== 'none' && out.hasSkin;
    return out;
  })()`;
  const res=await send('Runtime.evaluate',{expression:expr, returnByValue:true});
  console.log(JSON.stringify(res.result.result.value,null,2));
  ws.close(); await fetch(CDP+'/json/close/'+t.id,{method:'PUT'});
  if(!res.result.result.value.pass) process.exit(1);
}
run();
