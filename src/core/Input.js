// Mouse + keyboard. World-target conversion happens in main via the camera.
// [bundle-verified input semantics from ag306.js]:
//   - SPACE held  → repeats split on a timer (multi-split macro)
//   - W held      → autofeed
//   - Z held      → autosplit
//   - C held      → freeze cursor tracking (HOLD, not toggle)
//   - V           → 360° burst eject (opcode "W360")
//   - wheel       → userZoom ×(10/9) per notch
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.mouseX = window.innerWidth / 2;
    this.mouseY = window.innerHeight / 2;
    this.onSplit = null;
    this.onEject = null;
    this.onBurstEject = null;
    this.onWheel = null;
    this.onSpectate = null; // Q = switch spectate
    this.ejectHeld = false;
    this.splitHeld = false;
    this.autosplitHeld = false;
    this.freezeHeld = false;

    const typing = () => {
      const tag = document.activeElement?.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA';
    };

    window.addEventListener('mousemove', (e) => {
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;
    });

    const handleWheel = (e) => {
      // normalize: Firefox reports deltaY in LINES (±3/notch), Chrome/Edge in
      // pixels (±120/notch), Safari trackpad pinch sends gesture/wheel with
      // small fractional deltas. Normalize all to ~pixels-per-notch.
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 33; // lines → pixels
      else if (e.deltaMode === 2) dy *= 800; // pages → pixels
      this.onWheel?.(dy);
    };
    window.addEventListener('wheel', handleWheel, { passive: true });
    // Trackpad PINCH: browsers deliver it as wheel with ctrlKey=true and also
    // trigger native page-zoom unless preventDefault'd (needs passive:false).
    // Pinch deltas are small, so scale them up for a natural feel.
    window.addEventListener(
      'wheel',
      (e) => {
        if (!e.ctrlKey) return;
        e.preventDefault(); // block browser page-zoom
        this.onWheel?.(e.deltaY * 4);
      },
      { passive: false },
    );
    // Safari trackpad pinch → gesture events
    window.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
    window.addEventListener('gesturechange', (e) => {
      e.preventDefault();
      if (typeof e.scale === 'number') {
        this.onWheel?.((1 - e.scale) * 400);
      }
    }, { passive: false });

    // keyboard zoom fallback (+ / - keys) so zoom is never blocked by input device.
    // NOTE: in applyWheel, LARGER userZoom = zoomed IN. So '-' (out) needs +120, '+' (in) needs -120.
    window.addEventListener('keydown', (e) => {
      if (typing()) return;
      if (e.code === 'Equal' || e.code === 'NumpadAdd') this.onWheel?.(120); // zoom IN (userZoom up)
      else if (e.code === 'Minus' || e.code === 'NumpadSubtract') this.onWheel?.(-120); // zoom OUT (userZoom down)
    });

    window.addEventListener('keydown', (e) => {
      if (typing()) return;
      switch (e.code) {
        case 'Space':
          e.preventDefault();
          if (!e.repeat) {
            this.splitHeld = true;
            this.onSplit?.();
          }
          break;
        case 'KeyW':
          e.preventDefault();
          if (!e.repeat) {
            this.ejectHeld = true;
            this.onEject?.();
          }
          break;
        case 'KeyZ':
          e.preventDefault();
          if (!e.repeat) this.autosplitHeld = true;
          break;
        case 'KeyC':
          e.preventDefault();
          if (!e.repeat) this.freezeHeld = true;
          break;
        case 'KeyV':
          e.preventDefault();
          if (!e.repeat) this.onBurstEject?.();
          break;
        case 'KeyQ':
          e.preventDefault();
          if (!e.repeat) this.onSpectate?.();
          break;
      }
    });

    window.addEventListener('keyup', (e) => {
      switch (e.code) {
        case 'Space': this.splitHeld = false; break;
        case 'KeyW': this.ejectHeld = false; break;
        case 'KeyZ': this.autosplitHeld = false; break;
        case 'KeyC': this.freezeHeld = false; break;
      }
    });

    window.addEventListener('blur', () => {
      this.ejectHeld = false;
      this.splitHeld = false;
      this.autosplitHeld = false;
      this.freezeHeld = false;
    });
  }
}
