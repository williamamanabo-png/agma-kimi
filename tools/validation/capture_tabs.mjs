import fs from 'node:fs';
const CDP_REPLICA = process.env.CDP ?? 'http://127.0.0.1:9222';
const CDP_LIVE = 'http://127.0.0.1:9224';
const sleep = (ms) => new Promise(r=>setTimeout(r, ms));

async function captureFrom(cdpUrl, label, tabToActivate) {
  const created = await (await fetch(cdpUrl + '/json/new?about:blank', { method: 'PUT' })).json();
  const wsUrl = created.webSocketDebuggerUrl;
  const ws = new WebSocket(wsUrl);
  let id=0; const pend=new Map();
  ws.onmessage = ev=>{ const m=JSON.parse(ev.data); if(m.id && pend.has(m.id)){ pend.get(m.id)(m); pend.delete(m.id);} };
  await new Promise(r=>ws.onopen=r);
  const send = (method, params={})=>new Promise(r=>{ const i=++id; pend.set(i,r); ws.send(JSON.stringify({id:i, method, params})); });
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {width:1440, height:900, deviceScaleFactor:1, mobile:false});
  if (cdpUrl.includes('9224')) {
    // live agma.io — navigate if not already
    await send('Page.navigate', {url:'https://agma.io/'});
  } else {
    await send('Page.navigate', {url:'http://localhost:3001/'});
  }
  await sleep(4000);
  if (cdpUrl.includes('9222')) {
    await send('Runtime.evaluate', {expression:`try{ __setSeed(12345); if(window.game&&window.game.world){const w=window.game.world; w.foods=[]; w.viruses=[]; w.bots=[]; w.ejected=[]; w.populate(); w.botsEnabled=true;} if(window.game&&window.game.camera){window.game.camera.x=5000; window.game.camera.y=5000; window.game.camera.zoom=0.35; window.game.camera.userZoom=1;} window.__freeze&&window.__freeze(); window.__drawFrame&&window.__drawFrame(); }catch(e){}`});
    await sleep(600);
  }
  // Activate tab if requested
  if (tabToActivate) {
    if (cdpUrl.includes('9224')) {
      // live
      if (tabToActivate==='high') {
        await send('Runtime.evaluate', {expression:`document.querySelector('#hiscoresTab a')?.click();`});
      } else if (tabToActivate==='setting') {
        await send('Runtime.evaluate', {expression:`document.querySelector('#gameSettingsTab a')?.click();`});
      } else if (tabToActivate==='serv') {
        await send('Runtime.evaluate', {expression:`document.querySelector('a[href="#serv"]')?.click();`});
      }
    } else {
      // replica
      if (tabToActivate==='high') {
        await send('Runtime.evaluate', {expression:`document.querySelector('#hiscoresTab a')?.click(); document.getElementById('hiscoresTab')?.classList.add('active'); document.querySelector('#hiscoresTab a')?.classList.add('active'); document.getElementById('serv')?.classList.remove('in','active'); document.getElementById('serv')?.setAttribute('hidden',''); document.getElementById('setting')?.classList.remove('in','active'); document.getElementById('setting')?.setAttribute('hidden',''); document.getElementById('high')?.classList.add('in','active'); document.getElementById('high')?.removeAttribute('hidden'); document.getElementById('gameSettingsTab')?.classList.remove('active'); document.querySelector('#gameSettingsTab a')?.classList.remove('active'); document.querySelector('li.width-33.tab-radius.active')?.classList.remove('active');`});
      } else if (tabToActivate==='setting') {
        await send('Runtime.evaluate', {expression:`document.querySelector('#gameSettingsTab a')?.click(); document.getElementById('gameSettingsTab')?.classList.add('active'); document.querySelector('#gameSettingsTab a')?.classList.add('active'); document.getElementById('serv')?.classList.remove('in','active'); document.getElementById('serv')?.setAttribute('hidden',''); document.getElementById('high')?.classList.remove('in','active'); document.getElementById('high')?.setAttribute('hidden',''); document.getElementById('setting')?.classList.add('in','active'); document.getElementById('setting')?.removeAttribute('hidden'); document.getElementById('hiscoresTab')?.classList.remove('active'); document.querySelector('#hiscoresTab a')?.classList.remove('active');`});
      }
    }
    await sleep(800);
  }
  const shot = await send('Page.captureScreenshot', {format:'png'});
  fs.writeFileSync(`/tmp/${label}_${tabToActivate||'default'}.png`, Buffer.from(shot.result.data,'base64'));
  console.log(`saved /tmp/${label}_${tabToActivate||'default'}.png`);
  // also crop server panel region for quick diff
  ws.close();
}

await captureFrom(CDP_REPLICA, 'rep', 'serv');
await captureFrom(CDP_REPLICA, 'rep', 'high');
await captureFrom(CDP_REPLICA, 'rep', 'setting');
try { await captureFrom(CDP_LIVE, 'live', 'serv'); } catch(e){ console.log('live serv failed', e.message); }
try { await captureFrom(CDP_LIVE, 'live', 'high'); } catch(e){ console.log('live high failed', e.message); }
try { await captureFrom(CDP_LIVE, 'live', 'setting'); } catch(e){ console.log('live setting failed', e.message); }
console.log('done');
