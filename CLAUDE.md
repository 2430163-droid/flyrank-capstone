# Repository Guidelines (flyrank-capstone)

## Project Overview
- Static front-end portfolio hosted on GitHub Pages (zero build step, zero npm packages).
- Root (`/`): WebGL aurora shader hero (`index.html`, `styles.css`, `shader.js`).
- `3d/`: Lazy-loaded Three.js 3D Studio (`3d/index.html`, `3d/styles.css`, `3d/app.js`).
- Theme tokens: `#060b16` background, `#f4f7fb` text, `#d7e2ee` secondary text, `#8eeeff` eyebrow, `#7ce8ff` accent, `system-ui` font stack.

## Scope & Change Rules
1. Modify only the files and folders explicitly requested. Do NOT add nav links or edit `index.html`, `3d/index.html`, or `README.md` unless asked.
2. Keep Conventional Commits prefixes (`feat:`, `fix:`, `docs:`, `chore:`).
3. Work on a feature branch when experimenting; keep `main` deployable at all times.

## Technical Constraints
- Vanilla HTML, CSS, and ES modules only. No npm dependencies or new CDN imports unless requested.
- Include explicit `.js` extensions on all relative ES module imports (e.g., `./validate.js`).
- For standalone Node-testable sub-folders, include a `package.json` with `{ "type": "module" }` (ASCII/UTF-8 without BOM).
- Separate pure validation/state logic from DOM code so it can be tested directly in Node.
- Never use `alert()`, `confirm()`, or `innerHTML` with user-supplied data; use `textContent` and `replaceChildren()`.
- Wrap `localStorage` access and `JSON.parse()` in `try/catch` to handle missing, blocked, or corrupt data.
- Treat `0` as a valid numeric input (never check numeric presence with truthiness).

## Accessibility & Motion
- Pair every form control with `<label for="...">`.
- Wire inline errors via `aria-describedby` and `aria-invalid="true"`; use `aria-live="polite"` for status/error summaries.
- Provide visible `:focus-visible` outlines (`outline: 2px solid #7ce8ff; outline-offset: 3px`).
- Do not steal keyboard focus while a user is typing or correcting a field; only move focus to the first invalid control on submit.
- Respect `@media (prefers-reduced-motion: reduce)` by disabling transitions and hover transforms.

## Verification
- Run `node --test <path-to-test-file>` for any pure module added (e.g., `node --test settings/validate.test.js` on `drill/round-2-precise`).
- Confirm `git diff --stat` matches only the intended files before committing.
- Summarize what was verified and note anything not tested in a real browser.
