import { CONFIG } from '../config.js';
import { pick } from '../utils.js';

// Three-panel menu flow: #loginPanel → #mainPanel → #serverPanel.
// onPlay({ name, color, serverLabel }) fires when PLAY is clicked.
export class Menu {
  constructor(onPlay) {
    this.onPlay = onPlay;
    this.el = {
      menu: document.getElementById('menu'),
      loginPanel: document.getElementById('loginPanel'),
      mainPanel: document.getElementById('mainPanel'),
      serverPanel: document.getElementById('serverPanel'),
      nick: document.getElementById('nick'),
      guestBtn: document.getElementById('guestBtn'),
      previewSkin: document.getElementById('previewSkin'),
      playBtn: document.getElementById('playBtn'),
      skinGrid: document.getElementById('skinGrid'),
      skinPageLabel: document.getElementById('skinPageLabel'),
      skinSubcat: document.getElementById('skinSubcat'),
      serverList: document.getElementById('serverList'),
      backToMain: document.getElementById('backToMain'),
    };

    this.skinColor = pick(CONFIG.colors.playerSkins);
    this.skinPage = 0;
    this.skinCat = 'popular';
    this.serverRegion = 'europe';
    this.selectedServer = null;

    this.skinsByCat = {
      popular: ['#64c9ff', '#f44336', '#4caf50', '#ff8a00', '#bc80ff', '#ff6d8d', '#73ffd0', '#ffd668'],
      new: ['#9fc5e8', '#6fa8dc', '#c96d0e', '#0aff0a', '#f2fbff', '#b5b9c0'],
      animals: ['🐸', '🦊', '🐼', '🐙', '🦁', '🐷'],
      flags: ['🇬🇧', '🇺🇸', '🇩🇪', '🇫🇷', '🇧🇷', '🇯🇵'],
      memes: ['😂', '💩', '👽', '🤡', '😎', '🍕'],
    };
    this.subcats = {
      popular: 'Solid colors',
      new: 'Fresh drops',
      animals: 'Critters',
      flags: 'National',
      memes: 'Dank',
    };
    this.servers = {
      europe: [
        { name: 'Crazy EU #1', mode: 'Crazy', players: 342 },
        { name: 'Selffeed EU #2', mode: 'Selffeed', players: 187 },
        { name: 'Battle Royale EU #1', mode: 'Battle Royale', players: 96 },
        { name: 'Infection EU #3', mode: 'Infection', players: 54 },
      ],
      na: [
        { name: 'Crazy NA #1', mode: 'Crazy', players: 411 },
        { name: 'Selffeed NA #1', mode: 'Selffeed', players: 143 },
        { name: 'Battle Royale NA #2', mode: 'Battle Royale', players: 78 },
        { name: 'Infection NA #1', mode: 'Infection', players: 39 },
      ],
      asia: [
        { name: 'Crazy AS #1', mode: 'Crazy', players: 268 },
        { name: 'Selffeed AS #1', mode: 'Selffeed', players: 92 },
        { name: 'Battle Royale AS #1', mode: 'Battle Royale', players: 61 },
        { name: 'Infection AS #2', mode: 'Infection', players: 33 },
      ],
    };

    this.wire();
    this.renderSkins();
    this.renderServers();
    this.updatePreview();
  }

  wire() {
    this.el.guestBtn.addEventListener('click', () => this.showPanel('main'));

    this.el.playBtn.addEventListener('click', () => {
      const name = this.el.nick.value.trim() || 'Guest';
      const server = this.selectedServer?.name ?? 'Crazy EU #1';
      this.el.menu.hidden = true;
      this.onPlay({ name, color: this.skinColor, serverLabel: server });
    });

    this.el.backToMain.addEventListener('click', () => this.showPanel('main'));

    document.querySelectorAll('.skinTab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.skinTab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        this.skinCat = tab.dataset.cat;
        this.skinPage = 0;
        this.renderSkins();
      });
    });

    document.querySelectorAll('.regionTab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.regionTab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        this.serverRegion = tab.dataset.region;
        this.renderServers();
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

    // server panel is reachable from main panel by double-clicking PLAY label row;
    // keep the flow login → main → server via a small link under PLAY:
    const serverLink = document.createElement('button');
    serverLink.className = 'linkBtn';
    serverLink.textContent = 'choose server';
    serverLink.addEventListener('click', () => this.showPanel('server'));
    this.el.playBtn.insertAdjacentElement('afterend', serverLink);
  }

  showPanel(which) {
    this.el.loginPanel.hidden = which !== 'login';
    this.el.mainPanel.hidden = which !== 'main';
    this.el.serverPanel.hidden = which !== 'server';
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
        div.style.background = '#222';
        div.style.fontSize = '26px';
        div.textContent = s;
      }
      div.addEventListener('click', () => {
        if (s.startsWith('#')) this.skinColor = s;
        document.querySelectorAll('.skin').forEach((el) => el.classList.remove('selected'));
        div.classList.add('selected');
        this.updatePreview();
      });
      this.el.skinGrid.appendChild(div);
    }
    this.el.skinPageLabel.textContent = `${this.skinPage + 1} / ${pages}`;
    this.el.skinSubcat.textContent = this.subcats[this.skinCat] ?? '';
  }

  renderServers() {
    this.el.serverList.innerHTML = '';
    for (const s of this.servers[this.serverRegion] ?? []) {
      const li = document.createElement('li');
      li.innerHTML = `<span>${s.name}</span><span class="mode">${s.mode}</span><span class="players">${s.players} playing</span>`;
      li.addEventListener('click', () => {
        this.selectedServer = s;
        this.el.serverList.querySelectorAll('li').forEach((el) => el.classList.remove('selected'));
        li.classList.add('selected');
        this.showPanel('main');
      });
      this.el.serverList.appendChild(li);
    }
  }

  updatePreview() {
    this.el.previewSkin.style.background = this.skinColor;
  }

  show() {
    this.el.menu.hidden = false;
    this.showPanel('login');
  }

  hide() {
    this.el.menu.hidden = true;
  }
}
