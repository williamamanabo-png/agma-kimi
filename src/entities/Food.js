import { CONFIG, radiusToMass } from '../config.js';
import { pick, randRange } from '../utils.js';

// A food pellet. `ejected=true` pellets carry an impulse and are worth more.
export class Food {
  constructor(x, y, { ejected = false, vx = 0, vy = 0, color = null } = {}) {
    this.x = x;
    this.y = y;
    this.ejected = ejected;
    this.vx = vx;
    this.vy = vy;
    this.color = color ?? (ejected ? CONFIG.colors.ejected : pick(CONFIG.colors.food));
    this.mass = ejected ? CONFIG.mass.ejectValue : CONFIG.mass.foodValue;
    this.radius = ejected
      ? CONFIG.radius.ejected
      : randRange(CONFIG.radius.foodMin, CONFIG.radius.foodMax);
  }

  update(dt) {
    if (Math.abs(this.vx) > 0.01 || Math.abs(this.vy) > 0.01) {
      const damp = Math.exp(-CONFIG.speed.ejectFriction * dt);
      this.vx *= damp;
      this.vy *= damp;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.x = Math.min(CONFIG.world.width - this.radius, Math.max(this.radius, this.x));
      this.y = Math.min(CONFIG.world.height - this.radius, Math.max(this.radius, this.y));
    }
  }
}
