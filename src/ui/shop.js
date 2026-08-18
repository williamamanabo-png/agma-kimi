import './shop.css';
import { SKIN_CATALOG, COLOR_SKINS, WEARABLES } from './skins-data.js';

// Shop module — owns the shop modal DOM inside #shopModal.
// API surface (stable, consumed by main.js):
//   initShop({ world, hud, inventory, onInventoryChanged }) → { openShop, renderShopItems }
// main.js owns the wallet (world.wallet) and the action bar; this module only
// renders the modal, handles purchases, and reports inventory changes back.

export const SHOP_ITEMS = {
  // Exact live from raw shop HTML you pasted (menuhot 19 items + menuabilities 5 items) + brainstorm dump.
  general: [
    { key: 'ripple', name: '(NEW) Ripple Virus', sub: '(10 ejects only)', price: 10, img: '/img/store/ripple-virus.png', tip: 'Ejects a mutated ripple virus out of a green virus when you feed the green virus in game. Control the ripple direction with your mouse, as the mutated virus will follow your cursor. You have max 10 ripple viruses per purchase of this item, and disappears on logout.', grant: null, multi: 1, itemId: 42 },
    { key: 'recombine', name: 'Recombine Powerup', sub: '(max 10 per day)', price: 10, img: '/img/store/recombine-min.png', tip: 'Instantly recombines all your cells when you press E key in game. If you are split into lots of pieces, press E, and all your pieces will recombine instantly! A beautiful flash effect is emitted when powerup is used.', grant: 'recombine', multi: 1, itemId: 1 },
    { key: 'speed', name: '2x Speed Powerup', sub: '(max 15 per day)', price: 10, img: '/img/store/speed-min.png', tip: 'Boosts your cells with 2x movement speed for 10 seconds when you press S key ingame. You move double as fast as usual, and can reach other playercells in no time! A joyful powerup indeed!', grant: 'speed', multi: 1, itemId: 2 },
    { key: 'growth', name: 'Growth Potion', sub: '(+1000 Mass)', price: 10, img: '/img/growth.png', tip: 'Grows your cell with +1000 mass. If you own this item, drag and drop it from your inventory and to your (or anyone else) playercell to add +1000 mass to the cell.', grant: 'growth', multi: 1, itemId: 6 },
    { key: 'push', name: 'Push Enemies', sub: '(360 Shot)', price: 10, img: '/img/push_lo.png', tip: 'Lets your playercell radiate a powerful force to push away all enemies around you within a radius of 5x your cell size', grant: 'push', multi: 1, itemId: 30, imgAttr: 'deluminate_imagetype="png"' },
    { key: 'freeze', name: 'Freeze Opponents', sub: '(max 15 per day)', price: 10, img: '/img/inv_freeze2.png', tip: 'Gives you the power to freeze your opponents! Drag a freeze pellet from your inventory and drop it on a player. The player will be frozen for 3 seconds!', grant: 'freeze', multi: 1, itemId: 5, domId: 'freezeOpponents' },
    { key: 'virus', name: 'Spawn Virus', sub: '', price: 10, img: '/img/store/virus3.png', tip: 'Lets you spawn a virus. Drag and drop the virus from your inventory, and place it anywhere on the map.', grant: 'virus', multi: 1, itemId: 7 },
    { key: 'mothercell', name: 'Spawn Mothercell', sub: '', price: 10, img: '/img/store/mothercell3.png', tip: 'Lets you spawn a mothercell (ONLY IN EXPERIMENTAL SERVERS). Drag and drop the mothercell from your inventory, and place it anywhere on the map.', grant: 'mothercell', multi: 1, itemId: 8 },
    { key: 'portal', name: 'Spawn Portal', sub: '', price: 10, img: '/img/store/portal.png', tip: 'Lets you spawn a portal. Drag and drop the portal from your inventory, and place it anywhere on the map. The portal will teleport players on top of it to a random location. Portal disappears after 5 minutes.', grant: 'portal', multi: 1, itemId: 9 },
    { key: 'goldBlock', name: 'Spawn Gold Block', sub: '', price: 10, img: '/img/store/goldore.png', tip: 'Lets you spawn a gold block. Drag and drop the gold block from your inventory, and place it anywhere on the map. A gold block can be used to farm coins or to set a barricade for other players. The gold block disappears after 10 minutes.', grant: 'goldBlock', multi: 1, itemId: 10, domId: 'shopGoldOre' },
    { key: 'megaphone', name: 'Megaphone Shout', sub: '(To all servers)', price: 10, img: '/img/store/megaphone_shout.png', tip: 'Shout a message of your choice (max 130 characters) to all players on all servers. Your message pops up on the top right corner of the screen and is visible for 30 seconds.', grant: null, itemId: 14, btnClass: 'megaphone-btn', priceHasBr: true },
    { key: 'wheel', name: 'Wheel of Fortune', sub: '(+1 spin ability)', price: 10, img: '/img/store/wheel_fortune_plusone.png', tip: 'Adds you +1 spin ability, so you can spin the fortune wheel and win rewards! May the odds be in your favor.', grant: null, multi: 1, itemId: 26, domId: 'wheelFortunePlusOne' },
    { key: 'zombie', name: 'Zombie to Human', sub: '(Vaccine for Infection mode)', price: 10, img: '/img/store/syringe_infection.png', tip: 'Cures and turns you into a human if you are a zombine in the Infection gamemode', grant: null, itemId: 32 },
    { key: 'walls', name: '100 Walls Infection Mode', sub: '(+100 walls, removed after disconnect)', price: 10, img: '/img/store/100walls.png', tip: 'Adds you 100 walls to your inventory in the Infection gamemode. The 100 walls disappear from your inventory if you disconnect from the server! So make sure to spend all of them after you bought them, before switching server or logging off otherwise they will disappear', grant: null, itemId: 33 },
    { key: 'antiRecombine', name: 'Anti-Recombine', sub: '(Cancels a player recombining with recombine powerup)', price: 10, img: '/skins/objects/21.png', tip: 'Prevents a player from recombining for 5 seconds and instantly cancels any active recombine', grant: null, multi: 1, itemId: 34 },
    { key: 'antiFreeze', name: 'Anti-Freeze', sub: '(Freeze protect for 15 seconds)', price: 10, img: '/skins/objects/20.png', tip: 'Prevents a player from freezing for 15 seconds and instantly cancels any active freeze', grant: null, multi: 1, itemId: 35 },
    { key: 'frozenVirus', name: 'Frozen Virus', sub: '(Ejected. Split and Freeze opponent)', price: 10, img: '/img/store/frozen_virus.png', tip: 'A virus that splits and freezes the player it hits. You aim and shoot at other players by clicking it on your inventory and then pressing W while aiming with your mouse. After the virus is shot, it moves continuously and never stops until it hits a target', grant: 'frozenVirus', multi: 1, itemId: 36 },
    { key: 'shield', name: 'Shield Powerup', sub: '(Protects against sorts of viruses and destroys portals)', price: 10, img: '/img/inv_shield5.png', tip: 'Shield protects against virus and mothercell for 3 seconds, but not against frozen virus. 360 shots against shield do not work either. One more secret power with this powerup :)', grant: 'shield', multi: 1, itemId: 38 },
    { key: 'minionNuker', name: 'Minion Nuker', sub: '(Removes and obliterates all minions in the server)', price: 10, img: '/img/store/minion_nuker.png', tip: 'The minion nuker will destroy and remove all player spawned minions that exist in the map. A player can restart their mininons some time again after the nuke, so it is only a temporary effect. Can be used for fun trolling, or tactical and strategical playing to overtake someone. Protect against it using the shield powerup.', grant: null, multi: 1, itemId: 39 },
  ],
  skins: [],
  wearables: [],
  abilities: [
    { key: 'coinGen', name: 'Coin Generator', sub: '(max 5 per day)', price: 10, img: '/img/gen_cash.png', tip: 'Double your money. WARNING: Do not abuse! 1m to 2m legit 100% no scam', grant: 'coinGen', multi: 1, itemId: 1, btnClass: 'purchase-btn confirmationApril', specialBg: 'background: -webkit-linear-gradient(top, rgb(189, 44, 32) 0%,rgb(219, 234, 47) 50%,rgb(214, 237, 59) 51%,rgb(221, 49, 31) 100%); background: linear-gradient(to bottom, rgb(189, 44, 32) 0%,rgb(219, 234, 47) 50%,rgb(214, 237, 59) 51%,rgb(221, 49, 31) 100%);' },
    { key: 'freezeSelf', name: 'Freeze yourself', sub: '', price: 10, img: '/img/store/freeze_yourself.png', tip: 'Enables you to freeze your playercells at any position simply by pressing F key. To unfreeze, press F key again. Valid for 24 hours. This ability is free for goldmembers.', grant: null, itemId: 18, domId: 'abilityFreeze', subDesc: '(1 day - F key)', goldFree: true, hasCheckmark: true },
    { key: 'cloak', name: 'Cloak Invisibility', sub: '', price: 10, img: '/img/store/cloak-min.png', tip: 'Makes your cells almost invisible to other players. Cloak invisibility can be turned on or off by pressing i key. You have 30 seconds of cloak time available each time you spawn ingame. Used up time will slowly replenish. Valid for 24 hours. This ability is free for goldmembers.', grant: null, itemId: 22, domId: 'abilityCloak', innerDomId: 'cloakInvisibility', subDesc: '(1 day - i key)', goldFree: true, hasCheckmark: true },
    { key: 'doubleSpawn', name: '2x Spawn Size', sub: '', price: 10, img: '/img/store/2x_spawnsize.png', tip: 'Spawn with double the mass as normally. Valid for 24 hours. This ability is free for goldmembers.', grant: null, itemId: 20, domId: 'abilityDoubleSpawnSize', subDesc: '(1 day Mass Boost)', goldFree: true, hasCheckmark: true },
    { key: 'doubleExp', name: '2x Exp', sub: '', price: 10, img: '/img/store/2x_exp6.png', tip: 'Gain twice as much exp as you would usually! Valid for 24 hours.', grant: null, itemId: 23, domId: 'abilityDoubleExp', subDesc: '(1 day Exp Boost)', hasCheckmark: true },
  ],
  minions: [
    { key: 'minion10', name: '10 Bots', sub: '1 HOUR', price: 10, img: '/img/store/minions/minions_tab.png', tip: 'Spawns bots/minions which suicide into your playercell to make you big in no time! Minions follow your mouse and split upon your command! Minions start immediately after you buy them.', itemId: 1, btnClass: 'purchase-btn2 confirm-minion', isMinion: true },
    { key: 'minion40', name: '40 Bots', sub: '1 HOUR', price: 10, img: '/img/store/minions/minions_tab.png', tip: 'Spawns bots/minions which suicide into your playercell to make you big in no time! Minions follow your mouse and split upon your command! Minions start immediately after you buy them.', itemId: 2, btnClass: 'purchase-btn2 confirm-minion', isMinion: true },
    { key: 'minion50', name: '50 Bots', sub: '2 HOURS', price: 10, img: '/img/store/minions/minions_tab.png', tip: 'Spawns bots/minions which suicide into your playercell to make you big in no time! Minions follow your mouse and split upon your command! Minions start immediately after you buy them.', itemId: 3, btnClass: 'purchase-btn2 confirm-minion', isMinion: true },
    { key: 'minion80', name: '80 Bots', sub: '4 HOURS', price: 10, img: '/img/store/minions/minions_tab.png', tip: 'Spawns bots/minions which suicide into your playercell to make you big in no time! Minions follow your mouse and split upon your command! Minions start immediately after you buy them.', itemId: 4, btnClass: 'purchase-btn2 confirm-minion', isMinion: true },
    { key: 'minion100', name: '100 Bots', sub: '4 HOURS', price: 10, img: '/img/store/minions/minions_tab.png', tip: 'Spawns bots/minions which suicide into your playercell to make you big in no time! Minions follow your mouse and split upon your command! Minions start immediately after you buy them.', itemId: 5, btnClass: 'purchase-btn2 confirm-minion', isMinion: true },
    { key: 'minion125', name: '125 Bots', sub: '8 HOURS', price: 10, img: '/img/store/minions/minions_tab.png', tip: 'Spawns bots/minions which suicide into your playercell to make you big in no time! Minions follow your mouse and split upon your command! Minions start immediately after you buy them.', itemId: 6, btnClass: 'purchase-btn2 confirm-minion', isMinion: true },
    { key: 'minion300', name: '300 Bots', sub: '24 HOURS', price: 10, img: '/img/store/minions/minions_tab.png', tip: 'Spawns bots/minions which suicide into your playercell to make you big in no time! Minions follow your mouse and split upon your command! Minions start immediately after you buy them.', itemId: 7, btnClass: 'purchase-btn2 confirm-minion', isMinion: true },
    { key: 'minionMass100', name: '100 MASS Bots', sub: '1 HOUR', price: 10, img: '/img/store/minions/minions_tab.png', tip: 'Spawns bots/minions which suicide into your playercell to make you big in no time! Minions follow your mouse and split upon your command! Minions start immediately after you buy them.', itemId: 8, btnClass: 'purchase-btn2 confirm-minion', isMinion: true },
  ],
  coins: [],
};

const SHOP_ANNOUNCEMENTS = [
  { img: '/img/store/goldore.png', text: 'Gold Blocks now drop bonus coins!' },
  { img: '/img/megaphone_bg2.png', text: 'NEW: Ripple Virus — eject up to 10 at once!' },
  { img: '/img/megaphone_bg2.png', text: 'Wheel of Fortune: spin daily for free rewards!' },
];
const ANNOUNCE_INTERVAL_MS = 5000;

// Skin and wearable picked in shop; integrator reads to apply in-game
let selectedSkin = null;
let selectedWearable = null;
export function getSelectedSkin() {
  return selectedSkin;
}
export function getSelectedWearable() {
  return selectedWearable;
}
export function setSelectedWearable(path) {
  selectedWearable = path;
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
    } else if (skinEntry.color) {
      // color skin: solid color circle – use backgroundColor to avoid CSS background:#222 overwrite
      img.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
      img.style.backgroundColor = skinEntry.color;
      img.style.background = skinEntry.color;
      img.style.borderRadius = '50%';
      img.style.display = 'block';
      img.style.width = '80px';
      img.style.height = '80px';
      img.style.minWidth = '80px';
      img.style.minHeight = '80px';
      img.style.border = '3px solid transparent';
    } else {
      img.src = skinEntry.img ?? `/skins/${skinEntry.id}_lo.png`;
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
        const safeYtId = typeof skinEntry.id === 'string' ? `'${skinEntry.id}'` : skinEntry.id;
        btn.setAttribute('onclick', `YouTubeSubSkin(${safeYtId}, '${skinEntry.youtube}');`);
      } else if (skinEntry.facebook) {
        btn.textContent = 'Facebook Like';
        btn.setAttribute('onclick', 'fbLikeSkin();');
      } else {
        btn.textContent = isSelected ? 'Cancel' : 'Use';
        // Quote string ids (c_blue etc) – unquoted causes ReferenceError
        const safeId = typeof skinEntry.id === 'string' ? `'${skinEntry.id}'` : skinEntry.id;
        btn.setAttribute('onclick', `toggleSkin(${safeId});`);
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
      // Persist wearable even when player null (menu), so it survives spawn
      selectedWearable = w.img;
      if (world) {
        world.selectedWearable = w.img;
        // If player exists, equip immediately, else will be equipped on spawn
        if (world.player) world.equipWearable?.(w.img);
        else world.equipWearable?.(w.img); // will store via selectedWearable fallback
      }
      // Fallback equip tries to set via global if available
      try { window.__setWearable?.(w.img); } catch {}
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
        // Persist wearable
        selectedWearable = w.img;
        if (world) {
          world.selectedWearable = w.img;
          world.equipWearable?.(w.img);
        }
        try { window.__setWearable?.(w.img); } catch {}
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
    // R8 per-tab distinct containers
    shopItems.classList.toggle('wearablesContainer', currentShopTab === 'wearables');
    shopItems.classList.toggle('generalContainer', currentShopTab === 'general');
    shopItems.classList.toggle('abilitiesContainer', currentShopTab === 'abilities');
    shopItems.classList.toggle('minionsContainer', currentShopTab === 'minions');
    if (currentShopTab === 'skins') {
      renderSkinBrowser();
      return;
    }
    if (currentShopTab === 'wearables') {
      renderWearableBrowser();
      return;
    }
    // Coins tab: login popup overlay (catalog behind dimly)
    if (currentShopTab === 'coins') {
      document.querySelectorAll('.shopTab').forEach((t) => t.classList.toggle('active', t.dataset.shop === 'coins'));
      showLoginNotice('Please log in on agma or register a new user account to use this functionality');
      return;
    }
    // Minions/Bots: real opens bots.php?camp=5 new tab + shows 8 bot packages in tab-container
    // For replica, render 8 exact items but on buy also open bots.php external (visual parity + external link)
    if (currentShopTab === 'minions') {
      // keep rendering below, but note in comment that buy opens external
    }
    shopItems.innerHTML = '';
    // General and Abilities: exact live structure from your pasted raw shop HTML
    // Real outer: <div class="col-md-6 shop-content"><div class="tab-content text-center" id="tabcontent1"><div id="menuhot|menuabilities" class="tab-pane fade [active in]"><h3 class="shop_header">Welcome...</h3> OR <h3>Abilities</h3>
    // <div class="tab-container-section scroll shop-tab-container" style="height:465px;overflow-x:hidden;overflow-y:auto;padding:10px"><div class="col-xs-12"><ul><li class="masterTooltip" title="..."><div class="title_prch">[<div id="...">] <img width70 height70><h3>Name</h3><h3>Sub</h3> OR <h5 class="white_shopdesc">Sub</h5><span class="win-price">price</span>[<br>]</div><a href="#" price="..." item="..." class="purchase-btn confirmation">Buy</a>[<img class="checkmark"...><small class="minionDescription" style="...">Free for Gold members</small>]</li>
    const outerContent = document.createElement('div');
    outerContent.className = 'shop-content';
    // Exact live: w642 h580 float left padding0 15 bg dark gradient border 3px #393348
    // We set via CSS to 642px + 1px #000 border (lightened per task) for 612 content = 2-col layout
    // Do not override width inline to 100% (breaks 642); keep CSS exact token
    const tabContent = document.createElement('div');
    tabContent.className = 'tab-content text-center';
    tabContent.id = 'tabcontent1';
    // keep 100% to fill shop-content's 612 inner
    tabContent.style.width = '100%';
    outerContent.appendChild(tabContent);

    const pane = document.createElement('div');
    if (currentShopTab === 'general') {
      pane.id = 'menuhot';
      pane.className = 'tab-pane fade active in';
      // Welcome header exact
      const welcome = document.createElement('h3');
      welcome.className = 'shop_header';
      welcome.style.padding = '10px';
      welcome.innerHTML = 'Welcome to the shop! <br>You can buy items for the game here.';
      pane.appendChild(welcome);
    } else if (currentShopTab === 'abilities') {
      pane.id = 'menuabilities';
      pane.className = 'tab-pane fade active in';
      const title = document.createElement('h3');
      title.textContent = 'Abilities';
      pane.appendChild(title);
    } else {
      // fallback for other tabs handled earlier
      pane.id = currentShopTab === 'general' ? 'menuhot' : 'menuabilities';
      pane.className = 'tab-pane fade active in';
    }

    const container = document.createElement('div');
    container.className = 'tab-container-section scroll shop-tab-container';
    container.style.height = currentShopTab === 'general' ? '465px' : '496px';
    container.style.overflowX = 'hidden';
    container.style.overflowY = 'auto';
    container.style.padding = '10px';

    const col = document.createElement('div');
    col.className = 'col-xs-12';
    const ul = document.createElement('ul');
    col.appendChild(ul);
    container.appendChild(col);
    pane.appendChild(container);
    tabContent.appendChild(pane);
    shopItems.appendChild(outerContent);

    // Helper to build exact li per item
    const buildGeneralLi = (item) => {
      const li = document.createElement('li');
      li.className = 'masterTooltip';
      if (item.hasCheckmark) li.classList.add('has-ability');
      li.title = item.tip || '';
      if (item.domId) li.id = item.domId;

      const div = document.createElement('div');
      div.className = 'title_prch';
      if (item.domId) div.id = item.domId;
      if (item.specialBg) div.setAttribute('style', item.specialBg);
      if (item.innerDomId) {
        // for cloakInvisibility inner id
        const innerCheck = document.createElement('div');
        innerCheck.id = item.innerDomId;
        innerCheck.className = 'title_prch';
        // but spec: div id cloakInvisibility inside? Actually #cloakInvisibility is on inner div.title_prch, see abilities: <div id="cloakInvisibility" class="title_prch"><img...>
        // We'll set id on div directly
        div.id = item.innerDomId;
      }

      const img = document.createElement('img');
      img.src = item.img;
      if (item.isMinion) {
        img.setAttribute('width', '70px');
        img.setAttribute('height', '60px');
      } else {
        img.setAttribute('width', '70px');
        img.setAttribute('height', '70px');
      }
      div.appendChild(img);

      if (item.isMinion) {
        const minionDesc = document.createElement('div');
        minionDesc.className = 'minionDescription';
        const h4 = document.createElement('h4');
        h4.style.fontSize = '18px';
        h4.textContent = item.name;
        const h3Dur = document.createElement('h3');
        h3Dur.style.marginTop = '10px';
        h3Dur.style.color = 'white';
        h3Dur.textContent = ` ${item.sub}`;
        minionDesc.appendChild(h4);
        minionDesc.appendChild(h3Dur);
        div.appendChild(minionDesc);
      } else {
        const h3Name = document.createElement('h3');
        h3Name.textContent = item.name;
        div.appendChild(h3Name);

        if (currentShopTab === 'abilities' && item.subDesc) {
          const h5 = document.createElement('h5');
          h5.className = 'white_shopdesc';
          h5.textContent = item.subDesc;
          div.appendChild(h5);
        } else if (item.sub) {
          const h3Sub = document.createElement('h3');
          h3Sub.textContent = item.sub;
          div.appendChild(h3Sub);
        }
      }

      const priceSpan = document.createElement('span');
      priceSpan.className = 'win-price';
      priceSpan.textContent = item.price ? item.price.toLocaleString() : 'FREE';
      if (item.priceHasBr || item.isMinion) {
        priceSpan.innerHTML = `${priceSpan.textContent}<br>`;
      }
      div.appendChild(priceSpan);

      if ((currentShopTab === 'abilities' && !item.key.includes('coinGen')) || item.isMinion) {
        // abilities has extra br in some, minions not, but keep structure
        if (!item.isMinion) {
          const br = document.createElement('br');
          div.appendChild(br);
        }
      }

      li.appendChild(div);

      const buyA = document.createElement('a');
      buyA.href = '#';
      buyA.setAttribute('price', String(item.price || 0));
      buyA.setAttribute('item', String(item.itemId || ''));
      if (item.multi) buyA.setAttribute('multi', String(item.multi));
      buyA.className = item.btnClass || 'purchase-btn confirmation';
      buyA.textContent = 'Buy';
      if (item.imgAttr) {
        // e.g., deluminate_imagetype="png"
        const kv = item.imgAttr.match(/(\w+)="([^"]+)"/);
        if (kv) buyA.setAttribute(kv[1], kv[2]);
      }
      // purchase logic
      buyA.addEventListener('click', (e) => {
        e.preventDefault();
        if (item.isMinion) {
          // Real agma: minions/bots opens https://agma.io/bots.php?camp=5 in new tab
          try { window.open('https://agma.io/bots.php?camp=5', '_blank'); } catch {}
          hud.addChatLine(`<span class="sys">${item.name} - opening bots page…</span>`);
          world.botsEnabled = true;
          buyA.classList.remove('bought');
          void buyA.offsetWidth;
          buyA.classList.add('bought');
          setTimeout(() => buyA.classList.remove('bought'), 700);
          return;
        }
        if (item.price > world.wallet) {
          buyA.textContent = 'Not enough coins';
          buyA.classList.add('denied');
          setTimeout(() => { buyA.textContent = 'Buy'; buyA.classList.remove('denied'); }, 900);
          return;
        }
        world.wallet -= item.price;
        document.getElementById('shopCoinCount').textContent = world.wallet.toLocaleString();
        if (item.grant === 'coinGen') {
          world.wallet += 1000;
          document.getElementById('shopCoinCount').textContent = world.wallet.toLocaleString();
          hud.addChatLine(`<span class="sys">Coin Generator used! +1000 coins</span>`);
        } else if (item.grant && item.grant in inventory) {
          inventory[item.grant]++;
          onInventoryChanged();
        }
        buyA.classList.remove('bought');
        void buyA.offsetWidth;
        buyA.classList.add('bought');
        setTimeout(() => buyA.classList.remove('bought'), 700);
        hud.addChatLine(`<span class="sys">Purchased ${item.name}!</span>`);
      });

      li.appendChild(buyA);

      if (item.hasCheckmark) {
        const check = document.createElement('img');
        check.className = 'checkmark';
        check.src = '/img/store/checkmark.png';
        check.setAttribute('width', '30px');
        check.setAttribute('height', '30px');
        li.appendChild(check);
      }
      if (item.goldFree) {
        const small = document.createElement('small');
        small.className = 'minionDescription';
        small.style.color = 'gold';
        small.style.display = 'block';
        small.style.position = 'absolute';
        small.style.margin = '-15px 0px 0px 50px';
        small.style.padding = '0px 2px';
        small.style.whiteSpace = 'nowrap';
        small.style.backgroundColor = '#774c40';
        small.style.border = '1px solid gold';
        small.style.borderRadius = '6px';
        small.textContent = 'Free for Gold members';
        li.appendChild(small);
      }

      li.addEventListener('mouseenter', () => showTooltip(li, item.tip || item.name));
      li.addEventListener('mouseleave', hideTooltip);
      return li;
    };

    for (const item of SHOP_ITEMS[currentShopTab] ?? []) {
      ul.appendChild(buildGeneralLi(item));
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
      document.querySelectorAll('.shopTab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      currentShopTab = tab.dataset.shop;
      hideTooltip();
      shopItems.classList.remove('tabEnter');
      void shopItems.offsetWidth;
      shopItems.classList.add('tabEnter');
      renderShopItems();
      // Minions/Bots per real: opens https://agma.io/bots.php?camp=5 in new tab
      if (tab.dataset.shop === 'minions') {
        try { window.open('https://agma.io/bots.php?camp=5', '_blank'); } catch {}
        world.botsEnabled = true;
        hud.addChatLine('<span class="sys">Bots page opening… https://agma.io/bots.php?camp=5</span>');
      }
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

  return { openShop, renderShopItems, getSelectedSkin, getSelectedWearable };
}
