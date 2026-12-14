/* Falling snow on a canvas. Pauses when hidden, disabled, or faded out. */

class Snow {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext ? canvas.getContext('2d') : null;
    this.enabled = true;
    this.opacity = 1;
    this.flakes = [];
    this.raf = 0;
    this.last = 0;
    if (!this.ctx) return;
    window.addEventListener('resize', () => this._resize());
    document.addEventListener('visibilitychange', () => this._update());
    this._resize();
    this._update();
  }

  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = this.w * dpr;
    this.canvas.height = this.h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.max(60, Math.min(220, Math.round((this.w * this.h) / 9000)));
    this.flakes = Array.from({ length: count }, () => this._flake(true));
  }

  _flake(randomY) {
    const r = 1 + Math.random() * 2.5;
    return {
      x: Math.random() * this.w,
      y: randomY ? Math.random() * this.h : -10,
      r,
      vy: 25 + r * 15 + Math.random() * 20,
      amp: 10 + Math.random() * 25,
      phase: Math.random() * Math.PI * 2,
    };
  }

  setEnabled(on) { this.enabled = on; this._update(); }

  setOpacity(a) {
    this.opacity = a;
    this.canvas.style.opacity = a;
    this._update();
  }

  _shouldRun() { return !!this.ctx && this.enabled && this.opacity > 0.01 && !document.hidden; }

  _update() {
    if (this._shouldRun()) {
      if (!this.raf) { this.last = 0; this.raf = requestAnimationFrame((t) => this._tick(t)); }
    } else {
      if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
      if (this.ctx) this.ctx.clearRect(0, 0, this.w, this.h);
    }
  }

  _tick(t) {
    const dt = this.last ? Math.min(0.05, (t - this.last) / 1000) : 0.016;
    this.last = t;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (const f of this.flakes) {
      f.y += f.vy * dt;
      f.phase += dt;
      if (f.y > this.h + 10) Object.assign(f, this._flake(false));
      ctx.beginPath();
      ctx.arc(f.x + Math.sin(f.phase) * f.amp, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    this.raf = requestAnimationFrame((n) => this._tick(n));
  }
}
