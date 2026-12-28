# Record header block, and ghost buttons and muted text that read the spotlight ink (issue #128)

*   **Author:** fmartins-andre
*   **Status:** Proposed
*   **Date:** 2026-12-28

--------------------------------------------------------------------------------

## Overview

Two changes, in this order:

1.  **Spotlight ink for ghost buttons and muted text (shared fix).** On a *solid* spotlight with the
    theme's fill on, a ghost `Button` and muted text don't follow the band's text color (the
    "ink", `--spotlight-tone-foreground`). Today the app works around it with `text-current`,
    `hover:text-(color:--tone-text)` and `text-current/75`. The same bug is visible in the DS
    itself: the spotlight `DialogHeader` close button forces its X to the ink, but on hover its
    background becomes the neutral light chip (`--tone-hover`, near white in light mode), so the
    X turns white on near white.
2.  **A `record-header` block**: the top of a record's detail (an invoice, an order, a customer,
    a ticket), with identity, a key figure with its status, up to ~4 facts and the record's
    actions. Origin: a record-detail modal in an app that uses the DS, hand-built today on
    `DialogHeader spotlight` (markup in issue #128).

Reference pattern: SAP Fiori Object Page Header, ServiceNow record header, Shopify detail pages.

## Why

*   Every detail screen would copy the same grid, negative margins and color overrides; any fix
    would have to be repeated in each.
*   The color overrides exist because of a DS gap, not because of this layout. Fixing it in the
    spotlight fixes every ghost on any spotlight (`CardHeader`, `DialogHeader`, `Sidebar`,
    `StatCards`) and leaves the block with layout only.

## Goals

*   On a solid spotlight with fill on, a ghost `Button` of any tone rests in the ink and, on hover
    (and `aria-expanded`), shows a light chip in its own tone with the icon/text in its own
    `--tone-text` (decision: "light chip", option 1 — the look already validated in the app).
    A neutral ghost shows a light gray chip with dark text; destructive, a light red chip with red.
*   On the same surface, muted text (`text-muted-foreground`, e.g. `DescriptionTerm`) reads as the
    ink at reduced strength (~75%), legible in every tone and in dark mode.
*   The `DialogHeader` close button loses its ad-hoc text class and gets the behavior above.
*   `record-header` block, layout-only, agnostic of where it lives (Dialog, Card, page top).

## Non-goals

*   No change on `soft` and `ghost` spotlights: their background is light/transparent and the
    regular ghost already works there.
*   No change when the theme has no fill (`--spotlight-on: 0`): everything looks exactly as today.
*   No overflow "⋯" menu in the block: with many actions they wrap; a consumer who wants a menu
    composes `DropdownMenu`.
*   No `RecordHeaderAction` / `RecordHeaderFact` components (rule 14, no redundant API): an action
    is `TooltipTrigger` + `Button variant="ghost" size="icon"` + `aria-label`; a fact is a
    `DescriptionItem`. Both are shown in the stories.
*   No headings or text owned by the block: title and description come from the consumer
    (`DialogTitle`/`DialogDescription` keep the modal's `aria-labelledby`; `CardTitle`, or an
    `<h1>` at the top of a page). Hence no i18n dictionary.

## Anti-goals

*   A component that knows another: `Button` must not know about `Dialog`, `Card` or the block;
    the block must not target `[data-slot=button]` to restyle it. Configuration flows top-down
    through neutral CSS variables with a fallback (rule 14).
*   Any visible change on themes without a fill, or on soft/ghost spotlights.
*   A hover that loses contrast in any tone × mode combination.

## Constraints

*   `--spotlight-on` is `0` or `1` (set by `spotlightVars` in `src/lib/theme/css.ts` from
    `spotlight.fill`). Every rule in `spotlight.css` lives in `@layer components`, so a utility on
    the same element (`text-*`) wins over it; ancestors can only reach descendants through
    inherited custom properties.
*   `Button` sets its own `--tone-*` variables on itself (`toneVariants[tone]`), so redefining
    `--tone-hover`/`--tone-text` on an ancestor has no effect. The ghost recipe is in
    `src/core/button/button.tsx`:
    `ghost: "text-(color:--tone-text) hover:bg-(--tone-hover) aria-expanded:bg-(--tone-hover)"`.
    The light chip comes for free: `--tone-hover` is the tone mixed with `--tone-base` (white in
    light, near black in dark). Do **not** redefine `--tone-base` in the spotlight: it would also
    tint soft badges on the band (e.g. the `Badge variant="soft" tone="warning"` status).
*   A custom property can't reference itself (`--muted-foreground: color-mix(..., var(--muted-foreground))`
    is a cycle), so the muted fix needs its own variable or a theme-generated value.
*   Nested spotlights: a soft/ghost spotlight inside a solid one must switch the ink behavior off
    for its subtree.
*   Rules 11 and 15 (`packages/ds/AGENTS.md`): ghost keeps reading tone variables; no new variants
    or tones. Tests `tone-variants`, `interaction-tokens`, `themes` (contrast gate) keep passing.

## Approaches

**Where the ink fix lives** (chosen: A).

*   **A. In the spotlight, for every spotlight (chosen).** `spotlight.css` sets neutral variables
    on solid spotlights; `Button` ghost and muted text read them with a fallback to today's
    values. Fixes Dialog, Card, Sidebar and StatCards at once; the block keeps layout only. Cost:
    touches shared pieces, so it needs the wider Storybook run and the web e2e, and slightly
    changes how ghosts look on existing solid spotlights (that change is the fix).
*   **B. Only inside `RecordHeader`.** Smaller and safer, but the next ghost on a spotlight card
    has the same bug, and the close-button bug stays.

**Hover look on a solid band** (chosen: 1).

*   **1. Light chip in the tone (chosen).** Rest in ink; hover = the tone's light chip with its
    `--tone-text`. Keeps the tone signal (destructive reads red) and matches the app.
*   **2. Translucent ink.** Hover = ink at ~15% alpha, icon stays ink. Quieter, but the tone
    disappears on solid bands.

## Design

### Part 1 — spotlight ink

Proposed mechanism (the builder may rename; the contract is what matters):

*   `spotlight.css`, on `[data-spotlight]` (solid): `--ghost-ink: var(--spotlight-tone-foreground)`
    and `--ghost-ink-on: var(--spotlight-on, 0)`. On `[data-spotlight="soft"]` and
    `[data-spotlight="ghost"]`: `--ghost-ink-on: 0` (also resets nested subtrees).
*   `Button` ghost, at rest:
    `color-mix(in oklab, var(--ghost-ink, transparent) calc(var(--ghost-ink-on, 0) * 100%), var(--tone-text))`;
    on hover and `aria-expanded`: `var(--tone-text)` (today's value). Outside a solid spotlight
    with fill this resolves to `--tone-text`, i.e. no change.
*   Muted text (call made after the builder check): same mechanism, scoped. `DescriptionTerm`
    reads `color-mix(in oklab, var(--ghost-ink, transparent) calc(var(--ghost-ink-on, 0) * 75%), var(--muted-foreground))`
    instead of `text-muted-foreground`; the `card-description` / `dialog-description` overrides
    in `Card`/`Dialog` switch to the same variables (or are removed if covered). The other ~160
    `text-muted-foreground` usages are **not** touched in this change; a theme-generated value in
    `css.ts` does not work (it only emits root variables, and the ink differs per band).
*   Surfaces with their own background switch the ink off (decision after the builder check):
    a field, card or calendar inside a solid band must not get ghost icons or muted text in the
    band's ink, or they vanish on the light surface. One rule in `spotlight.css`, not one per
    component (my call): `:where(.bg-card, .bg-popover, .bg-background, .bg-input-background, …) { --ghost-ink-on: 0 }`.
    Zero specificity, so a `[data-spotlight]` on the same element still wins; it also covers
    consumer surfaces that use the same tokens, and no component learns about the spotlight.
    The builder completes the list from the surface utilities the DS uses (today ~34 components
    paint `bg-card`/`bg-popover`/`bg-background`/`bg-input-background`) and adds a regression story
    with an `InputGroup` (ghost button) and `DescriptionTerm` inside a solid band.
*   `DialogHeader`: drop the `text-[color:color-mix(...)]` class from the spotlight close button.
*   Document the new variables in the header comment of `spotlight.css`, in `button`'s
    `meta.json` description if behavior is user-visible, and in the `theming.md` guide (en +
    pt-BR) under spotlight.

### Part 2 — `record-header` block

`src/blocks/record-header/` (`record-header.tsx`, `meta.json`, `record-header.stories.tsx`),
parts in the style of `PageHeader` (each a `div` with `data-slot`, `className` merged with `cn`):

| Part | Role |
|---|---|
| `RecordHeader` | The grid: one column on mobile; from `sm`, `minmax(0,1fr) auto`, `gap-x-8 gap-y-2`. |
| `RecordHeaderIdentity` | Column with the consumer's type/ID line and title (`min-w-0`, title can truncate). The status goes here as a child when there is no figure. |
| `RecordHeaderFigure` | Key figure (`text-3xl font-semibold tabular-nums`) with the status beside it. Optional: when absent, the grid has no row for it (`:has()`). |
| `RecordHeaderFacts` | A `DescriptionList` laid out as a wrapping row (`flex flex-wrap gap-x-5 gap-y-2`) with a vertical rule between items drawn in CSS (no `Separator` elements), in `currentColor` at ~25%. From `sm`: column 2, row 2, aligned bottom-right. |
| `RecordHeaderActions` | Wrapping row of icon buttons. From `sm`: column 2, row 1, vertically centered, aligned right. On mobile: last, at the foot, with negative margins (`-mb-2 -ml-2`) so the 16px icon, not the 32px hit area, lines up with the band's edge. |

Responsive order with one markup: mobile = identity, figure, facts, actions; `sm`+ = identity
and actions on row 1, figure and facts on row 2. The consumer writes the parts in that DOM order
(identity, figure, facts, actions) so reading/tab order is logical on every size.

`meta.json`: `category: "blocks"`, `source: "original"`, `status: "experimental"`; description
says where it lives, the parts, and that actions/facts are composed from `Button`+`Tooltip` and
`DescriptionItem`.

Breakpoint (call made after the builder check): the two-column layout responds to the block's
own width, not the viewport, because dialogs (`sm:max-w-sm`) and cards can be narrow.
`RecordHeader` renders an `@container/record-header` wrapper with the grid inside and uses
`@sm/record-header:` (or the nearest container size that fits the markup); no API change.

Close button coexistence (call made after the builder check): inside `DialogHeader spotlight`
the close button sits top-right. With fill on the header reserves `pr-12`; with fill off that
reserve is `0` today and the close button would overlap right-aligned actions. `DialogHeader`
with `spotlight` and the close button reserves right padding for it in both states (`pr-8` when
the fill is off). This is a small visible change on spotlight dialogs without fill (titles wrap
a bit earlier), accepted as a fix. The Dialog story shows actions and close button together,
with and without fill.

### Stories (`ds/RecordHeader`)

*   In a `Dialog` (origin case): `DialogHeader spotlight` with `DialogTitle`/`DialogDescription`,
    figure + warning status, 3–4 facts, 3 actions (neutral, success, destructive).
*   In a `Card`: `CardHeader spotlight` with `CardTitle`.
*   Without key figure (status beside the title).
*   Coverage: dark mode, mobile viewport, a theme without fill (`withSpotlightTheme` decorator
    exists in `.storybook/`), and a `soft` spotlight. Regression stories (`Should*`, tag
    `!autodocs`) with `play` checks for: ghost rest color = ink on solid band, hover chip/text
    contrast, and the close button's hover in `DialogHeader spotlight`.

## Verification

*   `pnpm check:changed` during work; `pnpm verify` at the end.
*   Shared pieces change (`spotlight.css`, `Button`), so run the full Storybook interaction
    suite and `pnpm --filter web test:e2e` (`--workers 2`).
*   Visual check of ghost hover on solid spotlight in every tone, light and dark.

## Left to the builder

*   Variable names and the exact muted mechanism (within the constraints above).
*   Whether the `Card`/`Dialog` description overrides can be deleted.
*   Exact spacing tokens, as long as they match the markup in issue #128.
*   One PR or a two-PR stack (spotlight fix, then block): builder's call; a stack is fine since
    the block depends on the fix.
