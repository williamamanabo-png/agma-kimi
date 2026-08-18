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

// Menu now 2 panels (main | server) — login/register removed per SETUP.md intentional cut.
// Guest play flow: nick → #playBtn → spawn. No login required.
// onPlay({ name, color, serverLabel }) fires when PLAY is clicked.
export class Menu {
  constructor(onPlay, { openShop } = {}) {
    this.onPlay = onPlay;
    this.openShop = openShop;
    this.el = {
      menu: document.getElementById('menu'),
      mainPanel: document.getElementById('mainPanel'),
      serverPanel: document.getElementById('serverPanel'),
      nick: document.getElementById('nick'),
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
    // shared catalog from skins-data.js: keep for reference but don't override fallback modal with names
    // Fallback modal should keep color strings functional; shop handles images separately
    this.skinCatalog = SKIN_CATALOG ?? null;
    if (this.skinCatalog) {
      // Only override if items are color strings (for free tab colors) – preserve images via img path
      for (const [cat, items] of Object.entries(this.skinCatalog)) {
        if (!Array.isArray(items) || !items.length) continue;
        // Map to usable display value: color for color skins, img path for image skins
        const mapped = items.map((item) => {
          if (typeof item === 'string') return item;
          if (item.color) return item.color;
          if (item.img) return item.img; // image path like /skins/0_lo.png
          return item.emoji ?? item.name ?? '#fff';
        });
        // Only override if mapped contains at least one color (starts with #) or image path, keep original fallback if it would become all "Skin X" names
        const hasUsable = mapped.some(v => typeof v === 'string' && (v.startsWith('#') || v.startsWith('/') || v.startsWith('http')));
        if (hasUsable) {
          // For free tab, keep original color+emoji list as fallback but merge in image paths after colors
          if (cat === 'free') {
            const colors = mapped.filter(v => v.startsWith('#'));
            const imgs = mapped.filter(v => v.startsWith('/'));
            // Keep colors first, then original emojis, then images for richness
            this.skinsByCat[cat] = [...colors, ...this.skinsByCat[cat].filter(e => !e.startsWith('#')), ...imgs.slice(0,8)];
          } else {
            this.skinsByCat[cat] = mapped;
          }
        }
      }
    }
    this.subcats = { free: 'Popular', level: 'Level skins', buy: 'Shop skins', gold: 'Gold member', custom: 'Upload your own' };

    // server list EXACT from live capture menu_2026_07_21_0828/agma_dom.html — for fidelity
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
        { name: 'EU | Gig 4 [XP Farm Portal]', players: '13/150', mode: 'Experimental' },
        { name: 'EU | MegaSplit', players: '54/150', mode: 'Experimental' },
        { name: 'EU | Selffeed On Redbull', players: '23/150', mode: 'Selffeed' },
        { name: 'EU | Selffeed EU', players: '30/100', mode: 'Selffeed' },
      ],
      na: [
        { name: 'NA | Dodgeball', players: '8/150', mode: '' },
        { name: 'NA | Infection (Beta)', players: '21/150', mode: 'Infection' },
        { name: 'NA | Battle Royale', players: '8/200', mode: 'Battle Royale' },
        { name: 'NA | SOLO Selffeed Royale', players: '9/200', mode: 'Battle Royale' },
        { name: 'NA | SOLO Agf.io', players: '15/150', mode: 'Free For All' },
        { name: 'NA | Crazy', players: '10/150', mode: 'Free For All' },
        { name: 'NA | Splitrun Paradise', players: '10/150', mode: 'Free For All' },
        { name: 'NA | X-Insta', players: '25/150', mode: 'Free For All' },
        { name: 'NA | XY-Insta', players: '23/150', mode: 'Free For All' },
        { name: 'NA | Supersonic/Minions', players: '6/150', mode: 'Free For All' },
        { name: 'NA | FastSplit VirusFarm', players: '8/150', mode: 'Experimental' },
        { name: 'NA | Giant', players: '7/150', mode: 'Experimental' },
        { name: 'NA | Giant 2 [128x]', players: '24/150', mode: 'Experimental' },
        { name: 'NA | Giant 3 [No Pows]', players: '8/150', mode: 'Experimental' },
        { name: 'NA | Selffeed on Redbull', players: '8/100', mode: 'Selffeed' },
        { name: 'NA | Selffeed', players: '23/100', mode: 'Selffeed' },
      ],
      asia: [
        { name: 'AS | Battle Royale', players: '1/200', mode: 'Battle Royale' },
        { name: 'AS | Crazy Asia', players: '17/150', mode: 'Free For All' },
        { name: 'AS | Giga', players: '20/150', mode: 'Experimental' },
        { name: 'AS | Giga 2 [No Pows]', players: '16/150', mode: 'Experimental' },
        { name: 'AS | MegaSplit', players: '14/150', mode: 'Experimental' },
        { name: 'AS | Selffeed', players: '19/100', mode: 'Selffeed' },
        { name: 'AS | Instant', players: '17/150', mode: 'Experimental' },
      ],
    };

    this.wire();
    this.renderSkins();
    this.renderServers();
    this.updatePreview();
  }

  wire() {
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

    // region tabs — real uses .tabbed radio hack (no JS needed), keep old handler for compat but also wire new radio labels
    document.querySelectorAll('.regionTab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.regionTab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        this.serverRegion = tab.dataset.region;
        this.renderServers();
      });
    });
    // Wire new .tabbed radio labels to also update selected region for JS tracking
    document.querySelectorAll('.tabbed label').forEach((lbl) => {
      lbl.addEventListener('click', () => {
        const id = lbl.getAttribute('for');
        if (id === 'tabEU') this.serverRegion = 'europe';
        else if (id === 'tabNA') this.serverRegion = 'na';
        else if (id === 'tabAS') this.serverRegion = 'asia';
      });
    });

    // mobile nav: Servers button toggles server panel (login panel removed)
    document.getElementById('mobileServerBtn')?.addEventListener('click', () => {
      this.el.menu.classList.toggle('mobile-show-server');
    });

    // server panel top tabs (Servers / Hiscores / Settings) — real uses ul.nav nav-tabs with #serv #high #setting
    const switchTop = (which) => {
      // top tab active state on li
      document.querySelectorAll('#serverPanel .nav-tabs li').forEach((li) => li.classList.remove('active'));
      document.querySelectorAll('#serverPanel .mTab').forEach((t) => t.classList.remove('active'));
      if (which === 'servers') {
        document.querySelector('a[href=\"#serv\"]')?.parentElement?.classList.add('active');
        document.querySelector('a[href=\"#serv\"]')?.classList.add('active');
      } else if (which === 'hiscores') {
        document.getElementById('hiscoresTab')?.classList.add('active');
        document.querySelector('a[href=\"#high\"]')?.classList.add('active');
      } else if (which === 'settings') {
        document.getElementById('gameSettingsTab')?.classList.add('active');
        document.querySelector('a[href=\"#setting\"]')?.classList.add('active');
      }
      // pane visibility — support both old and new ids
      const serv = document.getElementById('serv');
      const high = document.getElementById('high');
      const setting = document.getElementById('setting');
      if (serv) serv.hidden = which !== 'servers';
      if (high) high.hidden = which !== 'hiscores';
      if (setting) setting.hidden = which !== 'settings';
      // legacy ids for compat
      const stp = document.getElementById('serverTabPage');
      const hp = document.getElementById('hiscoresPage');
      const sp = document.getElementById('settingsPage');
      if (stp) stp.hidden = which !== 'servers' ? false : false; // parent stays visible, inner #serv handles
      if (hp) hp.hidden = false; // inner #high handles hidden, hiscoresPage inside always visible when high active
      if (sp) sp.hidden = false;
      // also toggle fade in active class for bootstrap style
      [serv, high, setting].forEach((el) => {
        if (!el) return;
        el.classList.toggle('in', !el.hidden);
        el.classList.toggle('active', !el.hidden);
      });
    };
    document.querySelectorAll('#serverPanel .mTab').forEach((tab) => {
      tab.addEventListener('click', (e) => {
        e.preventDefault();
        const which = tab.dataset.stab;
        switchTop(which);
      });
    });

    // settings — Game Settings is paginated 3 pages: Main / Perf / Advanced + top tabs User/Game/Controls
    this.settingsPageIndex = 1;
    this.settingsPageTotal = 3;
    const updateSettingsPager = () => {
      const idxEl = document.getElementById('settingsPageIndex');
      const totalEl = document.getElementById('settingsPageTotal');
      const prev = document.getElementById('settingsPagePrev');
      const next = document.getElementById('settingsPageNext');
      const p1Main = document.getElementById('settingPage1Main');
      const p1Perf = document.getElementById('settingPage1Perf');
      const p1Adv = document.getElementById('settingPage1Advanced') || document.getElementById('settingPage1Controls');
      if (idxEl) idxEl.textContent = String(this.settingsPageIndex);
      if (totalEl) totalEl.textContent = String(this.settingsPageTotal);
      if (prev) prev.disabled = this.settingsPageIndex <= 1;
      if (next) next.disabled = this.settingsPageIndex >= this.settingsPageTotal;
      if (p1Main) p1Main.style.display = this.settingsPageIndex === 1 ? 'block' : 'none';
      if (p1Perf) p1Perf.style.display = this.settingsPageIndex === 2 ? 'block' : 'none';
      if (p1Adv) p1Adv.style.display = this.settingsPageIndex === 3 ? 'block' : 'none';
    };
    document.getElementById('settingsPagePrev')?.addEventListener('click', () => {
      if (this.settingsPageIndex > 1) { this.settingsPageIndex--; updateSettingsPager(); }
    });
    document.getElementById('settingsPageNext')?.addEventListener('click', () => {
      if (this.settingsPageIndex < this.settingsPageTotal) { this.settingsPageIndex++; updateSettingsPager(); }
    });
    updateSettingsPager();

    // settings inner tabs (User Settings / Game Settings / Controls) — match live
    window.openSettingPage = (n) => {
      // n: 1=Game Settings active, 2=Controls, 3=User Settings per live
      document.querySelectorAll('.setting-tablink').forEach((b) => b.classList.remove('active'));
      document.getElementById(`settingTab${n}`)?.classList.add('active');
      document.querySelectorAll('.setting-tabcontent').forEach((el) => el.style.display = 'none');
      const target = document.getElementById(`settingPage${n}`) || document.getElementById('settingPage1');
      if (target) target.style.display = 'block';
      // when n=1, also respect pager
      if (n === 1) updateSettingsPager();
    };

    // ========== SETTINGS INTERACTIVE — transparent bg per live, all checkboxes/sliders wired ==========
    // Defaults from agma_live_dom.html checked attributes
    const SETTINGS_DEFAULTS = {
      cDark: false, cFancyGrid: true, cSectionGrid: false, cGrid: false, cSkins: true, cWearables: true,
      cNames: true, cMinionNames: true, cLargeNames: false, cNameOutlines: true, cMass: true, cFood: true,
      cFoodHalf: true, cCellAnimations: true, cSkinAnimations: true, cMapBorder: true, cCustomBack: false,
      cSounds: true, cZoom: true, cFixedZoom: false, cSlowMotion: false, cMinionUi: false, cLeaderboard: true,
      cChatSize: true, cChat: true, cMinimap: true, cFPS: false, cColors: true, cCellBorders: false,
      cCellSpikes: true, cClassicViruses: false, cPolygonShapes: false, cLineShapes: false, cBubbleCells: false,
      cMobileChatTop: false, cMobileLeft: false, cMobileFeedLock: true, cMobileStickyDrop: false,
      cHidePartyPings: false, cPerfBurstMode: false, cPerfEjectedCap: false, cPerfOverlapCull: false,
      cPerfSpectateAutoCap: false, cHideSmallCells: false, cHideMinionCells: false, cHideAllEjectedFood: false,
      cVisibilityStatus: true, cAllowPartyInvite: true, cAllowPartyAnimations: false, cAutoFeed: true,
      cThrowSnowball: false, cGoldName: true, cGoldCrownChat: true, cMinionSkinsStatus: false, cVideoAds: true,
      cRenderDistance: true,
    };
    const SETTINGS_CLASS_MAP = {
      cDark: 'dark-theme', cFancyGrid: 'no-fancy-grid', cSectionGrid: 'no-section-grid', cGrid: 'no-grid',
      cSkins: 'no-skins', cWearables: 'no-wearables', cNames: 'no-names', cMinionNames: 'no-minion-names',
      cLargeNames: 'large-names', cNameOutlines: 'no-name-outlines', cMass: 'no-mass', cFood: 'no-food',
      cFoodHalf: 'halve-food', cCellAnimations: 'no-cell-anim', cSkinAnimations: 'no-skin-anim',
      cMapBorder: 'no-map-border', cCustomBack: 'custom-back', cSounds: 'no-sounds', cZoom: 'no-infinite-zoom',
      cFixedZoom: 'fixed-zoom', cSlowMotion: 'slow-motion', cMinionUi: 'minion-ui', cLeaderboard: 'no-leaderboard',
      cChatSize: 'chat-large', cChat: 'no-chat', cMinimap: 'no-minimap', cFPS: 'show-fps', cColors: 'no-colors',
      cCellBorders: 'no-borders', cCellSpikes: 'no-spikes', cClassicViruses: 'classic-virus',
      cPolygonShapes: 'polygon-shapes', cLineShapes: 'line-shapes', cBubbleCells: 'bubble-cells',
      cMobileChatTop: 'chat-top-right', cMobileLeft: 'controls-left', cMobileFeedLock: 'feedlock',
      cMobileStickyDrop: 'sticky-drop', cHidePartyPings: 'hide-party-pings',
      cPerfBurstMode: 'perf-burst', cPerfEjectedCap: 'perf-ejected-cap', cPerfOverlapCull: 'perf-overlap-cull',
      cPerfSpectateAutoCap: 'perf-spectate-cap', cHideSmallCells: 'hide-small-cells',
      cHideMinionCells: 'hide-minion-cells', cHideAllEjectedFood: 'hide-ejected',
      cVisibilityStatus: 'online-status', cAllowPartyInvite: 'allow-party-invite',
      cAllowPartyAnimations: 'allow-party-anim', cAutoFeed: 'auto-feed', cThrowSnowball: 'throw-snowball',
    };
    // Load saved settings from localStorage
    let savedSettings = {};
    try { savedSettings = JSON.parse(localStorage.getItem('agma_settings')||'{}'); } catch {}

    const applySetting = (id, checked) => {
      const cls = SETTINGS_CLASS_MAP[id];
      if (cls) {
        const isNo = cls.startsWith('no-');
        if (isNo) {
          document.body.classList.toggle(cls, !checked);
        } else {
          document.body.classList.toggle(cls, !!checked);
        }
      }
      savedSettings[id] = checked;
      try { localStorage.setItem('agma_settings', JSON.stringify(savedSettings)); } catch {}
    };

    const initCheckbox = (id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const def = SETTINGS_DEFAULTS[id];
      const saved = savedSettings.hasOwnProperty(id) ? savedSettings[id] : def;
      if (typeof saved === 'boolean') el.checked = saved;
      applySetting(id, el.checked);
      el.addEventListener('change', () => applySetting(id, el.checked));
    };

    // Init all checkboxes from defaults
    Object.keys(SETTINGS_DEFAULTS).forEach(initCheckbox);
    // Also init any other checkboxes that have duplicate ids (cBubbleCells used twice)
    document.querySelectorAll('input[type=checkbox][id]').forEach((el) => {
      if (!SETTINGS_DEFAULTS.hasOwnProperty(el.id)) {
        // generic toggle
        el.addEventListener('change', () => {
          savedSettings[el.id] = el.checked;
          try { localStorage.setItem('agma_settings', JSON.stringify(savedSettings)); } catch {}
        });
      }
    });

    // Sliders
    const bindSlider = (inputId, valueId, key, defaultVal) => {
      const input = document.getElementById(inputId);
      const valueEl = document.getElementById(valueId);
      if (!input) return;
      const saved = savedSettings[key] ?? defaultVal;
      input.value = saved;
      if (valueEl) valueEl.textContent = String(saved);
      input.addEventListener('input', () => {
        if (valueEl) valueEl.textContent = input.value;
        savedSettings[key] = input.value;
        try { localStorage.setItem('agma_settings', JSON.stringify(savedSettings)); } catch {}
      });
      input.addEventListener('change', () => {
        savedSettings[key] = input.value;
        try { localStorage.setItem('agma_settings', JSON.stringify(savedSettings)); } catch {}
      });
    };
    bindSlider('customEjectAmount', 'customEjectAmountValue', 'customEjectAmount', '2');
    bindSlider('oPerfEjectedCap', 'perfCapValue', 'perfCap', '180');
    bindSlider('oHideSmallCellsMass', 'hideSmallCellsMassValue', 'hideSmallCellsMass', '100');
    bindSlider('oHideMinionMass', 'hideMinionMassValue', 'hideMinionMass', '100');
    bindSlider('oInventoryScale', 'inventoryScaleValue', 'inventoryScale', '100%');
    bindSlider('oChatScale', 'chatScaleValue', 'chatScale', '100%');

    // Graphics Quality select
    const oGraphics = document.getElementById('oGraphics');
    if (oGraphics) {
      const saved = savedSettings['graphicsQuality'] ?? '0';
      oGraphics.value = saved;
      oGraphics.addEventListener('change', () => {
        savedSettings['graphicsQuality'] = oGraphics.value;
        document.body.setAttribute('data-graphics', oGraphics.value);
        try { localStorage.setItem('agma_settings', JSON.stringify(savedSettings)); } catch {}
      });
      document.body.setAttribute('data-graphics', oGraphics.value);
    }

    // Global setters for inline onchange="setDark(...)" handlers from original agma
    const makeSetter = (id) => (checked) => {
      const el = document.getElementById(id);
      if (el) el.checked = !!checked;
      applySetting(id, !!checked);
    };
    window.setDark = makeSetter('cDark');
    window.setFancyGrid = makeSetter('cFancyGrid');
    window.setSectionGrid = makeSetter('cSectionGrid');
    window.setGrid = makeSetter('cGrid');
    window.setSkins = makeSetter('cSkins');
    window.setWearables = makeSetter('cWearables');
    window.setNames = makeSetter('cNames');
    window.setMinionNames = makeSetter('cMinionNames');
    window.setLargeNames = makeSetter('cLargeNames');
    window.setNameOutlines = makeSetter('cNameOutlines');
    window.setMass = makeSetter('cMass');
    window.setFood = makeSetter('cFood');
    window.setFoodHalf = makeSetter('cFoodHalf');
    window.setCellAnimations = makeSetter('cCellAnimations');
    window.setSkinAnimations = makeSetter('cSkinAnimations');
    window.setMapBorder = makeSetter('cMapBorder');
    window.setCustomBack = makeSetter('cCustomBack');
    window.setSounds = makeSetter('cSounds');
    window.setZoom = makeSetter('cZoom');
    window.setFixedZoom = makeSetter('cFixedZoom');
    window.setSlowMotion = makeSetter('cSlowMotion');
    window.setMinionUi = makeSetter('cMinionUi');
    window.setLeaderboard = makeSetter('cLeaderboard');
    window.setChatSize = makeSetter('cChatSize');
    window.setChat = makeSetter('cChat');
    window.setMinimap = makeSetter('cMinimap');
    window.setFPS = makeSetter('cFPS');
    window.setColors = makeSetter('cColors');
    window.setCellBorders = makeSetter('cCellBorders');
    window.setCellSpikes = makeSetter('cCellSpikes');
    window.setClassicViruses = makeSetter('cClassicViruses');
    window.setPolygonShapes = makeSetter('cPolygonShapes');
    window.setLineShapes = makeSetter('cLineShapes');
    window.setBubbleCells = makeSetter('cBubbleCells');
    window.setMobileLeft = makeSetter('cMobileLeft');
    window.setMobileFeedLock = makeSetter('cMobileFeedLock');
    window.setMobileStickyDrop = makeSetter('cMobileStickyDrop');
    window.setHidePartyPings = makeSetter('cHidePartyPings');
    window.setPerfBurstMode = makeSetter('cPerfBurstMode');
    window.setPerfEjectedCap = makeSetter('cPerfEjectedCap');
    window.setPerfOverlapCull = makeSetter('cPerfOverlapCull');
    window.setPerfSpectateAutoCap = makeSetter('cPerfSpectateAutoCap');
    window.setHideSmallCells = makeSetter('cHideSmallCells');
    window.setHideMinionCells = makeSetter('cHideMinionCells');
    window.setHideAllEjectedFood = makeSetter('cHideAllEjectedFood');
    window.setFriendlistOnline = makeSetter('cVisibilityStatus');
    window.showPartyInvite = makeSetter('cAllowPartyInvite');
    window.setPartyAnimations = makeSetter('cAllowPartyAnimations');
    window.setAutoFeedEnabled = makeSetter('cAutoFeed');
    window.setThrowSnowball = makeSetter('cThrowSnowball');
    window.setGoldNickname = makeSetter('cGoldName');
    window.setGoldCrownChat = makeSetter('cGoldCrownChat');
    window.setMinionSkins = makeSetter('cMinionSkinsStatus');
    window.setVideoAds = makeSetter('cVideoAds');
    window.setRenderDistance = makeSetter('cRenderDistance');
    window.setHideMinionCellsMass = (v) => { savedSettings['hideMinionMass'] = v; const el=document.getElementById('hideMinionMassValue'); if(el) el.textContent=v; try{localStorage.setItem('agma_settings', JSON.stringify(savedSettings));}catch{} };
    window.setHideSmallCellsMass = (v) => { savedSettings['hideSmallCellsMass'] = v; const el=document.getElementById('hideSmallCellsMassValue'); if(el) el.textContent=v; try{localStorage.setItem('agma_settings', JSON.stringify(savedSettings));}catch{} };
    window.setPerfEjectedCapMax = (v) => { savedSettings['perfCap'] = v; const el=document.getElementById('perfCapValue'); if(el) el.textContent=v; try{localStorage.setItem('agma_settings', JSON.stringify(savedSettings));}catch{} };
    window.setInventoryScaleValue = (v) => { savedSettings['inventoryScale'] = v; const el=document.getElementById('inventoryScaleValue'); if(el) el.textContent=v+'%'; try{localStorage.setItem('agma_settings', JSON.stringify(savedSettings));}catch{} };
    window.setChatScaleValue = (v) => { savedSettings['chatScale'] = v; const el=document.getElementById('chatScaleValue'); if(el) el.textContent=v+'%'; try{localStorage.setItem('agma_settings', JSON.stringify(savedSettings));}catch{} };
    window.setMultiEjectCellsAmount = (v) => { const el=document.getElementById('customEjectAmountValue'); if(el) el.textContent=v; savedSettings['customEjectAmount']=v; try{localStorage.setItem('agma_settings', JSON.stringify(savedSettings));}catch{} };
    window.setGraphics = (v) => { const sel=document.getElementById('oGraphics'); if(sel) sel.value=v; document.body.setAttribute('data-graphics', v); savedSettings['graphicsQuality']=v; try{localStorage.setItem('agma_settings', JSON.stringify(savedSettings));}catch{} };
    window.updateChatPosition = () => { applySetting('cMobileChatTop', document.getElementById('cMobileChatTop')?.checked || document.querySelector('input[onchange*=\"updateChatPosition\"]')?.checked); };
    window.setDefaults = () => {
      localStorage.removeItem('agma_settings');
      Object.keys(SETTINGS_DEFAULTS).forEach((id) => {
        const el=document.getElementById(id);
        if(el){ el.checked = !!SETTINGS_DEFAULTS[id]; applySetting(id, el.checked); }
      });
      document.getElementById('customEjectAmount').value='2';
      document.getElementById('customEjectAmountValue').textContent='2';
      document.getElementById('oGraphics').value='0';
    };
    window.hotkeySetDefaults = window.setDefaults;

    // Legacy data-setting support
    const settingClass = {
      showNames: 'no-names', showMass: 'no-mass', showGrid: 'no-grid', showSkins: 'no-skins',
      showMinimap: 'no-minimap', darkTheme: 'dark-map', lowGraphics: 'low-graphics',
      animations: 'no-animations', showFps: 'no-fps',
    };
    document.querySelectorAll('#settingsPage [data-setting]').forEach((input) => {
      const cls = settingClass[input.dataset.setting];
      if (!cls) return;
      const negative = cls.startsWith('no-');
      document.body.classList.toggle(cls, negative ? !input.checked : input.checked);
      input.addEventListener('change', () => {
        document.body.classList.toggle(cls, negative ? !input.checked : input.checked);
      });
    });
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
      const isColor = typeof s === 'string' && s.startsWith('#');
      const isImg = typeof s === 'string' && (s.startsWith('/') || s.startsWith('http') || s.includes('_lo.png'));
      div.className = 'skin' + (s === this.skinColor ? ' selected' : '');
      if (isColor) {
        div.style.background = s;
      } else if (isImg) {
        div.style.backgroundImage = `url("${s}")`;
        div.style.backgroundSize = 'cover';
        div.style.backgroundPosition = 'center';
      } else {
        div.textContent = s;
      }
      div.addEventListener('click', () => {
        if (isColor) {
          this.skinColor = s;
          this.updatePreview();
        } else if (isImg) {
          // image skins in fallback modal: treat as selected visual, color stays
          this.skinColor = this.skinColor; // keep current color but allow selection visual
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
    // Populate all region tbodies to match real .tabbed multi-table structure
    const regions = {
      europe: document.getElementById('serverList'),
      na: document.getElementById('serverListNA'),
      asia: document.getElementById('serverListAS'),
    };
    // Also handle object keys: europe -> europe, na -> na, asia -> asia
    for (const [regionKey, tbody] of Object.entries(regions)) {
      if (!tbody) continue;
      tbody.innerHTML = '';
      const list = this.servers[regionKey === 'europe' ? 'europe' : regionKey] ?? this.servers[regionKey] ?? [];
      for (const s of list) {
        const tr = document.createElement('tr');
        tr.id = `serverRow_${regionKey}_${s.name.replace(/[^a-zA-Z0-9]/g,'_')}`;
        if (s.name === this.selectedServer.name) tr.classList.add('active');
        tr.setAttribute('title', s.name);
        tr.innerHTML = `<td>${s.name}</td><td>${s.players}</td><td>${s.mode}</td>`;
        tr.addEventListener('click', () => {
          this.selectedServer = s;
          // Remove active from all server tables (real behavior)
          document.querySelectorAll('table.server-table tr').forEach((el) => el.classList.remove('active'));
          tr.classList.add('active');
        });
        tbody.appendChild(tr);
      }
    }
    // Legacy single list fallback if new tbodies missing (compat)
    if (!regions.europe && this.el.serverList) {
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
