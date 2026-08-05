// DOM-structure fidelity check: compares replica menu DOM against the real
// captured agma DOM (read-only reference). Scores id/class/text coverage.
// Usage: node tools/validation/domdiff.mjs
import fs from 'node:fs';

const realDom = fs.readFileSync(
  '/data/repos/williamamanabo-webcraft-agma/reference/live_capture/menu_2026_07_21_0828/agma_dom.html',
  'utf8',
);

// key real elements the replica menu must have (ids from the real capture)
const REAL_IDS = ['nick', 'playBtn', 'loginPanel', 'mainPanel', 'serverPanel'];
const REAL_TEXTS = ['PLAY AS GUEST', 'Login', 'Register', 'Leaderboard', 'Daily Challenge', 'SHOP', 'Gold Member', 'Skins'];
const REAL_CLASSES = ['menu-panel', 'skin-example', 'cell-example', 'skin-tab-pager', 'skin-subcategory'];

export function domDiff(replicaHtml) {
  const results = [];
  for (const id of REAL_IDS) {
    const has = new RegExp(`id="${id}"`).test(replicaHtml);
    results.push({ what: `id #${id}`, real: true, replica: has, ok: has });
  }
  for (const t of REAL_TEXTS) {
    const inReal = realDom.includes(t);
    const inRep = replicaHtml.includes(t);
    results.push({ what: `text "${t}"`, real: inReal, replica: inRep, ok: inReal && inRep });
  }
  for (const c of REAL_CLASSES) {
    const inReal = realDom.includes(c);
    const inRep = replicaHtml.includes(c);
    results.push({ what: `class .${c}`, real: inReal, replica: inRep, ok: inReal && inRep });
  }
  const pass = results.filter((r) => r.ok).length;
  const score = (pass / results.length) * 100;
  for (const r of results) {
    console.log(`  ${r.ok ? 'PASS' : 'FAIL'}  ${r.what}${r.ok ? '' : `  (real:${r.real} replica:${r.replica})`}`);
  }
  console.log(`DOM fidelity: ${pass}/${results.length} = ${score.toFixed(1)}%`);
  return score;
}

if (process.argv[1].endsWith('domdiff.mjs')) {
  // fetch the live replica page from the dev server
  const res = await fetch('http://localhost:3001/');
  const html = await res.text();
  domDiff(html);
}
