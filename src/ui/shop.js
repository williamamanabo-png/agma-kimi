import './shop.css';

// Shop module — owns the shop modal DOM inside #shopModal.
// API surface (stable, consumed by main.js):
//   initShop({ world, hud, inventory, onInventoryChanged }) → { openShop(tab?) }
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

export function initShop({ world, hud, inventory, onInventoryChanged }) {
  const shopModal = document.getElementById('shopModal');
  const shopItems = document.getElementById('shopItems');
  let currentShopTab = 'general';

  function renderShopItems() {
    shopItems.innerHTML = '';
    document.getElementById('shopCoinCount').textContent = world.wallet.toLocaleString();
    for (const item of SHOP_ITEMS[currentShopTab] ?? []) {
      const div = document.createElement('div');
      div.className = 'shopItem';
      div.title = item.tip;
      const priceLabel = item.price ? item.price.toLocaleString() : 'FREE';
      div.innerHTML = `<img src="${item.img}" alt=""><h4>${item.name}</h4><div class="sub">${item.sub}</div><div class="price">${priceLabel}</div><button class="buyBtn">Buy</button>`;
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

  document.querySelectorAll('.shopTab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.shopTab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      currentShopTab = tab.dataset.shop;
      renderShopItems();
    });
  });
  document.getElementById('shopClose').addEventListener('click', () => {
    shopModal.hidden = true;
  });
  shopModal.addEventListener('click', (e) => {
    if (e.target === shopModal) shopModal.hidden = true;
  });

  return { openShop, renderShopItems };
}
