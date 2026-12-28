# Record header and spotlight ink Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On a solid spotlight with fill, ghost buttons rest in the band's ink and hover as a light chip in their own tone, muted terms read as ink; then a layout-only `record-header` block (issue #128).

**Architecture:** `spotlight.css` publishes two inherited, neutral variables (`--ghost-ink`, `--ghost-ink-on`) on solid spotlights and zeroes `--ghost-ink-on` on soft/ghost spotlights and on any surface that paints its own background. `Button` ghost and `DescriptionTerm` mix the ink in by `--ghost-ink-on`; with it at 0 (no fill, no spotlight) they resolve to today's colors. The block is five layout parts in a container-query grid.

**Tech Stack:** React 19, react-aria-components, Tailwind v4 (CSS-first), CVA, Storybook 10 play functions (`storybook/test`), Vitest unit gates.

**Spec:** `docs/superpowers/specs/2026-12-28-record-header-design.md`

## Global Constraints

- Branch `feat/record-header` (from `main` 74e4d93). One commit for the whole batch at the end (`AGENTS.md`, "Fluxo de trabalho"); no per-task commits.
- No change at all when `--spotlight-on` is 0, and none on `spotlight="soft"` / `"ghost"` — except the close-button right reserve (spec: `pr-8` when fill is off).
- Rule 14: no component reads another's `data-slot`; `Button` doesn't know Dialog/Card/the block; the block doesn't target `[data-slot=button]`.
- Do not redefine `--tone-base` in the spotlight (it would tint soft badges on the band).
- Classes stay literal for Tailwind; no new variants or tones (rules 11, 15).
- No hand edits to `packages/ds/registry.json` / `apps/web/public/r`: regenerate with `pnpm --filter @fma-ds/ds build`.
- `Button` already has `surface="solid"` (button on its *own* tone's surface, static). It is not the mechanism here: it can't follow `--spotlight-on` nor show a different tone's chip. Leave it untouched.

## Review Focus

1. Ghost icon inside a field/card nested in a solid band (e.g. `InputGroup` clear button) must stay in `--tone-text`, not the ink → Task 1, `ShouldResetInkOnNestedSurfaces`.
2. Theme without fill: ghost and close button colors identical to `main` → Task 1, `ShouldKeepGhostWithoutFill`.
3. Soft spotlight inside/beside solid: ink off → Task 1, covered by the soft case in `ShouldResetInkOnNestedSurfaces`.
4. Dark mode: hover chip vs `--tone-text` contrast ≥ 3:1 for neutral and destructive → Task 1 contrast assertion runs in both modes (`.dark` wrapper).
5. Narrow dialog (`sm:max-w-sm`) on a wide viewport: block stays single-column below the container size → Task 3, `ShouldStackInNarrowContainer`.

---

### Task 1: Spotlight ink for ghost buttons, surface reset, close button

**Files:**
- Modify: `packages/ds/src/styles/spotlight/spotlight.css` (header comment; `[data-spotlight]`, `[data-spotlight="soft"]`, `[data-spotlight="ghost"]` blocks; new surface rule)
- Modify: `packages/ds/src/core/button/button.tsx` (ghost recipe, line ~29 of `buttonVariantsConfig`)
- Modify: `packages/ds/src/core/dialog/dialog.tsx:131-175` (`DialogHeader`: drop the close button's `text-[color:color-mix(...)]`; right reserve when fill is off)
- Modify: `packages/ds/tests/tone-variants.test.ts` (ghost recipe expectation)
- Test: `packages/ds/src/core/dialog/dialog.stories.tsx`, `packages/ds/src/core/button/button.stories.tsx`

**Interfaces:**
- Produces (CSS contract, inherited custom properties):
  - `--ghost-ink`: the band's ink, `var(--spotlight-tone-foreground)`, set on `[data-spotlight]`.
  - `--ghost-ink-on`: `var(--spotlight-on, 0)` on `[data-spotlight]`; `0` on `[data-spotlight="soft"]`, `[data-spotlight="ghost"]` and on `:where(.bg-card, .bg-popover, .bg-background, .bg-input-background, .bg-sidebar)` (extend after grepping `packages/ds/src/core` for surface utilities; `bg-sidebar` only if the sidebar itself is not the spotlight element — the `[data-spotlight]` rule wins on the same element anyway).
  - Ghost rest color: `color-mix(in oklab, var(--ghost-ink, transparent) calc(var(--ghost-ink-on, 0) * 100%), var(--tone-text))`; hover and `aria-expanded`: `var(--tone-text)`; background unchanged (`--tone-hover`).

- [ ] **Step 1: Update the unit gate first.** In `tests/tone-variants.test.ts`, add `it("ghost rests in the spotlight ink and hovers in its tone text")` asserting `buttonVariantsConfig.variant.ghost` contains `--ghost-ink-on`, `hover:text-(color:--tone-text)` and `aria-expanded:text-(color:--tone-text)`, and still contains `hover:bg-(--tone-hover)`.
- [ ] **Step 2:** `pnpm --filter @fma-ds/ds exec vitest run --project unit tests/tone-variants.test.ts` → FAIL on the new test.
- [ ] **Step 3: Write the failing stories** (decorator `withSpotlightTheme`, tags `["!autodocs"]`):
  - `dialog.stories.tsx` → `ShouldKeepCloseButtonContrast`: open a `DialogHeader spotlight` dialog; for the close button assert rest `resolveColor(color)` equals the header's `resolveColor(color)`; resolve the button's `--tone-hover` and `--tone-text` (`getComputedStyle(btn).getPropertyValue(...)` → `resolveColor`) and assert their WCAG contrast ≥ 3 (write a 10-line `contrastRatio(a, b)` helper in `.storybook/color-helpers.ts` from the RGBA string `resolveColor` returns). Repeat inside a `.dark` wrapper.
  - `button.stories.tsx` → `ShouldResetInkOnNestedSurfaces`: a `div data-spotlight` (tone primary via `toneVariants.primary` class) holding (a) a ghost `Button` → rest color equals the band color; (b) a `div.bg-card` with a ghost `Button` → rest color equals its resolved `--tone-text`; (c) a `div data-spotlight="soft"` with a ghost `Button` → same as (b).
  - `button.stories.tsx` → `ShouldKeepGhostWithoutFill`: same markup as (a) without the decorator → rest color equals resolved `--tone-text`.
- [ ] **Step 4:** `pnpm --filter @fma-ds/ds test:storybook -- src/core/dialog src/core/button` → the three stories FAIL (close button hover contrast; ink not applied).
- [ ] **Step 5: Implement** the CSS contract above in `spotlight.css` (inside the existing `@layer components`; document both variables in the header comment), the ghost recipe in `button.tsx`, and in `DialogHeader` remove the close button's text class and change the header reserve so a spotlight header with the close button keeps `pr-8` when fill is off (`pr-[calc(var(--spacing)*(8+4*var(--spotlight-on,0)))]` or equivalent replacing the current `first:pr-[calc(var(--spacing)*12*var(--spotlight-on,0))]`).
- [ ] **Step 6:** rerun Steps 2 and 4 → PASS. Then the existing `Spotlight`, `SpotlightSoft`, no-fill and wrapper stories of `dialog`, `card`, `sidebar`, `stat-cards`: `pnpm --filter @fma-ds/ds test:storybook -- src/core/dialog src/core/card src/core/sidebar src/blocks/stat-cards` → PASS.

### Task 2: Muted terms in the ink

**Files:**
- Modify: `packages/ds/src/core/description-list/description-list.tsx:62-74` (`DescriptionTerm`)
- Modify: `packages/ds/src/core/card/card.tsx:55` and `packages/ds/src/core/dialog/dialog.tsx:153` (description overrides)
- Test: `packages/ds/src/core/description-list/description-list.stories.tsx`

**Interfaces:**
- Consumes: `--ghost-ink`, `--ghost-ink-on` from Task 1.
- Produces: `DescriptionTerm` color `color-mix(in oklab, var(--ghost-ink, transparent) calc(var(--ghost-ink-on, 0) * 75%), var(--muted-foreground))` replacing `text-muted-foreground`.

- [ ] **Step 1: Failing story** `ShouldReadTermsInSpotlightInk` (`withSpotlightTheme`, `!autodocs`): a `DescriptionList` inside a `div data-spotlight` with `toneVariants.primary` → term color ≠ resolved `--muted-foreground` and contrast(term, band background color `--spotlight-tone`) ≥ 4.5; same list in a `div.bg-card` inside the band → term color equals resolved `--muted-foreground`.
- [ ] **Step 2:** `pnpm --filter @fma-ds/ds test:storybook -- src/core/description-list` → FAIL.
- [ ] **Step 3:** Implement the term color. In `Card`/`Dialog`, switch `[&_[data-slot=*-description]]:text-[color-mix(in_oklab,currentColor_calc(var(--spotlight-on,0)*80%),var(--muted-foreground))]` to read the same variables at 80%, or delete them if `CardDescription`/`DialogDescription` already render correctly with the new variables alone (they use `text-muted-foreground`, so they won't — keep the override, swapping `currentColor`/`--spotlight-on` for `--ghost-ink`/`--ghost-ink-on`, so nested soft spotlights also reset).
- [ ] **Step 4:** rerun Step 2 plus `src/core/card src/core/dialog` → PASS. Check `tests/interaction-tokens.test.ts` and `tests/fixed-palette.test.ts` still pass (`pnpm --filter @fma-ds/ds exec vitest run --project unit`).

### Task 3: `record-header` block

**Files:**
- Create: `packages/ds/src/blocks/record-header/record-header.tsx`, `meta.json`, `record-header.stories.tsx`
- Modify: `apps/web/src/site/i18n/items-pt-BR.json`, `stories-pt-BR.json`, `story-text-pt-BR.json` (whatever `tests/site-translations.test.ts` reports missing)

**Interfaces:**
- Consumes: Tasks 1–2 (ghost buttons and `DescriptionTerm` on the band need no classes).
- Produces (all `"use client"`, `React.ComponentProps<"div">` except `RecordHeaderFacts`, `className` merged with `cn`, each with `data-slot="record-header[-part]"`):
  - `RecordHeader`: outer `div` `@container/record-header`; inner grid `grid gap-x-8 gap-y-2 @sm/record-header:grid-cols-[minmax(0,1fr)_auto]`. Children go into the inner grid.
  - `RecordHeaderIdentity`: `flex min-w-0 flex-col gap-0.5`.
  - `RecordHeaderFigure`: `flex items-center gap-3 font-semibold text-3xl tabular-nums`; the consumer writes the number as text and the status `Badge` as a sibling (the badge keeps its own `text-xs`).
  - `RecordHeaderFacts`: `React.ComponentProps<typeof DescriptionList>`; renders `DescriptionList` with `className` `flex flex-row flex-wrap gap-x-5 gap-y-2` and a CSS rule `[&>*+*]:border-l [&>*+*]:border-current/25 [&>*+*]:pl-5` (no `Separator` elements); from `@sm`: `col-start-2 row-start-2 self-end justify-self-end`. Items are consumer `DescriptionItem`s whose `DescriptionDetails` is `font-medium tabular-nums` (story shows it).
  - `RecordHeaderActions`: `-mb-2 -ml-2 flex flex-wrap gap-1`; from `@sm`: `col-start-2 row-start-1 mb-0 ml-0 self-center justify-self-end`.
  - When `RecordHeaderFigure` is absent the grid must not leave an empty row (with explicit `row-start-2` on facts, check `@sm` layout: facts then share row 2 alone — acceptable; verify in story).

- [ ] **Step 1: Write stories** (`ds/RecordHeader`, `tags: ["autodocs"]`, `parameters.docs.description.component: meta.description`, Portuguese record data like the issue: "Fatura avulsa · ID c1", "Ana Souza", "R$ 150,00", `Badge variant="soft" tone="warning"` "Vencida"; facts Vencimento / Forma de pagamento / Recorrência; actions neutral "Editar" (`PencilIcon`), success "Marcar como paga" (`CheckIcon`), destructive "Cancelar" (`BanIcon`), each `TooltipTrigger` + `Button variant="ghost" size="icon" tone=... aria-label` + `Tooltip`):
  - `InDialog` (`withSpotlightTheme`): `DialogHeader spotlight` holding `RecordHeader`, `DialogTitle`/`DialogDescription` inside `RecordHeaderIdentity`; `play`: dialog is labelled by the title (`getByRole("dialog", { name: "Ana Souza" })`), the close button and the three actions are all present and their bounding boxes don't intersect.
  - `InCard` (`withSpotlightTheme`): `CardHeader spotlight` with `CardTitle`.
  - `WithoutFigure`: status `Badge` inside `RecordHeaderIdentity` next to the title.
  - `Spotlights` (`withSpotlightTheme`): the `InCard` markup with `spotlight="soft" tone="info"` and with `tone="destructive"`, side by side.
  - `ShouldClearCloseButtonWithoutFill` (`!autodocs`, no decorator): the `InDialog` markup → close button and actions' bounding boxes don't intersect.
  - `ShouldStackInNarrowContainer` (`!autodocs`): `RecordHeader` in a `div className="w-80"` → actions' `top` > identity's `bottom` (stacked); in `w-[48rem]` → actions' `top` < identity's `bottom` (side by side).
- [ ] **Step 2:** `pnpm --filter @fma-ds/ds test:storybook -- src/blocks/record-header` → FAIL (module missing).
- [ ] **Step 3:** Implement `record-header.tsx` and `meta.json` (`category: "blocks"`, `status: "experimental"`, `source: "original"`, tags `["block","header","record","detail"]`; description in the `page-header` style: what it is, where it lives, each part, and that actions are `Button` ghost + `Tooltip` and facts are `DescriptionItem`s).
- [ ] **Step 4:** rerun Step 2 → PASS. Then `pnpm --filter @fma-ds/ds exec vitest run --project unit` → registry-consistency, story-snippets, i18n-coverage, interaction-tokens, site-translations PASS (add the pt-BR entries it lists: item description, story descriptions, story texts in `story-text-pt-BR.json`).

### Task 4: Docs, registry, full verification

**Files:**
- Modify: `apps/web/src/guides/theming.md` and `apps/web/src/guides/pt-BR/theming.md` (spotlight section: ghost buttons and description terms follow the band's ink; surfaces with their own background reset it; `--ghost-ink`/`--ghost-ink-on` for custom surfaces)
- Modify: `packages/ds/src/core/button/meta.json` (one sentence on ghost over a spotlight), `items-pt-BR.json` entry for `button`
- Generated: `packages/ds/registry.json`, `apps/web/public/r/*`

- [ ] **Step 1:** Write the guide paragraphs (en + pt-BR) and the `button` description sentence.
- [ ] **Step 2:** `pnpm --filter @fma-ds/ds build` → registry regenerated, `record-header.json` present in `apps/web/public/r`.
- [ ] **Step 3:** `pnpm check:changed` → PASS.
- [ ] **Step 4:** Shared pieces changed: `pnpm --filter @fma-ds/ds test:storybook` (all) → PASS; `pnpm --filter web test:e2e -- --workers 2` → PASS. On a failure, rerun only the failing spec.
- [ ] **Step 5:** Manual look in Storybook (light/dark, mobile viewport) of `RecordHeader/InDialog` hovering each action and the close button.
- [ ] **Step 6:** `pnpm verify` → PASS; then one commit with spec, plan, code and generated files:

```bash
git add -A
git commit -m "feat(ui): record-header block and spotlight ink for ghost buttons and description terms"
```
