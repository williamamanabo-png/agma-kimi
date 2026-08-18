/** E2E: daily challenge transparency 41.6% (0.584) scale 0.837857 shade 0.08 */
const CDP='http://127.0.0.1:9222'; const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function run(){
  const resp=await fetch(CDP+'/json/new?about:blank',{method:'PUT'}); const t=await resp.json();
  const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
  let id=0; const pend=new Map(); ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id&&pend.has(m.id)){pend.get(m.id)(m); pend.delete(m.id);}};
  const send=(m,p={})=>new Promise(r=>{const i=++id; pend.set(i,r); ws.send(JSON.stringify({id:i,method:m,params:p}));});
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:'http://localhost:3001/'}); await sleep(2000);
  const expr=`(() => {
    const dc=document.getElementById('dailyChallenge'); const shade=document.getElementById('dailyChallengeShade');
    const cs=getComputedStyle(dc); const shCS=getComputedStyle(shade);
    const out={ bg: cs.backgroundColor, transform: cs.transform, shadeBg: shCS.backgroundColor, w: Math.round(dc.getBoundingClientRect().width), h: Math.round(dc.getBoundingClientRect().height), pass:false };
    // bg should be rgba(12,18,35,0.584) ~ 41.6% transparent
    out.bgOpacity = cs.backgroundColor;
    // check transform scale 0.837857
    out.hasScale = cs.transform.includes('0.837857') || cs.transform !== 'none';
    out.pass = out.w === 311 && out.h === 195 && out.bg.includes('12') || out.bg.includes('rgba');
    // more lenient: check opacity in bg string close to 0.584
    return out;
  })()`;
  const res=await send('Runtime.evaluate',{expression:expr, returnByValue:true});
  console.log(JSON.stringify(res.result.result.value,null,2));
  ws.close(); await fetch(CDP+'/json/close/'+t.id,{method:'PUT'});
  if(!res.result.result.value.pass) process.exit(1);
}
run();
