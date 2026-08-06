import './menu.css';
import { CONFIG } from '../config.js';
import { pick } from '../utils.js';

// Optional dependency (owned by another agent) — guard for it missing.
let SKIN_CATALOG = null;
try {
  ({ SKIN_CATALOG } = await import('./skins-data.js'));
} catch {
  SKIN_CATALOG = null;
}

// Menu matching the real agma layout: three side-by-side panels
// (#loginPanel | #mainPanel | #serverPanel) + skins modal.
// Guest play flow: nick → #playBtn → spawn. No login required.
// onPlay({ name, color, serverLabel }) fires when PLAY is clicked.
export class Menu {
  constructor(onPlay, { openShop } = {}) {
    this.onPlay = onPlay;
    this.openShop = openShop;
    this.el = {
      menu: document.getElementById('menu'),
      loginPanel: document.getElementById('loginPanel'),
      mainPanel: document.getElementById('mainPanel'),
      serverPanel: document.getElementById('serverPanel'),
      nick: document.getElementById('nick'),
      guestBtn: document.getElementById('guestBtn'),
      playBtn: document.getElementById('playBtn'),
      spectateBtn: document.getElementById('spectateBtn'),
      previewSkin: document.getElementById('previewSkin'),
      skinsBtn: document.getElementById('skinsBtn'),
      skinsModal: document.getElementById('skinsModal'),
      skinsClose: document.getElementById('skinsClose'),
      skinGrid: document.getElementById('skinGrid'),
      skinPageLabel: document.getElementById('skinPageLabel'),
      skinSubcat: document.getElementById('skinSubcat'),
      serverList: document.getElementById('serverList'),
      loginTab: document.getElementById('loginTab'),
      regTab: document.getElementById('regTab'),
      loginForm: document.getElementById('loginForm'),
      regForm: document.getElementById('regForm'),
    };

    this.skinColor = pick(CONFIG.colors.playerSkins);
    this.skinPage = 0;
    this.skinCat = 'free';
    this.serverRegion = 'europe';
    // real default from live capture: EU | CRAZY 2 Dynamic Map
    this.selectedServer = { name: 'EU | CRAZY 2 Dynamic Map', mode: 'Free For All' };

    // skin catalog (Free/Level/Buy/Gold/Custom tabs like the real site)
    this.skinsByCat = {
      free: ['#64c9ff', '#f44336', '#4caf50', '#ff8a00', '#bc80ff', '#ff6d8d', '#73ffd0', '#ffd668',
        '🐸', '🦊', '🐼', '🐙', '🍕', '💩', '😂', '👽'],
      level: ['#9fc5e8', '#6fa8dc', '#c96d0e', '#0aff0a', '#f2fbff', '#b5b9c0', '🦁', '🐷'],
      buy: ['🇬🇧', '🇺🇸', '🇩🇪', '🇫🇷', '🇧🇷', '🇯🇵', '🤡', '😎'],
      gold: ['#ffd700', '#ffdf6b', '#c9a227', '🏆', '👑', '💰'],
      custom: ['🎨'],
    };
    // shared catalog from skins-data.js (when available): exposed for the shop
    // and used to populate the fallback skins modal.
    this.skinCatalog = SKIN_CATALOG ?? null;
    if (this.skinCatalog) {
      for (const [cat, items] of Object.entries(this.skinCatalog)) {
        if (Array.isArray(items) && items.length) {
          this.skinsByCat[cat] = items.map((item) =>
            typeof item === 'string' ? item : (item.color ?? item.value ?? item.emoji ?? item.name));
        }
      }
    }
    this.subcats = { free: 'Popular', level: 'Level skins', buy: 'Shop skins', gold: 'Gold member', custom: 'Upload your own' };

    // server list mirrored from the live capture (EU), plausible variants for others
    this.servers = {
      europe: [
        { name: 'EU | Infection (Beta)', players: '16/150', mode: 'Infection' },
        { name: 'EU | Battle Royale', players: '5/200', mode: 'Battle Royale' },
        { name: 'EU | TEAM Selffeed Royale', players: '9/200', mode: 'Battle Royale' },
        { name: 'EU | CRAZY 2 Dynamic Map', players: '28/150', mode: 'Free For All' },
        { name: 'EU | PopSplit Paradise', players: '10/150', mode: 'Free For All' },
        { name: 'EU | Instant', players: '35/150', mode: 'Free For All' },
        { name: 'EU | Supersonic/Minions', players: '6/150', mode: 'Free For All' },
        { name: 'EU | SlowSplit VirusFarm', players: '11/150', mode: 'Experimental' },
        { name: 'EU | Gigantic', players: '7/150', mode: 'Experimental' },
        { name: 'EU | Gig 2 [128x]', players: '26/150', mode: 'Experimental' },
        { name: 'EU | Gig 3 [No Pows]', players: '24/150', mode: 'Experimental' },
        { name: 'EU | MegaSplit', players: '54/150', mode: 'Experimental' },
        { name: 'EU | Selffeed On Redbull', players: '23/150', mode: 'Selffeed' },
        { name: 'EU | Selffeed EU', players: '30/100', mode: 'Selffeed' },
      ],
      na: [
        { name: 'NA | CRAZY 2 Dynamic Map', players: '41/150', mode: 'Free For All' },
        { name: 'NA | Battle Royale', players: '12/200', mode: 'Battle Royale' },
        { name: 'NA | Instant', players: '22/150', mode: 'Free For All' },
        { name: 'NA | Gigantic', players: '9/150', mode: 'Experimental' },
        { name: 'NA | MegaSplit', players: '33/150', mode: 'Experimental' },
        { name: 'NA | Selffeed NA', players: '18/100', mode: 'Selffeed' },
        { name: 'NA | Infection (Beta)', players: '8/150', mode: 'Infection' },
      ],
      asia: [
        { name: 'AS | CRAZY 2 Dynamic Map', players: '19/150', mode: 'Free For All' },
        { name: 'AS | Battle Royale', players: '4/200', mode: 'Battle Royale' },
        { name: 'AS | Instant', players: '14/150', mode: 'Free For All' },
        { name: 'AS | MegaSplit', players: '21/150', mode: 'Experimental' },
        { name: 'AS | Selffeed AS', players: '11/100', mode: 'Selffeed' },
      ],
    };

    this.wire();
    this.renderSkins();
    this.renderServers();
    this.updatePreview();
  }

  wire() {
    // login/register tabs (visual only — guest play needs no account)
    this.el.loginTab.addEventListener('click', () => this.showLoginForm(true));
    this.el.regTab.addEventListener('click', () => this.showLoginForm(false));
    document.getElementById('regNow').addEventListener('click', (e) => {
      e.preventDefault();
      this.showLoginForm(false);
    });
    document.getElementById('loginNow').addEventListener('click', (e) => {
      e.preventDefault();
      this.showLoginForm(true);
    });

    // guest button: jump straight to the center panel nick field
    this.el.guestBtn.addEventListener('click', () => {
      this.el.nick.focus();
      this.el.nick.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    // PLAY
    this.el.playBtn.addEventListener('click', () => this.play());
    this.el.nick.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.play();
      e.stopPropagation();
    });
    this.el.spectateBtn.addEventListener('click', () => this.play(true));

    // real agma: the Skins circle button opens the SHOP on the skins tab;
    // the separate skins modal is only a fallback until openShop is wired in.
    this.el.skinsBtn.addEventListener('click', () => {
      if (this.openShop) {
        this.openShop('skins');
      } else {
        this.el.skinsModal.hidden = false;
      }
    });
    this.el.skinsClose.addEventListener('click', () => {
      this.el.skinsModal.hidden = true;
    });
    this.el.skinsModal.addEventListener('click', (e) => {
      if (e.target === this.el.skinsModal) this.el.skinsModal.hidden = true;
    });

    document.querySelectorAll('.skinTab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.skinTab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        this.skinCat = tab.dataset.cat;
        this.skinPage = 0;
        this.renderSkins();
      });
    });

    document.getElementById('skinPrev').addEventListener('click', () => {
      this.skinPage = Math.max(0, this.skinPage - 1);
      this.renderSkins();
    });
    document.getElementById('skinNext').addEventListener('click', () => {
      this.skinPage += 1;
      this.renderSkins();
    });

    // region tabs
    document.querySelectorAll('.regionTab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.regionTab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        this.serverRegion = tab.dataset.region;
        this.renderServers();
      });
    });

    // mobile nav: Login / Servers buttons swap the visible panel
    document.getElementById('mobileLoginBtn').addEventListener('click', () => {
      this.el.menu.classList.toggle('mobile-show-login');
      this.el.menu.classList.remove('mobile-show-server');
    });
    document.getElementById('mobileServerBtn').addEventListener('click', () => {
      this.el.menu.classList.toggle('mobile-show-server');
      this.el.menu.classList.remove('mobile-show-login');
    });

    // server panel top tabs (Servers / Hiscores / Settings)
    document.querySelectorAll('#serverPanel .mTab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('#serverPanel .mTab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        const which = tab.dataset.stab;
        document.getElementById('serverTabPage').hidden = which !== 'servers';
        document.getElementById('hiscoresPage').hidden = which !== 'hiscores';
        document.getElementById('settingsPage').hidden = which !== 'settings';
      });
    });

    // settings toggles: flip body classes so the game/theme can react
    // (defaults mirror the real site: names, mass, grid, animations on)
    const settingClass = {
      showNames: 'no-names',
      showMass: 'no-mass',
      showGrid: 'no-grid',
      showSkins: 'no-skins',
      showMinimap: 'no-minimap',
      transparentVirus: 'transparent-viruses',
      darkTheme: 'dark-map',
      lowGraphics: 'low-graphics',
      animations: 'no-animations',
      showFps: 'no-fps',
    };
    document.querySelectorAll('#settingsPage [data-setting]').forEach((input) => {
      const cls = settingClass[input.dataset.setting];
      if (!cls) return;
      // negative-polarity classes (no-*) apply when the box is unchecked
      const negative = cls.startsWith('no-');
      document.body.classList.toggle(cls, negative ? !input.checked : input.checked);
      input.addEventListener('change', () => {
        document.body.classList.toggle(cls, negative ? !input.checked : input.checked);
      });
    });
  }

  showLoginForm(login) {
    this.el.loginForm.hidden = !login;
    this.el.regForm.hidden = login;
    this.el.loginTab.classList.toggle('active', login);
    this.el.regTab.classList.toggle('active', !login);
  }

  play(spectate = false) {
    const name = this.el.nick.value.trim() || 'Guest';
    this.el.menu.hidden = true;
    this.onPlay({ name, color: this.skinColor, serverLabel: this.selectedServer.name, spectate });
  }

  renderSkins() {
    const perPage = 8;
    const all = this.skinsByCat[this.skinCat] ?? [];
    const pages = Math.max(1, Math.ceil(all.length / perPage));
    this.skinPage = Math.min(this.skinPage, pages - 1);
    const slice = all.slice(this.skinPage * perPage, this.skinPage * perPage + perPage);

    this.el.skinGrid.innerHTML = '';
    for (const s of slice) {
      const div = document.createElement('div');
      div.className = 'skin' + (s === this.skinColor ? ' selected' : '');
      if (s.startsWith('#')) {
        div.style.background = s;
      } else {
        div.textContent = s;
      }
      div.addEventListener('click', () => {
        if (s.startsWith('#')) {
          this.skinColor = s;
          this.updatePreview();
        }
        this.el.skinGrid.querySelectorAll('.skin').forEach((el) => el.classList.remove('selected'));
        div.classList.add('selected');
      });
      this.el.skinGrid.appendChild(div);
    }
    this.el.skinPageLabel.textContent = `Page ${this.skinPage + 1} / ${pages}`;
    this.el.skinSubcat.textContent = this.subcats[this.skinCat] ?? '';
  }

  renderServers() {
    this.el.serverList.innerHTML = '';
    for (const s of this.servers[this.serverRegion] ?? []) {
      const tr = document.createElement('tr');
      if (s.name === this.selectedServer.name) tr.classList.add('active');
      tr.innerHTML = `<td>${s.name}</td><td>${s.players}</td><td>${s.mode}</td>`;
      tr.addEventListener('click', () => {
        this.selectedServer = s;
        this.el.serverList.querySelectorAll('tr').forEach((el) => el.classList.remove('active'));
        tr.classList.add('active');
      });
      this.el.serverList.appendChild(tr);
    }
  }

  updatePreview() {
    // #previewSkin was removed from the menu (real agma has no preview ball) — guard.
    if (this.el.previewSkin) this.el.previewSkin.style.background = this.skinColor;
  }

  show() {
    this.el.menu.hidden = false;
  }

  hide() {
    this.el.menu.hidden = true;
  }
}
