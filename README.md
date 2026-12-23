# FlyRank AI Frontend Capstone

Capstone repository for the FlyRank Front-end AI Engineering track.

## What this repo is

This repository is the starting scaffold: project conventions and the MIT license, until the first interface lands. The stack is HTML, CSS, and JavaScript, with Node.js (LTS) for local tooling.

## Decisions

- Markup stays semantic and keyboard-accessible. Motion respects `prefers-reduced-motion` and animates `transform` and `opacity`.
- Commits follow Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`).
- The project is released under the [MIT License](LICENSE).

## Fullscreen Shader Hero

Added `index.html`, `styles.css`, and `shader.js` with a custom GLSL aurora hero powered by WebGL (`u_resolution`, `u_time`, `u_mouse`).

- `devicePixelRatio` is capped at `2` to keep GPU load reasonable on high-DPI displays.
- Animation pauses automatically when the tab is hidden (`visibilitychange`).
- `prefers-reduced-motion: reduce` stops the loop and shows a static frame over a matching CSS gradient.
- High-contrast text and a shader scrim keep the headline readable across viewports.

## Interactive 3D Studio (`/3d/`)

Built an interactive Three.js 3D showcase and mini configurator directly inside the capstone (`/3d/`), linked from the main shader hero page.

- **What it includes:** Procedural Astrolabe Core default scene, geometry switcher (Astrolabe, Torus Knot, Faceted Crystal), material controls (color swatches + picker, metalness, roughness, wireframe toggle), three procedural PMREM lighting moods (Studio, Aurora, Sunset), pulse wave animation trigger, auto-rotate speed control, and drag-and-drop `.glb`/`.gltf` import (auto-centered and auto-scaled to fit).
- **Perf note (FE-10 lens):** Default model payload is `0 KB` (procedural geometry, no external GLB fetched on initial load). The Three.js engine is isolated in `3d/viewer.js` and lazy-loaded via `IntersectionObserver` + dynamic `import()` so initial page load stays tiny. On mobile (`<= 768px`) `devicePixelRatio` is capped at `1.5x` (`2.0x` desktop), shadows use a single `1024x1024` key light, animation pauses when the tab is hidden (`visibilitychange`), and `prefers-reduced-motion` or Data Saver users receive a lightweight static SVG preview with an opt-in load button. Live FPS, triangle count, and draw calls display in the viewport pill.
- **With more time:** Add DRACO/meshopt decoder support for heavy compressed `.glb` assets, migrate the viewer into React Three Fiber within a Vite bundle, add shareable configurator state via URL parameters, and bake subtle HDR environment presets.

## Site Settings (`/settings/`)

Added a preferences form in `settings/` with client-side validation. Values stay in `localStorage` under `flyrank-settings` and are restored on the next visit.

- Required fields: display name, email, timezone, motion preference, and default 3D model. Portfolio URL and the note are optional.
- Invalid submits show a focusable error summary plus a message on each field (`aria-invalid` and `aria-describedby`). The summary links move focus to the matching control.
- Name, email, URL, and length checks run again as the visitor edits a field that already has an error.
- Revert restores the last saved snapshot, or the empty form if nothing has been saved yet.
