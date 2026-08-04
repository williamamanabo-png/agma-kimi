import './actionbar.css';

// Action-bar module — owns the inventory slots inside #actionBar.
// API surface (stable, consumed by main.js):
//   initActionBar({ inventory, canUse, onOpenShop }) → { renderActionBar }
// main.js supplies the shared inventory object and a canUse() guard
// (in-game + alive); effects come from POWERUP_DEFS.use().

export const POWERUP_DEFS = [
  { key: 'speed', icon: '⚡', label: '2x Speed', use: (world) => world.useSpeedBoost() },
  { key: 'recombine', icon: '🧲', label: 'Recombine', use: (world) => world.useRecombine() },
  { key: 'growth', icon: '🧪', label: '+1000 Mass', use: (world) => world.useGrowth() },
  { key: 'freeze', icon: '❄', label: 'Freeze', use: (world) => world.useFreeze() },
  { key: 'push', icon: '💥', label: 'Push 360°', use: (world) => world.usePush() },
  { key: 'virus', icon: '🦠', label: 'Spawn Virus', use: (world) => world.useSpawnVirus() },
  { key: 'frozenVirus', icon: '🧊', label: 'Frozen Virus', use: (world) => world.useFrozenVirus() },
  { key: 'shield', icon: '🛡', label: 'Virus Shield', use: (world) => world.useShield() },
  { key: 'portal', icon: '🌀', label: 'Portal', use: (world) => world.usePortal() },
  { key: 'goldBlock', icon: '🟨', label: 'Gold Block', use: (world) => world.useGoldBlock() },
  { key: 'mothercell', icon: '🔴', label: 'Mothercell', use: (world) => world.useMothercell() },
];

export function initActionBar({ world, inventory, canUse, onOpenShop }) {
  function ownedTotal() {
    return Object.values(inventory).reduce((a, b) => a + b, 0);
  }

  function renderActionBar() {
    const slots = document.getElementById('abSlots');
    slots.innerHTML = '';
    for (const def of POWERUP_DEFS) {
      const n = inventory[def.key] ?? 0;
      if (n <= 0) continue; // real inventory shows owned items only
      const btn = document.createElement('button');
      btn.className = 'abItem';
      btn.title = `${def.label} (${n} left)`;
      btn.innerHTML = `${def.icon}<span class="abCount">${n}</span>`;
      btn.addEventListener('click', () => {
        if (!canUse()) return;
        if (inventory[def.key] > 0) {
          inventory[def.key]--;
          def.use(world);
          renderActionBar();
        }
      });
      slots.appendChild(btn);
    }
    document.getElementById('abShopCount').textContent = String(ownedTotal());
  }

  document.getElementById('abShop').addEventListener('click', onOpenShop);
  document.getElementById('abAdd').addEventListener('click', onOpenShop);

  renderActionBar();
  return { renderActionBar };
}
