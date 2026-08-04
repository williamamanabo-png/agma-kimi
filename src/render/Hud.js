import './hud.css';
import '../ui/howto.css';
import { CONFIG } from '../config.js';
import { clamp, formatMass } from '../utils.js';

// DOM HUD: mass, stats, daily challenge, leaderboard, minimap, chat, action bar, death overlay.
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
      respawnBtn: document.getElementById('respawnBtn'),
      chatLog: document.getElementById('chatLog'),
      chatInput: document.getElementById('chatInput'),
      actionSkin: document.getElementById('actionSkin'),
    };
    this.minimapCtx = this.el.minimap.getContext('2d');
    this.lbTimer = 0;

    // chat input + commands
    this.el.chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && this.el.chatInput.value.trim()) {
        this.handleChat(this.el.chatInput.value.trim());
        this.el.chatInput.value = '';
        this.el.chatInput.blur();
      } else if (e.key === 'Escape') {
        this.el.chatInput.blur();
      }
      e.stopPropagation();
    });

    document.getElementById('chatHelpBtn').addEventListener('click', () => {
      const p = document.getElementById('chatCmdPanel');
      p.hidden = !p.hidden;
    });
  }

  handleChat(text) {
    const p = this.world.player;
    if (text.startsWith('/')) {
      const [cmd, ...rest] = text.split(' ');
      switch (cmd) {
        case '/help':
          document.getElementById('chatCmdPanel').hidden = false;
          this.addChatLine('<span class="sys">Commands listed in the panel.</span>');
          return;
        case '/claim':
          this.world.wallet += 100;
          this.addChatLine('<span class="sys">Claimed 100 free daily coins!</span>');
          return;
        case '/rank': {
          const rows = this.world.leaderboard();
          const rank = rows.findIndex((r) => r.isPlayer) + 1;
          this.addChatLine(`<span class="sys">${this.escape(p.name)} is rank #${rank || '?'} on the leaderboard!</span>`);
          return;
        }
        case '/level':
          this.addChatLine(`<span class="sys">${this.escape(p.name)} is level 1!</span>`);
          return;
        case '/coins':
          this.addChatLine(`<span class="sys">${this.escape(p.name)} has ${this.world.wallet} coins!</span>`);
          return;
        case '/hours':
          this.addChatLine(`<span class="sys">${this.escape(p.name)} has played for 1 hour total.</span>`);
          return;
        case '/stats':
          this.addChatLine(`<span class="sys">${this.escape(p.name)}: 0 wins, 0 kills in Battle Royale.</span>`);
          return;
        case '/ping':
          this.addChatLine(`<span class="sys">Ping: ${document.getElementById('pingValue').textContent}ms</span>`);
          return;
        case '/fps':
          this.addChatLine(`<span class="sys">FPS: ${document.getElementById('fpsValue').textContent}</span>`);
          return;
        case '/pm':
          this.addChatLine(`<span class="sys">(PM → ${this.escape(rest[0] ?? '?')}): ${this.escape(rest.slice(1).join(' '))}</span>`);
          return;
        case '/party':
          this.addChatLine(`<span class="sys">(Party) ${this.escape(p.name)}: ${this.escape(rest.join(' '))}</span>`);
          return;
        case '/spin':
          this.addChatLine('<span class="sys">You spin your cells!</span>');
          return;
        case '/shake':
          this.addChatLine('<span class="sys">You shake your cells!</span>');
          return;
        default:
          this.addChatLine(`<span class="sys">Unknown command. Try /help</span>`);
          return;
      }
    }
    this.addChatLine(`<b>${this.escape(p?.name ?? 'you')}</b>: ${this.escape(text)}`);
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

  showDeath(stats) {
    // stats: { mass, cellsEaten, timeAlive, bestRank, coins }
    document.getElementById('dsMass').textContent = formatMass(stats.mass);
    document.getElementById('dsCells').textContent = String(stats.cellsEaten);
    const mins = Math.floor(stats.timeAlive / 60);
    const secs = Math.floor(stats.timeAlive % 60);
    document.getElementById('dsTime').textContent = `${mins}:${String(secs).padStart(2, '0')}`;
    document.getElementById('dsRank').textContent = `#${stats.bestRank || '–'}`;
    document.getElementById('dsCoins').textContent = String(stats.coins);
    this.el.deathOverlay.hidden = false;
  }
  hideDeath() {
    this.el.deathOverlay.hidden = true;
  }

  setSkin(color) {
    this.el.actionSkin.style.background = color;
  }

  // ---------- per-frame ----------
  update(dt, fps) {
    const p = this.world.player;
    const totalMass = p ? p.cells.reduce((s, c) => s + c.mass, 0) : 0;

    this.el.massValue.textContent = formatMass(totalMass);
    this.el.coinCount.textContent = String(this.world.wallet);
    this.el.fpsValue.textContent = String(fps);
    this.el.pingValue.textContent = String(8 + Math.floor(Math.random() * 10)); // simulated
    this.el.cellCountValue.textContent = String(p?.cells.length ?? 0);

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
        html += `<li class="${r.isPlayer ? 'me' : ''}"><span>${i + 1}. <span class="nm">${this.escape(r.name)}</span></span></li>`;
      });
      if (p && myRank >= 10) {
        html += `<li class="me"><span>${myRank + 1}. <span class="nm">${this.escape(p.name)}</span></span></li>`;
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
