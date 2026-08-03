import { CONFIG } from '../config.js';
import { clamp, formatMass } from '../utils.js';

// DOM HUD: mass, stats, leaderboard, minimap, chat stub, action bar, death overlay.
export class Hud {
  constructor(world) {
    this.world = world;
    this.el = {
      hud: document.getElementById('hud'),
      massValue: document.getElementById('massValue'),
      coinCount: document.getElementById('coinCount'),
      fpsValue: document.getElementById('fpsValue'),
      pingValue: document.getElementById('pingValue'),
      topMassValue: document.getElementById('topMassValue'),
      cellCountValue: document.getElementById('cellCountValue'),
      leaderboardList: document.getElementById('leaderboardList'),
      minimap: document.getElementById('minimap'),
      deathOverlay: document.getElementById('deathOverlay'),
      deathStats: document.getElementById('deathStats'),
      respawnBtn: document.getElementById('respawnBtn'),
      chatLog: document.getElementById('chatLog'),
      chatInput: document.getElementById('chatInput'),
      powerupBar: document.getElementById('powerupBar'),
      actionSkin: document.getElementById('actionSkin'),
    };
    this.minimapCtx = this.el.minimap.getContext('2d');
    this.lbTimer = 0;
    this.buildPowerupBar();

    this.el.chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && this.el.chatInput.value.trim()) {
        this.addChatLine(`<b>${this.world.player?.name ?? 'you'}</b>: ${this.escape(this.el.chatInput.value.trim())}`);
        this.el.chatInput.value = '';
        this.el.chatInput.blur();
      } else if (e.key === 'Escape') {
        this.el.chatInput.blur();
      }
      e.stopPropagation();
    });
  }

  escape(s) {
    return s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  }

  addChatLine(html, cls = '') {
    const div = document.createElement('div');
    if (cls) div.className = cls;
    div.innerHTML = html;
    this.el.chatLog.appendChild(div);
    while (this.el.chatLog.children.length > 12) this.el.chatLog.firstChild.remove();
    this.el.chatLog.scrollTop = this.el.chatLog.scrollHeight;
  }

  show() {
    this.el.hud.hidden = false;
  }
  hide() {
    this.el.hud.hidden = true;
  }

  showDeath(score) {
    this.el.deathStats.textContent = `Final score: ${formatMass(score)} mass. You got eaten!`;
    this.el.deathOverlay.hidden = false;
  }
  hideDeath() {
    this.el.deathOverlay.hidden = true;
  }

  setSkin(color) {
    this.el.actionSkin.style.background = color;
  }

  // ---------- powerups ----------
  buildPowerupBar() {
    // icon, name, coin cost, inventory key — effects wired in main.js
    this.powerups = [
      { key: 'speed', icon: '⚡', cost: 5900, label: '2x Speed' },
      { key: 'recombine', icon: '🧲', cost: 9000, label: 'Recombine' },
      { key: 'growth', icon: '🧪', cost: 8000, label: '+1000 Mass' },
      { key: 'freeze', icon: '❄️', cost: 8000, label: 'Freeze' },
      { key: 'virus', icon: '🦠', cost: 38000, label: 'Spawn Virus' },
      { key: 'shield', icon: '🛡️', cost: 12000, label: 'Virus Shield' },
      { key: 'portal', icon: '🌀', cost: 15000, label: 'Portal' },
      { key: 'push', icon: '💥', cost: 3000, label: 'Push 360°' },
    ];
    this.inventory = { speed: 1, recombine: 1, growth: 1, freeze: 1, virus: 0, shield: 0, portal: 0, push: 1 };
    this.onUsePowerup = null; // set by main

    this.el.powerupBar.innerHTML = '';
    for (const p of this.powerups) {
      const btn = document.createElement('button');
      btn.className = 'powerup' + (this.inventory[p.key] > 0 ? '' : ' empty');
      btn.title = `${p.label} — ${p.cost} coins`;
      btn.innerHTML = `<span>${p.icon}</span><span class="cost">${p.cost}</span><span class="count">${this.inventory[p.key]}</span>`;
      btn.addEventListener('click', () => {
        if (this.inventory[p.key] > 0) {
          this.inventory[p.key]--;
          this.onUsePowerup?.(p.key);
          this.refreshPowerupBar();
        }
      });
      btn.dataset.key = p.key;
      this.el.powerupBar.appendChild(btn);
    }
  }

  refreshPowerupBar() {
    for (const btn of this.el.powerupBar.children) {
      const key = btn.dataset.key;
      const n = this.inventory[key];
      btn.classList.toggle('empty', n <= 0);
      btn.querySelector('.count').textContent = String(n);
    }
  }

  // Eating gold drops occasionally grants a powerup (called from main on coin gain).
  maybeGrantPowerup(rand) {
    if (rand() < 0.02) {
      const key = this.powerups[Math.floor(rand() * this.powerups.length)].key;
      this.inventory[key]++;
      this.refreshPowerupBar();
      this.addChatLine(`<span class="sys">Found powerup: ${key}</span>`);
    }
  }

  // ---------- per-frame ----------
  update(dt, fps) {
    const p = this.world.player;
    if (!p) return;
    const totalMass = p.cells.reduce((s, c) => s + c.mass, 0);

    this.el.massValue.textContent = formatMass(totalMass);
    this.el.coinCount.textContent = String(p.coins);
    this.el.fpsValue.textContent = String(fps);
    this.el.pingValue.textContent = String(8 + Math.floor(Math.random() * 10)); // simulated
    this.el.cellCountValue.textContent = String(p.cells.length);

    // leaderboard ~4Hz
    this.lbTimer -= dt;
    if (this.lbTimer <= 0) {
      this.lbTimer = 0.25;
      const rows = this.world.leaderboard();
      this.el.topMassValue.textContent = formatMass(rows[0]?.mass ?? 0);
      const top = rows.slice(0, 10);
      const myRank = rows.findIndex((r) => r.isPlayer);
      let html = '';
      top.forEach((r, i) => {
        html += `<li class="${r.isPlayer ? 'me' : ''}"><span>${i + 1}. <span class="nm">${this.escape(r.name)}</span></span><span>${formatMass(r.mass)}</span></li>`;
      });
      if (myRank >= 10) {
        html += `<li class="me"><span>${myRank + 1}. <span class="nm">${this.escape(p.name)}</span></span><span>${formatMass(totalMass)}</span></li>`;
      }
      this.el.leaderboardList.innerHTML = html;
    }

    this.drawMinimap();
  }

  drawMinimap() {
    const ctx = this.minimapCtx;
    const size = this.el.minimap.width;
    const sector = size / 5;
    ctx.clearRect(0, 0, size, size);

    // dark 5x5 sector grid with A-E / 1-5 labels
    ctx.fillStyle = 'rgba(10,10,12,0.85)';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.font = '7px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i <= 5; i++) {
      ctx.beginPath();
      ctx.moveTo(i * sector, 0);
      ctx.lineTo(i * sector, size);
      ctx.moveTo(0, i * sector);
      ctx.lineTo(size, i * sector);
      ctx.stroke();
    }
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) {
        ctx.fillText(`${String.fromCharCode(65 + col)}${row + 1}`, col * sector + 2, row * sector + 8);
      }
    }

    const sx = size / CONFIG.world.width;
    const sy = size / CONFIG.world.height;

    // bot dots (grey)
    ctx.fillStyle = 'rgba(200,200,200,0.7)';
    for (const b of this.world.bots) {
      if (b.dead) continue;
      const c = b.centroid;
      ctx.beginPath();
      ctx.arc(c.x * sx, c.y * sy, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // player dot (bright green)
    const p = this.world.player;
    if (p && p.cells.length) {
      let x = 0;
      let y = 0;
      for (const c of p.cells) {
        x += c.x;
        y += c.y;
      }
      x /= p.cells.length;
      y /= p.cells.length;
      ctx.fillStyle = '#0aff0a';
      ctx.beginPath();
      ctx.arc(clamp(x * sx, 2, size - 2), clamp(y * sy, 2, size - 2), 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
