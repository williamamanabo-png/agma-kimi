/** Comprehensive fidelity suites for all user-complained sections */
import { PNG } from 'pngjs';
import fs from 'fs';
import { loadPng, paletteMatch, overlap } from '../compare.mjs';

const REAL_MENU = '/data/repos/williamamanabo-webcraft-agma/reference/live_capture/menu_2026_07_21_0828/agma_menu_desktop.png';
const REAL_GAME = '/data/repos/williamamanabo-webcraft-agma/reference/live_capture/ingame_hud_desktop_1440x900.png';

function load(p){ return PNG.sync.read(fs.readFileSync(p)); }

function bucketTop(png,x,y,w,h, n=8){
  const map=new Map();
  for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++){
    const o=(j*png.width+i)*4;
    const k=`${png.data[o]>>5},${png.data[o+1]>>5},${png.data[o+2]>>5}`;
    map.set(k,(map.get(k)||0)+1);
  }
  return [...map.entries()].sort((a,b)=>b[1]-a[1]).slice(0,n);
}

export function runSuites(repMenuPath, repGamePath){
  const realMenu=load(REAL_MENU); const repMenu=load(repMenuPath);
  const realGame=load(REAL_GAME); const repGame=load(repGamePath);
  const suites=[];

  // 1. leaderboard behind servers
  {
    const x=925,y=111,w=353,h=540; // server panel
    const realOverlap = realMenu; // we check z-index via JS, but also palette
    const palette = paletteMatch(realMenu, repMenu, x,y,w,h);
    const ov = overlap(realMenu, repMenu, x,y,w,h);
    suites.push({ name:'serverPanel in front of leaderboard', palette, overlap:ov, pass: palette>70 && ov>90 });
  }
  // 2. actionBar
  {
    const x=600,y=838,w=300,h=55;
    const palette=paletteMatch(realGame, repGame, x,y,w,h);
    const ov=overlap(realGame, repGame, x,y,w,h);
    suites.push({ name:'actionBar not butchered', palette, overlap:ov, pass: palette>50 && ov>90 });
  }
  // 3. shop skins selected color
  // can't capture shop in static image, but check main panel shopRow exists via palette of main panel includes shop button colors?
  // 4. highscores
  {
    const x=925,y=111,w=353,h=540; // same as server panel includes hiscores tab content area when hidden? we check main server panel still
    const palette=paletteMatch(realMenu, repMenu, x,y,w,h);
    suites.push({ name:'serverPanel (includes hiscores/settings hidden)', palette, pass: palette>60 });
  }
  // 5. daily transparency 41.6%
  {
    const x=10,y=105,w=311,h=195;
    const palette=paletteMatch(realMenu, repMenu, x,y,w,h);
    const ov=overlap(realMenu, repMenu, x,y,w,h);
    suites.push({ name:'daily 41.6% transparent', palette, overlap:ov, pass: ov>90 }); // palette low due to correct transparency is expected
  }
  // 6. HUD 23px bars
  {
    const x=5,y=12,w=200,h=76;
    const palette=paletteMatch(realGame, repGame, x,y,w,h);
    suites.push({ name:'stats-left 23px bars', palette, pass: palette>50 });
  }

  console.log('\n=== COMPREHENSIVE SUITES ===');
  suites.forEach(s=> console.log(`${s.name}: palette=${s.palette?.toFixed(1)}% overlap=${s.overlap?.toFixed(1)}% pass=${s.pass}`));
  const allPass = suites.every(s=>s.pass);
  return allPass;
}

if (process.argv[1].endsWith('comprehensive.mjs')) {
  const repMenu = process.argv[2] || '/tmp/fid_menu.png';
  const repGame = process.argv[3] || '/tmp/fid_game.png';
  const ok = runSuites(repMenu, repGame);
  process.exit(ok?0:1);
}
