import { CONFIG } from '../config.js';

// Canvas renderer: white map, light-grey rounded grid, red equator line,
// foods, viruses (spiky polygons), cells with name + mass text.
export class Renderer {
  constructor(canvas, camera) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.camera = camera;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(window.innerWidth * dpr);
    this.canvas.height = Math.floor(window.innerHeight * dpr);
    this.dpr = dpr;
  }

  get viewW() {
    return this.canvas.width / this.dpr;
  }
  get viewH() {
    return this.canvas.height / this.dpr;
  }

  render(world, inGame) {
    const ctx = this.ctx;
    const cam = this.camera;
    const w = this.viewW;
    const h = this.viewH;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (!inGame) {
      ctx.fillStyle = CONFIG.colors.bg;
      ctx.fillRect(0, 0, w, h);
      return;
    }

    // white map background
    ctx.fillStyle = CONFIG.colors.bg;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);

    // visible world rect
    const x0 = cam.x - w / 2 / cam.zoom;
    const y0 = cam.y - h / 2 / cam.zoom;
    const x1 = cam.x + w / 2 / cam.zoom;
    const y1 = cam.y + h / 2 / cam.zoom;

    this.drawGrid(ctx, x0, y0, x1, y1);
    this.drawEquator(ctx, x0, x1);
    this.drawBorder(ctx);

    // foods (cull offscreen)
    for (const f of world.foods) {
      if (f.x < x0 - 20 || f.x > x1 + 20 || f.y < y0 - 20 || f.y > y1 + 20) continue;
      ctx.beginPath();
      ctx.fillStyle = f.color;
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // viruses
    for (const v of world.viruses) {
      if (v.x < x0 - 120 || v.x > x1 + 120 || v.y < y0 - 120 || v.y > y1 + 120) continue;
      this.drawVirus(ctx, v);
    }

    // cells, small first
    const cells = [...world.allCells()].sort((a, b) => a.mass - b.mass);
    for (const c of cells) {
      const r = c.radius;
      if (c.x < x0 - r || c.x > x1 + r || c.y < y0 - r || c.y > y1 + r) continue;
      this.drawCell(ctx, c);
    }

    ctx.restore();
  }

  drawGrid(ctx, x0, y0, x1, y1) {
    const step = 50;
    ctx.strokeStyle = CONFIG.colors.gridLine;
    ctx.lineWidth = 1 / this.camera.zoom;
    ctx.beginPath();
    for (let x = Math.floor(x0 / step) * step; x <= x1; x += step) {
      ctx.moveTo(x, Math.max(0, y0));
      ctx.lineTo(x, Math.min(CONFIG.world.height, y1));
    }
    for (let y = Math.floor(y0 / step) * step; y <= y1; y += step) {
      ctx.moveTo(Math.max(0, x0), y);
      ctx.lineTo(Math.min(CONFIG.world.width, x1), y);
    }
    ctx.stroke();
  }

  drawEquator(ctx, x0, x1) {
    // agma's red horizontal center line
    const y = CONFIG.world.height / 2;
    ctx.strokeStyle = CONFIG.colors.equator;
    ctx.lineWidth = 4 / this.camera.zoom;
    ctx.beginPath();
    ctx.moveTo(Math.max(0, x0), y);
    ctx.lineTo(Math.min(CONFIG.world.width, x1), y);
    ctx.stroke();
  }

  drawBorder(ctx) {
    ctx.strokeStyle = CONFIG.colors.equator;
    ctx.lineWidth = 8 / this.camera.zoom;
    ctx.strokeRect(0, 0, CONFIG.world.width, CONFIG.world.height);
  }

  drawVirus(ctx, v) {
    const spikes = v.spikes;
    const r = v.radius;
    ctx.beginPath();
    for (let i = 0; i <= spikes * 2; i++) {
      const ang = (i / (spikes * 2)) * Math.PI * 2;
      const rad = i % 2 === 0 ? r : r * 0.82;
      const px = v.x + Math.cos(ang) * rad;
      const py = v.y + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = v.color;
    ctx.fill();
    ctx.strokeStyle = v.stroke;
    ctx.lineWidth = 6 / this.camera.zoom;
    ctx.stroke();
  }

  drawCell(ctx, c) {
    const r = c.radius;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
    ctx.fillStyle = c.color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = Math.max(2, r * 0.05);
    ctx.stroke();

    // name + mass text (Ubuntu like agma's canvas text)
    if (r > 18) {
      const fontPx = Math.max(12, r * 0.36);
      ctx.font = `bold ${fontPx}px ${CONFIG.ui.canvasFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = CONFIG.colors.text;
      ctx.strokeStyle = CONFIG.colors.textStroke;
      ctx.lineWidth = fontPx * 0.12;
      ctx.strokeText(c.name, c.x, c.y - (r > 42 ? fontPx * 0.45 : 0));
      ctx.fillText(c.name, c.x, c.y - (r > 42 ? fontPx * 0.45 : 0));
      // split cells show mass under the name
      if (c.owner.cells.length > 1 && r > 42) {
        const massStr = String(Math.floor(c.mass));
        const mFont = fontPx * 0.6;
        ctx.font = `bold ${mFont}px ${CONFIG.ui.canvasFont}`;
        ctx.strokeText(massStr, c.x, c.y + fontPx * 0.6);
        ctx.fillText(massStr, c.x, c.y + fontPx * 0.6);
      }
    }
  }
}
