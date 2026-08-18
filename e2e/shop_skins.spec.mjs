/** E2E: shop skins color tiles show selected color */
const CDP='http://127.0.0.1:9222'; const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function run(){
  const resp=await fetch(CDP+'/json/new?about:blank',{method:'PUT'}); const t=await resp.json();
  const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
  let id=0; const pend=new Map(); ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id&&pend.has(m.id)){pend.get(m.id)(m); pend.delete(m.id);}};
  const send=(m,p={})=>new Promise(r=>{const i=++id; pend.set(i,r); ws.send(JSON.stringify({id:i,method:m,params:p}));});
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:'http://localhost:3001/'}); await sleep(2000);
  await send('Runtime.evaluate',{expression:`document.getElementById('shopBtn').click()`}); await sleep(800);
  await send('Runtime.evaluate',{expression:`document.querySelector('[data-shop=\"skins\"]').click()`}); await sleep(800);
  const expr=`(() => {
    const tiles=document.querySelectorAll('.skin-container');
    const firstColorTile = Array.from(tiles).find(td => {
      const img=td.querySelector('img');
      return img && img.style.backgroundColor;
    });
    const out={ tileCount: tiles.length, hasColorTile: !!firstColorTile, firstBg: firstColorTile ? firstColorTile.querySelector('img').style.backgroundColor : null, pass:false };
    // try select first color skin and check selected shows checkmark and preserves bg
    if (firstColorTile) {
      const btn=firstColorTile.querySelector('button');
      if (btn) btn.click();
      const sel=document.querySelector('.skin-container.selected');
      out.afterSel=!!sel; out.selHasCheck=!!document.querySelector('.skin-container.selected::after') || !!sel?.classList.contains('selected');
      if (sel) {
        const img=sel.querySelector('img');
        out.selBg=img ? (img.style.backgroundColor || getComputedStyle(img).backgroundColor) : null;
        out.selBorder=getComputedStyle(sel).borderColor;
      }
      out.pass = out.hasColorTile && out.afterSel && out.selBg && out.selBg !== 'rgba(0, 0, 0, 0)' && out.selBg !== '';
    }
    return out;
  })()`;
  const res=await send('Runtime.evaluate',{expression:expr, returnByValue:true});
  console.log(JSON.stringify(res.result.result.value,null,2));
  ws.close(); await fetch(CDP+'/json/close/'+t.id,{method:'PUT'});
  if(!res.result.result.value.pass) process.exit(1);
}
run();
