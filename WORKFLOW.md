# AI-Assisted Workflow Drill (FE-03)

## Task & Repo
Repo: `2430163-droid/flyrank-capstone` (vanilla HTML, CSS, ES modules, dark navy/cyan theme, Three.js 3D Studio in `3d/`).
Goal: Build a validated settings form strictly inside `settings/` without touching existing pages or adding dependencies.

## Branches Compared
- **Round 1 (vague prompt):** `drill/round-1-vague` (commit `9ef47e0`)
- **Round 2 (precise prompt):** `drill/round-2-precise`

## Method
Round 1 used a one-sentence prompt in a fresh Grok Build (Grok 4.7) session:
> "Make a settings form with validation in a settings folder for my site."

Round 2 ran in a separate Gemini chat (after Grok hit its free usage limit), with `index.html`, `styles.css`, and `3d/index.html` pasted for context, explicit field rules, strict `settings/` scoping, accessibility requirements, zero-dependency ESM constraints, and a required `node:test` suite.

## Observed Results

| Dimension | Round 1 (Vague) | Round 2 (Precise) |
| --- | --- | --- |
| Scope | 6 files (+823 lines): edited `index.html` (+3), `3d/index.html` (+1), `README.md` (+9) unasked | 6 new files strictly in `settings/`; 0 edits to existing pages |
| Requirements | Invented `timezone`, `default 3D model`, `Portfolio URL`, `note`; made `email` required; key `flyrank-settings` | Exact schema matching `3d/index.html` moods (`studio`, `aurora`, `sunset`); optional `email`; key `flyrank_capstone_settings` |
| Structure | One 309-line `settings/form.js` mixing DOM and validation | Pure `settings/validate.js` (105 lines) + `settings/app.js` (203 lines) + `settings/package.json` |
| Accessibility & Safety | Used `aria-invalid`, `aria-describedby`, `try/catch` around `localStorage`; hit and self-patched focus stealing mid-run | Paired labels, `aria-describedby`, `aria-invalid`, `aria-live="polite"`, `:focus-visible`, `reduced-motion`, `textContent`/`replaceChildren` only |
| Tests | None | `node --test settings/validate.test.js`: 10/10 passing (137.4 ms) |
| Effort / Friction | >3 min agent run (still running at 3m); 16 browser actions and 5 commands; retry hit usage limit | Single generation pass + local PowerShell paste and test run; zero paid usage |

Comparing branches (`git diff --stat drill/round-1-vague drill/round-2-precise`) shows 10 files changed (+660 / -626 lines), reflecting the removal of the unrequested edits and monolithic `form.js` in favor of modular, tested code.

## Key Takeaways & Caveat
Round 1 still produced usable styling, `localStorage` error handling, and ARIA attributes, so a vague prompt is not always broken -- its real failure modes are **scope creep**, **guessed requirements**, and **missing tests**. Specificity, repo context, and an automated verification command prevented all three. One caveat: switching tools from Grok Build to Gemini after hitting a usage limit kept the rounds isolated, though it adds a tool difference alongside the prompt difference.
