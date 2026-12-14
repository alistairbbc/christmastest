/* Click actions for hotspots. Hover reactions live in css/scene.css. */

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const SURPRISES = [
  'A tiny toy train!', 'A snow globe!', 'Fuzzy reindeer socks!',
  'A tin of cookies!', 'A shiny red bike!', 'A coupon for extra hot cocoa!',
];

function centerOf(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

async function withClass(el, cls, ms) {
  el.classList.add(cls);
  await wait(ms);
  el.classList.remove(cls);
}

function initHotspots({ root, pan, fx, sound, hud }) {
  const actions = {
    'sleigh-fly': {
      say: 'Ho ho ho! Merry Christmas!', sound: 'bells',
      async run(el) {
        el.classList.add('fly');
        const timer = setInterval(() => fx.sparkles(centerOf(el), 3, { spread: 30 }), 140);
        await wait(3200);
        clearInterval(timer);
        el.classList.remove('fly');
        await withClass(el, 'return', 600);
      },
    },
    'snowman-pop': {
      say: 'Ta-da!', sound: 'pop',
      async run(el) { fx.sparkles(centerOf(el), 6, { spread: 70 }); await withClass(el, 'pop', 900); },
    },
    'reindeer-nose': {
      say: 'Nose so bright!', sound: 'pop',
      async run(el) { await withClass(el, 'hop', 900); },
    },
    'house-lights': {
      say: 'Look at those lights!', sound: 'twinkle',
      async run(el) { await withClass(el, 'party', 3500); },
    },
    'door-toggle': {
      say: () => (pan.area === 'outside' ? 'Come on in!' : 'Brr, back outside!'),
      sound: 'door', essential: true,
      async run(el) {
        el.classList.add('open');
        await wait(pan.reduced ? 0 : 500);
        pan.useDoor();
        await wait(pan.reduced ? 0 : 1300);
        el.classList.remove('open');
      },
    },
    'present-open': {
      say: () => SURPRISES[Math.floor(Math.random() * SURPRISES.length)], sound: 'present',
      async run(el) {
        el.classList.add('open');
        fx.confetti(centerOf(el), 32);
        await wait(2600);
        el.classList.remove('open');
      },
    },
    'tree-sparkle': {
      say: 'Sparkle!', sound: 'twinkle',
      async run(el) {
        el.classList.add('burst');
        const c = centerOf(el);
        for (let i = 0; i < 4; i++) {
          fx.sparkles({ x: c.x, y: c.y - 60 + i * 20 }, 8, { spread: 170 });
          await wait(300);
        }
        await wait(500);
        el.classList.remove('burst');
      },
    },
    'window-peek': {
      say: 'Is that Santa?!', sound: 'whoosh',
      async run(el) { await withClass(el, 'peek', 4000); },
    },
    'fire-crackle': {
      say: 'Crackle, crackle!', sound: 'crackle',
      async run(el) {
        const r = el.getBoundingClientRect();
        el.classList.add('crackle');
        fx.embers({ x: r.left + r.width / 2, y: r.top + r.height * 0.55 }, 16);
        await wait(1600);
        el.classList.remove('crackle');
      },
    },
  };

  async function activate(el) {
    const name = el.dataset.click;
    if (!name) return;
    const action = actions[name];
    if (!action) { console.warn(`Unknown hotspot action: ${name}`); return; }
    if (el.dataset.busy) return; // ignore clicks while its animation is playing
    el.dataset.busy = '1';
    hud.dismissHint();
    try {
      const text = typeof action.say === 'function' ? action.say() : action.say;
      fx.say(text, centerOf(el));
      hud.announce(text);
      sound.play(action.sound);
      if (!fx.reduced || action.essential) await action.run(el);
    } finally {
      delete el.dataset.busy;
    }
  }

  root.addEventListener('click', (e) => {
    const el = e.target.closest('.hotspot');
    if (!el || pan.moved) return; // a drag must not count as a click
    activate(el);
  });

  const HOVER_SOUND = {
    sleigh: 'jingle', reindeer: 'jingle', fire: 'crackle', tree: 'twinkle', house: 'twinkle', window: 'twinkle',
  };
  root.addEventListener('mouseover', (e) => {
    const el = e.target.closest ? e.target.closest('.hotspot') : null;
    if (!el || el.contains(e.relatedTarget)) return;
    const kind = Object.keys(HOVER_SOUND).find((c) => el.classList.contains(c));
    sound.hover(kind ? HOVER_SOUND[kind] : 'chime');
  });

  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = e.target.closest ? e.target.closest('.hotspot') : null;
    if (!el || e.target !== el) return;
    e.preventDefault();
    activate(el);
  });

  root.addEventListener('focusin', (e) => {
    const el = e.target.closest ? e.target.closest('.hotspot') : null;
    if (el) pan.revealRect(el.getBoundingClientRect());
  });
}
