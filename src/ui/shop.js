import './shop.css';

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
    { key: 'wheel', name: 'Wheel of Fortune', sub: '(+1 spin ability)', price: 16000, img: '/img/store/wheel_fortune_plusone.png', tip: '+1 fortune wheel spin.', grant: null },
    { key: 'frozenVirus', name: 'Frozen Virus', sub: '(Ejected. Split and Freeze opponent)', price: 25000, img: '/img/store/frozen_virus.png', tip: 'Split + freeze whoever eats it.', grant: 'frozenVirus' },
    { key: 'shield', name: 'Shield Powerup', sub: '(Protects against viruses and portals)', price: 15000, img: '/img/inv_shield5.png', tip: 'Blocks one virus split.', grant: 'shield' },
    { key: 'coinGen', name: 'Coin Generator', sub: '(max 5 per day)', price: 1000, img: '/img/gen_cash.png', tip: '+100 coins instantly.', grant: 'coinGen' },
  ],
  skins: [
    { name: 'Free Skins', sub: '', price: 0, img: '/img/agmalogo_a.png', tip: 'Browse the free skin catalog.', grant: null },
    { name: 'Level Skins', sub: '', price: 0, img: '/img/agmalogo_a.png', tip: 'Unlocked by leveling up.', grant: null },
  ],
  wearables: [
    { name: 'Hats', sub: '(coming soon)', price: 5000, img: '/img/agmalogo_a.png', tip: 'Wearable hats for your cell.', grant: null },
    { name: 'Crowns', sub: '(coming soon)', price: 12000, img: '/img/agmalogo_a.png', tip: 'Royal crowns.', grant: null },
  ],
  abilities: [
    { name: 'Max Split (Z)', sub: '', price: 0, img: '/img/store/speed-min.png', tip: 'Split to the max instantly.', grant: null },
    { name: 'Double Split (D)', sub: '', price: 0, img: '/img/store/speed-min.png', tip: 'Split into 4 pieces.', grant: null },
    { name: 'Triple Split (T)', sub: '', price: 0, img: '/img/store/speed-min.png', tip: 'Split 3 times in a line.', grant: null },
    { name: 'Cursor Freeze (C)', sub: '', price: 0, img: '/img/store/speed-min.png', tip: 'Freeze your cursor in place.', grant: null },
  ],
  minions: [
    { name: '10 Free Bots', sub: '(daily)', price: 0, img: '/img/store/mothercell3.png', tip: 'Start your free 10 bots.', grant: null },
    { name: '50 Bots', sub: '', price: 25000, img: '/img/store/mothercell3.png', tip: 'A bot army.', grant: null },
  ],
  coins: [
    { name: '1,000 Coins', sub: '', price: 0, img: '/img/coinShop.png', tip: 'Watch advert reward.', grant: 'coinPack1000' },
    { name: 'Coin Pack S', sub: '', price: 0, img: '/img/coinShop.png', tip: '$1.99', grant: null },
    { name: 'Coin Pack M', sub: '', price: 0, img: '/img/coinShop.png', tip: '$4.99', grant: null },
  ],
};

const SHOP_ANNOUNCEMENTS = [
  { img: '/img/store/goldore.png', text: 'Gold Blocks now drop bonus coins!' },
  { img: '/img/megaphone_bg2.png', text: 'NEW: Ripple Virus — eject up to 10 at once!' },
  { img: '/img/megaphone_bg2.png', text: 'Wheel of Fortune: spin daily for free rewards!' },
];
const ANNOUNCE_INTERVAL_MS = 5000;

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

  // ----- Item grid -----
  function renderShopItems() {
    shopItems.innerHTML = '';
    document.getElementById('shopCoinCount').textContent = world.wallet.toLocaleString();
    for (const item of SHOP_ITEMS[currentShopTab] ?? []) {
      const div = document.createElement('div');
      div.className = 'shopItem';
      const priceLabel = item.price ? item.price.toLocaleString() : 'FREE';
      const priceHtml = item.price
        ? `<span class="price"><img class="coinIco" src="/img/coinShop.png" alt="">${priceLabel}</span>`
        : `<span class="price free">${priceLabel}</span>`;
      div.innerHTML = `<img class="itemArt" src="${item.img}" alt=""><h4>${item.name}</h4><div class="sub">${item.sub}</div>${priceHtml}<button class="buyBtn">Buy</button>`;
      div.addEventListener('mouseenter', () => showTooltip(div, item.tip));
      div.addEventListener('mouseleave', hideTooltip);
      const buyBtn = div.querySelector('.buyBtn');
      buyBtn.addEventListener('click', () => {
        if (item.price > world.wallet) {
          buyBtn.textContent = 'Not enough coins';
          buyBtn.classList.add('denied');
          setTimeout(() => {
            buyBtn.textContent = 'Buy';
            buyBtn.classList.remove('denied');
          }, 900);
          return;
        }
        world.wallet -= item.price;
        document.getElementById('shopCoinCount').textContent = world.wallet.toLocaleString();
        if (item.grant === 'coinGen') {
          world.useCoinGen();
          document.getElementById('shopCoinCount').textContent = world.wallet.toLocaleString();
        } else if (item.grant === 'coinPack1000') {
          world.wallet += 1000;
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
      shopItems.appendChild(div);
    }
  }

  function openShop(tab = 'general') {
    shopModal.hidden = false;
    currentShopTab = tab;
    document.querySelectorAll('.shopTab').forEach((t) => t.classList.toggle('active', t.dataset.shop === tab));
    renderShopItems();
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

  document.querySelectorAll('.shopTab').forEach((tab) => {
    tab.addEventListener('click', () => {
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

  return { openShop, renderShopItems };
}
