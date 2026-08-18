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

await capture();
const realGame=loadPng(`${REF}/ingame_hud_desktop_1440x900.png`);
const repGame=loadPng('/tmp/fid_game.png');

const regions=[
  {name:'stats top fpsBox 210x44 left230', x:230, y:5, w:210, h:44, tol:600},
  {name:'stats left level+coins+xpBar 15,0,192,100', x:15, y:0, w:192, h:100, tol:600},
  {name:'levelBadge 60x50', x:5, y:12, w:60, h:50, tol:600},
  {name:'xpBarTop 130x~18', x:67, y:14, w:130, h:18, tol:600},
  {name:'coinsTopLeft 130x24', x:67, y:39, w:130, h:24, tol:600},
];

let totalPal=0, totalScore=0;
for(const r of regions){
  const pal=paletteMatch(realGame, repGame, r.x, r.y, r.w, r.h);
  const ov=pixelOverlap(realGame, repGame, r.x, r.y, r.w, r.h, r.tol);
  const score=0.5*pal+0.5*ov;
  totalPal+=pal; totalScore+=score;
  console.log(`${r.name} palette=${(pal*100).toFixed(1)}% overlap=${(ov*100).toFixed(1)}% score=${(score*100).toFixed(1)}%`);
}
console.log(`AVG palette ${(totalPal/regions.length*100).toFixed(1)}% score ${(totalScore/regions.length*100).toFixed(1)}%`);
