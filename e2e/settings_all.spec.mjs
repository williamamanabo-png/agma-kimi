/** E2E: settings pagination + interactivity + ingame effect — transparent black bg like rest of panels */
const CDP='http://127.0.0.1:9222'; const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function run(){
  const resp=await fetch(CDP+'/json/new?about:blank',{method:'PUT'}); const t=await resp.json();
  const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
  let id=0; const pend=new Map(); ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id&&pend.has(m.id)){pend.get(m.id)(m); pend.delete(m.id);}};
  const send=(m,p={})=>new Promise(r=>{const i=++id; pend.set(i,r); ws.send(JSON.stringify({id:i,method:m,params:p}));});
  const evalExpr = (js) => send('Runtime.evaluate',{expression:js, returnByValue:true}).then(r=>r.result.result.value);
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:'http://localhost:3001/'}); await sleep(2500);

  const out={};

  // 1. Check server panel top tabs structure (exact live)
  out.topTabs = await evalExpr(`(() => {
    const tabs=[...document.querySelectorAll('#serverPanel .nav-tabs li')].map(li=>({
      id:li.id, classes:li.className, aHref:li.querySelector('a')?.getAttribute('href'), aText:li.querySelector('a')?.textContent.trim(), active:li.classList.contains('active')
    }));
    return tabs;
  })()`);
  console.log('topTabs', JSON.stringify(out.topTabs,null,2));

  // 2. Switch to Settings tab (gameSettingsTab)
  await evalExpr(`(() => { document.querySelector('#gameSettingsTab a')?.click(); document.getElementById('gameSettingsTab')?.classList.add('active'); document.querySelector('#gameSettingsTab a')?.classList.add('active'); document.getElementById('serv')?.setAttribute('hidden',''); document.getElementById('high')?.setAttribute('hidden',''); document.getElementById('serv')?.classList.remove('in','active'); document.getElementById('high')?.classList.remove('in','active'); document.getElementById('setting')?.classList.add('in','active'); document.getElementById('setting')?.removeAttribute('hidden'); openSettingPage&&openSettingPage(1); return true; })()`);
  await sleep(800);

  out.settingVisible = await evalExpr(`!!document.getElementById('setting') && !document.getElementById('setting').hasAttribute('hidden') && getComputedStyle(document.getElementById('setting')).display!=='none'`);
  out.settingBg = await evalExpr(`getComputedStyle(document.getElementById('setting')).backgroundColor`);
  console.log('setting visible', out.settingVisible, 'bg', out.settingBg);
  // Check transparent black like rest (.menu-panel rgba 39,39,39,0.72)
  out.bgIsTransparentBlack = await evalExpr(`(() => {
    const bg=getComputedStyle(document.getElementById('setting')).backgroundColor;
    // should be rgba 39,39,39,0.72 or similar transparent black
    const m=bg.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+),?\\s*([\\d.]+)?\\)/);
    if(!m) return {bg, match:false};
    const r=parseInt(m[1]), g=parseInt(m[2]), b=parseInt(m[3]), a=m[4]?parseFloat(m[4]):1;
    const isDark = r<=60 && g<=60 && b<=60;
    const isTransparent = a<1;
    return {bg, r,g,b,a, isDarkTransparentBlack: isDark && isTransparent, isTransparentBlack: (r===39&&g===39&&b===39) || (isDark&&isTransparent)};
  })()`);
  console.log('bg check', JSON.stringify(out.bgIsTransparentBlack,null,2));

  // 3. Top setting tabs User/Game/Controls
  out.settingTopTabs = await evalExpr(`[...document.querySelectorAll('.setting-tablink')].map(b=>({id:b.id, text:b.textContent.trim(), active:b.classList.contains('active')}))`);
  console.log('settingTopTabs', out.settingTopTabs);

  // 4. Game Settings pagination 3 pages
  out.pager = await evalExpr(`(() => {
    const nav=document.getElementById('settingsPagerNav');
    return {exists:!!nav, prevDisabled:document.getElementById('settingsPagePrev')?.disabled, nextDisabled:document.getElementById('settingsPageNext')?.disabled, idx:document.getElementById('settingsPageIndex')?.textContent, total:document.getElementById('settingsPageTotal')?.textContent};
  })()`);
  console.log('pager initial', out.pager);

  const checkPage1Main = await evalExpr(`(() => {
    const main=document.getElementById('settingPage1Main');
    return {exists:!!main, display:getComputedStyle(main).display, hasDark:!!main.querySelector('#cDark'), hasFancyGrid:!!main.querySelector('#cFancyGrid'), hasSkins:!!main.querySelector('#cSkins'), hasRestore:!!main.querySelector('#restoreBtn'), labelCount:main.querySelectorAll('label').length};
  })()`);
  console.log('page1Main', checkPage1Main);

  // 5. Navigate to Page 2 Perf
  await evalExpr(`document.getElementById('settingsPageNext')?.click();`);
  await sleep(600);
  out.pagerPage2 = await evalExpr(`({idx:document.getElementById('settingsPageIndex')?.textContent, mainDisp:getComputedStyle(document.getElementById('settingPage1Main')).display, perfDisp:getComputedStyle(document.getElementById('settingPage1Perf')).display, hasBurst:!!document.getElementById('cPerfBurstMode'), hasFoodSlider:!!document.getElementById('oPerfEjectedCap'), hasInventory:!!document.getElementById('oInventoryScale')})`);
  console.log('pager page2', out.pagerPage2);

  // 6. Page 3 Advanced
  await evalExpr(`document.getElementById('settingsPageNext')?.click();`);
  await sleep(600);
  out.pagerPage3 = await evalExpr(`({idx:document.getElementById('settingsPageIndex')?.textContent, advDisp:getComputedStyle(document.getElementById('settingPage1Advanced')).display, hasSlowMotion:!!document.getElementById('cSlowMotion'), hasGraphics:!!document.getElementById('oGraphics'), hasMapBorder:!!document.getElementById('cMapBorder')})`);
  console.log('pager page3', out.pagerPage3);

  // 7. Back to page 1
  await evalExpr(`document.getElementById('settingsPagePrev')?.click(); document.getElementById('settingsPagePrev')?.click();`);
  await sleep(600);

  // 8. Interactivity: toggle a checkbox and check body class + localStorage
  out.interactive = await evalExpr(`(() => {
    const cDark=document.getElementById('cDark');
    const before=cDark.checked;
    cDark.click();
    const after=cDark.checked;
    const hasClass=document.body.classList.contains('dark-theme');
    const saved=JSON.parse(localStorage.getItem('agma_settings')||'{}');
    const hasSaved=saved.hasOwnProperty('cDark');
    // toggle back
    cDark.click();
    return {before, after, hasClass, hasSaved, savedVal:saved['cDark']};
  })()`);
  console.log('interactive cDark', out.interactive);

  // 9. Slider interactivity
  out.slider = await evalExpr(`(() => {
    const slider=document.getElementById('customEjectAmount');
    const valEl=document.getElementById('customEjectAmountValue');
    const before=slider.value;
    slider.value='4';
    slider.dispatchEvent(new Event('input', {bubbles:true}));
    const after=slider.value;
    const displayed=valEl.textContent;
    return {before, after, displayed};
  })()`);
  console.log('slider', out.slider);

  // 10. Ingame effect: set Show Names off should add no-names class
  out.ingame = await evalExpr(`(() => {
    const cNames=document.getElementById('cNames');
    const initialHasNoNames=document.body.classList.contains('no-names');
    // turn off
    if(cNames.checked) cNames.click();
    const hasNoNamesAfterOff=document.body.classList.contains('no-names');
    // turn back on
    if(!cNames.checked) cNames.click();
    const hasNoNamesAfterOn=document.body.classList.contains('no-names');
    return {initialHasNoNames, hasNoNamesAfterOff, hasNoNamesAfterOn};
  })()`);
  console.log('ingame effect', out.ingame);

  // 11. Restore Defaults
  out.restore = await evalExpr(`(() => {
    const btn=document.getElementById('restoreBtn');
    if(!btn) return {exists:false};
    btn.click();
    const cDark=document.getElementById('cDark');
    const cFancyGrid=document.getElementById('cFancyGrid');
    return {exists:true, cDarkChecked:cDark.checked, cFancyGridChecked:cFancyGrid.checked};
  })()`);
  console.log('restore', out.restore);

  // 12. Top tabs switching: Controls (settingPage2) and User Settings (settingPage3)
  await evalExpr(`openSettingPage(2);`);
  await sleep(500);
  out.controlsTab = await evalExpr(`({page2Disp:getComputedStyle(document.getElementById('settingPage2')).display, hasHotkeys:!!document.querySelector('.hotkey-input')})`);
  console.log('controlsTab', out.controlsTab);
  await evalExpr(`openSettingPage(3);`);
  await sleep(500);
  out.userTab = await evalExpr(`({page3Disp:getComputedStyle(document.getElementById('settingPage3')).display, hasOnline:!!document.getElementById('cVisibilityStatus')})`);
  console.log('userTab', out.userTab);

  // Final pass logic
  out.pass = out.settingVisible &&
    out.bgIsTransparentBlack?.isTransparentBlack &&
    out.settingTopTabs?.length===3 &&
    out.pager?.exists && out.pager?.total==='3' &&
    checkPage1Main?.hasDark && checkPage1Main?.hasRestore &&
    out.pagerPage2?.hasBurst && out.pagerPage2?.hasFoodSlider &&
    out.pagerPage3?.hasSlowMotion && out.pagerPage3?.hasGraphics &&
    out.interactive?.after!==out.interactive?.before &&
    out.slider?.displayed==='4' &&
    out.ingame?.hasNoNamesAfterOff===true &&
    out.controlsTab?.hasHotkeys && out.userTab?.hasOnline;

  console.log('FINAL PASS', out.pass, JSON.stringify(out,null,2));
  ws.close(); await fetch(CDP+'/json/close/'+t.id,{method:'PUT'});
  if(!out.pass) process.exit(1);
}
run();
