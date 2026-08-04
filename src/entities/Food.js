import { CONFIG, massToRadius } from '../config.js';
import { pick, randRange } from '../utils.js';

// A food pellet. `ejected=true` pellets carry an impulse and are worth more.
// [bundle-verified] radius = 10·√mass; food with size < 25 is "smallFood" in agma.
export class Food {
  constructor(x, y, { ejected = false, vx = 0, vy = 0, color = null } = {}) {
    this.x = x;
    this.y = y;
    this.ejected = ejected;
    this.vx = vx;
    this.vy = vy;
    this.color = color ?? (ejected ? CONFIG.colors.ejected : pick(CONFIG.colors.food));
    this.mass = ejected ? CONFIG.mass.ejectValue : CONFIG.mass.foodValue * randRange(0.8, 1.3);
    this.radius = massToRadius(this.mass);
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
