/** E2E: leaderboard behind servers (menu z-index 30 > hud 20) */
const CDP='http://127.0.0.1:9222'; const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function run(){
  const resp=await fetch(CDP+'/json/new?about:blank',{method:'PUT'}); const t=await resp.json();
  const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
  let id=0; const pend=new Map(); ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id&&pend.has(m.id)){pend.get(m.id)(m); pend.delete(m.id);}};
  const send=(m,p={})=>new Promise(r=>{const i=++id; pend.set(i,r); ws.send(JSON.stringify({id:i,method:m,params:p}));});
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:'http://localhost:3001/'}); await sleep(2000);
  const expr=`(() => {
    const menu=document.getElementById('menu'); const hud=document.getElementById('hud'); const lb=document.getElementById('leaderboard'); const sp=document.getElementById('serverPanel');
    const out={ menuZ: getComputedStyle(menu).zIndex, hudZ: getComputedStyle(hud).zIndex, lbRect: lb.getBoundingClientRect(), spRect: sp.getBoundingClientRect(), overlap: null, pass:false };
    // servers should be in front of leaderboard: menu z > hud z, and serverPanel overlaps leaderboard but paints above
    out.overlapX = Math.max(0, Math.min(out.lbRect.right, out.spRect.right) - Math.max(out.lbRect.left, out.spRect.left));
    out.overlapY = Math.max(0, Math.min(out.lbRect.bottom, out.spRect.bottom) - Math.max(out.lbRect.top, out.spRect.top));
    out.overlap = out.overlapX * out.overlapY;
    out.menuAboveHud = parseInt(out.menuZ) > parseInt(out.hudZ);
    out.pass = out.menuAboveHud && out.overlap > 0; // overlap exists and menu above hud means servers front
    return out;
  })()`;
  const res=await send('Runtime.evaluate',{expression:expr, returnByValue:true});
  console.log(JSON.stringify(res.result.result.value,null,2));
  ws.close(); await fetch(CDP+'/json/close/'+t.id,{method:'PUT'});
  if(!res.result.result.value.pass) process.exit(1);
}
run();
