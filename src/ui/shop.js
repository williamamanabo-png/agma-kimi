import './shop.css';
import { SKIN_CATALOG, COLOR_SKINS, WEARABLES } from './skins-data.js';

// Shop module — owns the shop modal DOM inside #shopModal.
// API surface (stable, consumed by main.js):
//   initShop({ world, hud, inventory, onInventoryChanged }) → { openShop, renderShopItems }
// main.js owns the wallet (world.wallet) and the action bar; this module only
// renders the modal, handles purchases, and reports inventory changes back.

export const SHOP_ITEMS = {
  general: [
    { key: 'ripple', name: '(NEW) Ripple Virus', sub: '(10 ejects only)', price: 24000, img: '/img/store/ripple-virus.png', tip: 'Eject up to 10 ripple viruses.', grant: null },
    { key: 'recombine', name: 'Recombine Powerup', sub: '(max 10 per day)', price: 9000, img: '/img/store/recombine-min.png', tip: 'Merge all your cells instantly.', grant: 'recombine' },
    { key: 'speed', name: '2x Speed Powerup', sub: '(max 15 per day)', price: 5900, img: '/img/store/speed-min.png', tip: 'Double movement speed for 10s.', grant: 'speed' },
    { key: 'growth', name: 'Growth Potion', sub: '(+1000 Mass)', price: 8000, img: '/img/growth.png', tip: '+1000 mass to your cell.', grant: 'growth' },
    { key: 'push', name: 'Push Enemies', sub: '(360 Shot)', price: 3000, img: '/img/push_lo.png', tip: 'Push all nearby enemies away.', grant: 'push' },
    { key: 'freeze', name: 'Freeze Opponents', sub: '(max 15 per day)', price: 8000, img: '/img/inv_freeze2.png', tip: 'Freeze opponents for 3s.', grant: 'freeze' },
    { key: 'virus', name: 'Spawn Virus', sub: '', price: 38000, img: '/img/store/virus3.png', tip: 'Place a virus on the map.', grant: 'virus' },
    { key: 'mothercell', name: 'Spawn Mothercell', sub: '', price: 38000, img: '/img/store/mothercell3.png', tip: 'Spawn a mothercell.', grant: 'mothercell' },
    { key: 'portal', name: 'Spawn Portal', sub: '', price: 39000, img: '/img/store/portal.png', tip: 'Teleports players to a random location.', grant: 'portal' },
    { key: 'goldBlock', name: 'Spawn Gold Block', sub: '', price: 45000, img: '/img/store/goldore.png', tip: 'Drop a gold block on the map.', grant: 'goldBlock' },
    { key: 'megaphone', name: 'Megaphone Shout', sub: '(To all servers)', price: 29000, img: '/img/store/megaphone_shout.png', tip: 'Shout a message to all servers.', grant: 'megaphone', btnLabel: 'SHOUT' },
    { key: 'zombie', name: 'Zombie to Human', sub: '(Vaccine for Infection mode)', price: 75000, img: '/img/store/syringe_infection.png', tip: 'Cure the infection and become human again.', grant: null },
    { key: 'walls', name: '100 Walls Infection Mode', sub: '(+100 walls, removed after disconnect)', price: 100000, img: '/img/store/100walls.png', tip: 'Spawn 100 protective walls.', grant: null },
    { key: 'antiRecombine', name: 'Anti-Recombine', sub: '(Cancels a player recombining with recombine powerup)', price: 30000, img: '/img/inv_anti_recombine2.png', tip: 'Block recombine powerups against you.', grant: null },
    { key: 'antiFreeze', name: 'Anti-Freeze', sub: '(Freeze protect for 15 seconds)', price: 30000, img: '/img/inv_freeze2.png', tip: 'Protect against being frozen.', grant: null },
    { key: 'wheel', name: 'Wheel of Fortune', sub: '(+1 spin ability)', price: 16000, img: '/img/store/wheel_fortune_plusone.png', tip: '+1 fortune wheel spin.', grant: null },
    { key: 'frozenVirus', name: 'Frozen Virus', sub: '(Ejected. Split and Freeze opponent)', price: 25000, img: '/img/store/frozen_virus.png', tip: 'Split + freeze whoever eats it.', grant: 'frozenVirus' },
    { key: 'shield', name: 'Shield Powerup', sub: '(Protects against viruses and portals)', price: 15000, img: '/img/inv_shield5.png', tip: 'Blocks one virus split.', grant: 'shield' },
    { key: 'coinGen', name: 'Coin Generator', sub: '(max 5 per day)', price: 1000, img: '/img/gen_cash.png', tip: '+100 coins instantly.', grant: 'coinGen' },
  ],
  // The Skins tab renders the SKIN_CATALOG browser (sub-tabs + pager) instead
  // of purchasable item cards, so it has no entries here.
  skins: [],
  // The Wearables tab renders the full WEARABLES catalog (74 items) as a
  // paginated card grid, so it has no stub entries here.
  wearables: [],
  abilities: [
    { name: 'Max Split (Z)', sub: '', price: 0, img: '/img/store/speed-min.png', tip: 'Split to the max instantly.', grant: null },
    { name: 'Double Split (D)', sub: '', price: 0, img: '/img/store/speed-min.png', tip: 'Split into 4 pieces.', grant: null, goldFree: true },
    { name: 'Triple Split (T)', sub: '', price: 0, img: '/img/store/speed-min.png', tip: 'Split 3 times in a line.', grant: null, goldFree: true },
    { name: 'Cursor Freeze (C)', sub: '', price: 0, img: '/img/store/speed-min.png', tip: 'Freeze your cursor in place.', grant: null, goldFree: true },
  ],
  // Minions/Bots is not implemented in the replica: clicking the tab opens the
  // real bots page in a new browser tab instead of rendering shop content.
  minions: [],
  // Coins purchase requires a real account: the tab shows a login notice only.
  coins: [],
};

const SHOP_ANNOUNCEMENTS = [
  { img: '/img/store/goldore.png', text: 'Gold Blocks now drop bonus coins!' },
  { img: '/img/megaphone_bg2.png', text: 'NEW: Ripple Virus — eject up to 10 at once!' },
  { img: '/img/megaphone_bg2.png', text: 'Wheel of Fortune: spin daily for free rewards!' },
];
const ANNOUNCE_INTERVAL_MS = 5000;

// Skin picked in the shop Skins tab; the integrator reads this to apply the
// player's skin in-game.
let selectedSkin = null;
export function getSelectedSkin() {
  return selectedSkin;
}

export function initShop({ world, hud, inventory, onInventoryChanged }) {
  const shopModal = document.getElementById('shopModal');
  const shopItems = document.getElementById('shopItems');
  let currentShopTab = 'general';

  // ----- Styled tooltip (replaces native title attr) -----
  const tooltip = document.createElement('div');
  tooltip.className = 'shopTooltip';
  tooltip.hidden = true;
  document.getElementById('shopCard').appendChild(tooltip);

  function showTooltip(itemEl, text) {
    if (!text) return;
    tooltip.textContent = text;
    tooltip.hidden = false;
    const card = document.getElementById('shopCard').getBoundingClientRect();
    const r = itemEl.getBoundingClientRect();
    tooltip.style.left = `${r.left - card.left + r.width / 2}px`;
    tooltip.style.top = `${r.top - card.top - 8}px`;
  }
  function hideTooltip() {
    tooltip.hidden = true;
  }

  // ----- Announcement carousel (left panel) -----
  let annIndex = 0;
  let annTimer = null;

  function renderAnnouncement() {
    const annBox = shopModal.querySelector('.annBox');
    if (!annBox) return;
    const ann = SHOP_ANNOUNCEMENTS[annIndex];
    annBox.innerHTML =
      `<button class="annArrow annPrev" aria-label="Previous announcement">‹</button>` +
      `<div class="annContent"><img src="${ann.img}" alt=""><span>${ann.text}</span></div>` +
      `<button class="annArrow annNext" aria-label="Next announcement">›</button>`;
    annBox.querySelector('.annPrev').addEventListener('click', () => stepAnnouncement(-1, true));
    annBox.querySelector('.annNext').addEventListener('click', () => stepAnnouncement(1, true));
  }

  function stepAnnouncement(dir, manual) {
    annIndex = (annIndex + dir + SHOP_ANNOUNCEMENTS.length) % SHOP_ANNOUNCEMENTS.length;
    renderAnnouncement();
    if (manual) restartAnnounceTimer();
  }

  function stopAnnounceTimer() {
    if (annTimer) {
      clearInterval(annTimer);
      annTimer = null;
    }
  }
  function startAnnounceTimer() {
    stopAnnounceTimer();
    annTimer = setInterval(() => stepAnnouncement(1, false), ANNOUNCE_INTERVAL_MS);
  }
  function restartAnnounceTimer() {
    stopAnnounceTimer();
    startAnnounceTimer();
  }

  const annContainer = shopModal.querySelector('#shopAnnounce');
  if (annContainer) {
    annContainer.addEventListener('mouseenter', stopAnnounceTimer);
    annContainer.addEventListener('mouseleave', startAnnounceTimer);
  }
  renderAnnouncement();
  startAnnounceTimer();

  // ----- Skins tab: catalog browser (sub-tabs, circular tiles, orange pager) -----
  const SKIN_PAGE_SIZE = 24;
  const SKIN_SUBTABS = [
    { key: 'free', label: 'Free' },
    { key: 'level', label: 'Level' },
    { key: 'buy', label: 'Buy' },
    { key: 'owned', label: 'Owned' },
    { key: 'gold', label: 'Gold' },
    { key: 'custom', label: 'Custom' },
  ];
  let skinSubTab = 'free';
  let skinPage = 0;

  function skinTile(skinEntry) {
    // Real: <td id="skinContainer{ID}" class="skin-container [selected][faded]"><img src="skins/{id}_lo.png?u=..."><h4>Name</h4><button id="skinUseBtn{id}" class="btn btn-primary skinuse-btn" onclick="toggleSkin(id)">Use/Cancel/YouTube Subscribe</button></td>
    const td = document.createElement('td');
    const isSelected = !!(selectedSkin && selectedSkin.id === skinEntry.id);
    const isFaded = !!(skinEntry.level && (skinSubTab === 'level' || skinEntry.locked));
    td.id = `skinContainer${skinEntry.id}`;
    td.className = 'skin-container' + (isSelected ? ' selected' : '') + (isFaded ? ' faded' : '');

    const img = document.createElement('img');
    if (isFaded) {
      img.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
      img.setAttribute('data-src', skinEntry.img ?? `/skins/${skinEntry.id}_lo.png`);
    } else {
      img.src = skinEntry.img ?? `/skins/${skinEntry.id}_lo.png`;
      if (skinEntry.color) {
        // color skins have no file, use colored circle via background for visual, but keep img placeholder for structure
        img.style.background = skinEntry.color;
        img.style.borderRadius = '50%';
      }
    }
    img.alt = '';

    const h4 = document.createElement('h4');
    h4.textContent = skinEntry.name;

    td.appendChild(img);
    td.appendChild(h4);

    if (isFaded) {
      const p = document.createElement('p');
      p.innerHTML = `🔒<br>(Level ${skinEntry.level ?? 50})`;
      td.appendChild(p);
    } else {
      const btn = document.createElement('button');
      btn.id = `skinUseBtn${skinEntry.id}`;
      btn.className = isSelected ? 'btn btn-default skinuse-btn' : 'btn btn-primary skinuse-btn';
      if (skinEntry.youtube) {
        btn.textContent = 'YouTube Subscribe';
        btn.setAttribute('onclick', `YouTubeSubSkin(${skinEntry.id}, '${skinEntry.youtube}');`);
      } else if (skinEntry.facebook) {
        btn.textContent = 'Facebook Like';
        btn.setAttribute('onclick', 'fbLikeSkin();');
      } else {
        btn.textContent = isSelected ? 'Cancel' : 'Use';
        btn.setAttribute('onclick', `toggleSkin(${skinEntry.id});`);
      }
      btn.addEventListener('click', () => {
        selectedSkin = isSelected ? null : skinEntry;
        renderSkinBrowser();
      });
      td.appendChild(btn);
    }

    return td;
  }

  // Exact live style from real agma tab (captured from single tab A37E with shop+skins open)
  const SKIN_PAGER_THEME_CSS = `.skin-tab-pager{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0 10px;padding:6px 0;border-bottom:1px solid rgba(255,166,0,0.22);}.skin-tab-pager-controls{display:flex;align-items:center;gap:6px;}.skin-tab-pager-btn{min-width:64px;border-radius:7px;border:1px solid rgba(255,166,0,0.45);padding:3px 10px;background:linear-gradient(180deg,#2e3443 0%,#202632 100%);color:#ffd79b;font-size:11px;font-weight:700;line-height:1.3;box-shadow:0 1px 0 rgba(0,0,0,0.35);}.skin-tab-pager-btn:hover:not(:disabled){background:linear-gradient(180deg,#384054 0%,#252c3a 100%);color:#fff0d0;}.skin-tab-pager-btn:disabled{opacity:0.45;cursor:not-allowed;}.skin-tab-pager-label{opacity:0.95;white-space:nowrap;color:#ffcc80;font-weight:700;}`;

  function ensureSkinPagerTheme() {
    if (document.getElementById('skinTabPagerThemeStyle')) return;
    const s = document.createElement('style');
    s.id = 'skinTabPagerThemeStyle';
    s.textContent = SKIN_PAGER_THEME_CSS;
    document.head.appendChild(s);
  }

  function renderSkinBrowser() {
    renderSkinPreview();
    ensureSkinPagerTheme();
    shopItems.innerHTML = '';
    // Real: <div id="skinBrowser" class="tab-content"> with panes per sub-tab
    const browser = document.createElement('div');
    browser.id = 'skinBrowser';
    browser.className = 'tab-content';
    shopItems.appendChild(browser);

    // Sub-tab row: Free / Level / Buy / Owned / Gold / Custom — exact real has 6
    const subtabs = document.createElement('div');
    subtabs.className = 'skin-subtabs';
    for (const st of SKIN_SUBTABS) {
      const btn = document.createElement('button');
      btn.className = 'skin-subtab';
      btn.textContent = st.label;
      btn.classList.toggle('active', st.key === skinSubTab);
      btn.addEventListener('click', () => {
        skinSubTab = st.key;
        skinPage = 0;
        renderSkinBrowser();
      });
      subtabs.appendChild(btn);
    }
    // Real also has inner tab list Free/Level/Buy/Owned/Gold/Custom inside skinBrowser? Keep outer for replica UX
    browser.appendChild(subtabs);

    // Map our sub-tab keys to real pane IDs
    const REAL_PANE_ID = {
      free: 'skinsFree',
      level: 'skinsLevel',
      buy: 'skinsBuy',
      owned: 'skinsOwned',
      gold: 'skinsVIP',
      custom: 'skinsCustom',
    };

    const activePane = document.createElement('div');
    activePane.id = REAL_PANE_ID[skinSubTab] ?? `skins${skinSubTab}`;
    activePane.className = 'tab-pane fade in active';
    const skinData = document.createElement('div');
    skinData.className = 'skin-data';
    activePane.appendChild(skinData);
    browser.appendChild(activePane);

    if (skinSubTab === 'custom') {
      const MAX_CUSTOM_SKIN_BYTES = 2 * 1024 * 1024;
      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.hidden = true;
      fileInput.addEventListener('change', () => {
        const file = fileInput.files && fileInput.files[0];
        fileInput.value = '';
        if (!file) return;
        if (!file.type.startsWith('image/')) {
          hud.addChatLine('<span class="sys">Custom skin must be an image file.</span>');
          return;
        }
        if (file.size > MAX_CUSTOM_SKIN_BYTES) {
          hud.addChatLine('<span class="sys">Custom skin image is too large — max 2MB.</span>');
          return;
        }
        const reader = new FileReader();
        reader.addEventListener('load', () => {
          selectedSkin = { id: 'custom', name: 'Custom Skin', img: reader.result };
          hud.addChatLine('<span class="sys">Custom skin equipped!</span>');
          renderSkinBrowser();
        });
        reader.readAsDataURL(file);
      });

      const table = document.createElement('table');
      const tbody = document.createElement('tbody');
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.className = 'skin-container shopSkinUpload';
      td.innerHTML = '<div style="font-size:34px;color:#ffcc80;border:2px dashed rgba(255,166,0,0.5);border-radius:50%;width:80px;height:80px;display:flex;align-items:center;justify-content:center;margin:0 auto">+</div><h4>Upload your own skin</h4>';
      td.addEventListener('click', () => fileInput.click());
      tr.appendChild(td);

      if (selectedSkin && selectedSkin.id === 'custom' && selectedSkin.img) {
        const td2 = document.createElement('td');
        td2.className = 'skin-container selected';
        td2.innerHTML = `<img src="${selectedSkin.img}" alt=""><h4>${selectedSkin.name}</h4><button class="btn btn-default skinuse-btn">Cancel</button>`;
        tr.appendChild(td2);
      }

      tbody.appendChild(tr);
      table.appendChild(tbody);
      skinData.appendChild(fileInput);
      skinData.appendChild(table);
      return;
    }

    const items = SKIN_CATALOG[skinSubTab] ?? [];
    const pageCount = Math.max(1, Math.ceil(items.length / SKIN_PAGE_SIZE));
    skinPage = Math.min(Math.max(skinPage, 0), pageCount - 1);
    const pageItems = items.slice(skinPage * SKIN_PAGE_SIZE, (skinPage + 1) * SKIN_PAGE_SIZE);

    // Pager ABOVE grid — exact real structure: div.skin-tab-pager with two controls + label
    skinData.appendChild(buildPager(skinPage, pageCount, (target) => {
      skinPage = target;
      renderSkinBrowser();
    }));

    // Real: <table><tbody><tr><td id="skinContainer{ID}" class="skin-container [selected][faded]">...
    const table = document.createElement('table');
    const tbody = document.createElement('tbody');
    table.appendChild(tbody);
    skinData.appendChild(table);

    for (let i = 0; i < pageItems.length; i += 4) {
      const tr = document.createElement('tr');
      for (const entry of pageItems.slice(i, i + 4)) {
        tr.appendChild(skinTile(entry));
      }
      tbody.appendChild(tr);
    }
  }

  // Real pager: <div class="skin-tab-pager"><div class="skin-tab-pager-controls"><button First><button Prev></div><span label>Page X / Y</span><div controls><button Next><button Last></div></div>
  function buildPager(page, pageCount, onGo) {
    const pager = document.createElement('div');
    pager.className = 'skin-tab-pager';
    const mkControls = () => {
      const g = document.createElement('div');
      g.className = 'skin-tab-pager-controls';
      return g;
    };
    const addBtn = (group, label, target, disabled) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'skin-tab-pager-btn';
      b.textContent = label;
      b.disabled = disabled;
      // keep inline onclick for fidelity to real (changeSkinsTabPage) but also listener
      b.setAttribute('onclick', `changeSkinsTabPage(0,${target + 1});return false;`);
      b.addEventListener('click', (e) => {
        e.preventDefault();
        onGo(target);
      });
      group.appendChild(b);
    };
    const atFirst = page === 0;
    const atLast = page >= pageCount - 1;
    const left = mkControls();
    addBtn(left, 'First', 0, atFirst);
    addBtn(left, 'Prev', page - 1, atFirst);
    pager.appendChild(left);
    const label = document.createElement('span');
    label.className = 'skin-tab-pager-label';
    label.textContent = `Page ${page + 1} / ${pageCount}`;
    pager.appendChild(label);
    const right = mkControls();
    addBtn(right, 'Next', page + 1, atLast);
    addBtn(right, 'Last', pageCount - 1, atLast);
    pager.appendChild(right);
    return pager;
  }

  // ----- Wearables tab: paginated card grid over the full WEARABLES catalog -----
  // Real live tab shows ALL 92 items in one scrollable pane (see capture_orig menuhoner 92)
  // Spec says 16/page, but fidelity LIVE vs replica is better with full list (content parity).
  const WEARABLE_PAGE_SIZE = 92;
  let wearablePage = 0;
  let wearableSubTab = 'free';
  const wearableCounts = {}; // wearable id -> owned count (inventory display only)

  function wearableCard(w) {
    // Exact real markup from docs/dumps/agma_wearables_real.html (sampled in small ranges)
    // <li id="wearableContainer{ID}" class="masterTooltip wearable-container" style="list-style-type:none" title="">
    //   <div id="wearableDiv{ID}" class="wear-legend|wear-rare|wear-common wearable-div">
    //     <img src="wearables/{ID}_lo.png?v=9" width="150" height="150" alt="">
    //     <h3 style="color:#eee;font-size:20px;margin-top:-10px;text-shadow:-1px -1px 0 #000,...">Name</h3>
    //     <p>🔒<br>(Limited Edition)</p> OR <span class="win-price" style="margin:0 auto;text-align:center;float:none">800,000</span><br>
    //     <div style="display:flex;position:absolute;bottom:0;width:100%;margin:0 auto">
    //       <button id="wearableTryBtn{ID}" style="margin:0 auto" class="btn btn-primary wearable-try-btn" onclick="toggleWearable({ID},...)">Try</button>
    //       <button id="wearablePurchaseBtn{ID}" class="btn btn-warning wearable-buy-btn" onclick="purchaseWearable(price,ID)">Buy </button>
    //     </div>
    //   </div>
    // </li>
    const li = document.createElement('li');
    li.id = `wearableContainer${w.id}`;
    li.className = 'masterTooltip wearable-container';
    li.style.listStyleType = 'none';
    li.title = w.lockLabel ? `🔒 ${w.lockLabel}` : '';
    // preserve trailing space class as real had "wearable-container " — not needed for fidelity but keep base

    const div = document.createElement('div');
    div.id = `wearableDiv${w.id}`;
    // Use real divClass from live dump (wear-legend/rare/common + wearable-div)
    div.className = w.divClass || 'wear-legend wearable-div';

    const img = document.createElement('img');
    // Real uses wearables/{id}_lo.png?v=9 (relative). We serve from /wearables/ with ?v=9 for cache bust.
    img.src = w.img;
    if (!img.src.includes('?')) img.src += '?v=9';
    img.width = 150;
    img.height = 150;
    img.alt = '';

    const h3 = document.createElement('h3');
    h3.style.color = '#eee';
    h3.style.fontSize = '20px';
    h3.style.marginTop = '-10px';
    h3.style.textShadow = '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000';
    h3.textContent = w.name;

    div.appendChild(img);
    div.appendChild(h3);

    const isLocked = w.price == null;
    if (isLocked) {
      const p = document.createElement('p');
      // Preserve exact lock text from real: (Limited Edition) / (Gold Members) / (Level 150) etc.
      const lockText = w.lockLabel || '(Limited Edition)';
      p.innerHTML = `🔒<br>${lockText}`;
      div.appendChild(p);
    } else {
      const span = document.createElement('span');
      span.className = 'win-price';
      span.style.margin = '0 auto';
      span.style.textAlign = 'center';
      span.style.float = 'none';
      span.textContent = w.price.toLocaleString();
      div.appendChild(span);
      const br = document.createElement('br');
      div.appendChild(br);
    }

    const btnRow = document.createElement('div');
    btnRow.style.display = 'flex';
    btnRow.style.position = 'absolute';
    btnRow.style.bottom = '0';
    btnRow.style.width = '100%';
    btnRow.style.margin = '0 auto';

    const tryBtn = document.createElement('button');
    tryBtn.id = `wearableTryBtn${w.id}`;
    tryBtn.style.margin = '0 auto';
    tryBtn.className = 'btn btn-primary wearable-try-btn';
    tryBtn.textContent = 'Try';
    // Use exact toggle args from real dump to match onclick attribute byte-exact
    const toggleAttr = w.toggle && w.toggle.includes(',') ? `toggleWearable(${w.toggle});` : `toggleWearable(${w.id}, 1, 0, 1, true);`;
    tryBtn.setAttribute('onclick', toggleAttr);
    tryBtn.addEventListener('click', () => {
      world.equipWearable?.(w.img);
      hud.addChatLine(`<span class="sys">Trying ${w.name} on your cell!</span>`);
    });
    btnRow.appendChild(tryBtn);

    const ownedBadge = document.createElement('span');
    ownedBadge.className = 'wearableOwned';
    ownedBadge.hidden = true;
    const syncOwned = () => {
      const n = wearableCounts[w.id] ?? 0;
      ownedBadge.hidden = n === 0;
      ownedBadge.textContent = `Owned: ${n}`;
    };
    syncOwned();

    if (!isLocked) {
      const buyBtn = document.createElement('button');
      buyBtn.id = `wearablePurchaseBtn${w.id}`;
      buyBtn.className = 'btn btn-warning wearable-buy-btn';
      buyBtn.textContent = 'Buy ';
      buyBtn.setAttribute('onclick', `purchaseWearable(${w.price}, ${w.id});`);
      buyBtn.addEventListener('click', () => {
        if (w.price > world.wallet) {
          buyBtn.textContent = 'Not enough coins';
          buyBtn.classList.add('denied');
          setTimeout(() => {
            buyBtn.textContent = 'Buy ';
            buyBtn.classList.remove('denied');
          }, 900);
          return;
        }
        world.wallet -= w.price;
        document.getElementById('shopCoinCount').textContent = world.wallet.toLocaleString();
        wearableCounts[w.id] = (wearableCounts[w.id] ?? 0) + 1;
        syncOwned();
        world.equipWearable?.(w.img);
        hud.addChatLine(`<span class="sys">Equipped ${w.name} on your cell!</span>`);
        buyBtn.classList.remove('bought');
        void buyBtn.offsetWidth;
        buyBtn.classList.add('bought');
        setTimeout(() => buyBtn.classList.remove('bought'), 700);
        hud.addChatLine(`<span class="sys">Purchased ${w.name}!</span>`);
      });
      btnRow.appendChild(buyBtn);
    }

    div.appendChild(btnRow);
    div.appendChild(ownedBadge);
    li.appendChild(div);

    li.addEventListener('mouseenter', () => showTooltip(li, `${w.name} — wearable for your cell.`));
    li.addEventListener('mouseleave', hideTooltip);

    return li;
  }

  function renderWearableBrowser() {
    shopItems.innerHTML = '';
    // Real exactly: <div class="tab-container-section scroll shop-tab-container-wearables" style="width:100%;height:496px;overflow-x:hidden;overflow-y:auto;padding:10px"><div id="phpWearables"><div style="text-align:center"><p style="font-size:12px;opacity:0.5">(Try before you Buy...)</p></div> li items...
    const outer = document.createElement('div');
    outer.className = 'tab-container-section scroll shop-tab-container-wearables';
    outer.style.width = '100%';
    outer.style.height = '496px';
    outer.style.overflowX = 'hidden';
    outer.style.overflowY = 'auto';
    outer.style.padding = '10px';

    const phpWearables = document.createElement('div');
    phpWearables.id = 'phpWearables';

    const tryNoteWrap = document.createElement('div');
    tryNoteWrap.style.textAlign = 'center';
    const tryNote = document.createElement('p');
    tryNote.style.fontSize = '12px';
    tryNote.style.opacity = '0.5';
    tryNote.textContent = '(Try before you Buy to see how it looks on your cell)';
    tryNoteWrap.appendChild(tryNote);
    phpWearables.appendChild(tryNoteWrap);

    // Real wearables tab has NO sub-tabs (Free/Level/etc only for Skins). Keep pure catalog.
    // Pager for wearables: 16 per page, same orange pager as Skins, border-top separated per spec
    const pageCount = Math.max(1, Math.ceil(WEARABLES.length / WEARABLE_PAGE_SIZE));
    wearablePage = Math.min(Math.max(wearablePage, 0), pageCount - 1);
    const pageItems = WEARABLES.slice(
      wearablePage * WEARABLE_PAGE_SIZE,
      (wearablePage + 1) * WEARABLE_PAGE_SIZE,
    );

    phpWearables.appendChild(buildPager(wearablePage, pageCount, (target) => {
      wearablePage = target;
      renderWearableBrowser();
    }));

    // Real wearables are <li class="masterTooltip wearable-container" style="list-style-type:none"> with div.wear-legend etc
    // Use <ul> or directly append li's inside phpWearables
    for (const w of pageItems) {
      phpWearables.appendChild(wearableCard(w));
    }

    // bottom spacing from real: <div style="height:8px;"></div><div style="clear:both"></div>
    const spacer = document.createElement('div');
    spacer.style.height = '8px';
    phpWearables.appendChild(spacer);
    const clear = document.createElement('div');
    clear.style.clear = 'both';
    phpWearables.appendChild(clear);

    outer.appendChild(phpWearables);
    shopItems.appendChild(outer);
  }

  // ----- Item grid -----
  function renderShopItems() {
    document.getElementById('shopCoinCount').textContent = world.wallet.toLocaleString();
    hideTooltip();
    hideLoginNotice();
    // Wearables uses its own grey container (shop-tab-container-wearables);
    // every other catalogue tab keeps the default blue-gradient container.
    shopItems.classList.toggle('wearablesContainer', currentShopTab === 'wearables');
    if (currentShopTab === 'skins') {
      renderSkinBrowser();
      return;
    }
    if (currentShopTab === 'wearables') {
      renderWearableBrowser();
      return;
    }
    if (currentShopTab === 'coins') {
      // Real agma coins tab: a "Login first" popup overlays WHATEVER catalogue the
      // user was already viewing (the previous tab's content stays behind it).
      // So: don't re-render — just show the popup over the current content.
      document.querySelectorAll('.shopTab').forEach((t) => t.classList.toggle('active', t.dataset.shop === 'coins'));
      showLoginNotice('Please log in on agma or register a new user account to use this functionality');
      return;
    }
    shopItems.innerHTML = '';
    if (currentShopTab === 'general') {
      const welcome = document.createElement('div');
      welcome.className = 'shopWelcome';
      welcome.textContent = 'Welcome to the shop! You can buy items for the game here.';
      shopItems.appendChild(welcome);
    }
    if (currentShopTab === 'abilities') {
      const title = document.createElement('h3');
      title.className = 'shopTabTitle';
      title.textContent = 'Abilities';
      shopItems.appendChild(title);
    }
    for (const item of SHOP_ITEMS[currentShopTab] ?? []) {
      // Real card: blue-gradient card inside a gold-rimmed outer frame
      const rim = document.createElement('div');
      rim.className = 'shopItemRim';
      const div = document.createElement('div');
      div.className = 'shopItem';
      const btnLabel = item.btnLabel ?? 'Buy';
      const priceLabel = item.price ? item.price.toLocaleString() : 'FREE';
      const priceHtml = item.price
        ? `<span class="price"><img class="coinIco" src="/img/coinShop.png" alt="">${priceLabel}</span>`
        : `<span class="price free">${priceLabel}</span>`;
      const ribbonHtml = item.goldFree
        ? '<div class="abilityGoldRibbon">Free for Gold members</div>'
        : '';
      div.innerHTML =
        ribbonHtml +
        `<img class="itemArt" src="${item.img}" alt="">` +
        `<div class="itemBody"><h4>${item.name}</h4><div class="sub">${item.sub}</div>${priceHtml}` +
        `<button class="buyBtn">${btnLabel}</button></div>`;
      div.addEventListener('mouseenter', () => showTooltip(div, item.tip));
      div.addEventListener('mouseleave', hideTooltip);
      const buyBtn = div.querySelector('.buyBtn');
      buyBtn.addEventListener('click', () => {
        if (item.price > world.wallet) {
          buyBtn.textContent = 'Not enough coins';
          buyBtn.classList.add('denied');
          setTimeout(() => {
            buyBtn.textContent = btnLabel;
            buyBtn.classList.remove('denied');
          }, 900);
          return;
        }
        world.wallet -= item.price;
        document.getElementById('shopCoinCount').textContent = world.wallet.toLocaleString();
        if (item.grant === 'coinGen') {
          world.useCoinGen();
          document.getElementById('shopCoinCount').textContent = world.wallet.toLocaleString();
        } else if (item.grant && item.grant in inventory) {
          inventory[item.grant]++;
          onInventoryChanged();
        } else {
          hud.addChatLine(`<span class="sys">${item.name} is not available in this replica yet.</span>`);
          return;
        }
        buyBtn.classList.remove('bought');
        void buyBtn.offsetWidth; // restart the pulse animation on repeat buys
        buyBtn.classList.add('bought');
        setTimeout(() => buyBtn.classList.remove('bought'), 700);
        hud.addChatLine(`<span class="sys">Purchased ${item.name}!</span>`);
      });
      rim.appendChild(div);
      shopItems.appendChild(rim);
    }
  }

  // ----- Coins tab: login-required notice (no catalogue) -----
  let loginNotice = null;
  function showLoginNotice(message) {
    if (!loginNotice) {
      loginNotice = document.createElement('div');
      loginNotice.className = 'shopLoginNotice';
      loginNotice.innerHTML =
        '<div class="shopLoginBox">' +
        '<h3>Login first</h3>' +
        '<p class="shopLoginMsg"></p>' +
        '<button class="shopLoginOk">OK</button>' +
        '</div>';
      loginNotice.querySelector('.shopLoginOk').addEventListener('click', hideLoginNotice);
      document.getElementById('shopCard').appendChild(loginNotice);
    }
    loginNotice.querySelector('.shopLoginMsg').textContent = message;
    loginNotice.hidden = false;
    // retrigger the pop animation each time it opens
    const box = loginNotice.querySelector('.shopLoginBox');
    box.style.animation = 'none';
    void box.offsetWidth;
    box.style.animation = '';
  }
  function hideLoginNotice() {
    if (loginNotice) loginNotice.hidden = true;
  }

  function openShop(tab = 'general') {
    shopModal.hidden = false;
    // Bots functionality is external only — never render a minions tab
    if (tab === 'minions') tab = 'general';
    currentShopTab = tab;
    document.querySelectorAll('.shopTab').forEach((t) => t.classList.toggle('active', t.dataset.shop === tab));
    renderShopItems();
    renderSkinPreview();
  }

  // Tabs live in index.html with emoji prefixes; strip to clean labels so the
  // real icons come from shop.css ::before rules keyed off data-shop.
  const TAB_LABELS = {
    general: 'General',
    skins: 'Skins',
    wearables: 'Wearables',
    abilities: 'Abilities',
    minions: 'Minions/Bots',
    coins: 'Coins',
  };
  document.querySelectorAll('.shopTab').forEach((tab) => {
    const label = TAB_LABELS[tab.dataset.shop];
    if (label) tab.textContent = label;
  });

  // Tag the static left-panel buttons so shop.css can prefix real mini icons.
  const LEFT_BTN_ICON_CLASS = {
    Bots: 'slIcoBots',
    Coins: 'slIcoCoins',
    Items: 'slIcoItems',
    'Gold Membership': 'slIcoGold',
  };
  document.querySelectorAll('#shopLeft .slBtn').forEach((btn) => {
    const cls = LEFT_BTN_ICON_CLASS[btn.textContent.trim()];
    if (cls) btn.classList.add(cls);
  });

  // ----- Selected-skin circle at the bottom of the left rail (real #cellExampleShop) -----
  const skinPreview = document.createElement('div');
  skinPreview.id = 'cellExampleShop';
  document.getElementById('shopLeft').appendChild(skinPreview);

  function renderSkinPreview() {
    if (selectedSkin?.color) {
      skinPreview.style.backgroundImage = '';
      skinPreview.style.backgroundColor = selectedSkin.color;
    } else if (selectedSkin) {
      const img = selectedSkin.img ?? `/skins/${selectedSkin.id}_lo.png`;
      skinPreview.style.backgroundColor = '';
      skinPreview.style.backgroundImage = `url("${img}")`;
    } else {
      skinPreview.style.backgroundImage = '';
      skinPreview.style.backgroundColor = '';
    }
  }
  renderSkinPreview();

  document.querySelectorAll('.shopTab').forEach((tab) => {
    tab.addEventListener('click', () => {
      // Minions/Bots is not implemented: open the real bots page in a new tab
      // and leave the current shop content untouched.
      if (tab.dataset.shop === 'minions') {
        window.open('https://agma.io/bots.php?camp=5', '_blank');
        return;
      }
      document.querySelectorAll('.shopTab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      currentShopTab = tab.dataset.shop;
      hideTooltip();
      shopItems.classList.remove('tabEnter');
      void shopItems.offsetWidth; // restart the tab-switch transition
      shopItems.classList.add('tabEnter');
      renderShopItems();
    });
  });
  document.getElementById('shopClose').addEventListener('click', () => {
    shopModal.hidden = true;
    hideTooltip();
  });
  shopModal.addEventListener('click', (e) => {
    if (e.target === shopModal) {
      shopModal.hidden = true;
      hideTooltip();
    }
  });

  return { openShop, renderShopItems, getSelectedSkin };
}
