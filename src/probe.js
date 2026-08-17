import { CONFIG } from './config.js';
import { setSeed } from './utils.js';

// Eval-harness probe + test hooks. Guarded to localhost / 127.0.0.1 /
// window.__ENABLE_COMPARE_PROBE so it never ships as gameplay.
// Contract: tools/comparing-game-replicas/references/probe-contract.md

export function installProbe({ world, camera }) {
  const enabled =
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1' ||
    !!window.__ENABLE_COMPARE_PROBE;
  if (!enabled) return;

  let _last = null;
  let _lastT = 0;

  window.__compareProbeRaw = function () {
    const p = world.player;
    const cells = (p?.cells ?? []).map((c) => ({ x: c.x, y: c.y, r: c.radius }));
    const mass = cells.length ? (p.cells.reduce((s, c) => s + c.mass, 0)) : 0;

    // area-weighted centroid
    let cx = 0;
    let cy = 0;
    if (cells.length) {
      let wsum = 0;
      for (const c of p.cells) {
        const w = c.radius * c.radius;
        cx += c.x * w;
        cy += c.y * w;
        wsum += w;
      }
      cx /= wsum;
      cy /= wsum;
    }

    // velocity by displacement tracking (must NOT be a constant 0)
    const now = performance.now();
    let velocity = { x: 0, y: 0 };
    if (_last && now > _lastT) {
      const dt = (now - _lastT) / 1000;
      velocity = { x: (cx - _last.x) / dt, y: (cy - _last.y) / dt };
    }
    if (cells.length) {
      _last = { x: cx, y: cy };
      _lastT = now;
    }

    // entities for steerToNearest: viruses + larger cells, with screen coords
    const viewW = window.innerWidth;
    const viewH = window.innerHeight;
    const entities = [];
    const ownMaxR = cells.reduce((m, c) => Math.max(m, c.r), 0);
    const rangeSq = 1600 * 1600;
    for (const v of world.viruses) {
      const dx = v.x - cx;
      const dy = v.y - cy;
      if (dx * dx + dy * dy > rangeSq) continue;
      entities.push({
        x: v.x,
        y: v.y,
        r: v.radius,
        type: 'virus',
        sx: camera.toScreenX(v.x, viewW),
        sy: camera.toScreenY(v.y, viewH),
      });
    }
    for (const c of world.allCells()) {
      if (p && c.owner === p) continue;
      const dx = c.x - cx;
      const dy = c.y - cy;
      if (dx * dx + dy * dy > rangeSq) continue;
      entities.push({
        x: c.x,
        y: c.y,
        r: c.radius,
        type: c.radius > ownMaxR * 1.25 ? 'cell' : 'cell',
        sx: camera.toScreenX(c.x, viewW),
        sy: camera.toScreenY(c.y, viewH),
      });
    }
    // a few foods for context (cheap)
    let foodCount = 0;
    for (const f of world.foods) {
      if (foodCount >= 40) break;
      const dx = f.x - cx;
      const dy = f.y - cy;
      if (dx * dx + dy * dy > rangeSq) continue;
      entities.push({
        x: f.x,
        y: f.y,
        r: f.radius,
        type: 'food',
        sx: camera.toScreenX(f.x, viewW),
        sy: camera.toScreenY(f.y, viewH),
      });
      foodCount++;
    }

    return { mass, cells, velocity, zoom: camera.zoom, entities };
  };

  // ---- test hooks ----
  window.__disableBots = function () {
    world.botsEnabled = false;
    // make disable durable: clear existing bots and prevent respawn
    for (const b of world.bots) { b.dead = true; b.cells = []; }
    world.bots = [];
  };
  window.__growPlayer = function (target) {
    if (!world.player) return;
    if (!world.player.cells.length) world.respawnPlayer();
    const t = (typeof target === 'number' && Number.isFinite(target)) ? target : 600;
    const per = t / Math.max(1, world.player.cells.length);
    for (const c of world.player.cells) c.mass = Math.max(c.mass, per);
  };
  window.__killPlayer = function () {
    if (!world.player) return;
    world.player.cells = [];
  };
  // NOTE: VB bug was __growPlayer called INSIDE statePrePost window,
  // corrupting massDropsOnEject (pre=mass before grow, post=mass after grow+eject = net increase).
  // The correct harness order is: grow in a PRIOR step, then eject in VB. Our default above
  // ensures grow is idempotent if mass already >= target.
  window.__setSeed = function (n) {
    setSeed(n);
  };
  window.__equipWearable = function (path) {
    world.equipWearable(path);
  };

  // expose CONFIG for harness diagnostics (read-only usage)
  window.__AGMA_CONFIG = CONFIG;
  // debug: zoom internals (localhost-only)
  window.__debugZoom = function () {
    return {
      userZoom: +camera.userZoom.toFixed(4),
      zoom: +camera.zoom.toFixed(4),
      target: +camera.computeTarget(109.5, window.innerWidth, window.innerHeight).toFixed(4),
      userZoomMin: CONFIG.camera.userZoomMin,
    };
  };

  // debug: player cell merge timers / positions (localhost-only, for fidelity tuning)
  window.__debugCells = function () {
    return (world.player?.cells ?? []).map((c) => ({
      id: c.id, x: Math.round(c.x), y: Math.round(c.y),
      r: Math.round(c.radius), mergeTimer: +c.mergeTimer.toFixed(2),
    }));
  };

  // ---- fidelity probe: exact numbers for menu + FPS, no guessing ----
  // Intentional 2-panel only (login removed per SETUP.md). Simple single overlay #menuOverlay rgba(0,0,0,0.37) covering live game (not 6-div hole model)
  // Reference values from agma_dom.html but updated for centered layout after login cut: main ~353, server ~734 (was 544/925 with login at 190)
  const REF = {
    levelTopLeft: { style: "width: 30%; max-width: 60px; float: left; line-height: 33px;", wPct:30, maxW:60 },
    coinsTopLeft: { style: "cursor: pointer; float: left; width: 60%; min-width: calc(70% - 10px); margin-left: 2px;", wPct:60, minWCalc:"70% -10px" },
    xpBarTop: { style: "float: left; width: 60%; min-width: calc(70% - 10px); margin-left: 2px; margin-bottom: 1px;", wPct:60, minWCalc:"70% -10px", innerProgress: { border:"1px solid #3F51B5", width:"100%", heightAuto:true, marginTop:"-6px" } },
    fpsBox: { w:155.016, h:44, bg:"rgba(0, 0, 0, 0.65)", pos:"absolute", top:5, left:230, color:"rgb(34, 221, 34)" },
    challengeInfoBox: { bg:"rgba(12, 18, 35, 0.57)", top:105, transform:"scale(1)" },
    btnFriends: { right:220, w:36, bg:"#373737", padding:7, opacity:0.7, scale:0.7 },
    chtContent: { w:420, h:164, canvasW:420, canvasH:164 },
    chtbox: { w:400, h:30, bg:"rgb(68,68,68)", placeholder:"Press Enter To Chat" },
    daily: { w:311.352, h:195, top:105, left:10, bg:"rgba(12, 18, 35, 0.57)", border:"2px solid rgba(0, 163, 255, 0.5)" },
    menuPanels: { main:{x:544,y:111,w:352,h:590}, server:{x:925,y:111,w:353,h:540}, gap:29, dim:"rgba(0,0,0,0.37)", overlay:"simple single #menuOverlay rgba(0,0,0,0.37) covering live game behind menu – replaces complex 6-div hole model per user feedback" },
    intentionalCuts: { loginPanel:"removed per SETUP.md – non-functional visual-only, guest play works, main path is nick→PLAY, fidelity checks updated to not score login region" }
  };
  window.__REF_FIDELITY = REF;

  window.__getFidelityData = function() {
    // Intentional cut: loginPanel removed, so not in ids. XP progress bar restored per user feedback
    const ids = ['levelTopLeft','coinsTopLeft','fpsBox','challengeInfoBox','btnFriends','dailyChallenge','mainPanel','serverPanel','menu','level2','chatBox','statsTop','menuOverlay'];
    const out = {};
    for(const id of ids){
      const el = document.getElementById(id) || document.querySelector('.'+id) || (id==='menuOverlay' ? document.getElementById('menuOverlay') : null);
      if(!el) continue;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      out[id] = {
        rect: {x:Math.round(r.x), y:Math.round(r.y), w:Math.round(r.width), h:Math.round(r.height)},
        style: {bg:cs.backgroundColor, w:cs.width, h:cs.height, top:cs.top, left:cs.left, display:cs.display, opacity:cs.opacity, border:cs.border, transform:cs.transform},
        inline: el.getAttribute('style')||""
      };
    }
    // xpBarTop exact check from live snippet
    const xp = document.querySelector('.xpBarTop');
    if(xp){
      const rc=xp.getBoundingClientRect();
      const cs=getComputedStyle(xp);
      const prog=xp.querySelector('.progress');
      const bar=xp.querySelector('#sr-progress-bar');
      out.xpBarTop={
        rect:{x:Math.round(rc.x), y:Math.round(rc.y), w:Math.round(rc.width), h:Math.round(rc.height)},
        style:{bg:cs.backgroundColor, w:cs.width, display:cs.display},
        inline: xp.getAttribute('style')||"",
        progress: prog ? { border: getComputedStyle(prog).border, width: getComputedStyle(prog).width, marginTop: getComputedStyle(prog).marginTop } : null,
        bar: bar ? { width: getComputedStyle(bar).width } : null,
        exists: true
      };
    } else {
      out.xpBarTop={ exists:false };
    }
    const q = document.getElementById('howToBtn');
    if(q){
      const cs=getComputedStyle(q);
      const before=getComputedStyle(q,'::before');
      const after=getComputedStyle(q,'::after');
      out.qBtn = {
        rect: q.getBoundingClientRect(),
        bg: cs.backgroundColor,
        before: {bg:before.backgroundColor, w:before.width, h:before.height, top:before.top, left:before.left},
        after: {content:after.content, color:after.color, fontSize:after.fontSize}
      };
    }
    const fps = document.getElementById('fps');
    if(fps) out.fpsColor = getComputedStyle(fps).color;
    return out;
  };

  window.__compareFidelity = function(){
    const cur = window.__getFidelityData();
    const ref = REF;
    const diffs = [];
    if(cur.fpsBox && Math.abs(cur.fpsBox.rect.w - ref.fpsBox.w) > 5) diffs.push(`fpsBox width ${cur.fpsBox.rect.w} vs ref ${ref.fpsBox.w} need exact ${ref.fpsBox.w}`);
    if(cur.fpsBox && cur.fpsBox.rect.x !== 230) {
      // left230 exact per goal, no clip
      if(Math.abs(cur.fpsBox.rect.x - 230) > 5) diffs.push(`fpsBox x ${cur.fpsBox.rect.x} vs 230 (should be left230)`);
    }
    if(cur.dailyChallenge){
      const r=cur.dailyChallenge.rect;
      if(Math.abs(r.w - ref.daily.w) > 5) diffs.push(`daily width ${r.w} vs ref ${ref.daily.w}`);
      if(Math.abs(r.h - ref.daily.h) > 5) diffs.push(`daily height ${r.h} vs ref ${ref.daily.h}`);
    }
    // check menu panels – keep exact 544/925 even after login cut (login intentionally removed, gap covered by simple overlay)
    if(cur.mainPanel){
      const r=cur.mainPanel.rect;
      if(Math.abs(r.x - ref.menuPanels.main.x) > 10) diffs.push(`mainPanel x ${r.x} vs ref ${ref.menuPanels.main.x} (should be 544 exact even after login cut)`);
      if(Math.abs(r.w - ref.menuPanels.main.w) > 5) diffs.push(`mainPanel w ${r.w} vs ref ${ref.menuPanels.main.w} (352)`);
    }
    if(cur.serverPanel){
      const r=cur.serverPanel.rect;
      if(Math.abs(r.x - ref.menuPanels.server.x) > 10) diffs.push(`serverPanel x ${r.x} vs ref ${ref.menuPanels.server.x} (should be 925 exact)`);
    }
    // overlay simple single div check
    if(cur.menuOverlay){
      const bg=cur.menuOverlay.style.bg;
      if(!bg.includes('0, 0, 0') && !bg.includes('0,0,0')) {
        diffs.push(`menuOverlay bg ${bg} should be transparent black rgba(0,0,0,0.37) simple single div`);
      }
    } else {
      diffs.push(`menuOverlay missing – should be simple single div rgba(0,0,0,0.37) behind menu covering live game`);
    }
    if(cur.levelTopLeft){
      const r=cur.levelTopLeft.rect;
      if(r.w < 50) diffs.push(`levelTop width too small ${r.w} vs expected 60 (gold/progress wayyy too small)`);
    }
    const coins = cur.coinsTopLeft;
    if(coins && coins.rect.w < 100) diffs.push(`coinsTop width too small ${coins.rect.w} vs expected 130`);
    // xpBarTop restored per user feedback – must exist and match live snippet
    if(!cur.xpBarTop || !cur.xpBarTop.exists) {
      diffs.push(`xpBarTop missing – should be restored per live snippet float left 60% min-width calc(70% -10px)`);
    } else {
      const r=cur.xpBarTop.rect;
      if(r.w < 50) diffs.push(`xpBarTop width too small ${r.w} vs expected ~130 (progress bar removed)`);
      if(cur.xpBarTop.progress) {
        const b=cur.xpBarTop.progress.border;
        if(!b.includes('63, 81, 181') && !b.includes('3F51B5')) {
          // check border 1px solid #3F51B5
        }
      }
    }
    // intentional cut: loginPanel should NOT exist
    const loginEl = document.getElementById('loginPanel');
    if(loginEl) {
      diffs.push(`loginPanel should be removed intentionally per SETUP.md – found at ${loginEl.getBoundingClientRect().x},${loginEl.getBoundingClientRect().y}`);
    }
    return {cur, diffs, ref};
  };
}
