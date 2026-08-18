import { loadPng, paletteMatch, pixelOverlap } from './compare.mjs';
import fs from 'fs';
const REF='/data/repos/williamamanabo-webcraft-agma/reference/live_capture';
const CDP='http://127.0.0.1:9222';
const sleep=m=>new Promise(r=>setTimeout(r,m));
async function cap(){
  const c=await (await fetch(CDP+'/json/new?about:blank',{method:'PUT'})).json();
  const ws=new WebSocket(c.webSocketDebuggerUrl); let id=0; const pend=new Map();
  ws.onmessage=e=>{ const m=JSON.parse(e.data); if(m.id&&pend.has(m.id)){pend.get(m.id)(m); pend.delete(m.id);} };
  await new Promise(r=>ws.onopen=r);
  const send=(mt,p={})=>new Promise(r=>{const i=++id; pend.set(i,r); ws.send(JSON.stringify({id:i,method:mt,params:p}));});
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:'http://localhost:3001/'}); await new Promise(r=>setTimeout(r,2500));
  await send('Runtime.evaluate',{expression:`try{ __setSeed(12346); }catch(e){}`});
  await sleep(1000);
  const s=await send('Page.captureScreenshot',{format:'png'}); fs.writeFileSync('/tmp/fid_game.png', Buffer.from(s.result.data,'base64'));
  ws.close(); await fetch(CDP+`/json/close/${c.id}`,{method:'PUT'}).catch(()=>{});
}
for(let iter=1; iter<=5; iter++){
  await cap();
  const real=loadPng(`${REF}/ingame_hud_desktop_1440x900.png`);
  const rep=loadPng('/tmp/fid_game.png');
  const regs=[
    {name:'Level badge icon 60x50 (menu icon)', x:5, y:12, w:60, h:50, tol:600},
    {name:'XP progress bar 70,12,130,22 equal to coins', x:70, y:12, w:130, h:22, tol:600},
    {name:'Coin bar 70,38,130,24 directly under progress', x:70, y:38, w:130, h:24, tol:600},
    {name:'FPS section 210,5,210,44 covers contents gap10', x:210, y:5, w:210, h:44, tol:600},
  ];
  console.log(`\n--- Top HUD Iter ${iter} ---`);
  let sum=0;
  for(const r of regs){
    const pal=paletteMatch(real, rep, r.x, r.y, r.w, r.h);
    const ov=pixelOverlap(real, rep, r.x, r.y, r.w, r.h, r.tol);
    const score=0.5*pal+0.5*ov;
    sum+=score;
    console.log(`${r.name.padEnd(50)} palette=${(pal*100).toFixed(1)}% overlap=${(ov*100).toFixed(1)}% score=${(score*100).toFixed(1)}%`);
  }
  const avg=sum/regs.length*100;
  console.log(`AVG TOP HUD (icon|progress|coins|fps) SCORE: ${avg.toFixed(1)}% ${avg>=90?'PASS':''}`);
}
