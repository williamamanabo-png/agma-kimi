// Mouse + keyboard. World-target conversion happens in main via the camera.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.mouseX = window.innerWidth / 2;
    this.mouseY = window.innerHeight / 2;
    this.onSplit = null; // callbacks wired by main
    this.onEject = null;
    this.ejectHeld = false;

    window.addEventListener('mousemove', (e) => {
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;
    });
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return; // don't steal chat typing
      if (e.code === 'Space') {
        e.preventDefault();
        this.onSplit?.();
      } else if (e.code === 'KeyW') {
        e.preventDefault();
        this.onEject?.();
        this.ejectHeld = true;
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'KeyW') this.ejectHeld = false;
    });
    window.addEventListener('blur', () => {
      this.ejectHeld = false;
    });
  }
}
