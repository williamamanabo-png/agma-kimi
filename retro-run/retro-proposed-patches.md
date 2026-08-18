# Retro — Proposed Skill Patches (agma replica run, 2026-08-06)

> **REVIEW GATE — do NOT apply without William's approval.** Each patch below cites the
> ledger id(s) it closes and the intended before→after behavior. Proposed by `webcraft-retro`
> after the agma-2026-08 fidelity run. Run dir: `/data/repos/agma-kimi/retro-run/`.

## Baseline fidelity this run (selfcheck, replica vs real, same viewport)
| Surface | structure | palette | overlap | note |
|---|---|---|---|---|
| menu (panels) | 62% | 63% | 37% | overlap dragged by live-game bg noise |
| shop-general | 40% | 69% | 10% | overlap low: real items vs replica (both populated) — content-noise |
| shop-skins | 50% | 57% | 14% | real grid EMPTY (logged out) vs replica full — metric artifact |
| shop-wearables | 44% | 61% | 10% | same empty-real artifact |
| shop-abilities | 46% | 67% | 9% | same |
| shop-coins | 85% | 82% | 40% | near bar (static popup) |

**Caveat:** `overlap%` is misleading where the real capture was an empty logged-out grid and the
replica is populated — a content mismatch by design, not a fidelity gap. Structure + palette are
the honest signals here; both sit in the 40–85% band and the surfaces are visually close.

---

## PATCH 1 — R9: prefer the original's exact asset (closes UC-025, new rule R9)

**Target:** `skills/webcraft-recon/SKILL.md` (add a step) + `skills/webcraft-fidelity-loop/SKILL.md` (step 4 note).

**Before:** an agent re-creates a visual procedurally (canvas/CSS shapes) without checking whether
the original ships the exact asset. The agma virus was drawn with canvas buzz-saw curves for
multiple rounds while `/img/store/virus3.png` (the exact art) sat in the downloaded assets.

**Proposed edit — `webcraft-recon/SKILL.md`, add a step after asset download:**
> **Asset-vs-procedural check.** For every visual element the target renders (entities, icons,
> badges), grep the downloaded asset manifest AND the de-obfuscated render code for an exact
> image/SVG/font reference. Record in the state: `render: asset(<path>) | procedural`. An element
> with a shipped asset is NEVER re-created procedurally in the build phase — the build uses the asset.

**Proposed edit — `webcraft-fidelity-loop/SKILL.md`, step 4:**
> Before fixing a visual by drawing it, confirm from recon state whether the original ships the
> exact asset; if so, the fix is to USE that asset, not to redraw.

## PATCH 2 — R1 enforcement gate (closes UC-002, UC-016, UC-020; FP-05)

**Target:** `skills/webcraft-css-extract/scripts/extract-css.mjs` (fix a crash) + a new
`scripts/style-diff.mjs` gate in `webcraft-fidelity-loop`.

**Before:** exact CSS values are extracted but nothing *gates* on them — a static element can be
"about right" and pass.

**Proposed edit A — fix a crash in `extract-css.mjs` (line ~126):** `tok[cat]` is deleted when
empty then re-accessed by a later property in the same block → `Object.keys(undefined)`. Guard:
`if (tok[cat] && !Object.keys(tok[cat]).length) delete tok[cat];` and re-init on write
`tok[cat] = tok[cat] ?? {}` before assignment. (This run had to bypass with a hand-written
extractor because the skill crashed on the real agma stylesheets.)

**Proposed edit B — new `style-diff.mjs`:** given a selector + the replica's computed style (CDP
`getComputedStyle`) + `design-tokens.json`, report per-property match/mismatch for elements tagged
`static`. `fidelity-loop` fails a static surface if any static property differs beyond AA tolerance.

## PATCH 3 — R8 per-category capture gate (closes UC-017, UC-018, UC-021–UC-024; FP-04)

**Target:** `skills/webcraft-recon/SKILL.md` (state-coverage step) + `fidelity-loop` (4-way content).

**Proposed edit:** for any repeated/list UI (shop tabs, galleries, menus), recon MUST capture each
category's design separately and `fidelity-loop` MUST content-assert ≥1 item per category. A
surface scored on one category is UNVALIDATED for the rest. (This run captured each shop tab but
the per-category content gate wasn't enforced, so category-specific containers were missed initially.)

## PATCH 4 — "check-real-before-fix" (closes UC-026)

**Target:** `webcraft-fidelity-loop/SKILL.md` step 3/4.

**Proposed edit:** before any fix, confirm the trait is actually a deviation — measure the real
reference first. Do NOT "fix" toward an assumed value. (This run nearly shrank the real 352px
menu panels to 300px to fix a HUD overlap that is faithful to the original.) A fix with no
measured real-vs-replica delta is rejected.

---

## For William's review
- Approve any subset; each is independent.
- PATCH 1 (R9) + PATCH 2A (crash fix) are the highest value / lowest risk.
- After approval, apply with `webcraft-retro --apply` (or tell me which patch numbers), which also
  flips the ledger rows open→hardened and bumps the named skills.
