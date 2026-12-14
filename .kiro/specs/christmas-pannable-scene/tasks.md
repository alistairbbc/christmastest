# Implementation Plan

- [x] 1. Page skeleton and styles
  - Create `index.html` with viewport, parallax SVG layers, canvas, HUD, and loading overlay
  - Create `css/base.css` (layout, HUD, particles, toast) and `css/scene.css` (art animations)
  - _Requirements: 2.4, 6, 8.3, 8.4_

- [x] 2. Scene art
  - [x] 2.1 Winter area: sky, moon, stars, hills, village, pines, gingerbread house, snowmen, reindeer, sleigh, cottage door
    - _Requirements: 2.1, 2.2, 2.5_
  - [x] 2.2 Indoor area: fireplace, stockings, window, tree, presents, interior door
    - _Requirements: 3.1, 3.2_

- [x] 3. Pan controller (`js/pan.js`)
  - Pointer drag, touch, arrow keys, wheel, edge clamping, momentum, resize handling, parallax, `panTo`, area detection
  - _Requirements: 1, 2.4, 3.3, 3.4_

- [x] 4. Hotspots and effects
  - [x] 4.1 Hover reactions in CSS (11 hotspot types)
    - _Requirements: 4_
  - [x] 4.2 Click actions and effects (`js/hotspots.js`, `js/effects.js`), with drag-click suppression and busy guard
    - _Requirements: 5_

- [x] 5. Snow, HUD, and audio
  - `js/snow.js`, `js/hud.js`, `js/audio.js`
  - _Requirements: 2.3, 6, 7_

- [x] 6. Accessibility pass
  - Reduced motion, keyboard activation, focus-to-pan, labels, live region
  - _Requirements: 9_

- [x] 7. Verify in a browser
  - Serve statically, check console errors, check panning and interactions
  - _Requirements: 8_
