import { CONFIG } from '../config.js';
import { clamp } from '../utils.js';

// Follows the player's centroid; zoom eases toward a mass-driven target so the
// view pulls out as you grow (agma behavior).
export class Camera {
  constructor() {
    this.x = CONFIG.world.width / 2;
    this.y = CONFIG.world.height / 2;
    this.zoom = 1;
    this.targetZoom = 1;
  }

  snapTo(x, y) {
    this.x = x;
    this.y = y;
    this.zoom = this.targetZoom;
  }

  update(dt, cx, cy, totalMass) {
    const k = CONFIG.camera;
    const totalRadius = Math.sqrt(totalMass) * CONFIG.radius.k + CONFIG.radius.offset;
    this.targetZoom = clamp(k.zoomBase / Math.pow(totalRadius, k.zoomPow), k.zoomMin, k.zoomMax);

    const t = Math.min(1, k.lerp * dt);
    this.x += (cx - this.x) * t;
    this.y += (cy - this.y) * t;
    this.zoom += (this.targetZoom - this.zoom) * t;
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
