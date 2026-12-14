/* Opt-in synthesized sound effects. Nothing plays until the visitor enables sound. */

class SoundFx {
  constructor() {
    this.AC = window.AudioContext || window.webkitAudioContext;
    this.supported = !!this.AC;
    this.enabled = false;
    this.ctx = null;
    this.master = null;
    this.noise = null;
    this.vol = 1;
    this.music = null;
    this.musicTimer = null;
  }

  async enable() {
    if (!this.supported) return false;
    if (!this.ctx) {
      this.ctx = new this.AC();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.music = this.ctx.createGain();
      this.music.gain.value = 1;
      this.music.connect(this.master);
      const len = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    this.master.gain.value = 0.5;
    await this.ctx.resume();
    this.enabled = true;
    this._startMusic();
    return true;
  }

  /* ---- Background music: "Jingle Bells" (public domain) as a music box ---- */
  _startMusic() {
    if (this.musicTimer) return;
    const N = { C: 261.63, D: 293.66, E: 329.63, F: 349.23, G: 392.0 };
    const tune = [
      ['E', 1], ['E', 1], ['E', 2], ['E', 1], ['E', 1], ['E', 2],
      ['E', 1], ['G', 1], ['C', 1.5], ['D', 0.5], ['E', 4],
      ['F', 1], ['F', 1], ['F', 1.5], ['F', 0.5], ['F', 1], ['E', 1], ['E', 1], ['E', 0.5], ['E', 0.5],
      ['E', 1], ['D', 1], ['D', 1], ['E', 1], ['D', 2], ['G', 2],
    ];
    const beat = 0.4;
    this.noteIdx = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.3;
    const schedule = () => {
      if (!this.enabled) return;
      while (this.nextNoteTime < this.ctx.currentTime + 1.2) {
        const [n, len] = tune[this.noteIdx];
        this._toneAt(N[n], this.nextNoteTime, 0.9, 'triangle', 0.09, this.music);
        this._toneAt(N[n] * 2, this.nextNoteTime, 0.5, 'sine', 0.03, this.music);
        this.nextNoteTime += len * beat;
        this.noteIdx += 1;
        if (this.noteIdx >= tune.length) { this.noteIdx = 0; this.nextNoteTime += beat * 4; }
      }
    };
    schedule();
    this.musicTimer = setInterval(schedule, 400);
  }

  _stopMusic() {
    clearInterval(this.musicTimer);
    this.musicTimer = null;
  }

  _toneAt(freq, t, dur, type, gain, dest) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  /** Soft sound for hovering over things. Throttled so it never gets noisy. */
  hover(kind) {
    if (!this.enabled || !this.ctx) return;
    const now = performance.now();
    if (now - (this.lastHover || 0) < 180) return;
    this.lastHover = now;
    this.vol = 0.35;
    try {
      switch (kind) {
        case 'jingle': [2349, 2637, 2349].forEach((f, i) => this._tone(f, i * 0.07, 0.25, 'sine', 0.15)); break;
        case 'crackle': for (let i = 0; i < 3; i++) this._noise(i * 0.07, 0.05, 2500, 900, 0.25); break;
        case 'twinkle': [1568, 2093].forEach((f, i) => this._tone(f, i * 0.08, 0.3, 'triangle', 0.15)); break;
        default: this._tone(1175, 0, 0.25, 'sine', 0.15, 1568); break; // chime
      }
    } finally {
      this.vol = 1;
    }
  }

  disable() {
    this.enabled = false;
    this._stopMusic();
    if (this.ctx) {
      this.master.gain.value = 0; // cuts anything still ringing right away
      this.ctx.suspend();
    }
  }

  _tone(freq, start, dur, type = 'sine', gain = 0.25, endFreq = null) {
    const t = this.ctx.currentTime + start;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain * this.vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  _noise(start, dur, f0, f1, gain = 0.2) {
    const t = this.ctx.currentTime + start;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(f0, t);
    filter.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain * this.vol, t + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  play(name) {
    if (!this.enabled || !this.ctx) return;
    switch (name) {
      case 'bells':
        [1568, 1976, 2349, 1976, 2637].forEach((f, i) => this._tone(f, i * 0.12, 0.6, 'sine', 0.18));
        break;
      case 'pop':
        this._tone(500, 0, 0.15, 'sine', 0.35, 90);
        break;
      case 'whoosh':
        this._noise(0, 1.2, 300, 2400, 0.25);
        break;
      case 'crackle':
        for (let i = 0; i < 8; i++) this._noise(i * 0.09 + Math.random() * 0.05, 0.05, 2000 + Math.random() * 3000, 800, 0.3);
        break;
      case 'twinkle':
        [1318, 1568, 2093, 2637].forEach((f, i) => this._tone(f, i * 0.09, 0.35, 'triangle', 0.2));
        break;
      case 'door':
        this._tone(110, 0, 0.4, 'square', 0.12, 80);
        this._tone(300, 0, 0.5, 'sawtooth', 0.05, 180);
        break;
      case 'present':
        this._tone(400, 0, 0.12, 'sine', 0.3, 800);
        [784, 988, 1175, 1568].forEach((f, i) => this._tone(f, 0.12 + i * 0.08, 0.3, 'triangle', 0.2));
        break;
      default:
        break;
    }
  }
}
