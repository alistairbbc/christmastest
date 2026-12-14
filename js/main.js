/* Bootstraps the scene. */

(function () {
  document.documentElement.classList.add('js');

  buildScene();

  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const viewport = document.getElementById('viewport');

  const pan = new PanController(viewport, [...viewport.querySelectorAll('.layer')], { reduced: reducedQuery.matches });
  const snow = new Snow(document.getElementById('snow'));
  const fx = new Effects(document.getElementById('fx'));
  const sound = new SoundFx();
  const hud = new Hud({ pan, sound });

  initHotspots({ root: viewport, pan, fx, sound, hud });

  function applyMotionPreference() {
    const reduced = reducedQuery.matches;
    fx.reduced = reduced;
    pan.setReduced(reduced);
    snow.setEnabled(!reduced);
  }
  applyMotionPreference();
  reducedQuery.addEventListener('change', applyMotionPreference);

  // Fade the snow out as the view moves indoors
  pan.addEventListener('change', (e) => {
    const { centerUnits, area } = e.detail;
    const fade = 1 - Math.min(1, Math.max(0, (centerUnits - 2200) / 400));
    snow.setOpacity(fade);
    hud.setArea(area);
  });
  pan.render();

  const done = () => hud.ready();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(done); else done();
})();
