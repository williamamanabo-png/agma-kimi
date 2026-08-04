import './actionbar.css';

// Action-bar module — owns the inventory slots inside #actionBar.
// API surface (stable, consumed by main.js):
//   initActionBar({ inventory, canUse, onOpenShop }) → { renderActionBar }
// main.js supplies the shared inventory object and a canUse() guard
// (in-game + alive); effects come from POWERUP_DEFS.use().

export const POWERUP_DEFS = [
  { key: 'speed', icon: '⚡', img: '/img/inv_speed.png', label: '2x Speed', use: (world) => world.useSpeedBoost() },
  { key: 'recombine', icon: '🧲', img: '/img/store/recombine-min.png', label: 'Recombine', use: (world) => world.useRecombine() },
  { key: 'growth', icon: '🧪', img: '/img/growth.png', label: '+1000 Mass', use: (world) => world.useGrowth() },
  { key: 'freeze', icon: '❄', img: '/img/inv_freeze2.png', label: 'Freeze', use: (world) => world.useFreeze() },
  { key: 'push', icon: '💥', img: '/img/push_lo.png', label: 'Push 360°', use: (world) => world.usePush() },
  { key: 'virus', icon: '🦠', img: '/img/store/virus3.png', label: 'Spawn Virus', use: (world) => world.useSpawnVirus() },
  { key: 'frozenVirus', icon: '🧊', img: '/img/store/frozen_virus.png', label: 'Frozen Virus', use: (world) => world.useFrozenVirus() },
  { key: 'shield', icon: '🛡', img: '/img/inv_shield5.png', label: 'Virus Shield', use: (world) => world.useShield() },
  { key: 'portal', icon: '🌀', img: '/img/store/portal.png', label: 'Portal', use: (world) => world.usePortal() },
  { key: 'goldBlock', icon: '🟨', img: '/img/store/goldore.png', label: 'Gold Block', use: (world) => world.useGoldBlock() },
  { key: 'mothercell', icon: '🔴', img: '/img/store/mothercell3.png', label: 'Mothercell', use: (world) => world.useMothercell() },
];

export function initActionBar({ world, inventory, canUse, onOpenShop }) {
  let prevCounts = null;

  function ownedTotal() {
    return Object.values(inventory).reduce((a, b) => a + b, 0);
  }

  function buildSlot(def, n, isNew, isUsed) {
    const btn = document.createElement('button');
    btn.className = 'abItem' + (isNew ? ' abPopIn' : '');
    // Rich tooltip is a div (native title can't be styled); suppress native one.
    const img = document.createElement('img');
    img.className = 'abIcon';
    img.src = def.img;
    img.alt = def.label;
    img.draggable = false;
    img.addEventListener('error', () => {
      img.remove();
      btn.prepend(document.createTextNode(def.icon)); // emoji fallback
    });
    const count = document.createElement('span');
    count.className = 'abCount' + (isUsed ? ' abBounce' : '');
    count.textContent = String(n);
    const tip = document.createElement('span');
    tip.className = 'abTip';
    tip.textContent = `${def.label} ×${n}`;
    btn.append(img, count, tip);
    btn.addEventListener('click', () => {
      if (!canUse()) return;
      if (inventory[def.key] > 0) {
        inventory[def.key]--;
        def.use(world);
        renderActionBar();
      }
    });
    return btn;
  }

  function renderActionBar() {
    const slots = document.getElementById('abSlots');
    const nextCounts = {};
    slots.innerHTML = '';
    for (const def of POWERUP_DEFS) {
      const n = inventory[def.key] ?? 0;
      if (n <= 0) continue; // real inventory shows owned items only
      nextCounts[def.key] = n;
      const prev = prevCounts ? prevCounts[def.key] ?? 0 : n;
      const isNew = prevCounts !== null && prev === 0 && n > 0;
      const isUsed = prevCounts !== null && prev > n;
      slots.appendChild(buildSlot(def, n, isNew, isUsed));
    }
    prevCounts = nextCounts;
    document.getElementById('abShopCount').textContent = String(ownedTotal());
  }

  document.getElementById('abShop').addEventListener('click', onOpenShop);
  document.getElementById('abAdd').addEventListener('click', onOpenShop);

  renderActionBar();
  return { renderActionBar };
}
