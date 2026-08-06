import { CONFIG } from '../config.js';
import { botName, randRange, dist2 } from '../utils.js';

// Palette of bot name colors (agma lets players pick one); most stay white.
const NAME_COLORS = ['#ffd668', '#64c9ff', '#ff6d8d', '#73ffd0'];

// Wearable ring cosmetics (metallic circular frames around the cell).
// Mostly gold; silver is the rarer variant. Default: no ring.
const RING_COLORS = ['#d4af37', '#d4af37', '#d4af37', '#c0c0c0'];

// A bot controller: owns 1..N cells and steers them with simple seek/flee AI.
export class Bot {
  constructor(id, world) {
    this.id = id;
    this.world = world;
    this.name = botName(id);
    this.color = CONFIG.colors.playerSkins[id % CONFIG.colors.playerSkins.length];
    // agma lets players pick a name color; ~25% of bots use one (default white).
    this.nameColor =
      Math.random() < 0.25
        ? NAME_COLORS[id % NAME_COLORS.length]
        : CONFIG.colors.text;
    // ~20% of bots wear a metallic ring frame (cosmetic only, render-side).
    this.ringColor = Math.random() < 0.2 ? RING_COLORS[id % RING_COLORS.length] : null;
    this.cells = [];
    this.targetX = randRange(0, CONFIG.world.width);
    this.targetY = randRange(0, CONFIG.world.height);
    this.thinkTimer = randRange(0, CONFIG.bots.thinkInterval);
    this.frozenTimer = 0; // powerup: frozen bots stop moving
    this.dead = false;
    this.respawnTimer = 0;
    this.rollPersonality();
  }

  // Each spawn gets a fresh personality so the world feels like a lobby of
  // different players, not N copies of one AI. Re-rolled on respawn.
  rollPersonality() {
    const r = Math.random;
    this.aggression = r(); // 0 = passive farmer, 1 = relentless hunter
    this.caution = r();    // 0 = oblivious, 1 = flees at the first shadow
    this.greed = r();      // food-seek focus: high = bee-lines pellets
    this.style =
      this.aggression >= 0.66 ? 'hunter' :
      this.aggression <= 0.33 ? 'farmer' : 'opportunist';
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
    const eat = CONFIG.eat.sizeFactor;
    const cells = [...world.allCells()];

    // Personality-derived ranges. Cautious bots see danger early; aggressive
    // bots see dinner far away.
    const fleeRange = CONFIG.bots.fleeRange * (1 + 0.7 * this.caution);
    const chaseRange = CONFIG.bots.chaseRange * (0.35 + 0.85 * this.aggression);

    // 1) Flee: nearest cell that can eat us (or whose split half could).
    // Margin: threat radius + closing buffer — start running before it's on us.
    let fleeThreat = null;
    let fleeD2 = Infinity;
    for (const other of cells) {
      if (other.owner === this) continue;
      const canEatMe = other.mass >= myMass * eat;
      // If we're big, only worry about cells whose split half can eat us.
      const splitThreat = other.mass / 2 >= myMass * eat && other.mass < CONFIG.mass.decayThreshold;
      if (!canEatMe && !splitThreat) continue;
      // A bot mid-split (small halves, merge timer running) can't catch us — ignore.
      if (!canEatMe && other.owner.cells && other.owner.cells.some((c) => c.mergeTimer > 0)) continue;
      const d2 = dist2(me.x, me.y, other.x, other.y);
      const margin = other.radius + 120 + 250 * this.caution;
      const r = fleeRange + margin;
      if (d2 < r * r && d2 < fleeD2) {
        fleeD2 = d2;
        fleeThreat = other;
      }
    }
    if (fleeThreat) {
      const dx = me.x - fleeThreat.x;
      const dy = me.y - fleeThreat.y;
      const d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      // Jitter so we don't pin ourselves into a corner/wall running straight.
      const jitter = randRange(-0.45, 0.45);
      const cos = Math.cos(jitter);
      const sin = Math.sin(jitter);
      const nx = (dx / d) * cos - (dy / d) * sin;
      const ny = (dx / d) * sin + (dy / d) * cos;
      let tx = me.x + nx * 800;
      let ty = me.y + ny * 800;
      // Border panic: steer along the wall instead of into it.
      const pad = 250;
      if (tx < pad) tx = pad + randRange(0, 300);
      if (tx > CONFIG.world.width - pad) tx = CONFIG.world.width - pad - randRange(0, 300);
      if (ty < pad) ty = pad + randRange(0, 300);
      if (ty > CONFIG.world.height - pad) ty = CONFIG.world.height - pad - randRange(0, 300);
      this.targetX = tx;
      this.targetY = ty;
      return;
    }

    // 2) Chase: nearest smaller cell worth eating — only if it's actually
    // eatable and its split half couldn't turn the tables on us.
    // Low-aggression bots also skip prey that's barely worth the trip.
    const minPreyMass = 8 + (1 - this.aggression) * myMass * 0.15;
    let prey = null;
    let preyD2 = chaseRange * chaseRange;
    for (const other of cells) {
      if (other.owner === this) continue;
      if (other.mass * eat > myMass) continue;      // we can't eat it
      if (other.mass < minPreyMass) continue;        // not worth it
      if (other.mass / 2 * eat > myMass / Math.max(1, this.cells.length)) continue; // risky
      const d2 = dist2(me.x, me.y, other.x, other.y);
      if (d2 < preyD2) {
        preyD2 = d2;
        prey = other;
      }
    }
    if (prey) {
      // Lead the target slightly instead of chasing its current position.
      this.targetX = prey.x + (prey.vx || 0) * 0.4;
      this.targetY = prey.y + (prey.vy || 0) * 0.4;
      // Split to grab prey: odds and reach scale with aggression.
      const splitOdds = CONFIG.bots.splitChaseOdds * (0.15 + 1.7 * this.aggression);
      const splitDist = 350 * (0.7 + 0.6 * this.aggression);
      if (
        this.cells.length < 4 &&
        myMass > CONFIG.mass.minSplit * 2 &&
        Math.random() < splitOdds &&
        preyD2 < splitDist * splitDist &&
        prey.mass * eat < myMass / 2 // the half we throw must be able to eat it
      ) {
        world.splitOwner(this);
      }
      return;
    }

    // 3) Farm: head to food. High greed = tight bee-line, low greed = wander.
    const samples = 4 + Math.round(this.greed * 4);
    let best = null;
    let bestD2 = Infinity;
    for (let i = 0; i < samples; i++) {
      const f = world.randomFood();
      if (!f) break;
      const d2 = dist2(me.x, me.y, f.x, f.y);
      if (d2 < bestD2) {
        bestD2 = d2;
        best = f;
      }
    }
    const wander = 150 + (1 - this.greed) * 600;
    if (best) {
      this.targetX = best.x + randRange(-wander, wander);
      this.targetY = best.y + randRange(-wander, wander);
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
