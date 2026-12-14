/* Hint, area indicator, sound toggle, live region and loading overlay. */

class Hud {
  constructor({ pan, sound }) {
    this.pan = pan;
    this.sound = sound;
    this.hint = document.getElementById('hint');
    this.live = document.getElementById('live');
    this.loading = document.getElementById('loading');
    this.btnOut = document.getElementById('area-outside');
    this.btnIn = document.getElementById('area-inside');
    this.toggle = document.getElementById('sound-toggle');
    this.area = 'outside';

    this.btnOut.addEventListener('click', () => pan.panToArea('outside'));
    this.btnIn.addEventListener('click', () => pan.panToArea('inside'));
    pan.addEventListener('interact', () => this.dismissHint());

    if (!sound.supported) {
      this.toggle.hidden = true;
    } else {
      this.toggle.addEventListener('click', async () => {
        const turnOn = this.toggle.getAttribute('aria-pressed') !== 'true';
        if (turnOn) await sound.enable(); else sound.disable();
        this.toggle.setAttribute('aria-pressed', String(turnOn));
        this.toggle.textContent = turnOn ? 'Sound: on' : 'Sound: off (click for music)';
      });
    }
  }

  setArea(area) {
    if (area === this.area) return;
    this.area = area;
    const inside = area === 'inside';
    this.btnIn.classList.toggle('active', inside);
    this.btnOut.classList.toggle('active', !inside);
    this.btnIn.setAttribute('aria-pressed', String(inside));
    this.btnOut.setAttribute('aria-pressed', String(!inside));
    this.announce(inside ? 'Now in the cozy living room' : 'Now in the winter wonderland');
  }

  dismissHint() { this.hint.classList.add('hidden'); }

  announce(text) { this.live.textContent = text; }

  ready() {
    this.loading.classList.add('done');
    setTimeout(() => { this.loading.hidden = true; }, 700);
  }
}
