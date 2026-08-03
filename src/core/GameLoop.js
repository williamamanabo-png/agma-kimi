// Fixed-timestep-ish loop: update with clamped dt, render every rAF.
export class GameLoop {
  constructor(update, render) {
    this.update = update;
    this.render = render;
    this.last = 0;
    this.running = false;
    this.fps = 60;
    this._frameAcc = 0;
    this._frameCount = 0;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame((t) => this.tick(t));
  }

  tick(now) {
    if (!this.running) return;
    let dt = (now - this.last) / 1000;
    this.last = now;
    dt = Math.min(dt, 1 / 20); // clamp big tab-switch gaps

    this._frameAcc += dt;
    this._frameCount++;
    if (this._frameAcc >= 0.5) {
      this.fps = Math.round(this._frameCount / this._frameAcc);
      this._frameAcc = 0;
      this._frameCount = 0;
    }

    this.update(dt);
    this.render(dt);
    requestAnimationFrame((t) => this.tick(t));
  }
}
