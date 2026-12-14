/* Fills in repeated scene pieces (stars, pines, presents, lights). */

const PINE_SVG = `
<g class="hotspot pine" tabindex="0" role="img" aria-label="Decorated pine tree">
  <g class="tree-body">
    <rect x="-12" y="-22" width="24" height="32" fill="#5b3a29"/>
    <polygon points="0,-300 -70,-150 70,-150" fill="#1f6b3a"/>
    <polygon points="0,-240 -92,-90 92,-90" fill="#23803f"/>
    <polygon points="0,-170 -118,-10 118,-10" fill="#2a944a"/>
    <path d="M-40 -170 Q0 -190 40 -170 L30 -160 Q0 -176 -30 -160Z M-60 -110 Q0 -134 60 -110 L48 -98 Q0 -120 -48 -98Z M-90 -34 Q0 -62 90 -34 L74 -20 Q0 -46 -74 -20Z" fill="#fff"/>
    <polygon points="0,-318 6,-302 24,-300 10,-290 15,-272 0,-282 -15,-272 -10,-290 -24,-300 -6,-302" fill="#ffd54a"/>
    <circle class="orn" cx="-30" cy="-120" r="7" fill="#e53935"/>
    <circle class="orn" cx="40" cy="-60" r="7" fill="#ffd54a"/>
    <circle class="orn" cx="-62" cy="-30" r="7" fill="#42a5f5"/>
    <circle class="orn" cx="10" cy="-190" r="6" fill="#ff8a65"/>
    <circle class="orn" cx="-10" cy="-70" r="6" fill="#fff"/>
    <circle class="orn" cx="70" cy="-26" r="7" fill="#e53935"/>
    <circle class="orn" cx="-20" cy="-220" r="5" fill="#ffd54a"/>
  </g>
</g>`;

function presentSvg(x, w, h, color, ribbon) {
  const hw = w / 2;
  return `
<g transform="translate(${x},800)">
  <g class="hotspot present" data-click="present-open" tabindex="0" role="button"
     aria-label="Wrapped present. Activate to open it.">
    <rect class="inside" x="${-hw + 6}" y="${-h - 4}" width="${w - 12}" height="14" fill="#ffe27a"/>
    <rect x="${-hw}" y="${-h}" width="${w}" height="${h}" rx="3" fill="${color}"/>
    <rect x="-6" y="${-h}" width="12" height="${h}" fill="${ribbon}"/>
    <g class="lid">
      <rect x="${-hw - 5}" y="${-h - 16}" width="${w + 10}" height="18" rx="3" fill="${color}"/>
      <rect x="-6" y="${-h - 16}" width="12" height="18" fill="${ribbon}"/>
      <path d="M0 ${-h - 16} q-24 -26 -26 -8 q4 14 26 8 q22 6 26 -8 q-2 -18 -26 8Z" fill="${ribbon}"/>
    </g>
  </g>
</g>`;
}

function buildScene() {
  // Stars (deterministic so the sky looks the same every visit)
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let stars = '';
  for (let i = 0; i < 110; i++) {
    stars += `<circle class="star" cx="${(rnd() * 3600).toFixed(0)}" cy="${(rnd() * 480).toFixed(0)}" ` +
      `r="${(0.8 + rnd() * 1.8).toFixed(1)}" style="animation-delay:-${(rnd() * 6).toFixed(1)}s"/>`;
  }
  document.getElementById('stars').innerHTML = stars;

  document.querySelectorAll('[data-tpl="pine"]').forEach((g) => { g.innerHTML = PINE_SVG; });

  document.querySelectorAll('[data-tpl="present"]').forEach((g) => {
    const d = g.dataset;
    g.innerHTML = presentSvg(+d.x, +d.w, +d.h, d.color, d.ribbon);
  });

  // Tree lights
  const pts = [[-12, 470], [28, 560], [-40, 600], [60, 650], [-75, 690], [0, 700], [95, 740],
    [-110, 760], [40, 780], [-150, 790], [140, 790], [-20, 640], [15, 500], [-50, 540], [75, 590], [-120, 730]];
  const colors = ['#ff5252', '#ffd54a', '#42a5f5', '#fff', '#ff8a65', '#69f0ae'];
  document.getElementById('treeLights').innerHTML = pts.map((p, i) =>
    `<circle class="light" style="--d:-${(i * 0.37).toFixed(2)}s" cx="${p[0]}" cy="${p[1]}" r="6" fill="${colors[i % colors.length]}"/>`
  ).join('');

  // Cottage eave lights
  let eave = '';
  for (let i = 0, x = 2118; x <= 2400; x += 30, i++) {
    eave += `<circle class="light" style="--d:-${(i * 0.4).toFixed(1)}s" cx="${x}" cy="${446 + (x % 60 ? 4 : 0)}" r="5" fill="${colors[i % colors.length]}"/>`;
  }
  document.getElementById('eaveLights').innerHTML = eave;

  // Window snow: three rows with a 90 unit period for a seamless loop
  const base = [[-52, 300], [-18, 330], [14, 310], [46, 345], [-36, 365], [28, 372]];
  let snow = '';
  for (let row = -1; row < 3; row++) {
    base.forEach(([x, y]) => { snow += `<circle cx="${x}" cy="${y + row * 90}" r="3" fill="#fff"/>`; });
  }
  document.getElementById('wsnow').innerHTML = snow;
}
