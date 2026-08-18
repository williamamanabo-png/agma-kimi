const CDP='http://127.0.0.1:9222';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function run(){
  const resp=await fetch(CDP+'/json/new?about:blank',{method:'PUT'}); const t=await resp.json();
  const ws=new WebSocket(t.webSocketDebuggerUrl); let id=0; const pend=new Map();
  ws.onmessage=e=>{ const m=JSON.parse(e.data); if(m.id&&pend.has(m.id)){pend.get(m.id)(m); pend.delete(m.id);} };
  await new Promise(r=>ws.onopen=r);
  const send=(m,p={})=>new Promise(r=>{ const i=++id; pend.set(i,r); ws.send(JSON.stringify({id:i,method:m,params:p})); });
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:'http://localhost:3001/'}); await sleep(2500);
  await send('Runtime.evaluate',{expression:`try{ __setSeed(12346); }catch(e){}`});
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:1000,y:350}); await sleep(800);
  const expr=`
  (()=>{ 
    const out={};
    const ids=['levelTopLeft','level2','xpBarTop','coinsTopLeft','fpsBox','statsTop','innerBoxDashboard2'];
    for(const id of ids){
      const el=document.getElementById(id)||document.querySelector('.'+id);
      if(!el) { out[id]=null; continue; }
      const r=el.getBoundingClientRect();
      const cs=getComputedStyle(el);
      out[id]={x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height), bg:cs.backgroundColor, display:cs.display, opacity:cs.opacity, transform:cs.transform, marginLeft:cs.marginLeft};
      if(id==='levelTopLeft') out[id].inline=el.getAttribute('style');
      if(id==='xpBarTop'){
        const prog=el.querySelector('.progress');
        const bar=el.querySelector('#sr-progress-bar');
        out[id].prog=prog?{w:Math.round(prog.getBoundingClientRect().width),h:Math.round(prog.getBoundingClientRect().height), bg:getComputedStyle(prog).backgroundColor, display:getComputedStyle(prog).display}:null;
        out[id].bar=bar?{w:Math.round(bar.getBoundingClientRect().width),h:Math.round(bar.getBoundingClientRect().height)}:null;
      }
      if(id==='coinsTopLeft'){
        const prog=el.querySelector('.progress');
        const bar=el.querySelector('.progress-bar-coins');
        out[id].prog=prog?{w:Math.round(prog.getBoundingClientRect().width),h:Math.round(prog.getBoundingClientRect().height), bg:getComputedStyle(prog).backgroundColor}:null;
        out[id].bar=bar?{w:Math.round(bar.getBoundingClientRect().width),h:Math.round(bar.getBoundingClientRect().height), bg:getComputedStyle(bar).backgroundColor}:null;
      }
    }
    return JSON.stringify(out);
  })()
  `;
  const res=await send('Runtime.evaluate',{expression:expr});
  console.log(res.result.result.value);
  ws.close(); await fetch(CDP+`/json/close/${t.id}`,{method:'PUT'}).catch(()=>{});
}
run();
