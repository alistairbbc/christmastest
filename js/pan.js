/* Pan controller: drag, touch, keyboard, wheel, momentum, parallax, area detection. */

const WORLD_W = 3600;
const WORLD_H = 900;
const INDOOR_START = 2400;
const DOOR_X = 2262;
const DRAG_THRESHOLD = 6;

class PanController extends EventTarget {
  constructor(viewport, layerEls, { reduced = false } = {}) {
    super();
    this.viewport = viewport;
    this.layers = layerEls.map((el) => ({ el, f: parseFloat(el.dataset.f) || 1 }));
    this.reduced = reduced;
    this.x = 0;
    this.vx = 0;
    this.maxX = 0;
    this.scale = 1;
    this.vw = 0;
    this.area = 'outside';
    this.moved = false;
    this.dragging = false;
    this.pressed = false;
    this.tween = null;
    this.raf = 0;
    this.lastFrame = 0;
    this._bind();
    this.layout();
  }

  setReduced(value) {
    this.reduced = value;
    if (value) { this.vx = 0; }
    this.render();
  }

  layout() {
    const vw = this.viewport.clientWidth;
    const vh = this.viewport.clientHeight;
    const centerUnits = this.scale ? (this.x + this.vw / 2) / this.scale : 0;
    this.vw = vw;
    // Scale so the scene fills the height, and is always at least 1.5x as wide as the screen
    this.scale = Math.max(vh / WORLD_H, vw / 2400);
    const w = WORLD_W * this.scale;
    const h = WORLD_H * this.scale;
    this.layers.forEach(({ el }) => {
      el.style.width = `${w}px`;
      el.style.height = `${h}px`;
    });
    this.maxX = Math.max(0, w - vw);
    this.x = this._clamp(this.vw && centerUnits ? centerUnits * this.scale - vw / 2 : this.x);
    this.render();
  }

  _clamp(x) { return Math.min(this.maxX, Math.max(0, x)); }

  render() {
    for (const { el, f } of this.layers) {
      const k = this.reduced ? 1 : f;
      el.style.transform = `translate3d(${-this.x * k}px,0,0)`;
    }
    const centerUnits = (this.x + this.vw / 2) / this.scale;
    const area = centerUnits >= INDOOR_START ? 'inside' : 'outside';
    const changed = area !== this.area;
    this.area = area;
    this.dispatchEvent(new CustomEvent('change', {
      detail: { x: this.x, maxX: this.maxX, area, areaChanged: changed, centerUnits },
    }));
  }

  _interact() { this.dispatchEvent(new Event('interact')); }

  _bind() {
    const vp = this.viewport;

    vp.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      this._stopMotion();
      this.pressed = true;
      this.moved = false;
      this.pointerId = e.pointerId;
      this.startX = e.clientX;
      this.startY = e.clientY;
      this.downPan = this.x;
      this.lastX = e.clientX;
      this.lastT = e.timeStamp;
      this.vx = 0;
    });

    vp.addEventListener('pointermove', (e) => {
      if (!this.pressed || e.pointerId !== this.pointerId) return;
      const dx = e.clientX - this.startX;
      const dy = e.clientY - this.startY;
      if (!this.moved && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
        this.moved = true;
        this.dragging = true;
        vp.setPointerCapture(e.pointerId);
        vp.classList.add('dragging');
        this._interact();
      }
      if (!this.moved) return;
      this.x = this._clamp(this.downPan - dx);
      const dt = e.timeStamp - this.lastT;
      if (dt > 0) {
        const inst = (this.lastX - e.clientX) / dt;
        this.vx = this.vx * 0.5 + inst * 0.5;
      }
      this.lastX = e.clientX;
      this.lastT = e.timeStamp;
      this.render();
    });

    const end = (e) => {
      if (!this.pressed || e.pointerId !== this.pointerId) return;
      this.pressed = false;
      if (this.dragging) {
        this.dragging = false;
        vp.classList.remove('dragging');
        if (vp.hasPointerCapture(e.pointerId)) vp.releasePointerCapture(e.pointerId);
        const idle = e.timeStamp - this.lastT;
        if (!this.reduced && Math.abs(this.vx) > 0.05 && idle < 80) this._kick();
        else this.vx = 0;
        // Keep `moved` true briefly so the click that follows a drag is ignored
        setTimeout(() => { this.moved = false; }, 60);
      }
    };
    vp.addEventListener('pointerup', end);
    vp.addEventListener('pointercancel', end);

    vp.addEventListener('wheel', (e) => {
      e.preventDefault();
      this._stopMotion();
      this.x = this._clamp(this.x + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY));
      this._interact();
      this.render();
    }, { passive: false });

    window.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const dir = e.key === 'ArrowLeft' ? -1 : 1;
      this._interact();
      this.panTo(this.x + dir * this.vw * 0.3, 350);
    });

    // Browsers can scroll clipped containers on focus. Keep the viewport still.
    vp.addEventListener('scroll', () => { vp.scrollLeft = 0; vp.scrollTop = 0; });
    window.addEventListener('resize', () => this.layout());
  }

  _stopMotion() { this.vx = 0; this.tween = null; }

  _kick() {
    if (!this.raf) {
      this.lastFrame = 0;
      this.raf = requestAnimationFrame((t) => this._loop(t));
    }
  }

  _loop(t) {
    const dt = this.lastFrame ? Math.min(40, t - this.lastFrame) : 16;
    this.lastFrame = t;
    let active = false;

    if (this.tween) {
      const tw = this.tween;
      if (tw.start === null) tw.start = t;
      const p = Math.min(1, (t - tw.start) / tw.dur);
      const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      this.x = this._clamp(tw.from + (tw.to - tw.from) * eased);
      if (p >= 1) this.tween = null; else active = true;
    } else if (Math.abs(this.vx) > 0.02 && !this.pressed) {
      this.x = this._clamp(this.x + this.vx * dt);
      this.vx *= Math.pow(0.94, dt / 16.7);
      if (this.x <= 0 || this.x >= this.maxX) this.vx = 0;
      active = Math.abs(this.vx) > 0.02;
    }

    this.render();
    this.raf = active ? requestAnimationFrame((n) => this._loop(n)) : 0;
  }

  panTo(targetX, duration = 1200) {
    const to = this._clamp(targetX);
    this.vx = 0;
    if (this.reduced || duration <= 0) {
      this.tween = null;
      this.x = to;
      this.render();
      return;
    }
    this.tween = { from: this.x, to, start: null, dur: duration };
    this._kick();
  }

  panToArea(name) {
    this.panTo(name === 'inside' ? this.maxX : 0);
  }

  /** Door action: go to the other side of the door. */
  useDoor() {
    if (this.area === 'outside') this.panTo(this.maxX);
    else this.panTo(DOOR_X * this.scale - this.vw / 2);
  }

  /** Pan just enough to bring a client-space rect into view (used for keyboard focus). */
  revealRect(rect) {
    const margin = 90;
    if (rect.left < margin) this.panTo(this.x + rect.left - margin, 500);
    else if (rect.right > this.vw - margin) {
      this.panTo(this.x + Math.min(rect.right - (this.vw - margin), rect.left - margin), 500);
    }
  }
}
