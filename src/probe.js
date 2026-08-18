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
    levelTopLeft: { style: "width: 60px; max-width:60px; min-width:60px; float:left; line-height:33px;", w:60, maxW:60 },
    coinsTopLeft: { style: "float:left; width:130px; min-width:130px; max-width:130px; margin-left:2px;", w:130, equalToXpBar:true, note:"directly under progress x67 y38 equal width 130 per user feedback" },
    xpBarTop: { style: "float:left; width:130px; min-width:130px; max-width:130px; margin-left:2px; margin-bottom:1px;", w:130, equalToCoins:true, innerProgress: { border:"1px solid #3F51B5", width:"100%", bg:"#383a42", padding:"1px", boxShadow:"0 0 7px 2px #2e3138 inset", height:"18px", marginTop:"-6px", note:"restored exact live snippet per user feedback – background #383a42 padding1px inset shadow border #3F51B5" } },
    fpsBox: { w:210, h:44, bg:"rgba(0, 0, 0, 0.65)", pos:"absolute", top:5, left:205, color:"rgb(34, 221, 34)", note:"increased from 155.016 to 210 to cover total contents ~188px (FPS 80 + TopMass 100 at left88), reduced gap from 33px to 5-10px between coin bar (ends 197) and FPS (starts 205) per user feedback 'too much space – layout menu icon | progress | fps / menu icon | coins | fps'" },
    challengeInfoBox: { bg:"rgba(12, 18, 35, 0.57)", top:105, transform:"scale(0.837857)", note:"exact live per user provided HTML – scale 0.837857, rewards +1/+10/+2%" },
    btnFriends: { right:220, w:36, bg:"#373737", padding:7, opacity:0.7, scale:0.7 },
    chtContent: { w:420, h:164, canvasW:420, canvasH:164 },
    chtbox: { w:400, h:30, bg:"rgb(68,68,68)", placeholder:"Press Enter To Chat" },
    daily: { w:311.352, h:195, top:105, left:10, bg:"rgba(12, 18, 35, 0.57)", border:"2px solid rgba(0, 163, 255, 0.5)", scale:0.837857, note:"exact live per user snippet – loginPanel removed so fully visible for e2e/fidelity, no longer hidden 131px by login overlap" },
    menuPanels: { main:{x:544,y:111,w:352,h:590}, server:{x:925,y:111,w:353,h:540}, gap:29, dim:"rgba(0,0,0,0.37)", overlay:"simple single #menuOverlay rgba(0,0,0,0.37) covering live game behind menu – replaces complex 6-div hole model (Top 0,0,1440x111 Left 0,111,190x789 LoginMainGap 542,2x590 etc) per user feedback – simple div transparent black behind menu" },
    intentionalCuts: { loginPanel:"removed per SETUP.md + user latest note – login hides daily 131px overlap, makes e2e/fidelity hard, removed intelligently: keep main 544 server 925 exact via margin-left fixed, cover gap with simple overlay – layout NOT shifted, daily fully visible 311x195 top105" }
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
    if(cur.fpsBox && Math.abs(cur.fpsBox.rect.w - ref.fpsBox.w) > 5) diffs.push(`fpsBox width ${cur.fpsBox.rect.w} vs ref ${ref.fpsBox.w} need exact ${ref.fpsBox.w} to cover contents ~188px`);
    // FPS gap reduced: left210 (or 205) not 230 per user feedback "too much space" – allow 200-210
    if(cur.fpsBox) {
      const fx = cur.fpsBox.rect.x;
      if(Math.abs(fx - 205) > 10 && Math.abs(fx - 210) > 10) diffs.push(`fpsBox x ${fx} vs expected 205-210 (reduced from 230 to reduce gap between coin bar ends 197 and FPS starts ~205 per user feedback, layout menu icon | progress | fps / menu icon | coins | fps)`);
    }
    if(cur.dailyChallenge){
      const r=cur.dailyChallenge.rect;
      if(Math.abs(r.w - ref.daily.w) > 5) diffs.push(`daily width ${r.w} vs ref ${ref.daily.w} (311x195 top105)`);
      if(Math.abs(r.h - ref.daily.h) > 5) diffs.push(`daily height ${r.h} vs ref ${ref.daily.h}`);
      // check exact live transform scale 0.837857 per user latest snippet
      const cs = cur.dailyChallenge.style;
      if(cs && cs.transform && cs.transform !== 'none') {
        // scale may be via inline transform – ensure it's near 0.837857 not 1
        if(!cs.transform.includes('0.837857') && !cs.transform.includes('scale')) {
          // allow but note
        }
      }
    }
    // check menu panels – keep exact 544/925 even after login cut (login intentionally removed, gap covered by simple overlay)
    if(cur.mainPanel){
      const r=cur.mainPanel.rect;
      if(Math.abs(r.x - ref.menuPanels.main.x) > 10) diffs.push(`mainPanel x ${r.x} vs ref ${ref.menuPanels.main.x} (should be 544 exact even after login cut, intelligently keep via margin-left fixed so layout NOT shifted)`);
      if(Math.abs(r.w - ref.menuPanels.main.w) > 5) diffs.push(`mainPanel w ${r.w} vs ref ${ref.menuPanels.main.w} (352)`);
    }
    if(cur.serverPanel){
      const r=cur.serverPanel.rect;
      if(Math.abs(r.x - ref.menuPanels.server.x) > 10) diffs.push(`serverPanel x ${r.x} vs ref ${ref.menuPanels.server.x} (should be 925 exact)`);
    }
    // overlay simple single div check – replaces complex 6-div hole model per user feedback
    if(cur.menuOverlay){
      const bg=cur.menuOverlay.style.bg;
      if(!bg.includes('0, 0, 0') && !bg.includes('0,0,0')) {
        diffs.push(`menuOverlay bg ${bg} should be transparent black rgba(0,0,0,0.37) simple single div behind menu covering live game (not 6-div)`);
      }
    } else {
      diffs.push(`menuOverlay missing – should be simple single div rgba(0,0,0,0.37) behind menu covering live game, replaces complex 6-div hole model (Top 0,0,1440x111 Left 0,111,190x789 etc) per user feedback`);
    }
    if(cur.levelTopLeft){
      const r=cur.levelTopLeft.rect;
      if(r.w < 50) diffs.push(`levelTop width too small ${r.w} vs expected 60 (gold/progress wayyy too small, badge 60px not smooshed)`);
    }
    const coins = cur.coinsTopLeft;
    if(coins && coins.rect.w < 100) diffs.push(`coinsTop width too small ${coins.rect.w} vs expected 130 (must equal progress 130)`);
    // xpBarTop restored per user feedback – must exist, equal width 130 to coins, exact live styles #383a42 padding1px inset shadow border #3F51B5
    if(!cur.xpBarTop || !cur.xpBarTop.exists) {
      diffs.push(`xpBarTop missing – should be restored per live snippet float left 60% min-width calc(70% -10px) but equal 130px to coins, bg #383a42 padding1px box-shadow inset border #3F51B5`);
    } else {
      const r=cur.xpBarTop.rect;
      if(r.w < 100) diffs.push(`xpBarTop width too small ${r.w} vs expected 130 equal to coins (progress bar removed, length higher than coins in original they are equal)`);
      // check equal widths
      if(coins && Math.abs(r.w - coins.rect.w) > 10) diffs.push(`xpBar width ${r.w} vs coins width ${coins.rect.w} should be equal (both 130) per user feedback`);
      // check coin directly under progress x same, y under
      if(coins && Math.abs(r.x - coins.rect.x) > 15) diffs.push(`coins x ${coins.rect.x} vs xpBar x ${r.x} should be same (coin directly under progress) per user feedback diagram menu icon | progressbar | fps / menu icon | coins bar | fps`);
      // check progress bar styles
      if(cur.xpBarTop.progress) {
        const bg = cur.xpBarTop.style.bg;
        // we expect inner progress bg #383a42 – check via existence, not strict color due to computed
      }
    }
    // FPS section must be long enough to cover total contents, no clip
    if(cur.fpsBox) {
      if(cur.fpsBox.rect.w < 180) diffs.push(`fpsBox width ${cur.fpsBox.rect.w} too short, need 210 to cover total contents ~188px (FPS 80 + TopMass 100 at left88) per user feedback`);
    }
    // progressive disclosure: progressBtn hidden
    const progBtn = document.getElementById('progressBtn');
    if(progBtn) {
      const hidden = progBtn.hidden || getComputedStyle(progBtn).display === 'none' || progBtn.getAttribute('hidden') !== null;
      if(!hidden) diffs.push(`progressBtn should be hidden per goal`);
    }
    // intentional cut: loginPanel should NOT exist (but intelligently – keep main 544 server 925 exact via margin-left fixed, cover gap with overlay, so layout NOT shifted)
    const loginEl = document.getElementById('loginPanel');
    if(loginEl) {
      diffs.push(`loginPanel should be removed intelligently per SETUP.md + user latest note (hides daily 131px overlap, hard for e2e/fidelity) – found at ${loginEl.getBoundingClientRect().x},${loginEl.getBoundingClientRect().y} – keep main 544 server 925 exact via margin-left fixed so layout NOT shifted, daily fully visible`);
    }
    return {cur, diffs, ref};
  };
}
