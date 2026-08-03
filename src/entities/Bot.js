import { CONFIG } from '../config.js';
import { botName, randRange, dist2 } from '../utils.js';

// A bot controller: owns 1..N cells and steers them with simple seek/flee AI.
export class Bot {
  constructor(id, world) {
    this.id = id;
    this.world = world;
    this.name = botName(id);
    this.color = CONFIG.colors.playerSkins[id % CONFIG.colors.playerSkins.length];
    this.cells = [];
    this.targetX = randRange(0, CONFIG.world.width);
    this.targetY = randRange(0, CONFIG.world.height);
    this.thinkTimer = randRange(0, CONFIG.bots.thinkInterval);
    this.frozenTimer = 0; // powerup: frozen bots stop moving
    this.dead = false;
    this.respawnTimer = 0;
  }

  get totalMass() {
    return this.cells.reduce((s, c) => s + c.mass, 0);
  }

  get centroid() {
    if (!this.cells.length) return { x: this.targetX, y: this.targetY };
    let x = 0;
    let y = 0;
    for (const c of this.cells) {
      x += c.x;
      y += c.y;
    }
    return { x: x / this.cells.length, y: y / this.cells.length };
  }

  update(dt) {
    if (this.dead) {
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0) this.world.respawnBot(this);
      return;
    }
    if (this.frozenTimer > 0) {
      this.frozenTimer -= dt;
      // frozen: cells still drift but no steering
      for (const c of this.cells) c.update(dt, c.x, c.y, 0);
      return;
    }

    this.thinkTimer -= dt;
    if (this.thinkTimer <= 0) {
      this.thinkTimer = CONFIG.bots.thinkInterval;
      this.think();
    }

    for (const c of this.cells) c.update(dt, this.targetX, this.targetY);
  }

  think() {
    const me = this.centroid;
    const world = this.world;
    const myMass = this.totalMass;

    // 1) Flee: nearest bigger cell that can eat us.
    let fleeThreat = null;
    let fleeD2 = CONFIG.bots.fleeRange * CONFIG.bots.fleeRange;
    for (const other of world.allCells()) {
      if (other.owner === this) continue;
      if (other.mass < myMass * CONFIG.eat.sizeFactor) continue;
      const d2 = dist2(me.x, me.y, other.x, other.y);
      if (d2 < fleeD2) {
        fleeD2 = d2;
        fleeThreat = other;
      }
    }
    if (fleeThreat) {
      const dx = me.x - fleeThreat.x;
      const dy = me.y - fleeThreat.y;
      const d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      this.targetX = me.x + (dx / d) * 700;
      this.targetY = me.y + (dy / d) * 700;
      return;
    }

    // 2) Chase: nearest smaller cell worth eating.
    let prey = null;
    let preyD2 = CONFIG.bots.chaseRange * CONFIG.bots.chaseRange;
    for (const other of world.allCells()) {
      if (other.owner === this) continue;
      if (other.mass * CONFIG.eat.sizeFactor > myMass) continue;
      const d2 = dist2(me.x, me.y, other.x, other.y);
      if (d2 < preyD2) {
        preyD2 = d2;
        prey = other;
      }
    }
    if (prey) {
      this.targetX = prey.x;
      this.targetY = prey.y;
      // Occasionally split to grab prey.
      if (
        this.cells.length < 4 &&
        myMass > CONFIG.mass.minSplit * 2 &&
        Math.random() < CONFIG.bots.splitChaseOdds &&
        preyD2 < 350 * 350
      ) {
        world.splitOwner(this);
      }
      return;
    }

    // 3) Wander toward food clusters (sample a few foods, head to nearest-ish).
    let best = null;
    let bestD2 = Infinity;
    for (let i = 0; i < 6; i++) {
      const f = world.randomFood();
      if (!f) break;
      const d2 = dist2(me.x, me.y, f.x, f.y);
      if (d2 < bestD2) {
        bestD2 = d2;
        best = f;
      }
    }
    if (best) {
      this.targetX = best.x + randRange(-150, 150);
      this.targetY = best.y + randRange(-150, 150);
    } else {
      this.targetX = randRange(0, CONFIG.world.width);
      this.targetY = randRange(0, CONFIG.world.height);
    }
  }

  kill() {
    this.dead = true;
    this.respawnTimer = CONFIG.bots.respawnSeconds;
  }
}
