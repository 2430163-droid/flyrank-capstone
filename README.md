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
