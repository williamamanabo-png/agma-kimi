import { CONFIG } from '../config.js';
import { clamp } from '../utils.js';

// [bundle-verified camera model from ag306.js]
//   target = (Σsize > 64 ? (64/Σsize)^(1/2.5) : 1) × max(h/1080, w/1920) × userZoom
//   smoothing: frame-normalized exp lerp; zoom k=9 (~150ms), pan k=3 (~50ms)
//   wheel: userZoom ×= exp(deltaY·0.0008780042971485523) (×(10/9)/notch), ≤ 4/viewScale
export class Camera {
  constructor() {
    this.x = CONFIG.world.width / 2;
    this.y = CONFIG.world.height / 2;
    this.zoom = 1;        // rendered view scale (smoothed)
    this.userZoom = 1;    // wheel multiplier
  }

  computeTarget(sumRadius, viewW, viewH) {
    const k = CONFIG.camera;
    const base =
      sumRadius > k.zoomThreshold
        ? Math.exp(Math.log(k.zoomThreshold / sumRadius) / 2.5) // (64/Σsize)^(1/2.5)
        : 1;
    const aspect = Math.max(viewH / k.refH, viewW / k.refW);
    return base * aspect * this.userZoom;
  }

  snapTo(x, y, sumRadius, viewW, viewH) {
    this.x = x;
    this.y = y;
    this.zoom = this.computeTarget(sumRadius, viewW, viewH);
  }

  applyWheel(deltaY) {
    this.userZoom *= Math.exp(deltaY * CONFIG.camera.wheelFactor);
    const maxU = 4 / Math.max(this.zoom, 1e-6); // bundle: userZoom ≤ 4/viewScale
    this.userZoom = clamp(this.userZoom, CONFIG.camera.userZoomMin, maxU);
  }

  update(dt, cx, cy, sumRadius, viewW, viewH) {
    const k = CONFIG.camera;
    const target = this.computeTarget(sumRadius, viewW, viewH);

    // frame-normalized lerp: J = (1000/60)/clamp(dtMs,1,1000)
    const dtMs = clamp(dt * 1000, 1, 1000);
    const J = 1000 / 60 / dtMs;

    const Jz = J * k.smoothZoom;
    this.zoom = (Jz * this.zoom + target) / (Jz + 1);

    const Jp = J * k.smoothPan;
    this.x = (Jp * this.x + cx) / (Jp + 1);
    this.y = (Jp * this.y + cy) / (Jp + 1);
  }

  // world -> screen
  toScreenX(wx, canvasW) {
    return (wx - this.x) * this.zoom + canvasW / 2;
  }
  toScreenY(wy, canvasH) {
    return (wy - this.y) * this.zoom + canvasH / 2;
  }
  // screen -> world
  toWorldX(sx, canvasW) {
    return (sx - canvasW / 2) / this.zoom + this.x;
  }
  toWorldY(sy, canvasH) {
    return (sy - canvasH / 2) / this.zoom + this.y;
  }
}
