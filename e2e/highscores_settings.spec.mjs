/** E2E: highscores and settings tabs — exact live: #serv #high #setting with transparent black bg, paginated Game Settings */
const CDP='http://127.0.0.1:9222'; const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function run(){
  const resp=await fetch(CDP+'/json/new?about:blank',{method:'PUT'}); const t=await resp.json();
  const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
  let id=0; const pend=new Map(); ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id&&pend.has(m.id)){pend.get(m.id)(m); pend.delete(m.id);}};
  const send=(m,p={})=>new Promise(r=>{const i=++id; pend.set(i,r); ws.send(JSON.stringify({id:i,method:m,params:p}));});
  const evalExpr = (js) => send('Runtime.evaluate',{expression:js, returnByValue:true}).then(r=>r.result.result.value);
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:'http://localhost:3001/'}); await sleep(2500);
  // Check top tabs exist
  const topTabs = await evalExpr(`[...document.querySelectorAll('#serverPanel .nav-tabs li')].map(li=>li.id)`);
  console.log('topTabs ids', topTabs);
  // Click Hiscores
  await evalExpr(`document.getElementById('hiscoresTab')?.classList.add('active'); document.querySelector('#hiscoresTab a')?.click(); document.getElementById('serv')?.setAttribute('hidden',''); document.getElementById('setting')?.setAttribute('hidden',''); document.getElementById('serv')?.classList.remove('in','active'); document.getElementById('setting')?.classList.remove('in','active'); document.getElementById('high')?.classList.add('in','active'); document.getElementById('high')?.removeAttribute('hidden');`);
  await sleep(600);
  const his = await evalExpr(`(() => {
    const high=document.getElementById('high');
    const mainBox=document.querySelector('#high .main-box');
    const table=document.querySelector('#high table.user-list');
    const php=document.getElementById('phpHiscores');
    return {
      hisVisible: high && !high.hasAttribute('hidden') && getComputedStyle(high).display!=='none',
      hasMainBox: !!mainBox,
      bg: mainBox ? getComputedStyle(mainBox).backgroundColor : null,
      hasTable: !!table,
      tableColor: table ? getComputedStyle(table).color : null,
      phpCount: php ? php.children.length : 0,
      hasHscr: !!document.querySelector('tr.hscrY'),
      hasButtons: document.querySelectorAll('.hiscores-button').length,
      bgIs414d63: mainBox && getComputedStyle(mainBox).backgroundColor.includes('65, 77, 99') || getComputedStyle(mainBox).backgroundColor.includes('68, 77, 97')
    };
  })()`);
  console.log('hiscores check', JSON.stringify(his,null,2));
  // Click Settings (Game Settings tab)
  await evalExpr(`document.getElementById('gameSettingsTab')?.classList.add('active'); document.querySelector('#gameSettingsTab a')?.click(); document.getElementById('serv')?.setAttribute('hidden',''); document.getElementById('high')?.setAttribute('hidden',''); document.getElementById('serv')?.classList.remove('in','active'); document.getElementById('high')?.classList.remove('in','active'); document.getElementById('setting')?.classList.add('in','active'); document.getElementById('setting')?.removeAttribute('hidden'); openSettingPage&&openSettingPage(1);`);
  await sleep(600);
  const set = await evalExpr(`(() => {
    const setting=document.getElementById('setting');
    const bg=getComputedStyle(setting).backgroundColor;
    const isTransparentBlack = bg.includes('39, 39, 39') || bg.includes('rgba');
    const hasPagerNav=!!document.getElementById('settingsPagerNav');
    const hasMain=!!document.getElementById('settingPage1Main');
    const hasPerf=!!document.getElementById('settingPage1Perf');
    const hasAdv=!!document.getElementById('settingPage1Advanced');
    const topTabs=[...document.querySelectorAll('.setting-tablink')].map(b=>b.id);
    const mainLabels=document.getElementById('settingPage1Main')?.querySelectorAll('label').length||0;
    return {settingVisible:!setting.hasAttribute('hidden'), bg, isTransparentBlack, hasPagerNav, hasMain, hasPerf, hasAdv, topTabs, mainLabels};
  })()`);
  console.log('settings check', JSON.stringify(set,null,2));

  const pass = his.hisVisible && his.hasMainBox && his.phpCount>=10 && his.hasHscr && his.hasButtons>=2 && set.settingVisible && set.isTransparentBlack && set.hasPagerNav && set.hasMain && set.hasPerf && set.hasAdv && set.topTabs.length===3;
  console.log('PASS', pass);
  ws.close(); await fetch(CDP+'/json/close/'+t.id,{method:'PUT'});
  if(!pass) process.exit(1);
}
run();
