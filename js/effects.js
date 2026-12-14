/* Short-lived particle effects and speech toasts, drawn in an HTML overlay. */

class Effects {
  constructor(layer) {
    this.layer = layer;
    this.reduced = false;
  }

  _add(el, ms) {
    if (this.layer.childElementCount > 90) return;
    this.layer.appendChild(el);
    setTimeout(() => el.remove(), ms + 100);
  }

  _rand(min, max) { return min + Math.random() * (max - min); }

  confetti(pt, n = 30) {
    if (this.reduced) return;
    const colors = ['#e53935', '#ffd54a', '#43a047', '#42a5f5', '#fff', '#ab47bc'];
    for (let i = 0; i < n; i++) {
      const el = document.createElement('i');
      el.className = 'confetti';
      const dx = this._rand(-160, 160);
      const dy = this._rand(-220, -80);
      el.style.cssText = `left:${pt.x}px;top:${pt.y}px;background:${colors[i % colors.length]};` +
        `--dx:${dx}px;--dy:${dy}px;--r:${this._rand(-360, 360)}deg`;
      this._add(el, 1400);
    }
  }

  sparkles(pt, n = 8, { spread = 60 } = {}) {
    if (this.reduced) return;
    for (let i = 0; i < n; i++) {
      const el = document.createElement('span');
      el.className = 'sparkle';
      el.textContent = '\u2726';
      el.style.cssText = `left:${pt.x}px;top:${pt.y}px;` +
        `--dx:${this._rand(-spread, spread)}px;--dy:${this._rand(-spread, spread)}px;` +
        `font-size:${this._rand(12, 26)}px`;
      this._add(el, 900);
    }
  }

  embers(pt, n = 14) {
    if (this.reduced) return;
    for (let i = 0; i < n; i++) {
      const el = document.createElement('span');
      el.className = 'ember';
      el.style.cssText = `left:${pt.x + this._rand(-40, 40)}px;top:${pt.y}px;--dx:${this._rand(-50, 50)}px;` +
        `animation-delay:${this._rand(0, 0.5)}s`;
      this._add(el, 1800);
    }
  }

  say(text, pt) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    const x = Math.min(Math.max(pt.x, 140), window.innerWidth - 140);
    const y = Math.max(pt.y - 90, 100);
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    this._add(el, 2400);
  }
}
