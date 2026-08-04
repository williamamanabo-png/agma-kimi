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
    this.onSplit = null;   // fired on Space keydown (and held-repeat in main)
    this.onEject = null;
    this.onBurstEject = null; // V = 360° eject
    this.onWheel = null;
    this.ejectHeld = false;
    this.splitHeld = false;
    this.autosplitHeld = false; // Z
    this.freezeHeld = false;    // C

    const typing = () => {
      const tag = document.activeElement?.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA';
    };

    window.addEventListener('mousemove', (e) => {
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;
    });

    window.addEventListener(
      'wheel',
      (e) => {
        // normalize: Firefox reports deltaY in LINES (±3/notch), Chrome in
        // pixels (±120/notch) — without this, zoom barely moves on Firefox
        const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
        this.onWheel?.(dy);
      },
      { passive: true },
    );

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
