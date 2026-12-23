# Next Case Study Plan (Maintain & Grow)

Repository: `https://github.com/2430163-droid/flyrank-capstone`

## 1. Where the Next Case Study Goes
Every new case study lives inside its own subfolder in `flyrank-capstone` (for example, `settings/` or `case-studies/<slug>/`), alongside the existing shader hero (`/`) and 3D Studio (`/3d/`). Once merged to `main`, it gets:
- One new link button/card on `index.html` pointing to `./<slug>/`
- One short entry in `README.md` using the three-beat shape below

## 2. Steps to Add a New Case Study (Three-Beat Shape)
1. **Load build context:** Open a saved AI workspace/project chat with `CLAUDE.md` attached so the voice, vanilla ESM stack, dark navy/cyan theme tokens (`#060b16`, `#f4f7fb`, `#7ce8ff`), and accessibility rules are already known.
2. **Branch safely:** Create a new branch (`git checkout -b case/<short-name>`) and keep changes strictly scoped to the new folder until ready.
3. **Write the case study using the Week 2 three-beat shape:**
   - **Problem:** What needed solving and the exact constraints (1-2 sentences).
   - **What I did:** Technical choices, trade-offs, key files/commits, and how AI tools were used.
   - **What came of it:** Verifiable outcome (test results, performance/accessibility notes, live link, and one honest limitation).
4. **Verify and ship:** Run any unit tests (`node --test ...`), check keyboard focus and reduced motion in the browser, review `git diff --stat`, commit with Conventional Commits (`feat:` / `docs:`), merge to `main`, push, and add the link on `index.html` and `README.md`.

## 3. Named Next Real Piece of Work
**Display & Motion Settings Form (`settings/`) integrated with 3D Studio (`/3d/`)**

- **Why this is real:** The standalone form already exists and passes 10/10 Node unit tests on branch `drill/round-2-precise` (saving validated preferences under `localStorage` key `flyrank_capstone_settings` with `lightingMood`, `maxDpr`, `autoRotateSpeed`, and `reducedMotion`).
- **Next concrete ship:** Merge `drill/round-2-precise` into `main`, wire those saved settings into `3d/app.js`, add a `./settings/` navigation link in `index.html` and `3d/index.html`, and publish the three-beat write-up in `README.md`.

## 4. Concrete Reminder Set
- **Date & Time:** Monday, January 25, 2027, 10:00 AM - 10:30 AM IST (15-minute alert)
- **Calendar File:** `next-case-reminder.ics` (in this repo root; imported into personal calendar with screenshot attached to the FlyRank submission)
- **Task:** Merge `settings/` to `main`, connect saved preferences to `3d/app.js`, and publish the three-beat case study entry.

## 5. Preserved Build Context (Claude Project / Saved AI Context)
- **Core context file:** `CLAUDE.md` (committed on `main`, commit `963340b`) preserves the repo layout, exact color tokens, vanilla ES module rules, accessibility standards, safety rules, and verification commands.
- **How it stays cheap to update:** Keep a persistent project/chat loaded with `CLAUDE.md` (in a Claude Project, or an equivalent saved free workspace chat such as Gemini when keeping tool cost at $0) so adding Case Study #2 is a short conversation instead of a rebuild.
