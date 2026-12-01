# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

Vite `react-ts` scaffold (React 19, Vite 8, TypeScript 6 — `strict` is on by default, ESLint 10), template demo removed, stack dependencies installed and Tailwind tokens configured. Home, tree (`/gia-pha`, incl. fan view), members directory and member family pages are built; Events is still a placeholder. Remote `origin` = github.com/khoand10/gia-pha-ho-nguyen; Vite `base` is `/gia-pha-ho-nguyen/`; `.github/workflows/deploy.yml` builds on push to `main` and deploys to GitHub Pages (CSV URLs come from repo Actions variables `VITE_MEMBERS_CSV_URL` / `VITE_MARRIAGES_CSV_URL`). Specs live in `docs/` (all in Vietnamese).

Local data config: copy `.env.example` to `.env.local` and fill the two Published CSV URLs (typed in `src/env.d.ts`).

```bash
npm run dev       # Vite dev server
npm run build     # tsc -b (typecheck) + vite build → dist/
npm run lint      # eslint .
npm run preview   # serve dist/
npm test          # vitest run (all unit tests)
npx vitest run src/utils/validate.test.ts   # one file; add -t "<name>" for one test
```

Unit tests (Vitest) cover pure logic in `src/utils/`; fixtures are synthetic (fake names) in `src/test-fixtures/family.ts` — never put real clan data in tests. `docs/sample-data/` holds a CSV export of the real Sheet for reference only.

Planned CI (per `docs/ARCHITECTURE.md` §8): GitHub Actions runs install → lint/typecheck/build (+ tests if present) → deploy to GitHub Pages.

## What this is

A public, read-only, static genealogy website for one family clan (họ Nguyễn). Visitors browse an interactive family tree, search members, and follow clan events. No backend, no database, no accounts, no admin UI, no writes from the site.

## Working rules

- Communicate with the user in **Vietnamese**.
- The three docs below are the **official requirements**. When a request conflicts with them, point out the conflict and ask; don't silently diverge.
  - Changing behavior/features → check `docs/FEATURES.md` first (priority, acceptance criteria, out-of-scope list).
  - Changing data structure, columns, parsing, or validation → check `docs/DATA_SCHEMA.md` first.
  - Changing stack, data flow, or deploy → check `docs/ARCHITECTURE.md` first.
  - If a change is agreed, update the doc (FEATURES.md before ARCHITECTURE.md, per the closing note of FEATURES.md) rather than letting code drift from it.
- Stick to the stack in ARCHITECTURE.md. Do not add a backend, database, BaaS, state library, or any dependency that isn't clearly needed; propose it first.
- Prefer simple, readable, low-abstraction code; don't create files/folders before they're used.

## Subagents (`.claude/agents/`)

The main agent coordinates: it talks to the user, splits work, integrates results and makes the final edits to official docs. Delegate only when it clearly helps; do simple or small tasks (a few tool calls, a one-file fix) directly, and don't run several agents for one simple task. Subagents can't see this conversation — give each a self-contained brief (goal, relevant docs/files, constraints, expected output).

- `ba-researcher` (read-only) — brainstorming, investigating current code/business rules, analyzing new or changed requirements, comparing solutions, feasibility and impact analysis (UI / data schema / architecture).
- `ui-developer` — implementing UI (pages, components, styling, responsive, accessibility, React Flow presentation) per `DESIGN_SYSTEM.md`. Not for data parsing/validation/schema changes.
- `code-reviewer` (review only, never edits) — reviewing changed code against the docs, running lint/build/tests. Use after non-trivial changes, not for every small edit.

Any change to requirements (FEATURES / ARCHITECTURE / DATA_SCHEMA / DESIGN_SYSTEM) must be confirmed by the user before the docs are updated — subagent proposals are not approval.

## Source-of-truth documents

- `docs/FEATURES.md` — **what** to build: feature IDs F01–F19 with P0/P1/P2 priority, acceptance criteria, mandatory business rules (§6), out-of-scope list (§7).
- `docs/ARCHITECTURE.md` — **how**: stack, data flow, fetch/cache rules, graph/layout approach, deploy. Does not expand scope beyond FEATURES.md.
- `docs/DATA_SCHEMA.md` (v2.0) — **authoritative column names and types**: Vietnamese snake_case columns (`ho_ten`, `doi`, `cha_id`, `me_id`, `chi`, …; Marriages `chong_id`, `vo_id`) and **integer** IDs. ARCHITECTURE.md §5 only summarizes it.
- `docs/DESIGN_SYSTEM.md` — derived design decision (not a requirements doc): "Sơn Mài" palette, Lora + Be Vietnam Pro, tree node/edge spec, Tailwind v4 `@theme` tokens, Tailwind CSS Plus component mapping.

## Architecture (big picture)

Two independent update paths — keep them separate:

1. **Data:** editors change Google Sheets → Google republishes tabs `Members` and `Marriages` as public CSV → the browser fetches them at load / refresh / "Làm mới dữ liệu" button. No commit or redeploy needed for data changes.
2. **Code:** push to GitHub → Actions builds Vite → deploys to GitHub Pages.

Runtime pipeline: `fetch(VITE_MEMBERS_CSV_URL / VITE_MARRIAGES_CSV_URL, { cache: 'no-store' })` → Papa Parse → normalize + validate → React state → family graph → React Flow nodes/edges positioned by the tidy-tree layout → pages.

Stack (decided, don't swap without agreement): React + Vite + TypeScript, Tailwind CSS + Tailwind CSS Plus, `@xyflow/react` with a hand-written tidy-tree layout (`src/utils/treeLayout.ts`; Dagre was dropped because it can't keep sibling order), `react-router-dom` with **`HashRouter`** (GitHub Pages has no rewrites; Vite `base` must be `/<repo>/`), Papa Parse, `lucide-react`. Explicitly excluded for MVP: Next.js, any backend/DB/BaaS, Redux/Zustand, OAuth. `@headlessui/react` is the primitive layer for Tailwind Plus React components; swap their Heroicons for lucide equivalents.

Routes: `#/` home, `#/gia-pha` tree, `#/thanh-vien` members, `#/su-kien` events (replaced the old History page; event data source not decided yet — see FEATURES.md F12). Code layout: `src/types/family.ts` (model), `src/services/sheets.ts` (fetch), `src/utils/validate.ts` (parse + validation), `src/utils/genealogy.ts` (relations), `src/utils/treeLayout.ts` (positions), `src/utils/search.ts` (diacritic-insensitive search), `src/data/` (`FamilyDataProvider` + `useFamilyData`: loads once app-wide, keeps the last valid data on refresh errors), `src/components/{layout,family-tree,members}`, `src/pages/`, `src/theme/` (F24 dark mode: `data-theme` on `<html>`, set early by an inline script in `index.html`; dark tokens override semantic vars in `index.css`).

## Rules that are easy to violate

- **Never infer missing data.** Empty cell = unknown. Don't guess parents, spouses, gender, birth order, branch, or alive/dead (empty `nam_mat` ≠ alive; never show "Còn sống"). Parent–child comes only from `cha_id`/`me_id`, never from Marriages.
- **No hardcoded limits:** reference data has ~8 generations and 3 branches (`Chi 1..3`), but generations, branch count, and branch names must be data-driven. Members without a `chi` must still render.
- **Atomic data swap:** apply new data only when both CSVs loaded and passed structural validation; never show a half-old/half-new graph; never fall back to mock data in production on error.
- **Validation** (DATA_SCHEMA §5): unique positive integer IDs, existing references, no self-reference, father ≠ mother, ancestor-cycle detection, duplicate marriages (order-insensitive); soft warnings for generation mismatch, `nam_mat < nam_sinh`, unknown `chi`. Error messages must name tab/row/column so editors can fix the Sheet.
- **Search** is case- and diacritic-insensitive (including `đ`→`d`) but always displays the original accented `ho_ten`.
- Render CSV text (`tieu_su`, etc.) as plain text — never as HTML.
- Multiple marriages per person are allowed. Spouses are separate nodes (no forced shared box); no gender-based colors.
- Do not reproduce the paper genealogy layout or add a "view original scan" feature.
- **Responsive is mandatory (F18, P0)** for every page and component, on both desktop and mobile: build mobile-first with the breakpoints in DESIGN_SYSTEM §4.2; must work at 375, 768, 1024 and 1440px wide (and phone landscape); no horizontal page scroll outside the tree canvas; touch targets ≥ 44px; body text ≥ 16px on mobile; never disable zoom. A UI change isn't done until it has been checked at 375px and 1440px.
- Mobile: prefer a branch/list view over a huge canvas.

## Design work

For any UI/design work (new page/component, styling, layout, accessibility, UI review), invoke the installed UI skills in `.claude/skills/`: `ui-ux-pro-max` for design decisions and UX checks, `ui-styling` for Tailwind/component implementation, `web-design-guidelines` for reviewing UI code. `docs/DESIGN_SYSTEM.md` is already decided — follow its tokens (semantic classes like `bg-surface`, `text-fg-muted`, `bg-primary`; no raw hex in components) rather than regenerating a palette; skill output that conflicts with it (e.g. fonts without full Vietnamese diacritic support) loses.

Styling gotchas:
- Tokens live in `src/index.css` (`@theme`) and must stay in sync with `docs/DESIGN_SYSTEM.md` §13 — change both together.
- `@import "tailwindcss" source("../src")` restricts class scanning to `src/` (otherwise Tailwind picks up classes from `docs/` and `.claude/skills/`). Classes written outside `src/` (e.g. in `index.html`) will not be generated.
- Fonts (Be Vietnam Pro, Lora) load from Google Fonts in `index.html`.

Verifying UI changes: run `npm run dev`, then use the Playwright plugin (enabled in `.claude/settings.local.json`) to open the page and screenshot at 375px and 1440px; check Vietnamese diacritics render in the intended font and there is no horizontal scroll. Save screenshots under `.playwright-mcp/` (gitignored; the plugin can't write outside the repo) and stop the dev server afterwards.

Skill provenance (`skills-lock.json` only tracks the last one): `ui-ux-pro-max`, `ui-styling`, `design`, `design-system`, `brand`, `banner-design`, `slides` were installed with `uipro init --ai claude` (`ui-ux-pro-max-cli` 2.15.0, global npm); `web-design-guidelines` with `npx skills add vercel-labs/agent-skills --skill web-design-guidelines`.
