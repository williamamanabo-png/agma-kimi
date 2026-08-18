import fs from 'fs';
import { loadPng, paletteMatch, pixelOverlap } from './compare.mjs';
const REF='/data/repos/williamamanabo-webcraft-agma/reference/live_capture';
const CDP='http://127.0.0.1:9222';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function capture(){
  const created=await (await fetch(CDP+'/json/new?about:blank',{method:'PUT'})).json();
  const ws=new WebSocket(created.webSocketDebuggerUrl);
  let id=0; const pend=new Map();
  ws.onmessage=ev=>{ const m=JSON.parse(ev.data); if(m.id&&pend.has(m.id)){pend.get(m.id)(m); pend.delete(m.id);} };
  await new Promise(r=>ws.onopen=r);
  const send=(method,params={})=>new Promise(r=>{ const i=++id; pend.set(i,r); ws.send(JSON.stringify({id:i,method,params})); });
  const shot=async(path)=>{ const s=await send('Page.captureScreenshot',{format:'png'}); fs.writeFileSync(path,Buffer.from(s.result.data,'base64')); };
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:'http://localhost:3001/'}); await sleep(2500);
  await send('Runtime.evaluate',{expression:`try{ __setSeed(12346); }catch(e){}`});
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:1000,y:350});
  await sleep(1000);
  await shot('/tmp/fid_game.png');
  ws.close();
  await fetch(CDP+`/json/close/${created.id}`,{method:'PUT'}).catch(()=>{});
}
let best=0, iter=0;
while(best < 90 && iter < 20){
  await capture();
  const real=loadPng(`${REF}/ingame_hud_desktop_1440x900.png`);
  const rep=loadPng('/tmp/fid_game.png');
  const regions=[
    {name:'Level badge icon 60x50', x:5, y:12, w:60, h:50, tol:600},
    {name:'XP progress bar 70,12,130,22 equal', x:70, y:12, w:130, h:22, tol:600},
    {name:'Coin bar 70,28,130,24 under progress', x:70, y:28, w:130, h:24, tol:600},
    {name:'FPS section 210,5,210,44 covers contents gap10', x:210, y:5, w:210, h:44, tol:600},
    {name:'Top-left cluster 5,12,205,44 (icon+progress+coins)', x:5, y:12, w:205, h:44, tol:600},
  ];
  console.log(`\n--- Iter ${++iter} ---`);
  let sum=0;
  for(const r of regions){
    const pal=paletteMatch(real, rep, r.x, r.y, r.w, r.h);
    const ov=pixelOverlap(real, rep, r.x, r.y, r.w, r.h, r.tol);
    const score=0.5*pal+0.5*ov;
    sum+=score;
    console.log(`${r.name.padEnd(50)} palette=${(pal*100).toFixed(1)}% overlap=${(ov*100).toFixed(1)}% score=${(score*100).toFixed(1)}%`);
  }
  const avg=sum/regions.length*100;
  console.log(`AVG TOP HUD SCORE: ${avg.toFixed(1)}%`);
  best=avg;
  if(best >= 90) { console.log(`\n*** PASS ${best.toFixed(1)}% >=90 ***`); break; }
}
