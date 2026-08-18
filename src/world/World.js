import { CONFIG, massToRadius } from '../config.js';
import { rand, randRange, dist2, pick } from '../utils.js';
import { Cell } from '../entities/Cell.js';
import { Food } from '../entities/Food.js';
import { Virus } from '../entities/Virus.js';
import { Bot } from '../entities/Bot.js';

// Owns every entity and all interaction rules: eating, splitting, ejecting,
// viruses, merging, decay, respawns.
export class World {
  constructor() {
    this.foods = [];
    this.viruses = [];
    this.bots = [];
    this.player = null; // set by main.js ({ name, color, cells: [], dead, ... })
    this.playerRespawnTimer = 0;
    this.foodSpawnAcc = 0;
    this.botsEnabled = true;
    this.wallet = 400; // session coins (real agma shows 400 at menu)
    this.selectedWearable = null; // persists across menu and respawns
    this.events = []; // {type:'death'|'kill'|...} drained by main/Hud
  }

  // ---------- setup ----------
  populate() {
    for (let i = 0; i < CONFIG.world.foodTarget; i++) this.spawnFood();
    for (let i = 0; i < CONFIG.world.virusTarget; i++) this.spawnVirus();
    for (let i = 0; i < CONFIG.world.botCount; i++) this.spawnBot(i);
  }

  spawnFood() {
    this.foods.push(new Food(randRange(20, CONFIG.world.width - 20), randRange(20, CONFIG.world.height - 20)));
  }

  spawnVirus() {
    const margin = 200;
    this.viruses.push(new Virus(randRange(margin, CONFIG.world.width - margin), randRange(margin, CONFIG.world.height - margin)));
  }

  spawnBot(i) {
    const bot = new Bot(i, this);
    this.placeOwnerWithCell(bot, randRange(CONFIG.mass.botStartMin, CONFIG.mass.botStartMax));
    this.bots.push(bot);
  }

  respawnBot(bot) {
    if (!this.botsEnabled) return; // when disabled via test hook, don't bring bots back
    bot.dead = false;
    bot.cells = [];
    if (bot.rollPersonality) bot.rollPersonality(); // fresh playstyle per life
    this.placeOwnerWithCell(bot, randRange(CONFIG.mass.botStartMin, CONFIG.mass.botStartMax));
  }

  findSafePosition(radius, minDistBuffer = 400, attempts = 120) {
    const margin = 300;
    const W = CONFIG.world.width;
    const H = CONFIG.world.height;
    const all = [...this.allCells()];
    // quick check: if no existing cells, return random
    if (!all.length) {
      return { x: randRange(margin, W - margin), y: randRange(margin, H - margin) };
    }
    let best = null;
    let bestScore = -1;
    for (let attempt = 0; attempt < attempts; attempt++) {
      const x = randRange(margin, W - margin);
      const y = randRange(margin, H - margin);
      let minDist = Infinity;
      let ok = true;
      for (const c of all) {
        const d = Math.sqrt(dist2(x, y, c.x, c.y));
        const need = c.radius + radius + minDistBuffer;
        if (d < need) { ok = false; }
        if (d < minDist) minDist = d;
      }
      if (ok) return { x, y };
      // track best attempt (furthest from others) as fallback
      if (minDist > bestScore) { bestScore = minDist; best = { x, y }; }
    }
    return best ?? { x: randRange(margin, W - margin), y: randRange(margin, H - margin) };
  }

  placeOwnerWithCell(owner, mass) {
    const r = massToRadius(mass);
    const pos = this.findSafePosition(r, 500, 150);
    const cell = new Cell({ owner, x: pos.x, y: pos.y, mass, color: owner.color, name: owner.name, isBot: owner instanceof Bot });
    if (owner.skinImg) cell.skinImg = owner.skinImg;
    owner.cells.push(cell);
  }

  spawnPlayer(name, skin, wearable) {
    // skin: { color, img? } — img is a /skins/<id>_lo.png path from the shop
    // wearable: path or null – persists from shop selection
    const s = typeof skin === 'string' ? { color: skin, img: null } : skin;
    const wear = wearable || this.selectedWearable || null;
    this.player = {
      name: name || 'Guest',
      color: s.color,
      skinImg: s.img ?? null,
      wearableImg: wear, // equipped wearable path
      cells: [],
      dead: false,
      coins: 0,
      score: 0,
      isPlayer: true,
    };
    this.placeOwnerWithCell(this.player, CONFIG.mass.playerStart);
    this.player.spawnProtection = 2.0;
  }

  // shop/test hook: equip wearable – works even in menu by persisting selectedWearable
  equipWearable(path) {
    this.selectedWearable = path;
    // Also expose via window for shop module sync
    try { window.__selectedWearable = path; } catch {}
    if (!this.player) return;
    this.player.wearableImg = path;
  }

  respawnPlayer() {
    if (!this.player) return;
    const keptWearable = this.player.wearableImg || this.selectedWearable || null;
    this.player.dead = false;
    this.player.cells = [];
    this.placeOwnerWithCell(this.player, CONFIG.mass.playerStart);
    this.player.spawnProtection = 2.0;
    this.player.wearableImg = keptWearable;
  }

  // ---------- helpers ----------
  *allOwners() {
    if (this.player && !this.player.dead) yield this.player;
    for (const b of this.bots) if (!b.dead) yield b;
  }

  *allCells() {
    for (const o of this.allOwners()) yield* o.cells;
  }

  randomFood() {
    if (!this.foods.length) return null;
    return this.foods[Math.floor(rand() * this.foods.length)];
  }

  // ---------- main update ----------
  update(dt, playerTarget) {
    this._lastDt = dt;
    // player movement + spawn protection countdown
    if (this.player && !this.player.dead) {
      const speedScale = this.player.speedBoostTimer > 0 ? 2 : 1;
      if (this.player.speedBoostTimer > 0) this.player.speedBoostTimer -= dt;
      if (this.player.spawnProtection > 0) this.player.spawnProtection -= dt;
      for (const c of this.player.cells) c.update(dt, playerTarget.x, playerTarget.y, speedScale);
      this.handlePlayerDeathWatch(dt);
    }

    // bots
    for (const b of this.bots) {
      if (this.botsEnabled) b.update(dt);
      else if (!b.dead) for (const c of b.cells) c.update(dt, c.x, c.y, 0);
    }

    // foods (ejected pellets fly)
    for (const f of this.foods) f.update(dt);

    // keep food population topped up
    this.foodSpawnAcc += dt * CONFIG.world.foodPerSecond;
    while (this.foodSpawnAcc >= 1) {
      this.foodSpawnAcc -= 1;
      if (this.foods.length < CONFIG.world.foodTarget) this.spawnFood();
    }

    this.resolveEating();
    this.resolveViruses();
    this.resolveOwnCellCollisions(dt);
    this.resolveMerges();
    this.applyDecay(dt);

    // freeze powerup timer
    if (this.player && this.player.freezeTimer > 0) {
      this.player.freezeTimer -= dt;
      if (this.player.freezeTimer <= 0) this.unfreezeBots();
    }
  }

  handlePlayerDeathWatch(dt) {
    if (this.player.cells.length === 0 && !this.player.dead) {
      this.player.dead = true;
      this.events.push({ type: 'playerDied', score: this.player.score });
    }
  }

  // ---------- eating ----------
  canEat(eater, eatenRadius, eatenMass) {
    return eater.mass > eatenMass * CONFIG.eat.sizeFactor || eater.radius > eatenRadius * CONFIG.eat.sizeFactor;
  }

  overlaps(eater, ex, ey, er) {
    // eater's center must come within reach of the eaten circle
    const reach = Math.max(0, eater.radius - er * CONFIG.eat.reachFactor);
    return dist2(eater.x, eater.y, ex, ey) < reach * reach;
  }

  resolveEating() {
    const cells = [...this.allCells()];

    // cells vs food — gravity sink: overlapping food is grabbed and accelerates
    // into the cell, absorbed on contact (real agma: food sinks into the eater,
    // no scale-pop on the eater).
    for (const cell of cells) {
      for (let i = this.foods.length - 1; i >= 0; i--) {
        const f = this.foods[i];
        if (f.sinkTo) continue; // already sinking into another cell
        if (dist2(cell.x, cell.y, f.x, f.y) < cell.radius * cell.radius) {
          f.sinkTo = cell;
          f.sinkT = 0;
        }
      }
    }
    // advance sinking food toward its eater; absorb on contact
    for (let i = this.foods.length - 1; i >= 0; i--) {
      const f = this.foods[i];
      if (!f.sinkTo) continue;
      const cell = f.sinkTo;
      // if the eater died/merged away, release the food
      if (!cell.owner || cell.owner.dead || (cell.owner.cells && !cell.owner.cells.includes(cell))) {
        f.sinkTo = null;
        continue;
      }
      f.sinkT += this._lastDt ?? 0.016;
      const dx = cell.x - f.x;
      const dy = cell.y - f.y;
      const d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      const sp = CONFIG.anim.eatSinkAccel * (f.sinkT + 0.03);
      f.x += (dx / d) * sp * (this._lastDt ?? 0.016);
      f.y += (dy / d) * sp * (this._lastDt ?? 0.016);
      // absorb when the food center reaches inside the cell's core
      if (d < cell.radius * 0.45 || f.sinkT >= CONFIG.anim.eatSinkSeconds * 2) {
        cell.addMass(f.mass);
        if (cell.owner.isPlayer) {
          cell.owner.score += f.mass;
          this.dailyFoodProgress = (this.dailyFoodProgress || 0) + 1;
          if (f.gold) {
            this.wallet += 25;
            this.events.push({ type: 'goldEaten' });
          } else if (!f.ejected && rand() < 0.05) {
            this.wallet += 1;
            this.events.push({ type: 'coinDrip' });
          }
        }
        this.foods.splice(i, 1);
      }
    }

    // cells vs cells (sorted small->large so biggest eats last/most)
    const sorted = cells.slice().sort((a, b) => b.mass - a.mass);
    const eatenIds = new Set();
    for (const eater of sorted) {
      if (eatenIds.has(eater.id)) continue;
      for (const prey of sorted) {
        if (eater === prey || eatenIds.has(prey.id)) continue;
        if (prey.owner === eater.owner) continue; // own cells merge via timer instead
        // spawn protection: player cells cannot be eaten for 2s after spawn
        if (prey.owner.isPlayer && (prey.owner.spawnProtection ?? 0) > 0) continue;
        if (!this.canEat(eater, prey.radius, prey.mass)) continue;
        if (!this.overlaps(eater, prey.x, prey.y, prey.radius)) continue;
        eater.addMass(prey.mass);
        eater.lastEatTime = performance.now() / 1000;
        eatenIds.add(prey.id);
        if (eater.owner.isPlayer) {
          eater.owner.score += prey.mass;
          this.wallet += Math.floor(prey.mass / 50);
          this.dailyKillProgress = (this.dailyKillProgress || 0) + 1;
        }
        this.events.push({ type: 'ateCell', eater: eater.owner.name, eaten: prey.owner.name });
      }
    }
    if (eatenIds.size) {
      for (const o of this.allOwners()) {
        const before = o.cells.length;
        o.cells = o.cells.filter((c) => !eatenIds.has(c.id));
        if (before > 0 && o.cells.length === 0 && o instanceof Bot && !o.dead) {
          o.kill();
        }
      }
    }
  }

  // ---------- viruses ----------
  resolveViruses() {
    for (let vi = this.viruses.length - 1; vi >= 0; vi--) {
      const v = this.viruses[vi];
      for (const o of this.allOwners()) {
        let consumed = false;
        for (const c of o.cells) {
          const d2 = dist2(c.x, c.y, v.x, v.y);
          const touchR = c.radius * 0.8 + v.radius * 0.5;
          if (d2 > touchR * touchR) continue;

          if (c.shieldCharges > 0) {
            c.shieldCharges--;
            this.events.push({ type: 'shieldBlocked' });
            continue;
          }

          const bigEnoughToEat = c.radius > v.radius * CONFIG.mass.virusMinEatRadius;
          const bigEnoughToPop = c.radius > v.radius * 0.9;

          if (bigEnoughToEat && o.cells.length >= CONFIG.mass.maxCells) {
            // at cell cap: just eat it
            c.addMass(v.mass);
            c.lastEatTime = performance.now() / 1000;
            consumed = true;
            break;
          }
          if (bigEnoughToPop) {
            // pop: multi-split + eat the virus
            c.addMass(v.mass);
            c.lastEatTime = performance.now() / 1000;
            this.multiSplit(o, c);
            consumed = true;
            break;
          }
        }
        if (consumed) {
          this.viruses.splice(vi, 1);
          this.spawnVirus(); // keep population
          break;
        }
      }
    }
  }

  // Split a cell into many small pieces after hitting a virus.
  multiSplit(owner, cell) {
    const room = CONFIG.mass.maxCells - owner.cells.length;
    if (room <= 0) return;
    const pieces = Math.min(room, Math.max(4, Math.floor(cell.mass / CONFIG.mass.minSplit)));
    if (pieces <= 1) return;
    const pieceMass = cell.mass / (pieces + 1); // original keeps one share
    cell.mass = pieceMass;
    cell.mergeTimer = this.mergeCooldown(pieceMass);
    for (let i = 0; i < pieces; i++) {
      const ang = (i / pieces) * Math.PI * 2 + rand() * 0.5;
      const piece = new Cell({
        owner,
        x: cell.x + Math.cos(ang) * cell.radius * 0.4,
        y: cell.y + Math.sin(ang) * cell.radius * 0.4,
        mass: pieceMass,
        color: owner.color,
        name: owner.name,
        isBot: owner instanceof Bot,
      });
      piece.vx = Math.cos(ang) * CONFIG.speed.splitImpulse * 0.8;
      piece.vy = Math.sin(ang) * CONFIG.speed.splitImpulse * 0.8;
      piece.mergeTimer = this.mergeCooldown(pieceMass);
      owner.cells.push(piece);
    }
  }

  mergeCooldown(mass) {
    return Math.min(
      CONFIG.merge.cooldownCap,
      CONFIG.merge.cooldownSeconds + mass * CONFIG.merge.cooldownPerMass,
    );
  }

  // ---------- player/bot actions ----------
  splitOwner(owner) {
    if (!owner || owner.dead) return false;
    const target = owner.isPlayer ? this.playerTarget : { x: owner.targetX, y: owner.targetY };
    let didSplit = false;
    const current = [...owner.cells];
    for (const c of current) {
      if (owner.cells.length >= CONFIG.mass.maxCells) break;
      if (c.mass < CONFIG.mass.minSplit) continue;
      const dx = target.x - c.x;
      const dy = target.y - c.y;
      const d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      const half = c.mass / 2;
      c.mass = half;
      c.mergeTimer = this.mergeCooldown(half);
      const piece = new Cell({
        owner,
        x: c.x,
        y: c.y,
        mass: half,
        color: owner.color,
        name: owner.name,
        isBot: owner instanceof Bot,
      });
      piece.vx = (dx / d) * CONFIG.speed.splitImpulse;
      piece.vy = (dy / d) * CONFIG.speed.splitImpulse;
      piece.mergeTimer = this.mergeCooldown(half);
      owner.cells.push(piece);
      didSplit = true;
    }
    return didSplit;
  }

  ejectOwner(owner) {
    if (!owner || owner.dead) return false;
    const target = owner.isPlayer ? this.playerTarget : { x: owner.targetX, y: owner.targetY };
    let did = false;
    for (const c of owner.cells) {
      if (c.mass < CONFIG.mass.minEject) continue;
      const dx = target.x - c.x;
      const dy = target.y - c.y;
      const d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      this.spawnEjected(c, dx / d, dy / d);
      did = true;
    }
    return did;
  }

  // [bundle-verified: "W360" = burst eject in all directions] (V key)
  burstEjectOwner(owner) {
    if (!owner || owner.dead) return false;
    const N = 8;
    let did = false;
    for (const c of owner.cells) {
      if (c.mass < CONFIG.mass.minEject * 2) continue;
      for (let i = 0; i < N; i++) {
        const ang = (i / N) * Math.PI * 2;
        this.spawnEjected(c, Math.cos(ang), Math.sin(ang));
      }
      did = true;
    }
    return did;
  }

  spawnEjected(c, nx, ny) {
    c.mass -= CONFIG.mass.ejectCost;
    const pellet = new Food(
      c.x + nx * (c.radius + 20),
      c.y + ny * (c.radius + 20),
      {
        ejected: true,
        vx: nx * CONFIG.speed.ejectImpulse,
        vy: ny * CONFIG.speed.ejectImpulse,
      },
    );
    this.foods.push(pellet);
  }

  // ---------- merging own cells ----------
  // While either mergeTimer runs, own cells are solid to each other (split
  // halves separate, then rest edge-to-edge like in agma). Once both are
  // merge-ready, a gentle pull brings them into the overlap resolveMerges
  // needs — cells chasing the same cursor otherwise drift in parallel at
  // identical speed and never meet.
  resolveOwnCellCollisions(dt) {
    for (const o of this.allOwners()) {
      const cells = o.cells;
      for (let i = 0; i < cells.length; i++) {
        for (let j = i + 1; j < cells.length; j++) {
          const a = cells[i];
          const b = cells[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let d = Math.sqrt(dx * dx + dy * dy);
          const rSum = a.radius + b.radius;
          if (a.mergeTimer > 0 || b.mergeTimer > 0) {
            // cooldown: push apart until edges touch
            if (d >= rSum) continue;
            if (d < 1e-4) { dx = 1; dy = 0; d = 1; } // fresh split shares one center
            const step = ((rSum - d) / 2) * Math.min(1, CONFIG.merge.repelStiffness * dt);
            const nx = dx / d;
            const ny = dy / d;
            a.x -= nx * step;
            a.y -= ny * step;
            b.x += nx * step;
            b.y += ny * step;
          } else {
            // merge-ready: pull together so contact actually happens
            if (d >= rSum * CONFIG.merge.attractRangeFactor || d < 1e-4) continue;
            const step = Math.min(d / 2, CONFIG.merge.attractSpeed * dt);
            const nx = dx / d;
            const ny = dy / d;
            a.x += nx * step;
            a.y += ny * step;
            b.x -= nx * step;
            b.y -= ny * step;
          }
        }
      }
    }
  }

  resolveMerges() {
    for (const o of this.allOwners()) {
      if (o.cells.length < 2) continue;
      const absorbed = new Set();
      // larger absorbs smaller
      const sorted = o.cells.slice().sort((a, b) => b.mass - a.mass);
      for (let i = 0; i < sorted.length; i++) {
        const a = sorted[i];
        if (absorbed.has(a.id) || a.mergeTimer > 0) continue;
        for (let j = i + 1; j < sorted.length; j++) {
          const b = sorted[j];
          if (absorbed.has(b.id) || b.mergeTimer > 0) continue;
          const dSq = dist2(a.x, a.y, b.x, b.y);
          const reach = (a.radius + b.radius) * CONFIG.merge.overlapFactor;
          const bigR = Math.max(a.radius, b.radius);
          // merge on real overlap: edges meaningfully crossed, or the
          // smaller cell's center inside the bigger one
          if (dSq < reach * reach || dSq < bigR * bigR) {
            a.addMass(b.mass);
            absorbed.add(b.id);
          }
        }
      }
      if (absorbed.size) o.cells = o.cells.filter((c) => !absorbed.has(c.id));
    }
  }

  // ---------- decay ----------
  applyDecay(dt) {
    for (const c of this.allCells()) {
      if (c.mass > CONFIG.mass.decayThreshold) {
        c.mass -= c.mass * CONFIG.mass.decayPerSecond * dt;
      }
    }
  }

  // ---------- powerups (player) ----------
  useSpeedBoost() {
    this.player.speedBoostTimer = 15;
  }
  useRecombine() {
    for (const c of this.player.cells) c.mergeTimer = 0;
  }
  useGrowth() {
    for (const c of this.player.cells) c.addMass(1000 / this.player.cells.length);
  }
  useFreeze() {
    this.player.freezeTimer = 8;
    for (const b of this.bots) {
      if (b.dead) continue;
      const p = this.playerCentroid();
      const c = b.centroid;
      if (dist2(p.x, p.y, c.x, c.y) < 1200 * 1200) b.frozenTimer = 8;
    }
  }
  unfreezeBots() {
    for (const b of this.bots) b.frozenTimer = 0;
  }
  useShield() {
    const c = this.player.cells[0];
    if (c) c.shieldCharges = 1;
  }
  usePortal() {
    const margin = 300;
    const nx = randRange(margin, CONFIG.world.width - margin);
    const ny = randRange(margin, CONFIG.world.height - margin);
    for (const c of this.player.cells) {
      c.x = nx + randRange(-40, 40);
      c.y = ny + randRange(-40, 40);
      c.vx = c.vy = 0;
    }
  }
  usePush() {
    const p = this.playerCentroid();
    for (const b of this.bots) {
      if (b.dead) continue;
      for (const c of b.cells) {
        const d2 = dist2(p.x, p.y, c.x, c.y);
        if (d2 > 900 * 900) continue;
        const d = Math.max(1, Math.sqrt(d2));
        c.vx = ((c.x - p.x) / d) * 900;
        c.vy = ((c.y - p.y) / d) * 900;
      }
    }
  }
  useSpawnVirus() {
    const p = this.playerCentroid();
    const t = this.playerTarget || p;
    const dx = t.x - p.x;
    const dy = t.y - p.y;
    const d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
    this.viruses.push(new Virus(p.x + (dx / d) * 250, p.y + (dy / d) * 250));
  }
  // frozen virus: spawns a virus + freezes nearby bots for 3s
  useFrozenVirus() {
    this.useSpawnVirus();
    const p = this.playerCentroid();
    for (const b of this.bots) {
      if (b.dead) continue;
      const c = b.centroid;
      if (dist2(p.x, p.y, c.x, c.y) < 1200 * 1200) b.frozenTimer = 3;
    }
  }
  // gold block: stationary golden food worth 50 mass + 25 coins to whoever eats it
  useGoldBlock() {
    const margin = 400;
    const f = new Food(randRange(margin, CONFIG.world.width - margin), randRange(margin, CONFIG.world.height - margin), {
      color: '#ffd700',
    });
    f.mass = 50;
    f.radius = 90;
    f.gold = true;
    this.foods.push(f);
  }
  // mothercell: big stationary food worth 200 mass
  useMothercell() {
    const margin = 400;
    const f = new Food(randRange(margin, CONFIG.world.width - margin), randRange(margin, CONFIG.world.height - margin), {
      color: '#ff9ecb',
    });
    f.mass = 200;
    f.radius = 160;
    this.foods.push(f);
  }
  useCoinGen() {
    this.wallet += 100;
  }

  playerCentroid() {
    if (!this.player || !this.player.cells.length) return this.playerTarget || { x: 0, y: 0 };
    let x = 0;
    let y = 0;
    for (const c of this.player.cells) {
      x += c.x;
      y += c.y;
    }
    return { x: x / this.player.cells.length, y: y / this.player.cells.length };
  }

  leaderboard() {
    const rows = [];
    for (const o of this.allOwners()) {
      rows.push({
        name: o.name,
        mass: Math.floor(o.totalMass ?? o.cells.reduce((s, c) => s + c.mass, 0)),
        isPlayer: !!o.isPlayer,
        color: o.color ?? null,
        owner: o,
      });
    }
    rows.sort((a, b) => b.mass - a.mass);
    return rows;
  }

  // Snapshot fidelity: place captured state and draw one frame frozen.
  // State shape: { mass, cells:[{x,y,r}], entities:[{x,y,r,type,name,color,mass}], ... }
  // or directly an array of entities.
  setSnapshot(state) {
    const raw = Array.isArray(state) ? { entities: state } : state;
    const playerCells = raw.cells || [];
    const entities = raw.entities || raw.items || [];

    // clear dynamic world (keep player object but reset its cells)
    this.foods = [];
    this.viruses = [];
    this.bots = [];
    if (this.player) this.player.cells = [];
    else {
      // ensure player exists for snapshot if cells provided
      this.player = { name: 'SNAPSHOT', color: '#64c9ff', skinImg: null, wearableImg: null, cells: [], dead: false, coins: 0, score: 0, isPlayer: true, spawnProtection: 0 };
    }

    // place player cells if provided (from probe)
    if (playerCells.length) {
      for (const c of playerCells) {
        const mass = c.mass != null ? c.mass : (c.r * c.r / 100);
        const color = raw.playerColor || this.player.color;
        const name = raw.playerName || this.player.name;
        const cell = new Cell({ owner: this.player, x: c.x, y: c.y, mass, color, name, isBot: false });
        this.player.cells.push(cell);
      }
    }

    // place entities: viruses, foods, other cells as bots
    let botId = 0;
    for (const e of entities) {
      const x = e.x ?? 0;
      const y = e.y ?? 0;
      const r = e.r ?? e.size ?? 30;
      const mass = e.mass ?? (r * r / 100);
      const type = (e.type || '').toLowerCase();
      if (type === 'virus' || e.type === 'virus') {
        const v = new Virus(x, y);
        // preserve radius if provided
        if (Number.isFinite(r)) v.radius = r;
        this.viruses.push(v);
      } else if (type === 'food') {
        const f = new Food(x, y);
        if (Number.isFinite(mass)) f.mass = mass;
        this.foods.push(f);
      } else if (type === 'cell' || type === 'bot' || !type) {
        // treat as bot cell unless it's one of our own player cells already placed
        // skip if it's within player cells (avoid duplicate)
        const isOwn = playerCells.some((pc) => Math.hypot(pc.x - x, pc.y - y) < 5);
        if (isOwn) continue;
        const owner = { name: e.name || `bot${botId}`, color: e.color || CONFIG.colors.playerSkins[botId % CONFIG.colors.playerSkins.length], skinImg: null, cells: [], dead: false, isPlayer: false, ringColor: null, nameColor: null };
        const cell = new Cell({ owner, x, y, mass: mass || 100, color: owner.color, name: owner.name, isBot: true });
        owner.cells.push(cell);
        const botLike = { ...owner, centroid: { x, y }, totalMass: mass, cells: owner.cells, dead: false, frozenTimer: 0, update: () => {} };
        this.bots.push(botLike);
        botId++;
      }
    }

    // if no player cells but entities include cells, use first bot as player fallback for camera
    if (!this.player.cells.length && this.bots.length) {
      // keep player empty, camera will snap to first bot or stay
    }
  }
}
