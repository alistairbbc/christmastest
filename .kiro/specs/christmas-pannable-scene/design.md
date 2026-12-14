# Design Document

## Overview

A static, no-build web page: plain HTML, CSS, and vanilla JavaScript (ES modules). The scene is drawn with inline SVG, so art is crisp at any size, needs no image assets, and can be animated with CSS. Panning is done by translating a wide "world" element inside a fixed viewport. Falling snow is drawn on a canvas.

Why this stack:
- Satisfies the static hosting requirement (8.3) with nothing to install.
- SVG elements are real DOM nodes, so hover, click, focus, and ARIA labels (Requirements 4, 5, 9) work natively.
- CSS animations handle most hover and click effects cheaply on the GPU.
- A canvas handles snow particles, which are too many for DOM nodes.

## File Structure

```
index.html
css/
  base.css        layout, viewport, HUD, hint, loading
  scene.css       scene art styles, hover and click animations
js/
  main.js         bootstrap, wiring
  pan.js          pan controller (pointer, touch, keyboard, momentum)
  hotspots.js     hotspot registry, hover/click/keyboard handling
  effects.js      click effects (confetti, sparkles, sleigh flight)
  snow.js         canvas snow
  audio.js        opt-in sound (WebAudio)
  hud.js          hint, area indicator, sound toggle
assets/           (none required; optional audio files)
```

## Architecture

```mermaid
flowchart LR
  Input[Pointer / Touch / Keyboard] --> Pan[pan.js PanController]
  Input --> Hot[hotspots.js]
  Pan -->|position, area| HUD[hud.js]
  Pan -->|transform| World[#world SVG layers]
  Hot -->|CSS classes| World
  Hot --> FX[effects.js]
  Hot --> Audio[audio.js]
  Snow[snow.js canvas] --> World
  Door[Door hotspot] -->|panTo area| Pan
```

## Scene Layout

The world is one wide strip, 3600 x 900 design units, scaled to the viewport height with the SVG `viewBox`.

- Winter_Area: x 0 to 2400
- Indoor_Area: x 2400 to 3600 (warm palette)
- The Door sits near x 2300 on the outside wall of the house, and an interior door sits near x 2450 so the pan feels continuous.

### Layers (back to front)

Each layer is a separate `<g>` or element with a parallax factor.

| Layer | Contents | Parallax factor |
|---|---|---|
| sky | gradient, stars, moon, aurora | 0.2 |
| far hills | distant snowy hills, tiny village | 0.4 |
| mid | pine trees, gingerbread house, reindeer | 0.7 |
| ground | snow ground, snowmen, sleigh, Door | 1.0 |
| indoor | room, fireplace, tree, presents, window | 1.0 |
| snow canvas | falling snow, fixed to viewport | n/a |

Parallax applies only to the Winter_Area layers. The indoor layer is not parallaxed so the room stays solid.

## Components

### PanController (`pan.js`)

State: `x` (current offset), `vx` (velocity), `min`/`max` (bounds), `dragging`, `moved`.

- Uses Pointer Events with `setPointerCapture`, which covers mouse, touch, and pen in one code path (1.2, 1.3).
- Applies `transform: translate3d(-x, 0, 0)` to `#world` and `translate3d(-x * factor, 0, 0)` to each parallax layer, using `requestAnimationFrame`.
- Clamps `x` to `[0, worldWidth - viewportWidth]` (1.5).
- On release, momentum decays with friction (`vx *= 0.92` per frame) until below a threshold (1.7).
- Arrow keys nudge `x` by a step with eased animation (1.4).
- `panTo(area)` eases `x` to the area's anchor over about 1.2s (3.4).
- On `resize`, recomputes bounds and re-clamps (1.8).
- Sets `moved = true` once the pointer travels more than 6px. Hotspots read this flag to suppress clicks after a drag (5.9).
- Sets `cursor: grab` and `grabbing` while dragging (1.6).
- Emits `change` events with `{ x, area }`.

Area is derived from `x`: Indoor_Area when the viewport center passes x 2400.

### Hotspots (`hotspots.js`)

Hotspots are declared in the SVG markup with data attributes:

```html
<g class="hotspot" data-id="snowman-1" data-click="snowman-pop"
   role="button" tabindex="0" aria-label="Snowman. Activate to make him pop his hat.">
```

- Hover: CSS `:hover` and `:focus-visible` rules trigger the change, so keyboard focus matches hover (4.1, 4.2, 9.3). The cursor is `pointer` on hotspots (4.3).
- Click: a delegated `click` listener on `#world` finds the closest `.hotspot`, ignores it if `PanController.moved` is true, then runs the action named in `data-click` (5.1, 5.9).
- Keyboard: Enter and Space on a focused hotspot run the same action (9.2).
- Re-entrancy: each hotspot has a `busy` flag. Clicks during an animation are ignored until it ends (5.8).
- Each action is a function in a registry: `actions['snowman-pop'] = (el) => {...}`.

### Hotspot Catalogue

Hover reactions (at least 8 required, 10 planned):

| Hotspot | Area | Hover |
|---|---|---|
| Snowman (x2) | Winter | tips hat, wiggles |
| Pine trees | Winter | ornaments glow, branches sway |
| Gingerbread house | Winter | windows light up, chimney puffs smoke |
| Reindeer | Winter | head tilts, nose glows red |
| Sleigh | Winter | bells jingle (shake) |
| Moon | Winter | glows brighter |
| Door | Both | light spills out, knob glints |
| Fireplace | Indoor | flames brighter |
| Christmas tree | Indoor | lights twinkle faster |
| Stockings | Indoor | swing |
| Window | Indoor | frost sparkles |

Click actions (at least 6 required, 8 planned):

| Hotspot | Action |
|---|---|
| Sleigh | `sleigh-fly`: sleigh flies across the sky with a sparkle trail |
| Snowman | `snowman-pop`: hat pops off and lands back, nose jumps |
| Reindeer | `reindeer-nose`: nose flashes and he hops |
| Gingerbread house | `house-lights`: roof lights cascade on |
| Door | `door-toggle`: door opens, pan to the other area |
| Present | `present-open`: lid pops, confetti and a surprise item or message |
| Indoor tree | `tree-sparkle`: burst of sparkles, lights chase |
| Window | `window-peek`: shows snow outside and the sleigh passing |
| Fireplace | `fire-crackle`: sparks fly up the chimney |

### Effects (`effects.js`)

- Confetti and sparkles are short-lived SVG elements created at the click point, removed on `animationend`. Particle counts are capped (about 30) for performance.
- Sleigh flight uses an SVG `<animateMotion>` or a CSS offset-path animation, then resets.
- All effects respect reduced motion (see Accessibility).

### Snow (`snow.js`)

- A fixed full-viewport `<canvas>` behind the HUD and in front of the world.
- 150 flakes with random size, speed, and drift. A flake count scales with viewport area, up to a cap.
- Runs in `requestAnimationFrame`, paused when the tab is hidden (`visibilitychange`).
- Drawn on the Winter_Area only: opacity fades out as the view moves into the Indoor_Area.

### HUD (`hud.js`)

- Hint: "Drag to explore. Click things!" shown on load. It fades after the first pan or click (6.1, 6.2).
- Area indicator: two small pills, "Outside" and "Inside", with the active one highlighted. Clicking one calls `panTo` (6.3).
- Sound toggle: a button with `aria-pressed`, off by default (7.1).
- Loading overlay: shown until the SVG is in the DOM and fonts are ready, then removed (8.4).

### Audio (`audio.js`)

- WebAudio synthesized sounds (bells, pop, whoosh, crackle), so no audio files are needed.
- The `AudioContext` is created only when the visitor turns sound on, which also satisfies browser autoplay rules (7.1).
- `play(name)` does nothing when disabled. Turning sound off calls `ctx.suspend()` and stops active nodes (7.3).

## Accessibility

- Reduced motion: `@media (prefers-reduced-motion: reduce)` disables snow (the canvas is not started), parallax (all factors become 1), momentum, and long keyframe animations. Hover and click then toggle a simple state change, such as a color or a visible label (9.1). A JS `matchMedia` check keeps this in sync at runtime.
- Keyboard: all hotspots have `tabindex="0"`, `role="button"`, and an `aria-label`. Tab order follows left to right. Focusing an off-screen hotspot scrolls it into view by calling `panTo(x)` on `focus` (9.2, 9.4).
- Focus ring: a visible outline on `:focus-visible` (9.3).
- Flashing: twinkle and spark animations stay below 3 flashes per second, with soft opacity easing rather than hard on/off (9.5).
- Decorative SVG groups use `aria-hidden="true"`.
- Hint and area changes are announced through a polite `aria-live` region.

## Performance

- Only `transform` and `opacity` are animated, to stay on the compositor.
- `will-change: transform` is set on the world and parallax layers.
- Effect elements are capped and cleaned up after use.
- Snow is paused when the tab is hidden or when the Indoor_Area is fully in view.
- Pointer move handling is throttled to animation frames.

## Error Handling

- If the canvas context cannot be created, snow is skipped and the page continues.
- If WebAudio is unavailable, the sound toggle is hidden.
- If JS fails to load, the static SVG scene still renders (without panning, the page falls back to horizontal native scrolling via `overflow-x: auto` on the viewport).
- Unknown `data-click` values are logged and ignored.

## Testing Strategy

- Manual: pan with mouse, touch (device emulation), and keyboard. Check edges, drag-then-release does not click, and every hover and click action.
- Manual: toggle `prefers-reduced-motion` in devtools and confirm snow, parallax, and momentum stop.
- Manual: check Chrome, Firefox, Safari, and Edge.
- Optional unit tests for pure logic in `pan.js` (clamping, momentum decay, area derivation) using Vitest, if the user wants a test setup.

## Requirements Traceability

| Requirement | Covered by |
|---|---|
| 1 Pannable Scene | PanController |
| 2 Winter Area | Scene layers, Snow, parallax |
| 3 Indoor Area | Indoor layer, Door, `panTo` |
| 4 Hover | Hotspot catalogue, CSS `:hover` |
| 5 Click | Hotspots, Effects, action registry |
| 6 Discoverability | HUD hint and area indicator |
| 7 Audio | Audio module, sound toggle |
| 8 Performance | Static stack, compositor-only animation, loading overlay |
| 9 Accessibility | Reduced motion, keyboard, ARIA, focus styles |
