import { CONFIG, massToRadius, cellSpeed } from '../config.js';

let nextCellId = 1;

// One blob. `owner` is the player/bot controller object that owns it.
export class Cell {
  constructor({ owner, x, y, mass, color, name, isBot = false }) {
    this.id = nextCellId++;
    this.owner = owner;
    this.x = x;
    this.y = y;
    this.mass = mass;
    this.color = color;
    this.name = name;
    this.isBot = isBot;
    // skin image inherited from the owner (custom/shop skin) so it survives
    // splits, virus multi-splits, and merges — every spawn path reads it here.
    this.skinImg = owner?.skinImg ?? null;
    this.vx = 0; // impulse velocity (from splits/eject knockback), decays
    this.vy = 0;
    this.mergeTimer = 0; // seconds until allowed to recombine with own cells
    this.shieldCharges = 0; // powerup: blocks one virus split
    this.bornAt = performance.now() / 1000;
    this.lastEatTime = 0; // render-only: set by World.resolveEating for the eat pop flash
  }

  get radius() {
    return massToRadius(this.mass);
  }

  addMass(m) {
    this.mass += m;
  }

  // Steer toward a world target. Mouse distance (screen px) scales speed.
  update(dt, tx, ty, speedScale = 1) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    const spd = cellSpeed(this.radius) * speedScale;

    let mx = 0;
    let my = 0;
    if (d > 1) {
      // Slow down as we near the target so the cell "centers" under the cursor.
      // Smoothstep ease: zero slope at the full-speed edge (no braking kink)
      // and a soft asymptotic settle on the cursor. First-order, no overshoot.
      const t = Math.min(1, d / CONFIG.speed.slowNearMouse);
      const proximity = t * t * (3 - 2 * t);
      mx = (dx / d) * spd * proximity;
      my = (dy / d) * spd * proximity;
    }

    // Impulse velocity decays exponentially.
    const damp = Math.exp(-CONFIG.speed.splitFriction * dt);
    this.vx *= damp;
    this.vy *= damp;

    this.x += (mx + this.vx) * dt;
    this.y += (my + this.vy) * dt;

    const r = this.radius;
    this.x = Math.min(CONFIG.world.width - r, Math.max(r, this.x));
    this.y = Math.min(CONFIG.world.height - r, Math.max(r, this.y));

    if (this.mergeTimer > 0) this.mergeTimer = Math.max(0, this.mergeTimer - dt);
  }
}
