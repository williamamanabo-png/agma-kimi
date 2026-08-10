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
    const tile = document.createElement('div');
    tile.className = 'shopSkinTile';
    if (selectedSkin && selectedSkin.id === skinEntry.id) tile.classList.add('selected');
    const circle = document.createElement('div');
    circle.className = 'shopSkinCircle';
    if (skinEntry.color) {
      circle.style.background = skinEntry.color;
    } else {
      const img = skinEntry.img ?? `/skins/${skinEntry.id}_lo.png`;
      circle.style.backgroundImage = `url("${img}")`;
    }
    const name = document.createElement('div');
    name.className = 'shopSkinName';
    name.textContent = skinEntry.name;
    tile.appendChild(circle);
    tile.appendChild(name);
    tile.addEventListener('click', () => {
      selectedSkin = skinEntry;
      renderSkinBrowser();
    });
    return tile;
  }

  function renderSkinBrowser() {
    renderSkinPreview(); // selection changed → sync the left-rail circle
    shopItems.innerHTML = '';
    const panel = document.createElement('div');
    panel.className = 'shopSkinsPanel';

    // Sub-tab row: Free / Level / Buy / Gold / Custom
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
    panel.appendChild(subtabs);

    const grid = document.createElement('div');
    grid.className = 'shopSkinGrid';

    if (skinSubTab === 'custom') {
      // Real agma: custom skins are user uploads, not a browsable catalog.
      // The renderer does `img.src = path`, so a data URL works directly as
      // the skin image — no server round-trip needed.
      const MAX_CUSTOM_SKIN_BYTES = 2 * 1024 * 1024;

      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.hidden = true;
      fileInput.addEventListener('change', () => {
        const file = fileInput.files && fileInput.files[0];
        fileInput.value = ''; // allow re-picking the same file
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

      const upload = document.createElement('div');
      upload.className = 'shopSkinTile shopSkinUpload';
      upload.innerHTML =
        '<div class="shopSkinCircle uploadCircle">+</div>' +
        '<div class="shopSkinName">Upload your own skin</div>';
      upload.addEventListener('click', () => fileInput.click());
      grid.appendChild(upload);

      // Thumbnail preview of the currently equipped custom skin (replaced on
      // re-upload since selectedSkin is overwritten with the latest data URL).
      if (selectedSkin && selectedSkin.id === 'custom' && selectedSkin.img) {
        const preview = document.createElement('div');
        preview.className = 'shopSkinTile shopCustomPreview selected';
        const circle = document.createElement('div');
        circle.className = 'shopSkinCircle';
        circle.style.backgroundImage = `url("${selectedSkin.img}")`;
        const name = document.createElement('div');
        name.className = 'shopSkinName';
        name.textContent = selectedSkin.name;
        preview.appendChild(circle);
        preview.appendChild(name);
        grid.appendChild(preview);
      }

      panel.appendChild(grid);
      shopItems.appendChild(panel);
      return;
    }

    const items = SKIN_CATALOG[skinSubTab] ?? [];
    const pageCount = Math.max(1, Math.ceil(items.length / SKIN_PAGE_SIZE));
    skinPage = Math.min(Math.max(skinPage, 0), pageCount - 1);
    const pageItems = items.slice(skinPage * SKIN_PAGE_SIZE, (skinPage + 1) * SKIN_PAGE_SIZE);

    // Real layout: page selector sits ABOVE the catalogue grid...
    panel.appendChild(buildPager(skinPage, pageCount, (target) => {
      skinPage = target;
      renderSkinBrowser();
    }));

    // ...and skins are shown in GROUPS OF 4 inside grey-brown row containers
    for (let i = 0; i < pageItems.length; i += 4) {
      const group = document.createElement('div');
      group.className = 'shopSkinGroup';
      for (const skinEntry of pageItems.slice(i, i + 4)) group.appendChild(skinTile(skinEntry));
      grid.appendChild(group);
    }
    panel.appendChild(grid);

    shopItems.appendChild(panel);
  }

  // First / Prev / Page X / Y / Next / Last — label centered between the btn pairs
  function buildPager(page, pageCount, onGo) {
    const pager = document.createElement('div');
    pager.className = 'skin-tab-pager';
    const mkGroup = () => {
      const g = document.createElement('div');
      g.className = 'skin-tab-pager-group';
      return g;
    };
    const addPagerBtn = (group, label, target, disabled) => {
      const b = document.createElement('button');
      b.className = 'skin-tab-pager-btn';
      b.textContent = label;
      b.disabled = disabled;
      b.addEventListener('click', () => onGo(target));
      group.appendChild(b);
    };
    const atFirst = page === 0;
    const atLast = page >= pageCount - 1;
    const left = mkGroup();
    addPagerBtn(left, 'First', 0, atFirst);
    addPagerBtn(left, 'Prev', page - 1, atFirst);
    pager.appendChild(left);
    const pageLabel = document.createElement('span');
    pageLabel.className = 'skin-tab-pager-label';
    pageLabel.textContent = `Page ${page + 1} / ${pageCount}`;
    pager.appendChild(pageLabel);
    const right = mkGroup();
    addPagerBtn(right, 'Next', page + 1, atLast);
    addPagerBtn(right, 'Last', pageCount - 1, atLast);
    pager.appendChild(right);
    return pager;
  }

  // ----- Wearables tab: paginated card grid over the full WEARABLES catalog -----
  const WEARABLE_PAGE_SIZE = 16;
  let wearablePage = 0;
  let wearableSubTab = 'free';
  const wearableCounts = {}; // wearable id -> owned count (inventory display only)

  function wearableCard(w) {
    const div = document.createElement('div');
    div.className = 'shopItem wearableItem';
    div.innerHTML =
      `<img class="itemArt" src="${w.img}" alt="">` +
      `<h4>${w.name}</h4>` +
      `<div class="sub">Wearable</div>` +
      `<span class="price"><img class="coinIco" src="/img/coinShop.png" alt="">${w.price.toLocaleString()}</span>` +
      `<button class="buyBtn">Buy</button>` +
      `<span class="wearableOwned" hidden></span>`;
    div.addEventListener('mouseenter', () => showTooltip(div, `${w.name} — wearable for your cell.`));
    div.addEventListener('mouseleave', hideTooltip);
    const ownedBadge = div.querySelector('.wearableOwned');
    const syncOwned = () => {
      const n = wearableCounts[w.id] ?? 0;
      ownedBadge.hidden = n === 0;
      ownedBadge.textContent = `Owned: ${n}`;
    };
    syncOwned();
    const buyBtn = div.querySelector('.buyBtn');
    buyBtn.addEventListener('click', () => {
      if (w.price > world.wallet) {
        buyBtn.textContent = 'Not enough coins';
        buyBtn.classList.add('denied');
        setTimeout(() => {
          buyBtn.textContent = 'Buy';
          buyBtn.classList.remove('denied');
        }, 900);
        return;
      }
      world.wallet -= w.price;
      document.getElementById('shopCoinCount').textContent = world.wallet.toLocaleString();
      wearableCounts[w.id] = (wearableCounts[w.id] ?? 0) + 1;
      syncOwned();
      // equip it on the player's cell immediately (real agma: bought wearable is worn)
      world.equipWearable?.(w.img);
      hud.addChatLine(`<span class="sys">Equipped ${w.name} on your cell!</span>`);
      buyBtn.classList.remove('bought');
      void buyBtn.offsetWidth; // restart the pulse animation on repeat buys
      buyBtn.classList.add('bought');
      setTimeout(() => buyBtn.classList.remove('bought'), 700);
      hud.addChatLine(`<span class="sys">Purchased ${w.name}!</span>`);
    });
    return div;
  }

  function renderWearableBrowser() {
    shopItems.innerHTML = '';
    const panel = document.createElement('div');
    panel.className = 'shopWearablesPanel';

    // Real wearables tab shows the same sub-tab row as skins; the replica's
    // WEARABLES catalog is uncategorized, so every sub-tab shows all items.
    const subtabs = document.createElement('div');
    subtabs.className = 'skin-subtabs';
    for (const st of SKIN_SUBTABS) {
      const btn = document.createElement('button');
      btn.className = 'skin-subtab';
      btn.textContent = st.label;
      btn.classList.toggle('active', st.key === wearableSubTab);
      btn.addEventListener('click', () => {
        wearableSubTab = st.key;
        wearablePage = 0;
        renderWearableBrowser();
      });
      subtabs.appendChild(btn);
    }
    panel.appendChild(subtabs);

    const pageCount = Math.max(1, Math.ceil(WEARABLES.length / WEARABLE_PAGE_SIZE));
    wearablePage = Math.min(Math.max(wearablePage, 0), pageCount - 1);
    const pageItems = WEARABLES.slice(
      wearablePage * WEARABLE_PAGE_SIZE,
      (wearablePage + 1) * WEARABLE_PAGE_SIZE,
    );

    // Page selector sits ABOVE the catalogue grid (same as skins)
    panel.appendChild(buildPager(wearablePage, pageCount, (target) => {
      wearablePage = target;
      renderWearableBrowser();
    }));

    const grid = document.createElement('div');
    grid.className = 'shopWearableGrid';
    // Groups of 4 in grey-brown row containers, like the skins catalogue
    for (let i = 0; i < pageItems.length; i += 4) {
      const group = document.createElement('div');
      group.className = 'shopWearableGroup';
      for (const w of pageItems.slice(i, i + 4)) group.appendChild(wearableCard(w));
      grid.appendChild(group);
    }
    panel.appendChild(grid);

    shopItems.appendChild(panel);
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
