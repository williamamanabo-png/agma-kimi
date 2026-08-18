/** E2E: minions/bots opens https://agma.io/bots.php?camp=5 new tab */
const CDP='http://127.0.0.1:9222'; const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function run(){
  const resp=await fetch(CDP+'/json/new?about:blank',{method:'PUT'}); const t=await resp.json();
  const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
  let id=0; const pend=new Map(); ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id&&pend.has(m.id)){pend.get(m.id)(m); pend.delete(m.id);}};
  const send=(m,p={})=>new Promise(r=>{const i=++id; pend.set(i,r); ws.send(JSON.stringify({id:i,method:m,params:p}));});
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  // Intercept window.open
  await send('Page.navigate',{url:'http://localhost:3001/'}); await sleep(2000);
  await send('Runtime.evaluate',{expression:`
    window.__openedUrls=[];
    const orig=window.open;
    window.open=(url,target)=>{ window.__openedUrls.push({url,target}); return null; };
  `});
  await send('Runtime.evaluate',{expression:`document.getElementById('shopBtn').click()`}); await sleep(600);
  await send('Runtime.evaluate',{expression:`document.querySelector('[data-shop=\"minions\"]').click()`}); await sleep(800);
  const expr=`(() => {
    const out={ opened: window.__openedUrls, hasBotsUrl: window.__openedUrls.some(u=>u.url.includes('agma.io/bots.php')), pass:false };
    out.pass = out.hasBotsUrl;
    return out;
  })()`;
  const res=await send('Runtime.evaluate',{expression:expr, returnByValue:true});
  console.log(JSON.stringify(res.result.result.value,null,2));
  ws.close(); await fetch(CDP+'/json/close/'+t.id,{method:'PUT'});
  if(!res.result.result.value.pass) process.exit(1);
}
run();
