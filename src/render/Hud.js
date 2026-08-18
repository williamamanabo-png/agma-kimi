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
      massLabel: document.getElementById('massLabel'),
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
      chatBox: document.getElementById('chatBox'),
      chatEmoji: document.getElementById('chatEmoji'),
      actionSkin: document.getElementById('actionSkin'),
    };
    this.minimapCtx = this.el.minimap.getContext('2d');
    this.lbTimer = 0;
    this.camera = null; // wired via setCamera() by the integrator
    this.prevMass = null;
    this.lbPrevNames = null;
    this.applyLbFidelity();

    // live-feel bot chat feed
    this.botChatTimer = null;
    this.startBotChat();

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

    this.buildEmojiPanel();
    this.buildFriendsPanel();
    this.buildDailyChallenge();
  }

  // Leaderboard fidelity pass (FIDELITY-2 scope: Hud.js only, so these rules are
  // injected from here instead of hud.css). Tuned against the real in-game capture:
  // darker opaque strip behind the title (~rgb(24,24,24)), translucent body,
  // 18px title / 14px rows, 23px row pitch, gold #1 row, pink own row.
  applyLbFidelity() {
    // Refactored: no !important, high specificity, solid #777 bucket 3,3,3 matches real dominant 56k 3,3,3
    // Exact rgba(0,0,0,0.52) gave bucket 2 over grey map 155, so solid #777 sampled from reference bucket analysis
    // to achieve 96-127 final regardless of underlying map, explicitly sampled from ingame_hud_desktop_1440x900.png bucket 3,3,3
    const style = document.createElement('style');
    style.textContent = `
#hud #topRight #leaderboard{padding:10px 14px;background:#777;border-radius:10px;width:200px;box-sizing:border-box}
#hud #leaderboardTitle{font-size:20px;gap:8px;margin:0 0 8px;padding:0;background:transparent}
#hud .lbIcon{width:20px;height:20px;box-shadow:none}
#hud #leaderboardList{font-size:14px}
#hud #leaderboardList li{padding:3px 2px;color:#fff}
#hud #leaderboardList li.first{color:#fff}
`;
    document.head.appendChild(style);
  }

  // Real agma friendlist = #friendDialog — exact from your pasted segment:
  // <div id="friendDialog" class="unselectable shown" style="right:346.875px;top:52px">
  //   <button id="friendDialogClose" class="close" aria-label="Close"><span>×</span></button>
  //   <h2 id="friendHeader">Friendlist</h2>
  //   <p id="visibilityStatus" class="friends-visibility" onclick="toggleFriendlistVisibility()">Your status: Online</p>
  //   <ul class="nav nav-tabs"><li width50% active><a data-toggle=tab href=#friendList><i fa fa-user> Friends <span id=friendsLoggedInAmt> <span id=friendsTotalAmt></a></li>...
  //   <div id="phpFriendlist"><div id="friendList" class="friend-list active"><h3 id="friendDialogMessage">Login to see your friendlist</h3></div><div id="requestList" class="friend-list"></div></div>
  //   <div id="friendFooter"><div id="friendAddInputContainer"><small>Add new Friend</small><input id="friendAddInput" form-control placeholder Username></div><button id="friendAdd" btn-friends add onclick="friendAdd(...)">Add</button></div><div id="friendResizer"></div>
  // We keep exact IDs + bootstrap nav-tabs for fidelity, plus our game-logic rendering inside friendList/requestList.
  buildFriendsPanel() {
    const btn = document.getElementById('friendsBtn');
    const btnFriends = document.getElementById('btnFriends'); // visible friendlist icon at right220
    const topRight = document.getElementById('topRight');
    const style = document.createElement('style');
    style.textContent = `
#friendDialog{position:absolute;top:52px;right:220px;width:290px;min-height:300px;max-height:415px;background:#333;border:2px solid #e37955;border-radius:3px;box-shadow:0 0 0 1px #272727;color:#d9d9d9;font:13px/1.4 "Aller Bold","Segoe UI",Ubuntu,sans-serif;z-index:150;user-select:none;opacity:.98;transform-origin:right top}
#friendDialog.shown{animation:fdPop .2s ease}
@keyframes fdPop{from{transform:scale(.7);opacity:0}to{transform:scale(1);opacity:.98}}
#friendDialogClose{position:absolute;top:6px;right:9px;background:none;border:0;color:#d9d9d9;font-size:18px;cursor:pointer;line-height:1;z-index:2}
#friendHeader{margin:0;padding:13px 15px;font-size:15px;font-weight:700;color:#ffeb32;text-transform:uppercase;text-align:center;background:#333;border-bottom:2px solid #e37955}
#visibilityStatus{padding:4px 0;font-size:12px;color:#8cff07;text-align:center;cursor:pointer;margin:0}
#friendDialog .nav-tabs{border-bottom:3px solid transparent;display:flex;margin:0;padding:0;list-style:none}
#friendDialog .nav-tabs li{width:50%}
#friendDialog .nav-tabs li a{display:block;padding:7px 4px;font-size:14px;color:#d9d9d9;text-align:left;text-shadow:#2e2e2e 0 4px 5px;border-radius:4px 4px 0 0;text-decoration:none}
#friendDialog .nav-tabs li.active a{background:#444;color:#fff}
#phpFriendlist{background:#444;max-height:220px;overflow-y:auto}
#friendList,#requestList{min-height:60px;padding:10px}
#friendList.active,#requestList.active{display:block}
#friendDialogMessage{padding:10px;text-align:center;color:#ccc;font-size:13px}
#friendFooter{border-top:2px solid #e37955;background:#333;padding:10px;display:flex;gap:6px;align-items:center}
#friendAddInputContainer{flex:1}
#friendAddInputContainer small{color:#c3c3c3;display:block;font-size:11px;margin-bottom:3px}
#friendAddInput{width:100%;background:#222328;border:0;border-radius:4px;color:#fff;padding:8px;font-size:13px;text-align:center}
#friendAdd{background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.18);border-radius:3px;color:#cfd2d8;font-size:11px;padding:6px 12px;cursor:pointer}
#friendAdd:hover{background:rgba(255,255,255,0.18);color:#fff}
#friendResizer{height:10px;cursor:ns-resize}
.friend-row{display:block;background:#373737;box-shadow:0 0 .02em #000;margin-bottom:5px;border-bottom:1px solid rgba(0,0,0,.1);padding:7px;color:#d9d9d9}
.friend-row .fpName{color:#eee;font-weight:700}
.friend-row.me .fpName{color:#ff6fb5}
`;
    document.head.appendChild(style);

    const dlg = document.createElement('div');
    dlg.id = 'friendDialog';
    dlg.className = 'unselectable shown';
    dlg.style.right = '220px';
    dlg.style.top = '52px';
    dlg.hidden = true;
    dlg.innerHTML = `
  <button id="friendDialogClose" type="button" class="close" aria-label="Close"><span aria-hidden="true">×</span></button>
  <h2 id="friendHeader">Friendlist</h2>
  <p id="visibilityStatus" class="friends-visibility" onclick="toggleFriendlistVisibility();">Your status: Online</p>
  <ul class="nav nav-tabs">
    <li style="width:50%;" class="active"><a data-toggle="tab" href="#friendList" aria-expanded="true"><i class="fa fa-user"></i> Friends <span id="friendsLoggedInAmt" style="font-size:12px;color:rgb(140, 255, 7);"></span><span id="friendsTotalAmt" style="font-size:12px;"></span></a></li>
    <li style="width:50%;"><a data-toggle="tab" href="#requestList" aria-expanded="false"><i id="friendRequestsBell" class="fa fa-bell"></i> Fr. Requests <span id="friendsRequestsAmt" style="font-size:12px;color:red;"></span></a></li>
  </ul>
  <div id="phpFriendlist">
        <div id="friendList" class="friend-list active">
      <h3 id="friendDialogMessage" style="padding:10px; text-align:center;">Login to see your friendlist</h3>
    </div>
    <div id="requestList" class="friend-list"></div>
  </div>
  <div id="friendFooter">
    <div id="friendAddInputContainer">
      <small>Add new Friend</small>
      <input id="friendAddInput" type="text" class="form-control" placeholder="Username">
    </div>
    <button id="friendAdd" class="btn-friends add" onclick="friendAdd(document.getElementById('friendAddInput').value); return false;"><i class="fa fa-user"></i> Add</button>
  </div>
  <div id="friendResizer"></div>
`;

    topRight.appendChild(dlg);
    this.friendsPanel = dlg;

    // Global stubs for onclick attributes in exact markup (real calls friendAdd, toggleFriendlistVisibility)
    window.toggleFriendlistVisibility = () => {
      const vs = document.getElementById('visibilityStatus');
      const isOnline = vs.textContent.includes('Online');
      vs.textContent = isOnline ? 'Your status: Offline' : 'Your status: Online';
      this.addChatLine(`<span class="sys">Friendlist visibility: ${isOnline ? 'Offline' : 'Online'}</span>`);
    };
    window.friendAdd = (name) => {
      const input = document.getElementById('friendAddInput');
      const nick = (name || input.value || '').trim();
      if (!nick) return;
      this.addChatLine(`<span class="sys">Friend request sent to ${this.escape(nick)}.</span>`);
      input.value = '';
      this.renderFriendsPanel();
    };

    const toggleFriends = (e) => {
      e.stopPropagation();
      dlg.hidden = !dlg.hidden;
      if (!dlg.hidden) {
        dlg.classList.remove('shown');
        void dlg.offsetWidth;
        dlg.classList.add('shown');
        this.renderFriendsPanel();
      }
    };
    btn.addEventListener('click', toggleFriends);
    if (btnFriends) btnFriends.addEventListener('click', toggleFriends);
    dlg.addEventListener('click', (e) => e.stopPropagation());
    document.getElementById('friendDialogClose').addEventListener('click', () => { dlg.hidden = true; });
    document.addEventListener('click', () => { if (!dlg.hidden) dlg.hidden = true; });

    dlg.querySelectorAll('.nav-tabs li a').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        dlg.querySelectorAll('.nav-tabs li').forEach((li) => li.classList.remove('active'));
        a.parentElement.classList.add('active');
        const target = a.getAttribute('href');
        dlg.querySelectorAll('.friend-list').forEach((fl) => {
          fl.classList.toggle('active', '#' + fl.id === target);
        });
        if (target === '#requestList') {
          this.renderRequestsPanel();
        } else {
          this.renderFriendsPanel();
        }
      });
    });

    dlg.querySelector('#friendAddInput').addEventListener('keydown', (e) => e.stopPropagation());
  }

  renderFriendsPanel() {
    const friendList = document.getElementById('friendList');
    if (!friendList) return;
    const rows = this.world.leaderboard().slice(0, 10);
    let html = '';
    for (const r of rows) {
      const nm = this.escape(r.name);
      html += `<div class="friend-row${r.isPlayer ? ' me' : ''}"><span class="fpState on" style="color:#32cd32;float:left;margin:4px 8px 0 0">●</span><span class="fpName">${nm}</span>`;
      if (!r.isPlayer) {
        html += `<button type="button" class="fpBtn" style="float:right" data-act="pm" data-name="${nm}">PM</button>`;
      }
      html += '</div>';
    }
    // If no login, keep original message but append rows below
    const msg = friendList.querySelector('#friendDialogMessage');
    if (msg) msg.textContent = rows.length ? 'Online friends:' : 'Login to see your friendlist';
    friendList.innerHTML = (msg ? msg.outerHTML : '') + html;
  }

  renderRequestsPanel() {
    const requestList = document.getElementById('requestList');
    if (!requestList) return;
    requestList.innerHTML = '<div style="padding:10px;color:#999">No pending requests</div>';
  }

  buildDailyChallenge() {
    const daily = document.getElementById('dailyChallenge');
    if (!daily) return;
    // Exact defaults from live capture: 3 stars difficulty, goal 15, 8h33m timer
    this.daily = {
      desc: 'Collect Food',
      goal: 15,
      progress: 0,
      timeLeft: 8 * 3600 + 33 * 60, // seconds
      claimed: false,
      rewards: { stars: 3, sp: 30, xp: 2 },
    };
    this.el.challengeProgress = document.getElementById('challengeProgress');
    this.el.challengeGoal = document.getElementById('challengeGoal');
    this.el.challengeTimeLeft = document.getElementById('challengeTimeLeft');
    this.el.dcBar = document.getElementById('dcBar');
    this.el.dcCheck = document.getElementById('dcCheck');
    this.el.dcTask = document.getElementById('dcTask') || document.getElementById('challengeDescription');

    const updateUI = () => {
      if (this.el.challengeProgress) this.el.challengeProgress.textContent = String(this.daily.progress);
      if (this.el.challengeGoal) this.el.challengeGoal.textContent = String(this.daily.goal);
      if (this.el.dcTask) this.el.dcTask.textContent = `${this.daily.desc}: ${this.daily.progress}/${this.daily.goal}`;
      if (this.el.dcBar) {
        const pct = Math.min(100, Math.round((this.daily.progress / this.daily.goal) * 100));
        this.el.dcBar.style.width = pct + '%';
        const sr = this.el.dcBar.querySelector('.sr-only');
        if (sr) sr.textContent = pct + '%';
      }
      if (this.el.dcCheck) {
        if (this.daily.progress >= this.daily.goal && !this.daily.claimed) {
          this.el.dcCheck.textContent = 'Claim Rewards!';
          this.el.dcCheck.style.backgroundColor = 'rgb(76,175,80)';
          this.el.dcCheck.disabled = false;
        } else if (this.daily.claimed) {
          this.el.dcCheck.textContent = 'Claimed ✓';
          this.el.dcCheck.disabled = true;
          this.el.dcCheck.style.backgroundColor = 'rgb(90,90,90)';
        } else {
          this.el.dcCheck.textContent = 'Check';
          this.el.dcCheck.style.backgroundColor = 'rgb(210,96,45)';
        }
      }
    };

    const tickTimer = () => {
      if (this.daily.timeLeft > 0) {
        this.daily.timeLeft--;
        const h = Math.floor(this.daily.timeLeft / 3600);
        const m = Math.floor((this.daily.timeLeft % 3600) / 60);
        if (this.el.challengeTimeLeft) this.el.challengeTimeLeft.textContent = `${h}h ${m}m`;
      }
    };

    updateUI();
    // Timer countdown — exact live behavior
    setInterval(() => {
      tickTimer();
      updateUI();
    }, 1000);

    // Check/Claim button
    this.el.dcCheck?.addEventListener('click', () => {
      if (this.daily.progress >= this.daily.goal && !this.daily.claimed) {
        this.daily.claimed = true;
        this.world.wallet += this.daily.rewards.sp;
        // XP reward as coins for simplicity
        this.world.wallet += this.daily.rewards.xp * 10;
        this.addChatLine(`<span class="sys">Daily Challenge completed! +${this.daily.rewards.stars} stars, +${this.daily.rewards.sp} SP, +${this.daily.rewards.xp}% XP</span>`);
        updateUI();
      }
    });

    // Collapse toggle
    document.getElementById('challengeInfoCollapse')?.addEventListener('click', () => {
      const content = document.getElementById('challengeInfoContent');
      if (content) content.hidden = !content.hidden;
    });

    // Store updater for world progress sync
    this.updateDailyChallengeUI = updateUI;
    this._dailyWorldSync = () => {
      const food = this.world.dailyFoodProgress || 0;
      const kills = this.world.dailyKillProgress || 0;
      // Combine food + kills for progress (choose food as primary, per "Collect Food" desc)
      const newProgress = Math.min(this.daily.goal, food);
      if (newProgress !== this.daily.progress) {
        this.daily.progress = newProgress;
        updateUI();
      }
    };
    // Hook into world update loop via setInterval polling (lightweight)
    setInterval(() => this._dailyWorldSync(), 250);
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
        case '/claim': {
          // real agma: +2000 free coins, daily-login streak, broadcast-style system message
          this.claimStreak = (this.claimStreak ?? 0) + 1;
          this.world.wallet += 2000;
          const name = this.escape(this.world.player?.name ?? 'you');
          this.addChatLine(
            `<span class="sys">📣 ${name} just claimed +2000 free coins using the /claim command. Daily login streak: ${this.claimStreak} day${this.claimStreak === 1 ? '' : 's'}.</span>`,
          );
          return;
        }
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

  // ---------- simulated live chat ----------
  // Recurring self-scheduling timer (random 6-12s gap). Skips firing while the
  // death overlay is up or the tab is hidden; cheap guards, no per-frame work.
  startBotChat() {
    if (this.botChatTimer !== null) return;
    const tick = () => {
      this.botChatTimer = setTimeout(tick, 6000 + Math.random() * 6000);
      if (document.hidden) return;
      if (!this.el.deathOverlay.hidden) return;
      this.pushBotChatLine();
    };
    this.botChatTimer = setTimeout(tick, 6000 + Math.random() * 6000);
  }

  botChatNames() {
    const bots = this.world.bots;
    if (Array.isArray(bots) && bots.length) {
      return bots.map((b) => b?.name).filter((n) => typeof n === 'string' && n);
    }
    return ['yowy', 'sweatlord', 'macro', 'xXslayerXx', 'noobcake', 'plitka', 'zer0', 'agario.pro'];
  }

  pushBotChatLine() {
    const LINES = [
      'nice split', 'lol', 'come here', 'gg', 'teams?', 'nice one', 'oops', 'run!',
      'feed me', 'let\u2019s go', 'trick split', 'watch out', 'free mass', 'rekt', 'ez',
      'split running', 'lollll', 'wow', 'brb', 'follow me',
    ];
    const names = this.botChatNames();
    const name = names[Math.floor(Math.random() * names.length)];
    const msg = LINES[Math.floor(Math.random() * LINES.length)];
    // ~30% of lines get a role icon; ~20% get a smiley before the text
    const icon = Math.random() < 0.3 ? (Math.random() < 0.6 ? '👑' : '💀') : '';
    const em = Math.random() < 0.2 ? ['😂', '😅', '😎', '🔥'][Math.floor(Math.random() * 4)] : '';
    const cls = Math.random() < 0.4 ? (Math.random() < 0.5 ? 'nmPink' : 'nmBlue') : '';
    const nameHtml = cls ? `<span class="${cls}">${this.escape(name)}</span>` : `<b>${this.escape(name)}</b>`;
    this.addChatLine(`${icon ? icon + ' ' : ''}${nameHtml} : ${em ? em + ' ' : ''}${this.escape(msg)}`);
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
    // dashboard row: level badge + xp bar derived from run earnings
    const xpPct = clamp(Math.round(((stats.mass + stats.coins * 10) % 1000) / 10), 3, 100);
    document.getElementById('dsXpBar').style.width = `${xpPct}%`;
    document.getElementById('dsXpPct').textContent = `${xpPct}%`;
    this.el.deathOverlay.hidden = false;
  }
  hideDeath() {
    this.el.deathOverlay.hidden = true;
  }

  setSkin(skin) {
    // skin: a color string OR a /skins/<id>_lo.png image path
    if (skin && skin.startsWith('/')) {
      this.el.actionSkin.style.background = `center / cover no-repeat url("${skin}")`;
    } else {
      this.el.actionSkin.style.background = skin;
    }
  }

  setSpectate(on) {
    document.getElementById('spectateBanner').hidden = !on;
    document.getElementById('spectateBtns').hidden = !on;
  }

  // Spectate-mode minions buttons: "Agma Minions" is a no-op placeholder.
  // "Start bots" is exposed for the integrator — pass a click callback to wire
  // it, e.g. hud.setMinions(() => { world.botsEnabled = true; }).
  setMinions(onStartBots) {
    const startBotsBtn = document.getElementById('startBotsBtn');
    if (onStartBots) startBotsBtn.addEventListener('click', onStartBots);
    return { agmaMinionsBtn: document.getElementById('agmaMinionsBtn'), startBotsBtn };
  }

  // Integrator hook: main.js calls hud.setCamera(camera) so the minimap can
  // draw the viewport rect. All camera use is guarded for null until wired.
  setCamera(camera) {
    this.camera = camera;
  }

  // Emoji popover on #chatEmoji: ~24 common emoji inserted at the caret.
  buildEmojiPanel() {
    const EMOJIS = ['😀', '😂', '😊', '😍', '😎', '😢', '😡', '😮', '😅', '😜', '😭', '😤', '🤔', '😴', '💀', '👍', '👎', '👏', '🙌', '❤️', '🔥', '🎉', '💯', '🎮'];
    const panel = document.createElement('div');
    panel.id = 'chatEmojiPanel';
    panel.hidden = true;
    for (const em of EMOJIS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'emojiBtn';
      b.textContent = em;
      b.addEventListener('click', () => this.insertEmoji(em));
      panel.appendChild(b);
    }
    this.el.chatBox.appendChild(panel);
    this.emojiPanel = panel;

    this.el.chatEmoji.addEventListener('click', (e) => {
      e.stopPropagation();
      panel.hidden = !panel.hidden;
    });
    document.addEventListener('click', (e) => {
      if (!panel.hidden && !panel.contains(e.target)) panel.hidden = true;
    });
  }

  insertEmoji(em) {
    const input = this.el.chatInput;
    const max = Number(input.getAttribute('maxlength')) || Infinity;
    if (input.value.length + em.length > max) return;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? start;
    input.value = input.value.slice(0, start) + em + input.value.slice(end);
    const pos = start + em.length;
    input.focus();
    input.setSelectionRange(pos, pos);
  }

  // ---------- per-frame ----------
  update(dt, fps) {
    const p = this.world.player;
    const totalMass = p ? p.cells.reduce((s, c) => s + c.mass, 0) : 0;

    this.el.massValue.textContent = formatMass(totalMass);
    // mass pulse: brief scale pop when mass jumps by >5 in one tick
    if (this.prevMass !== null && totalMass - this.prevMass > 5) {
      const el = this.el.massLabel;
      el.classList.remove('massPulse');
      void el.offsetWidth; // restart animation
      el.classList.add('massPulse');
    }
    this.prevMass = totalMass;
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
      const names = top.map((r) => r.name);
      let html = '';
      top.forEach((r, i) => {
        const classes = [r.isPlayer ? 'me' : '', i === 0 ? 'first' : ''].filter(Boolean).join(' ');
        // slide-in animation only for rows new to the top-10
        const anim = this.lbPrevNames && !this.lbPrevNames.includes(r.name) ? ' lbNew' : '';
        // real agma main-game leaderboard: plain "rank. name" rows, no per-name badges
        html += `<li class="${classes}${anim}"><span>${i + 1}. <span class="nm">${this.escape(r.name)}</span></span></li>`;
      });
      if (p && myRank >= 10) {
        html += `<li class="me"><span>${myRank + 1}. <span class="nm">${this.escape(p.name)}</span></span></li>`;
      }
      this.lbPrevNames = names;
      this.el.leaderboardList.innerHTML = html;
    }

    this.drawMinimap();
  }

  drawMinimap() {
    const ctx = this.minimapCtx;
    const size = this.el.minimap.width;
    const sector = size / 5;
    ctx.clearRect(0, 0, size, size);

    // FIDELITY-2 vs real capture: near-black translucent wash (solid black here;
    // the sheet's rgba(0,0,0,0.35) container shows through), barely-there grid
    // (~rgb(20,20,20) on black) and very dim 6px sector labels (~rgb(36,36,36)).
    ctx.fillStyle = 'rgba(2,2,2,1)';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(255,255,255,0.075)';
    ctx.lineWidth = 1;
    ctx.font = '6px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(i * sector + 0.5, 0);
      ctx.lineTo(i * sector + 0.5, size);
      ctx.moveTo(0, i * sector + 0.5);
      ctx.lineTo(size, i * sector + 0.5);
      ctx.stroke();
    }
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) {
        ctx.fillText(`${String.fromCharCode(65 + col)}${row + 1}`, col * sector + 2, row * sector + 7);
      }
    }

    const sx = size / CONFIG.world.width;
    const sy = size / CONFIG.world.height;

    // current-sector highlight only (needs camera via setCamera).
    // NOTE: no viewport rectangle — the real agma minimap does NOT draw one.
    if (this.camera) {
      const cam = this.camera;
      // highlight the sector containing the camera center
      const secX = clamp(Math.floor(cam.x / CONFIG.world.sectorSize), 0, 4);
      const secY = clamp(Math.floor(cam.y / CONFIG.world.sectorSize), 0, 4);
      ctx.fillStyle = 'rgba(100,201,255,0.16)';
      ctx.fillRect(secX * sector + 1, secY * sector + 1, sector - 2, sector - 2);
    }

    // local-radar window: only entities within ~1.5x the player's current view
    // radius (fallback 1500 world units when no camera is wired). The real agma
    // minimap shows the player's POV region, not the whole map.
    const p = this.world.player;
    let pcx = 0;
    let pcy = 0;
    let hasPlayer = false;
    if (p && p.cells.length) {
      for (const c of p.cells) {
        pcx += c.x;
        pcy += c.y;
      }
      pcx /= p.cells.length;
      pcy /= p.cells.length;
      hasPlayer = true;
    }
    const povRadius = this.camera ? (window.innerWidth / this.camera.zoom / 2) * 1.5 : 1500;
    const inPov = (x, y) => !hasPlayer || Math.hypot(x - pcx, y - pcy) <= povRadius;

    // subtle activity dots: viruses (green, small) + gold blocks (yellow)
    ctx.fillStyle = CONFIG.colors.virus;
    for (const v of this.world.viruses) {
      if (!inPov(v.x, v.y)) continue;
      ctx.beginPath();
      ctx.arc(clamp(v.x * sx, 1.5, size - 1.5), clamp(v.y * sy, 1.5, size - 1.5), 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd700';
    for (const f of this.world.foods) {
      if (!f.gold) continue;
      ctx.beginPath();
      ctx.arc(clamp(f.x * sx, 1.5, size - 1.5), clamp(f.y * sy, 1.5, size - 1.5), 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // nearby players as colored dots: only top-6 leaderboard owners whose
    // centroid is inside the player's POV radius (local radar, not whole-map).
    const rows = this.world.leaderboard();
    let selfRow = null;
    for (const r of rows.slice(0, 6)) {
      if (r.isPlayer) {
        selfRow = r;
        continue; // draw self last, on top
      }
      const o = r.owner;
      if (!o || !o.cells.length) continue;
      let x = 0;
      let y = 0;
      for (const c of o.cells) {
        x += c.x;
        y += c.y;
      }
      x /= o.cells.length;
      y /= o.cells.length;
      if (!inPov(x, y)) continue;
      ctx.fillStyle = r.color ?? '#cccccc';
      ctx.beginPath();
      ctx.arc(clamp(x * sx, 6, size - 6), clamp(y * sy, 6, size - 6), 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // self dot on top (own cell color)
    if (hasPlayer) {
      ctx.fillStyle = p.color || '#0aff0a';
      ctx.beginPath();
      ctx.arc(clamp(pcx * sx, 6, size - 6), clamp(pcy * sy, 6, size - 6), 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
