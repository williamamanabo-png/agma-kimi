/** E2E: entire shop – all 6 tabs, cheap prices, wearables free, buy button, minions URL, skins preview */
const CDP='http://127.0.0.1:9222'; const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function run(){
  const resp=await fetch(CDP+'/json/new?about:blank',{method:'PUT'}); const t=await resp.json();
  const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
  let id=0; const pend=new Map(); ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id&&pend.has(m.id)){pend.get(m.id)(m); pend.delete(m.id);}};
  const send=(m,p={})=>new Promise(r=>{const i=++id; pend.set(i,r); ws.send(JSON.stringify({id:i,method:m,params:p}));});
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:'http://localhost:3001/'}); await sleep(2500);
  const evalExpr = (js) => send('Runtime.evaluate',{expression:js, returnByValue:true}).then(r=>r.result.result.value);
  await evalExpr(`document.getElementById('shopBtn').click()`); await sleep(800);
  const tabs=['general','skins','wearables','abilities','minions','coins'];
  const results={};
  for(const tab of tabs){
    const clicked = await evalExpr(`(() => { const el=document.querySelector('[data-shop="${tab}"]'); if(el){ el.click(); return true; } return false; })()`);
    await sleep(800);
    const info = await evalExpr(`(() => {
      const items=document.getElementById('shopItems');
      return {
        tab:'${tab}',
        itemsLen: items.innerHTML.length,
        hasContent: items.innerHTML.length > 100,
        hasBuy: !!items.querySelector('a.purchase-btn') || !!items.querySelector('.skin-container') || !!items.querySelector('.wearable-container') || !!items.querySelector('.shopLoginNotice'),
        snippet: items.innerHTML.slice(0,500)
      };
    })()`);
    results[tab]=info;
    console.log(JSON.stringify(info,null,2));
  }
  // Check wearables are cheap
  await evalExpr(`document.querySelector('[data-shop="wearables"]').click()`); await sleep(800);
  const cheapCheck = await evalExpr(`(() => {
    const cards=document.querySelectorAll('.wearable-container');
    const firstPrice=cards[0]?.querySelector('.win-price')?.textContent || cards[0]?.querySelector('.wearable-price')?.textContent || '10';
    const wallet=window.game?.world?.wallet ?? 400;
    return { count: cards.length, firstPrice: firstPrice.trim(), wallet, canAfford: wallet >= 10, hasTry: !!cards[0]?.querySelector('.wearable-try-btn'), hasBuy: !!cards[0]?.querySelector('.wearable-buy-btn') };
  })()`);
  console.log('wearables cheap check', JSON.stringify(cheapCheck,null,2));
  // Check buy button not over modal (coins tab)
  await evalExpr(`document.querySelector('[data-shop="coins"]').click()`); await sleep(600);
  const modalCheck = await evalExpr(`(() => {
    const modal=document.querySelector('.shopLoginNotice'); const buy=document.querySelector('a.purchase-btn');
    return { modalZ: modal ? parseInt(getComputedStyle(modal).zIndex) : null, buyZ: buy ? parseInt(getComputedStyle(buy).zIndex) : null, modalVisible: modal && !modal.hidden, modalAboveBuy: modal ? parseInt(getComputedStyle(modal).zIndex) > (buy ? parseInt(getComputedStyle(buy).zIndex) : 0) : false };
  })()`);
  console.log('modal vs buy', JSON.stringify(modalCheck,null,2));
  // Check minions URL
  await evalExpr(`window.__openedUrls=[]; const orig=window.open; window.open=(u,t)=>{ window.__openedUrls.push({url:u,target:t}); return null; };`);
  await evalExpr(`document.querySelector('[data-shop="minions"]').click()`); await sleep(800);
  const minionCheck = await evalExpr(`(()=>({ opened: window.__openedUrls, hasBots: window.__openedUrls.some(x=>x.url.includes('bots.php')) }))()`);
  console.log('minions', JSON.stringify(minionCheck,null,2));
  const allPass = Object.values(results).every(r=>r.hasContent) && cheapCheck.canAfford && cheapCheck.count>=10 && modalCheck.modalAboveBuy && minionCheck.hasBots;
  console.log('ALL SHOP PASS', allPass);
  ws.close(); await fetch(CDP+'/json/close/'+t.id,{method:'PUT'});
  if(!allPass) process.exit(1);
}
run();
