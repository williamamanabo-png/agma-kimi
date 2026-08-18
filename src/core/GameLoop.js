// Fixed-timestep-ish loop: update with clamped dt, render every rAF.
// Falls back to setTimeout when rAF is throttled (background/occluded tab) so
// the sim (and merge timers) keep advancing even when the tab isn't visible.
export class GameLoop {
  constructor(update, render) {
    this.update = update;
    this.render = render;
    this.last = 0;
    this.running = false;
    this.fps = 60;
    this._frameAcc = 0;
    this._frameCount = 0;
    this._lastRafAt = 0;
    this._watchdog = null;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this._lastRafAt = this.last;
    requestAnimationFrame((t) => this.tick(t));
    // watchdog: if no rAF for >250ms (throttled background tab), drive via setTimeout
    this._watchdog = setInterval(() => {
      if (performance.now() - this._lastRafAt > 250) this.tick(performance.now());
    }, 250);
  }

  tick(now) {
    if (!this.running) return;
    this._lastRafAt = performance.now();
    if (window.__frozen) {
      // frozen for snapshot fidelity: halt sim but keep rAF alive so unfreeze resumes
      requestAnimationFrame((t) => this.tick(t));
      return;
    }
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
