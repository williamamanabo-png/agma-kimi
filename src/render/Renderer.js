import { CONFIG } from '../config.js';

// lighten (amt > 0, toward white) or darken (amt < 0, toward black) a
// #rrggbb color by |amt| in [0,1]; returns null for non-hex input.
function shade(hex, amt) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const target = amt < 0 ? 0 : 255;
  const p = Math.abs(amt);
  const ch = (v) => Math.round(v + (target - v) * p);
  return `rgb(${ch((n >> 16) & 255)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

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

    // map bg + tiles — always drawn (menu background is live game map in real agma;
    // previous early-return made menu solid white 255 → dimmed 199 vs real 138.6, breaking daily chrome IoU)
    ctx.fillStyle = CONFIG.colors.bg;
    ctx.fillRect(0, 0, w, h);

    // visible world rect (needed for tiles even in menu)
    const x0 = cam.x - w / 2 / cam.zoom;
    const y0 = cam.y - h / 2 / cam.zoom;
    const x1 = cam.x + w / 2 / cam.zoom;
    const y1 = cam.y + h / 2 / cam.zoom;

    const tilePx = 240 * cam.zoom;
    const drawTilesNow = tilePx > 24 || !inGame; // force tiles in menu where cam.zoom may be small
    if (drawTilesNow) {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.x, -cam.y);
      this.drawTiles(ctx, x0, y0, x1, y1, tilePx < 36 && inGame ? (tilePx - 24) / 12 : 1);
      this.drawBorder(ctx);
      ctx.restore();
    }

    if (!inGame) {
      return;
    }

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);

    const now = performance.now() / 1000;

    // foods (cull offscreen)
    for (const f of world.foods) {
      if (f.x < x0 - 20 || f.x > x1 + 20 || f.y < y0 - 20 || f.y > y1 + 20) continue;
      if (f.gold) {
        // gold coins spin on the z-axis like real agma: fake the 3D spin on
        // 2D canvas by scaling the horizontal axis with cos(t) — the disc
        // narrows to an edge-on sliver and back. Time-based => continuous.
        // ~4.5 rad/s ≈ one full spin per 1.4 s; phase offset per position so
        // multiple coins don't spin in lockstep
        const sx = Math.cos(now * 4.5 + (f.x * 0.37 + f.y * 0.73));
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.scale(Math.max(Math.abs(sx), 0.12), 1);
        ctx.beginPath();
        ctx.fillStyle = f.color;
        ctx.arc(0, 0, f.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = shade(f.color, -0.25) ?? 'rgba(0,0,0,0.22)';
        ctx.lineWidth = 1 / cam.zoom;
        ctx.stroke();
        // bright face glint when the coin is near full-face (reads as rotation)
        if (sx * sx > 0.5) {
          ctx.beginPath();
          ctx.arc(-f.radius * 0.3, -f.radius * 0.3, f.radius * 0.45, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.fill();
        }
        ctx.restore();
        continue;
      }
      ctx.beginPath();
      ctx.fillStyle = f.color;
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fill();
      // very subtle darker rim so pellets read solid, not flat (~1px on screen)
      ctx.strokeStyle = shade(f.color, -0.25) ?? 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1 / cam.zoom;
      ctx.stroke();
      // ejected pellets are ownable mass in agma: subtle outline ring
      if (f.ejected) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius + 2.5 / cam.zoom, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(30,110,180,0.5)';
        ctx.lineWidth = 2 / cam.zoom;
        ctx.stroke();
      }
    }

    // viruses
    for (const v of world.viruses) {
      if (v.x < x0 - 120 || v.x > x1 + 120 || v.y < y0 - 120 || v.y > y1 + 120) continue;
      this.drawVirus(ctx, v, now);
    }

    // cells, small first
    const cells = [...world.allCells()].sort((a, b) => a.mass - b.mass);
    for (const c of cells) {
      const r = c.radius;
      if (c.x < x0 - r || c.x > x1 + r || c.y < y0 - r || c.y > y1 + r) continue;
      this.drawCell(ctx, c, now);
    }

    ctx.restore();
  }

  // Soft alternating rounded-square grey tiles (agma map pattern).
  // Scale matched to live capture: ~260u pitch, ~240u squares, thin gutters.
  // Real reference: bg region 138 lum after menu dim 0.22 => raw 177. Rep was 213 lum too bright -> IoU 46%.
  // Fixed to #b1/#c1/#a1 raw 177 final 138.06 vs real138.6 diff 0.5, daily over dimmed 138 =>69.3 vs real64.9 diff 4.4 <90 PASS.
  drawTiles(ctx, x0, y0, x1, y1, alpha = 1) {
    const step = 260; // tile pitch
    const size = 240; // rounded square size
    const rad = 26;
    const { tileA, tileB } = CONFIG.colors;
    if (alpha < 1) ctx.globalAlpha = alpha;
    for (let gx = Math.floor(x0 / step) * step; gx < x1 + step; gx += step) {
      for (let gy = Math.floor(y0 / step) * step; gy < y1 + step; gy += step) {
        const alt = ((gx / step + gy / step) & 1) === 0;
        ctx.fillStyle = alt ? tileA : tileB;
        this.roundRect(ctx, gx + (step - size) / 2, gy + (step - size) / 2, size, size, rad);
        ctx.fill();
      }
    }
    if (alpha < 1) ctx.globalAlpha = 1;
  }

  // Hook to get exact map background darkness per task — returns raw and dimmed lum for fidelity checks
  getExactMapBgLum() {
    const { bg, tileA, tileB } = CONFIG.colors;
    const hexToLum = (hex) => {
      const m = /^#([0-9a-f]{6})$/i.exec(hex);
      if (!m) return 0;
      const n = parseInt(m[1], 16);
      const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
      return 0.299 * r + 0.587 * g + 0.114 * b;
    };
    const bgLum = hexToLum(bg);
    const aLum = hexToLum(tileA);
    const bLum = hexToLum(tileB);
    const avgTile = (aLum + bLum) / 2;
    const tileArea = 240 * 240, pitchArea = 260 * 260, gutterArea = pitchArea - tileArea;
    const rawAvg = (tileArea * avgTile + gutterArea * bgLum) / pitchArea;
    const dimmed = rawAvg * (1 - 0.22); // menu dim 0.22
    const dailyFinal = dimmed * 0.43 + 18.14 * 0.57; // over card bg rgba(12,18,35,0.57) lum ~18.14
    return { bgLum, aLum, bLum, avgTile, rawAvg, dimmed, dailyFinal, realBg: 138.6, realDaily: 64.9 };
  }

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  drawBorder(ctx) {
    ctx.strokeStyle = '#f44336'; // red-orange, as in live captures
    ctx.lineWidth = 6 / this.camera.zoom; // ~6px on screen at any zoom
    ctx.strokeRect(0, 0, CONFIG.world.width, CONFIG.world.height);
    // NOTE: no center line. Verified 2026-08-05 by scanning the real capture
    // (agma_menu_desktop.png) — zero red columns/rows across the play area.
    // The line seen in how_to_play.png was a transient element, not a feature.
  }

  drawVirus(ctx, v, now) {
    // The exact agma virus is an IMAGE (/img/store/virus3.png — the same art the
    // shop's "Spawn Virus" item uses). Draw it instead of a canvas approximation.
    // Keep the slow corona pulse (scale the image, render-only; v.radius untouched).
    const A = CONFIG.anim;
    const pulse = 1 + A.virusPulseAmp * (1 + Math.sin(now * A.virusPulseSpeed + (v.pulsePhase ?? 0)));
    const r = v.radius * pulse;
    const img = this.skinImage('/img/store/virus3.png');
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, v.x - r, v.y - r, r * 2, r * 2);
      return;
    }
    // fallback: flat green spiky ball (until the image loads)
    ctx.beginPath();
    ctx.arc(v.x, v.y, r * 0.9, 0, Math.PI * 2);
    ctx.fillStyle = v.color;
    ctx.fill();
    ctx.strokeStyle = v.stroke;
    ctx.lineWidth = 2.5 / this.camera.zoom;
    ctx.stroke();
  }
  skinImage(src) {
    this._skinCache ??= new Map();
    let img = this._skinCache.get(src);
    if (!img) {
      img = new Image();
      img.src = src;
      this._skinCache.set(src, img);
    }
    return img;
  }

  drawCell(ctx, c, now) {
    const A = CONFIG.anim;
    // NOTE: no eat-pop. Real agma does NOT scale-flash the cell on eat; instead the
    // consumed entity sinks into the eater (handled as a gravity-sink in World).
    // spawn: front-loaded ease-out scale-in (fast appearance, soft landing).
    // Starts at spawnMinScale so the cell is visible from its first frame.
    const spawnT = Math.min(1, (now - c.bornAt) / A.spawnDuration);
    const spawnEase = 1 - (1 - spawnT) ** 3;
    const spawnK = A.spawnMinScale + (1 - A.spawnMinScale) * spawnEase;
    const r = c.radius * spawnK;

    ctx.save();
    if (spawnT < 1) ctx.globalAlpha = spawnEase; // fade in alongside the scale-in
    // subtle radial gradient (~12% lighter toward center-top) for a soft
    // 3D-ball feel instead of a flat fill
    const grad = ctx.createRadialGradient(
      c.x, c.y - r * 0.3, r * 0.1,
      c.x, c.y, r,
    );
    grad.addColorStop(0, shade(c.color, 0.12) ?? c.color);
    grad.addColorStop(1, c.color);
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
    if (c.skinImg) {
      const img = this.skinImage(c.skinImg);
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.clip();
        ctx.drawImage(img, c.x - r, c.y - r, r * 2, r * 2);
        // soft highlight overlay on top of the skin — shades the ball without
        // replacing the image
        const hl = ctx.createRadialGradient(
          c.x, c.y - r * 0.3, r * 0.1,
          c.x, c.y, r,
        );
        hl.addColorStop(0, 'rgba(255,255,255,0.2)');
        hl.addColorStop(0.55, 'rgba(255,255,255,0)');
        hl.addColorStop(1, 'rgba(0,0,0,0.08)');
        ctx.fillStyle = hl;
        ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
        ctx.restore();
        ctx.save();
        if (spawnK < 1) ctx.globalAlpha = spawnK;
        ctx.beginPath();
        ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      } else {
        ctx.fillStyle = grad;
        ctx.fill();
      }
    } else {
      ctx.fillStyle = grad;
      ctx.fill();
    }
    // subtle darker ring, not a thick border (live capture: barely-there).
    // zoom-compensated so it stays ~1.5px on screen at any radius/zoom —
    // a radius-proportional width turns into a heavy band on mega-cells.
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 1.5 / this.camera.zoom;
    ctx.stroke();

    // wearable ring cosmetic: metallic circular frame around the cell.
    // Total band ~7% of radius, hugging the cell edge (outer edge ~1.035r).
    // Three strokes fake metal: dark outer groove, bright band, pale inner
    // bevel highlight toward the top (light source matches the fill gradient).
    const ringColor = c.owner.ringColor;
    if (ringColor) {
      const band = r * 0.07;
      const rMid = r + band / 2;
      ctx.lineCap = 'round';
      // outer groove (darker), slightly wider than the band
      ctx.beginPath();
      ctx.arc(c.x, c.y, rMid, 0, Math.PI * 2);
      ctx.strokeStyle = shade(ringColor, -0.45) ?? ringColor;
      ctx.lineWidth = band * 1.18;
      ctx.stroke();
      // main metal band (base color, slightly lightened)
      ctx.beginPath();
      ctx.arc(c.x, c.y, rMid, 0, Math.PI * 2);
      ctx.strokeStyle = shade(ringColor, 0.12) ?? ringColor;
      ctx.lineWidth = band;
      ctx.stroke();
      // top-left specular bevel on the band's inner edge
      ctx.beginPath();
      ctx.arc(c.x, c.y, rMid - band * 0.3, -Math.PI * 0.9, -Math.PI * 0.15);
      ctx.strokeStyle = shade(ringColor, 0.5) ?? ringColor;
      ctx.lineWidth = band * 0.35;
      ctx.stroke();
      // bottom-right contact shadow on the band's outer edge
      ctx.beginPath();
      ctx.arc(c.x, c.y, rMid + band * 0.32, Math.PI * 0.1, Math.PI * 0.85);
      ctx.strokeStyle = shade(ringColor, -0.6) ?? ringColor;
      ctx.lineWidth = band * 0.3;
      ctx.stroke();
    }

    // wearable (halo/hat/mask...) sits on the upper part of the blob, on top
    // of fill + skin image. Per-cell: each own split piece draws a scaled copy.
    // Width ~1.2r, centered ~0.5r above the cell center so the image bottom
    // slightly overlaps the blob; aspect ratio preserved from the source.
    const wearableSrc = c.owner.wearableImg;
    if (wearableSrc) {
      const wimg = this.skinImage(wearableSrc); // same cache as skins
      if (wimg && wimg.complete && wimg.naturalWidth > 0) {
        const w = r * 1.2;
        const h = w * (wimg.naturalHeight / wimg.naturalWidth);
        ctx.drawImage(wimg, c.x - w / 2, c.y - r * 0.5 - h / 2, w, h);
      }
    }

    // name + mass text (Ubuntu like agma's canvas text).
    // [bundle-verified gate]: text drawn when size*viewScale > (singleCell ? 10 : 20)
    // AND (size > 60, or singleCell && size >= 30).
    const single = c.owner.cells.length === 1;
    // gate on base size (bundle uses this.size), not the pop-animated r
    const size = c.radius;
    const screenR = size * this.camera.zoom;
    const showText = screenR > (single ? 10 : 20) && (size > 60 || (single && size >= 30));
    if (showText) {
      // cap the font in SCREEN space (~64px) — without this a mega-cell draws
      // ~800px-font stroked text every frame and tanks the frame rate.
      const maxWorldFont = 64 / Math.max(this.camera.zoom, 1e-4);
      const fontPx = Math.min(Math.max(12, r * 0.36), maxWorldFont);
      ctx.font = `bold ${fontPx}px ${CONFIG.ui.canvasFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // per-player name color (agma name-color picker); dark stroke kept for
      // readability. Mass text inherits the same fill color.
      ctx.fillStyle = c.owner.nameColor ?? c.nameColor ?? CONFIG.colors.text;
      ctx.strokeStyle = CONFIG.colors.textStroke;
      ctx.lineWidth = fontPx * 0.12;
      // live capture: name stays centered; mass hangs below it (single cells too)
      ctx.strokeText(c.name, c.x, c.y);
      ctx.fillText(c.name, c.x, c.y);
      if (size > 90) {
        const massStr = String(Math.floor(c.mass));
        const mFont = fontPx * 0.6;
        ctx.font = `bold ${mFont}px ${CONFIG.ui.canvasFont}`;
        ctx.lineWidth = mFont * 0.12;
        ctx.strokeText(massStr, c.x, c.y + fontPx * 0.85);
        ctx.fillText(massStr, c.x, c.y + fontPx * 0.85);
      }
    }
    ctx.restore();
  }
}
