# Spotlight: a solid or soft base chosen by the component, fill and texture chosen by the theme (issue #120)

*   **Author:** fmartins-andre
*   **Status:** Proposed
*   **Date:** 2026-12-15

--------------------------------------------------------------------------------

## Overview

The spotlight is a style item (`packages/ds/src/styles/spotlight/`). It paints a themed fill and a
texture on any element marked with `data-spotlight`, and on `CardHeader`, `DialogHeader` and
`Sidebar` when their `spotlight` prop is set. Today it has one look: the surface takes the full tone
color. Depending on the theme, the color is flat, or it is a gradient that ends shaded toward the
text color.

This design splits the spotlight along two axes that today are mixed together:

*   **The component chooses the tone and the base.** The base is `solid` (the full tone, as today) or
    `soft` (a light tint of the tone, the same recipe as `<Button variant="soft">`). A bare
    `spotlight` stays `solid`. This follows rule 15 of `packages/ds/AGENTS.md`, where the component
    already chooses the variant and the tone.
*   **The theme chooses only the fill and the texture.** The fill is `none`, `flat` or `gradient`. The
    texture sits on top of every fill other than `none`.

At the same time, the gradient changes for both bases. It no longer ends shaded toward black or
white. Instead, each base ends toward the other base: `solid` moves toward the soft color, `soft`
moves toward the full tone. One theme percentage sets how far (default 25%). A contrast gate checks
the text at the far end of the gradient.

This is a breaking change. The theme's fill value `solid` is renamed (proposed: `flat`), the
`gradientStrength` multiplier becomes a percentage, and the `solid` gradient looks different. Old
theme JSON is not read: no compatibility layer is kept. The author accepts this because the design
system has no consumer that depends on the current values.

## The Problem

A theme author or component author cannot ask for "a light touch of the tone" on a spotlight
surface. The only option is the full tone, which is strong and suits a header band, not a whole
card that should still read as a normal card.

The first user who needs this is `StatCard` (`packages/ds/src/blocks/stat-cards/`). A stat card
with a spotlight should look like a normal card with a soft tint, the theme's gradient and the
theme's texture. Today the only way to get a tint is `variant="soft"` from `src/lib/tone.ts`, which
does not bring the theme's gradient and texture. And `data-spotlight` on a `StatCard` paints the
full `--primary`, whatever the stat's tone is.

Three more problems sit in the same code and must be solved together, or the soft base adds to
them:

1.  **The word `solid` means four things.** The theme fill `solid`, the component base `solid`, the
    internal CSS layer `--spotlight-solid`, and the Button variant `solid`. Adding a component base
    named `solid` next to a theme fill named `solid` would make the theme editor and the guides
    ambiguous.
2.  **The gradient's far end is not checked for contrast.** The current end mixes the tone with up
    to 80% of the text color (`gradientStrength` goes to 4, and each unit is 20%), and no test
    checks the text there. A soft gradient that ran all the way to the full tone would have a zone
    where no single text color is readable, because an element has one `color` value from end to
    end.
3.  **The gradient ends at a color the design system does not name.** The shade is derived from the
    text color's lightness, so it is close to black or white. The author prefers an end that is the
    other base of the same tone, which keeps the gradient inside the tone's own palette.

The measurement in the brief (section 2.9, 23 curated themes by 7 tones, 161 cases per row) shows
that a 25% step from soft toward the tone keeps the soft text color at 3:1 or better on all 161
cases in both modes. On the `solid` base in light mode, the start of the surface is already below
4.5:1 in 47 of 161 cases before any gradient is applied, so the gate cannot promise 4.5:1 there.
That number has not been checked against the threshold the theme gate already uses for tone against
foreground, so some of those 47 cases may already pass the existing gate.

## Goals

*   **A `soft` base.** A component can ask for `spotlight="soft"`. The surface paints the tone's soft
    color, its text uses the tone's `-text` color, and the theme's fill and texture apply on top.
    `CardHeader`, `DialogHeader` and `Sidebar` all accept it in the same release.
*   **A bare `spotlight` keeps meaning `solid`.** `<CardHeader spotlight>` and `data-spotlight` with
    no value paint the full tone, as today. Only the gradient's far end changes (next goal).
*   **One gradient rule for both bases.** The far end of a `solid` gradient moves toward the tone's
    soft color. The far end of a `soft` gradient moves toward the full tone. One theme percentage
    sets the distance for both, default 25. The sidebar keeps its own background and its shaded end,
    with or without a tone.
*   **A contrast gate at the far end.** A unit test computes the text contrast at the far end of
    both bases' gradients, per tone and per mode, for the 23 curated themes. The curated themes that
    fail it are fixed in their tokens. The percentage has a maximum in the schema, so a user theme
    cannot push the end past the point the gate checks.
*   **The theme's fill value `solid` is renamed** (proposed: `flat`), and `gradientStrength`
    becomes a percentage. Both are breaking changes with no reader for the old values.
*   **`StatCard` can use the soft spotlight** and shows a soft tint, the theme's gradient and
    texture, its icon tile, and its hover and selected states, all visible.
*   **Documentation and editor.** The guides (`theming.md`, `tones.md`, in en and pt-BR), the theme
    editor's fill labels, its note and its percentage slider, a soft sample in the editor showcase,
    the `meta.json` descriptions and the pt-BR translation files that
    `tests/site-translations.test.ts` requires.
*   **A visual check.** A Storybook story shows `soft` and `solid` by tone, in light and dark, with
    and without a tone class, with each fill and with a texture. The author reviews it by eye.

## Non-Goals

*   **A theme setting that makes every spotlight soft.** The base belongs to the component. A theme
    keeps two levers: its `softMix` and the fill `none`.
*   **A per-use choice of fill** (`spotlight="flat"` or `spotlight="gradient"`). The theme decides
    the fill.
*   **A new fill value** (`tint`, as the issue first proposed). The soft base plus the theme's
    gradient replaces it.
*   **A second theme field for the gradient distance.** `gradientStrength` is replaced, not joined
    by another field.
*   **Keeping old theme JSON or the old `solid` gradient look working.** A theme saved in the
    editor's browser storage with `fill: "solid"` or the old `gradientStrength` is dropped once and
    replaced by the default. An old exported JSON is rejected on import.
*   **A theme control or a new token for the sidebar's gradient end** (no `sidebar-brand` token).
*   **`soft` on a sidebar with no tone.** The sidebar's colors come from Tailwind utilities that
    override the spotlight CSS, so `soft` there would do nothing. The type refuses
    `spotlight="soft"` on a sidebar without a `tone`.
*   **A texture with fill `none`.** That would need the `--spotlight-on` switch to be split in two.
    The author confirmed that "textures in every mode" means both variants and every fill other
    than `none`.
*   **Changes to the emitte-ds fork.** It will receive this work through a later subtree merge.

## Open Questions

None. The last one (which tokens the curated-theme fixes change) is decided in the Detailed
Implementation section: the tone color's lightness, after a measurement with the repository's own
color code.

## Glossary

This document uses these words with one meaning each.

*   **Tone**: the color family (`primary`, `success`, ...), never a single color value.
*   **Variant**: the spotlight's `solid` or `soft`, chosen by the component. The same word and the
    same two values as rule 15 and `tones.md`. The spotlight has no `outline` or `ghost`.
*   **Solid color**: the tone's full color (`--tone`). **Soft color**: the tone mixed over the soft
    backdrop (`--tone-soft`).
*   **Soft backdrop**: `--tone-base`, the gray with the card's lightness that the soft color is mixed
    over. The CSS variable keeps its name; the guides say "soft backdrop" so that "base" never
    appears.
*   **Fill**: the theme's choice, `none`, `flat` or `gradient`.
*   **Ink**: the text color the spotlight sets on the surface (`--spotlight-tone-foreground`).
*   **Pole**: the color the gradient's far end moves toward (new local `--spotlight-pole`).
*   **Shade**: today's pole, black or white by the ink's lightness (`--spotlight-shade`). It stays as
    the pole of the sidebar (with or without a tone) and of any surface with no tone class.
*   **Mix**: how far the far end moves from the start toward the pole, a percentage.

## Critical User Journeys (CUJs)

### CUJ 1: A soft stat card

*   **Given**: a theme with `spotlight.fill: "gradient"` and a texture, in light or dark mode.
*   **When**: a page renders `<StatCard tone="success" spotlight="soft">`.
*   **Then**: the card paints the success soft color, with a gradient that ends 25% of the way toward
    the full success color, and the texture on top. Its label and value use `--success-text`. Its
    icon tile, hover and selected states stay visible. The `-text` color reaches 3:1 at the far end.

### CUJ 2: An existing solid header, after the update

*   **Given**: the same theme, and `<CardHeader spotlight>` written before this change.
*   **When**: the consumer reinstalls the spotlight style item and the card.
*   **Then**: the header paints the full primary color as before. The gradient's far end now moves
    25% toward the primary soft color instead of 20% toward white or black. No code change is
    needed.

### CUJ 3: A theme author tunes the gradient

*   **Given**: the theme editor at `/themes`, fill `gradient`.
*   **When**: the author moves the gradient slider from 25% to 45%.
*   **Then**: the preview updates, and if any tone's ink drops below 3:1 at the far end, the
    contrast palette lists that pair as failing. The slider stops at 50%.

### CUJ 4: An old saved theme

*   **Given**: a theme saved in the editor's browser storage before this change, with
    `fill: "solid"`.
*   **When**: the author opens `/themes` after the deploy.
*   **Then**: the saved theme fails the schema and is replaced by the default theme. This is the
    accepted cost of having no reader for the old values.

## Technical Plan (Architecture)

### Decisions this plan rests on

| Question | Decision | Source |
| --- | --- | --- |
| Who chooses the variant and tone | The component | Author, brief |
| Who chooses fill and texture | The theme | Author, brief |
| Gradient far end | Each variant moves toward the other one; the sidebar always keeps the shade | Author, brief (d), confirmed at reconciliation |
| Gradient distance | One theme percentage for both variants, default 25%, schema maximum 50% | Author (25), this draft (50) |
| Old theme values | No reader; `fill: "solid"` and `gradientStrength` are rejected | Author, brief (4) |
| No tone class | Fall back to today's look: `soft` paints like `solid`, the pole is the shade | Author, drafting |
| Prop type | `spotlight?: boolean \| "solid" \| "soft"` | Author, drafting |
| Contrast gate | New rows in `checkContrast`, 3:1, at the theme's own mix, for every theme | Author, drafting |
| `StatCard` | A `spotlight` prop and a full map from its tones to `Tone` | Author, drafting |
| Sidebar and `soft` | The type requires a `tone` with `spotlight="soft"` | Author, drafting |
| Name of the axis | "Variant" | Author, drafting |
| Texture with fill `none` | No texture, as today | Author, drafting |
| Where the soft rule lives | One rule in `spotlight.css` | Follows from the rows above (see below) |

The brief left "where the soft rule lives" open between a central CSS rule and `StatCard`'s class
string. Two later decisions close it. The `solid` variant's pole is `--tone-soft`, which must be in
`spotlight.css` anyway. And the shared prop type accepts `"soft"` on `CardHeader` and
`DialogHeader`, so those two must implement it too. A copy in `StatCard`'s class string would be a
second implementation of the same rule.

### The CSS core: one place maps the variant to four locals

Today `[data-spotlight]` sets two locals that the rest of the file reads: `--spotlight-tone` (what
is painted) and `--spotlight-tone-foreground` (the ink). The plan adds a third, `--spotlight-pole`,
and the new mix. A second rule, `[data-spotlight="soft"]`, reassigns three of them. Fill, gradient,
texture and text read only the locals, so they do not know which variant is active.

| Local | `[data-spotlight]` (solid) | `[data-spotlight="soft"]` |
| --- | --- | --- |
| `--spotlight-tone` | `var(--tone, var(--primary))` (unchanged) | `var(--tone-soft, var(--tone, var(--primary)))` |
| `--spotlight-tone-foreground` | `var(--tone-foreground, var(--primary-foreground))` (unchanged) | `var(--tone-text, var(--tone-foreground, var(--primary-foreground)))` |
| `--spotlight-pole` | `var(--tone-soft, var(--spotlight-shade))` | `var(--tone, var(--spotlight-shade))` |
| `--spotlight-shade` | black, or by ink lightness under `@supports` (unchanged) | same |

The gradient's far end becomes, in pseudo-CSS:

```text
far end = var(--spotlight-gradient-to,
            color-mix(in oklab,
              var(--spotlight-tone) calc(100% - MIX),
              var(--spotlight-pole)))
MIX     = var(--spotlight-mix, var(--spotlight-gradient-mix, 25%))
```

The start and the 45% middle stop stay `--spotlight-tone`. The flat layer and the `::after` texture
do not change.

What each case paints:

| Surface | Painted | Ink | Far end moves toward |
| --- | --- | --- | --- |
| solid, tone class | `--tone` | `--tone-foreground` | `--tone-soft` |
| soft, tone class | `--tone-soft` | `--tone-text` | `--tone` |
| solid, no tone class | `--primary` | `--primary-foreground` | shade (black or white), as today |
| soft, no tone class | `--primary` (falls back to solid) | `--primary-foreground` | shade, as today |
| sidebar, no tone | `--sidebar` (utility) | `--sidebar-foreground` | shade (utility sets the pole) |
| sidebar, tone | as "tone class" rows, soft mixed over `--sidebar` | as "tone class" rows | shade (utility sets the pole) |

Why the fallbacks hold:

*   `toneVariants[tone]` always sets `--tone`, `--tone-soft` and `--tone-text` together, so "no
    `--tone-soft`" means "no tone class". Then `--tone` is also unset, so the `soft` rule's pole
    falls to the shade, and its paint and ink fall to the solid values. The surface looks the same
    as today's `solid`.
*   The `soft` rule reads `--tone-soft` and `--tone-text`, never `--spotlight-tone`, so it has no
    cycle (the trap that `tone.ts` documents above `toneSurface`).
*   Custom properties inherit. A surface with no tone class inside an element with a tone class
    picks up the ancestor's `--tone-soft`. That is already true for `--tone` today, so the
    behavior does not get worse.
*   Any attribute value other than exactly `soft` matches only `[data-spotlight]`, so it is solid.
    An old `spotlight.css` reads only the presence of the attribute, so it renders
    `data-spotlight="soft"` as solid.
*   An old `spotlight.css` does not read `--spotlight-gradient-mix` and keeps its own default. That
    is why the variable gets a new name instead of reusing `--spotlight-gradient-strength` with a
    new unit.

The sidebar sets its locals as Tailwind utilities, which beat `@layer components`. So:

*   With or without a tone it sets `[--spotlight-pole:var(--spotlight-shade)]`, so its far end
    always moves toward black or white, as today. The utility also beats the `soft` rule's pole.
    Without a tone it already sets `--spotlight-tone` and `--spotlight-tone-foreground`.
*   With a tone it sets `[--tone-base:var(--sidebar)]`, so the soft color mixes over the sidebar's
    background, not over the card's gray.
*   On a soft sidebar the shade is derived from the `-text` ink's lightness. A `-text` value in the
    0.45–0.6 lightness band gives a gray shade; the sidebar story in the matrix checks this by eye.
*   `--spotlight-strength` is renamed `--spotlight-mix` and reads
    `--sidebar-spotlight-gradient-mix`.

### The theme: rename and percentage

Schema (`ThemeSpotlightSchema`):

*   `fill: "none" | "flat" | "gradient"` (was `"solid"`). Old JSON with `"solid"` fails to parse.
*   `gradientMix: Percent` with a maximum of 50%, replacing `gradientStrength`; same for
    `sidebar.gradientMix`. It uses the existing `Percent` string type (`"25%"`), as `softMix` and
    `iconMix` do. Unset means 25%, set in the CSS default.

Variables (`spotlightVars` and its inverse `spotlightFrom`):

*   `--spotlight-gradient-mix` and `--sidebar-spotlight-gradient-mix` replace
    `--spotlight-gradient-strength` and `--sidebar-spotlight-gradient-strength`. The values are
    emitted as written (`25%`).
*   `--spotlight-on` and `--spotlight-gradient` do not change, so an installed CSS contract does not
    carry the word `solid`. `spotlightFrom` returns `"flat"` where it returned `"solid"`.
*   The internal flat layer `--spotlight-solid` is renamed `--spotlight-flat`, so `solid` keeps only
    its component meaning.

### The contrast gate

`checkContrast(theme, mode)` gets two rows per gated tone (the seven of `GATED_TONES`), at
minimum 3:1:

| Row label | Background | Foreground |
| --- | --- | --- |
| `spotlight-end(--<tone>)` | the tone mixed `MIX` toward its soft color | `--<tone>-foreground` |
| `spotlight-soft-end(--<tone>)` | the soft color mixed `MIX` toward the tone | `--<tone>-text` |

`MIX` is the theme's `spotlight.gradientMix`, or 25% when unset. The soft color is the one the
existing rows already compute (`softBase` and `softMixOf`). The mixes use `mixColors`, which mixes
in oklab like the CSS. The rows are present for every theme, whatever its fill. No curated theme
sets `spotlight`, so a gate that ran only for `fill: "gradient"` would check nothing.

Who reads the new rows:

*   `tests/themes.test.ts` already turns every row into a test, so the 23 curated themes are gated
    with no change to the test file.
*   The editor's contrast palette (`palette.tsx`) lists every row, so a user theme sees a failing
    end at its own mix.
*   `iconMixFor` in `parse.ts` reads only the `icon(` rows, so it is not affected.

The sidebar's far end is not gated, with or without a tone: it keeps the shaded end, which was not
gated before either.

### Components

```text
SpotlightProps  { spotlight?: boolean | "solid" | "soft" }        spotlight-props.ts
spotlightAttr(v) -> "soft" | "" | undefined                       spotlight-props.ts
        |
        +-- CardHeader    data-spotlight={spotlightAttr(spotlight)}, toneVariants[tone ?? "primary"]
        +-- DialogHeader  same
        +-- Sidebar       SidebarSpotlightProps:
        |                   { spotlight?: boolean | "solid"; tone?: Tone }
        |                 | { spotlight: "soft"; tone: Tone }
        +-- StatCard      spotlight prop; STAT_TONE: Record<StatTone, Tone>
                          default->primary, muted->neutral, others by name
```

*   `spotlightAttr` returns `"soft"` for `"soft"`, `""` for `true` and `"solid"`, and `undefined`
    for `false` or unset. It replaces the four copies of `spotlight ? "" : undefined`. `true` and
    `"solid"` are the same value by design: `"solid"` mirrors the Button's vocabulary, `true` keeps
    every existing `<CardHeader spotlight>` working.
*   The default tone stays `primary` for both variants on the headers, not `defaultTone("soft")`
    (`neutral`), because a neutral soft surface is almost invisible. The guide states this
    difference from the Button.
*   Other `[data-spotlight]` selectors (`dialog.tsx`, the header padding, the description color)
    keep matching on presence, so they apply to both variants.
*   `StatCard` with `spotlight` applies `toneVariants[STAT_TONE[tone]]` and the spotlight attribute,
    and fixes three things the opaque `background-image` hides or breaks:
    *   Hover, press and selected states: they set `background-color`, which the spotlight's
        images cover. On a spotlight card they move to a layer the images do not cover (detail in
        the implementation section).
    *   The `StatIcon` tile: its soft color equals a soft card's color. On a spotlight card it uses
        the existing `toneSurface.soft` recipe, which needs `--tone`; the tone map now provides it.
    *   Label and value colors: they follow the ink through the `card.tsx` pattern (`currentColor`
        mixed by `--spotlight-on`), which removes the story's `text-current` workaround.

### Data flow

```text
theme JSON ──ThemeSchema──> spotlightVars ──> --spotlight-on, --spotlight-gradient,
  fill, gradientMix                            --spotlight-gradient-mix, texture vars
        │                                                   │
        └──> checkContrast rows (3:1 at MIX)                 ▼
              ├─ themes.test.ts (curated, hard)       spotlight.css
              └─ palette.tsx (editor)                 [data-spotlight]        -> solid locals
                                                      [data-spotlight="soft"] -> soft locals
component props ──spotlightAttr──> data-spotlight=""|"soft"        │
tone ──toneVariants──> --tone, --tone-soft, --tone-text ───────────┘
                                                      paint, gradient, ink, texture
```

## Alternatives Considered

### Who chooses what

#### The theme chooses the variant

*   **Pros**: one theme switch makes every spotlight soft.
*   **Cons**: the component already chooses the tone, and the variant is the same kind of decision
    (rule 15). A soft header next to a solid one on the same page would need a per-use override
    anyway.
*   **Reason for Rejection**: Rejected by author: the variant belongs to the component, as on the
    Button. A theme keeps `softMix` and fill `none` as its levers.

#### A third fill value `tint` (the issue's first wording)

*   **Pros**: no component change.
*   **Cons**: it puts the variant back into the theme, so every spotlight on the site turns soft at
    once, and `StatCard` cannot be soft while a dialog header stays solid.
*   **Reason for Rejection**: Rejected by author: replaced by the soft variant plus the theme's
    gradient. The design review also found it redundant API under rule 14.

#### A per-use fill (`spotlight="flat" | "gradient"`)

*   **Pros**: a component could opt out of the gradient.
*   **Cons**: splits the fill decision between theme and component.
*   **Reason for Rejection**: Rejected by author: the theme decides the fill.

#### Only `variant="soft"` from `tone.ts`, no spotlight change

*   **Pros**: zero new code; `StatCard` could already paint a soft tint today.
*   **Cons**: the tint would not follow the theme's gradient or texture.
*   **Reason for Rejection**: Rejected by author: the spotlight must bring the theme's gradient and
    texture with no extra work from the consumer.

### The gradient

#### Keep today's shaded end for `solid`, give only `soft` its own end

*   **Pros**: every existing `fill: "gradient"` surface renders exactly as before; four review
    lenses recommended it.
*   **Cons**: two gradient rules live side by side, and the `solid` end stays ungated and toward
    black or white.
*   **Reason for Rejection**: Rejected by author: the design system has no consumer that depends on
    the current look, so one rule for both variants (each toward the other) is worth the silent
    change. The shade stays only for surfaces without a tone.

#### A gradient from transparent to the tone

*   **Pros**: works on any background.
*   **Cons**: the ink changes meaning across the surface (page text at one end, tone text at the
    other).
*   **Reason for Rejection**: Rejected by author: replaced by a gradient between the solid and soft
    colors of one tone.

#### A short soft ramp capped at the `soft-hover` recipe (18% light, 39% dark), with `min(strength, 1)`

*   **Pros**: stays inside what the existing gate already proves (`-text` on `soft-hover` at 3:1).
*   **Cons**: the ramp is barely visible with the default mixes.
*   **Reason for Rejection**: Rejected by author after the measurement: a 25% step from soft toward
    the tone holds 3:1 on all 161 curated cases in both modes, so the longer ramp is safe on the
    curated themes. The new gate rows cover user themes.

#### A constant-lightness chroma ramp; the strong end only where no text sits; switching the ink with the paint

*   **Reason for Rejection** (review, inventive lens): the chroma ramp shows nothing on a gray tone
    (the default primary) and the gate cannot evaluate relative colors; `CardAction` sits at the
    right edge where the gradient ends; switching the ink needs `background-clip: text`, which
    breaks icons and `currentColor`.

#### A second theme field for the gradient distance

*   **Pros**: `gradientStrength` keeps working for old themes.
*   **Cons**: two fields for one knob (rule 14).
*   **Reason for Rejection**: Rejected by author: `gradientStrength` is replaced by `gradientMix`.

### Compatibility

#### A tolerant reader for `fill: "solid"` and `gradientStrength`

*   **Pros**: themes saved in the editor's browser storage, exported JSON and pasted CSS keep
    working; the emitte-ds fork is protected on a subtree merge.
*   **Cons**: legacy values stay in `ThemeInput` for at least a release; a rollback still wipes
    saved themes, because the old enum rejects `"flat"`.
*   **Reason for Rejection**: Rejected by author: there is no relevant consumer, so a one-time loss
    of a saved theme is accepted.

#### Rename only the editor label, keep `"solid"` in the schema

*   **Pros**: no breaking change (zoom-out lens).
*   **Cons**: the JSON, the CSS import and the guides keep the clash.
*   **Reason for Rejection**: Rejected by author: rename now.

#### Keep the CSS variable `--spotlight-gradient-strength` with the new unit

*   **Pros**: one fewer name in the CSS contract.
*   **Cons**: an old installed `spotlight.css` would read `25%` inside `20% * var(...)`, which is an
    invalid calc, and the whole `background-image` would drop.
*   **Reason for Rejection**: a new name (`--spotlight-gradient-mix`) makes old CSS ignore it.
    Decided in drafting as the only safe option.

### Decisions made in drafting

#### Rebuild the soft color from `--primary` when there is no tone class

*   **Pros**: `data-spotlight="soft"` on a raw element would look soft.
*   **Cons**: a ninth copy of the soft recipe; without `--tone-base` in the consumer's base style the
    whole `background-image` is invalid and nothing paints.
*   **Reason for Rejection**: Rejected by author: fall back to today's look, a visible failure
    instead of an empty one.

#### `spotlight?: boolean | "soft"` (no `"solid"` string)

*   **Pros**: one way to ask for solid.
*   **Cons**: `spotlight={x ? "soft" : true}` reads oddly; it breaks symmetry with the Button.
*   **Reason for Rejection**: Rejected by author: `"solid"` mirrors the Button. Accepted cost: `true`
    and `"solid"` mean the same thing.

#### A separate `checkSpotlightContrast` function

*   **Pros**: `checkContrast`, the palette and imported themes stay untouched; the editor would warn
    only when fill is `gradient`.
*   **Cons**: a second entry point, and the palette would not show the far end.
*   **Reason for Rejection**: Rejected by author: rows in `checkContrast` gate the curated themes
    with no test change and show the failure where authors already look. Accepted cost: themes
    imported from tweakcn or shadcn show spotlight rows even with no spotlight.

#### `StatCard` keeps `data-spotlight` and a story pattern

*   **Pros**: no new API (rule 14).
*   **Cons**: the stat's tone and the spotlight's tone are set in two places and can disagree.
*   **Reason for Rejection**: Rejected by author: a `spotlight` prop with a full tone map.

#### Sidebar accepts `soft` without a tone and documents the no-op

*   **Pros**: the Sidebar keeps the shared `SpotlightProps`.
*   **Cons**: a request for a tint silently does nothing.
*   **Reason for Rejection**: Rejected by author: the type refuses it.

#### Name the axis "base" or "surface"

*   **Reason for Rejection**: Rejected by author: "base" collides with `--tone-base`; "surface"
    collides with the `surface` prop of a child button. "Variant" is already the word in rule 15
    and `tones.md`.

#### A texture with fill `none`

*   **Cons**: needs `--spotlight-on` split in two; the texture would sit over the card's background
    with no band of color.
*   **Reason for Rejection**: Rejected by author: the texture shows with every fill except `none`,
    as today.

#### A `sidebar-brand` token for the sidebar's gradient end

*   **Reason for Rejection** (review, design and implementation-readiness lenses): costs rules 9
    and 10 across the 23 theme files; a per-use `--spotlight-gradient-to` needs no token. Deferred.

#### Gate only the soft end, or gate the solid end relative to its start

*   **Pros**: no curated theme changes (measured: the soft end passes 3:1 on all 322 cases).
*   **Cons**: the solid end stays below 3:1 in 56 cases, or a relative rule with no WCAG basis
    accepts 2.25:1.
*   **Reason for Rejection**: Rejected by author: gate both ends at 3:1 and fix the 19 themes.

--------------------------------------------------------------------------------

## Non-Functional Requirements

*   **Rollout and rollback.** Breaking for theme JSON, pasted theme CSS with
    `--spotlight-gradient-strength`, and the look of every `solid` gradient. A rollback of the site
    makes the old schema reject `"flat"` and `gradientMix`, so a theme saved after the deploy is
    dropped once more. Consumers move when they reinstall the spotlight style item; an old
    `spotlight.css` with new components renders `soft` as `solid` and keeps its own 20% shaded end.
*   **Visual change in 19 curated themes.** The tone colors that fail the new gate get darker (or
    lighter in dark mode), which changes every button, badge and border in those tones. 15 of the
    19 themes are third-party adaptations and are recorded as modified.
*   **Performance.** `checkContrast` gains 14 rows per mode. `iconMixFor` calls it up to about 100
    times per mode on import; the extra cost is two color mixes per row, negligible.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

### Measurement behind the theme fixes

Run on 2026-12-15 with `mixColors` and `contrastRatio` from `src/lib/theme/color.ts`, MIX 25%,
target 3:1, the theme's own `softMix` (none sets one), 23 themes × 7 gated tones × 2 modes:

*   `soft` end, `-text` ink: 0 failures in 322 cases.
*   `solid` end, `-foreground` ink: 56 failures (49 light, 7 dark) in 19 themes. Passing whole:
    `default`, `elegant-luxury`, `graphite`, `mono`. `default.json` passes, so `styles.css` does not
    change.
*   The largest MIX at which a theme passes untouched is 0% to 2% in 11 themes (`indigo`, `plum`,
    `kodama-grove`, `supabase`, `vintage-paper`, `cobalt`, `cosmic-night`, `northern-lights`,
    `ocean-breeze`, `nature`, `starry-night`): their tone already sits near 3.0:1 with its ink, so
    the fix has to move the tone, not the mix.
*   In every failure the ink is at a lightness extreme (white text on a mid tone in light mode; the
    dark `background` as `destructive-foreground` in dark mode), so changing `-foreground` cannot
    help. The fix moves the tone's lightness away from its ink.

### Fix rule for the curated themes (one-off, not committed)

For each failing (theme, mode, tone): change only the `L` of the tone's `oklch` value, in steps of
0.005, away from the ink's lightness, and stop at the first value where every `checkContrast` row of
that tone in that mode passes (the new end rows and the existing ones: tone against
`-foreground`, tone against the page, `-text` on soft and soft-hover, icons). `C` and `H` stay.
Where `primary` and `brand` had the same value, both move together and stay equal. The script lives
in the session scratchpad; the committed proof is `tests/themes.test.ts` passing.

### Pull requests (native `gh stack`, one commit each)

1.  **`feat(ui)!: rename the spotlight fill solid to flat and gradientStrength to gradientMix`.**
    Schema, theme CSS, import, editor, guides, tests. Independent of the rest.
2.  **`feat(ui)!: soft spotlight variant, gradient toward the other variant, end-contrast gate`.**
    `spotlight.css`, prop type, the three core components, the gate rows, the 19 theme fixes,
    guides, stories, generated registry. Depends on PR 1 (it reads `gradientMix`).
3.  **`feat(ui): spotlight prop on StatCard`.** Depends on PR 2.

### Target Files to Create/Modify

#### PR 1: rename and percentage

##### 1. `packages/ds/src/lib/theme/schema.ts` (Modify)

*   **Type / Scope**: Zod schema.
*   **Proposed Changes**: `fill: z.enum(["none", "flat", "gradient"])`. Replace `gradientStrength`
    with `gradientMix: Percent.refine(≤ 50%)` (optional), at the top level and in `sidebar`. Update
    the field comments ("how far the far end moves toward the other variant; unset = 25%").

##### 2. `packages/ds/src/lib/theme/css.ts` (Modify)

*   **Type / Scope**: theme to CSS variables.
*   **Proposed Changes**: in the variable list and in `spotlightVars`, emit
    `--spotlight-gradient-mix` and `--sidebar-spotlight-gradient-mix` with the value as written
    (`"25%"`), replacing the two `-strength` variables. `--spotlight-on` and
    `--spotlight-gradient` unchanged.

##### 3. `packages/ds/src/lib/theme/parse.ts` (Modify)

*   **Type / Scope**: CSS import (`spotlightFrom`).
*   **Proposed Changes**: return `"flat"` where it returned `"solid"`. Read `spotlight-gradient-mix`
    and `sidebar-spotlight-gradient-mix` with `parseFloat`, clamp to 0–50, and write back as
    `` `${n}%` ``. The old `-strength` variables are ignored (no reader, by decision).

##### 4. `packages/ds/src/styles/spotlight/spotlight.css` (Modify)

*   **Type / Scope**: published style item.
*   **Proposed Changes**: rename the internal `--spotlight-solid` layer to `--spotlight-flat`. The far
    end reads `MIX = var(--spotlight-mix, var(--spotlight-gradient-mix, 25%))` and mixes
    `var(--spotlight-tone) calc(100% - MIX)` with the shade (the pole arrives in PR 2). Update the
    header comment: `--spotlight-strength` becomes `--spotlight-mix`,
    `--spotlight-gradient-strength` becomes `--spotlight-gradient-mix`.

##### 5. `packages/ds/src/core/sidebar/sidebar.tsx` (Modify)

*   **Proposed Changes**: in `spotlightClassName`,
    `[--spotlight-mix:var(--sidebar-spotlight-gradient-mix)]` replaces the `--spotlight-strength`
    utility.

##### 6. `apps/web/src/theme-editor/spotlight-section.tsx` (Modify)

*   **Type / Scope**: editor control.
*   **Proposed Changes**: `FILLS = ["none", "flat", "gradient"]`. The two gradient sliders edit
    `gradientMix` and `sidebar.gradientMix`: range 0–50, step 1, shown as a percentage, default 25,
    the sidebar one falling back to the general value.

##### 7. `apps/web/src/theme-editor/i18n/en.ts` and `apps/web/src/theme-editor/i18n/pt-BR.ts` (Modify)

*   **Proposed Changes**: `spotlightFills: { none: "None", flat: "Flat", gradient: "Gradient" }`
    and "Nenhum / Chapado / Gradiente". Rename `spotlightGradientStrength` (and the sidebar key) to
    `spotlightGradientMix`: "Gradient mix" / "Mistura do gradiente". The note says the component
    picks the tone and the variant (solid or soft), and textures show with any fill but none.

##### 8. `apps/web/src/guides/theming.md` and `apps/web/src/guides/pt-BR/theming.md` (Modify)

*   **Proposed Changes**: lines 82–94: `fill` is `none`, `flat` or `gradient`; replace the
    `gradientStrength` paragraph with `gradientMix` (`"0%"` to `"50%"`, default `"25%"`, how far
    the far end moves toward the other variant; the sidebar and surfaces without a
    tone class move toward black or white as before); the sidebar paragraph names
    `--sidebar-spotlight-gradient-mix`. Add a "What changed" note: the two renames, that old theme
    JSON is rejected, and that the `solid` gradient now ends toward the soft color (PR 2 extends
    this note).

##### 9. `packages/ds/tests/lib/theme-spotlight.test.ts` (Modify)

*   **Type / Scope**: unit tests.
*   **Proposed Changes**: replace `fill: "solid"` with `"flat"` and `gradientStrength` with
    `gradientMix`. New cases: the schema rejects `fill: "solid"`, `gradientStrength`, and
    `gradientMix: "51%"`; `spotlightVars` emits `--spotlight-gradient-mix: 25%`; the CSS round trip
    (`spotlightVars` then `spotlightFrom`) returns `flat` and the same `gradientMix`.

##### 10. `packages/ds/tests/texture-svg.test.ts` and `apps/web/e2e/theme-editor.spec.ts` (Modify)

*   **Proposed Changes**: the `fill: "solid"` fixture becomes `"flat"`; the e2e selects "Flat" and
    moves the mix slider instead of the strength slider.

##### 11. `packages/ds/tests/spotlight-css.test.ts` (Modify)

*   **Proposed Changes**: update the pinned declaration list for the renamed variables.

#### PR 2: soft variant, gradient pole, gate, theme fixes

##### 12. `packages/ds/src/styles/spotlight/spotlight.css` (Modify)

*   **Proposed Changes**: in `[data-spotlight]`, add
    `--spotlight-pole: var(--tone-soft, var(--spotlight-shade))` and mix the far end with
    `var(--spotlight-pole)` instead of `var(--spotlight-shade)`. Add a flat rule after it (no
    nesting):
    `[data-spotlight="soft"] { --spotlight-tone: var(--tone-soft, var(--tone, var(--primary)));
    --spotlight-tone-foreground: var(--tone-text, var(--tone-foreground, var(--primary-foreground)));
    --spotlight-pole: var(--tone, var(--spotlight-shade)); }`. The `@supports` block is unchanged
    (it already derives the shade and the texture alpha from the ink). Rewrite the header comment
    as the contract: the attribute value picks the variant (`soft`, anything else solid); the four
    locals and what reads them; `--spotlight-gradient-to` overrides the far end; soft needs a tone
    class and falls back to solid without one.

##### 13. `packages/ds/tests/spotlight-css.test.ts` (Modify)

*   **Proposed Changes**: update the pinned key list and order of `@layer components` (new selector
    `[data-spotlight="soft"]`). New assertions: the soft rule never reads `var(--spotlight-tone)`
    (no cycle); every `var(--tone-*)` in it has a fallback; the far end contains
    `var(--spotlight-pole)` and no literal black or white outside the shade.

##### 14. `packages/ds/src/styles/spotlight/spotlight-props.ts` (Modify)

*   **Proposed Changes**: `SpotlightProps = { spotlight?: boolean | "solid" | "soft" }`;
    `SPOTLIGHT_VARIANTS = ["solid", "soft"] as const`; `spotlightAttr(value): "soft" | "" |
    undefined` (`"soft"` → `"soft"`; `true` or `"solid"` → `""`; otherwise `undefined`). This adds
    a value import to the three components; `tests/registry-import-names.test.ts` must accept it
    (the file name is unique, so it should).

##### 15. `packages/ds/src/core/card/card.tsx` and `packages/ds/src/core/dialog/dialog.tsx` (Modify)

*   **Proposed Changes**: `data-spotlight={spotlightAttr(spotlight)}`. The rest is unchanged: the
    default tone stays `primary`, and the padding, bleed and description color keep matching
    `[data-spotlight]` by presence. JSDoc mentions `spotlight="soft"`.

##### 16. `packages/ds/src/core/sidebar/sidebar.tsx` (Modify)

*   **Proposed Changes**: a local type
    `SidebarSpotlightProps = { spotlight?: boolean | "solid"; tone?: Tone } | { spotlight: "soft";
    tone: Tone }` replaces `SpotlightProps & { tone?: Tone }` on `Sidebar`. Both `data-spotlight`
    sites use `spotlightAttr`. In `spotlightClassName`: always add
    `[--spotlight-pole:var(--spotlight-shade)]`; with a tone, also add
    `[--tone-base:var(--sidebar)]`.

##### 17. `packages/ds/src/lib/theme/contrast.ts` (Modify)

*   **Type / Scope**: contrast gate.
*   **Proposed Changes**: `SPOTLIGHT_MIX_DEFAULT = 0.25` and `spotlightMixOf(theme, mode)` (the
    theme's `gradientMix` as a share, else the default). In `checkContrast`, for each of
    `GATED_TONES`: soft = `mixColors(softBase(colors), colors[tone], softMixOf(...), 6)`; row
    `spotlight-end(--<tone>)` = `mixColors(colors[tone], soft, mix, 6)` against
    `<tone>-foreground`, minimum 3; row `spotlight-soft-end(--<tone>)` = `mixColors(soft,
    colors[tone], mix, 6)` against `<tone>-text`, minimum 3. Rows present for every theme.

##### 18. `packages/ds/tests/lib/theme/contrast.test.ts` (Modify)

*   **Proposed Changes**: the 14 new rows exist for `DEFAULT_THEME` in each mode and pass; a theme
    with `gradientMix: "50%"` produces a different end than one without; `SPOTLIGHT_MIX_DEFAULT`
    equals the `25%` literal in `spotlight.css` (read as text, the way `TONE_MIX` pins `tone.ts`).

##### 19. The 19 failing theme files in `packages/ds/src/themes/` (Modify)

*   `amber-minimal`, `caffeine`, `catppuccin`, `claude`, `clean-slate`, `cobalt`, `cosmic-night`,
    `indigo`, `kodama-grove`, `modern-minimal`, `nature`, `northern-lights`, `ocean-breeze`,
    `plum`, `soft-pop`, `starry-night`, `supabase`, `vintage-paper`, `violet-bloom`.
*   **Proposed Changes**: the tone lightness changes from the fix rule above, only in the failing
    (mode, tone) pairs.

##### 20. `packages/ds/src/themes/THIRD_PARTY_NOTICES.md` (Modify)

*   **Proposed Changes**: a paragraph under "Changes made here" listing, per third-party theme, the
    tones whose lightness was adjusted so the spotlight gradient's far end keeps 3:1.

##### 21. `packages/ds/src/core/card/card.stories.tsx`, `packages/ds/src/core/dialog/dialog.stories.tsx`, `packages/ds/src/core/sidebar/sidebar.stories.tsx` (Modify)

*   **Proposed Changes**: one `Soft` story each (`spotlight="soft"`, with `withSpotlightTheme`). The
    card story file also gets `SpotlightMatrix` (`tags: ["!autodocs"]`): every tone × solid/soft,
    plus a raw `data-spotlight="soft"` without a tone class, for the author's visual check in light
    and dark. Its `play` reads the computed `background-image` of a soft header and asserts that it
    is not `none`. The sidebar story shows `tone` with `soft`.

##### 22. `packages/ds/src/core/card/meta.json`, `packages/ds/src/core/dialog/meta.json`, `packages/ds/src/core/sidebar/meta.json`, `packages/ds/src/styles/spotlight/meta.json` (Modify)

*   **Proposed Changes**: descriptions mention `spotlight="soft"` (sidebar: only with a `tone`).

##### 23. `apps/web/src/site/i18n/items-pt-BR.json`, `apps/web/src/site/i18n/stories-pt-BR.json`, `apps/web/src/site/i18n/story-text-en.json`, `apps/web/src/site/i18n/story-text-pt-BR.json` (Modify)

*   **Proposed Changes**: pt-BR descriptions and story text for the new stories, as
    `tests/site-translations.test.ts` requires. "Gradiente" replaces "degradê" in the spotlight
    description.

##### 24. `apps/web/src/guides/tones.md`, `apps/web/src/guides/pt-BR/tones.md`, `theming.md` (en and pt-BR) (Modify)

*   **Proposed Changes**: `tones.md` line 32: spotlight surfaces take the component's tone and
    variant (`solid` or `soft`); the default tone is `primary` on both variants, unlike the
    Button's soft; `true` and `"solid"` are the same value. `theming.md`: the gradient's far end
    moves toward the other variant, `soft` needs a tone class, the sidebar (with or without a tone) keeps
    black or white, and the gate checks the ink at the far end at 3:1. Extend the "What changed"
    note with the new `solid` end and the 19 theme adjustments.

##### 25. `apps/web/src/theme-editor/showcase.tsx` and `apps/web/src/theme-editor/i18n/showcase-en.ts`, `showcase-pt-BR.ts` (Modify)

*   **Proposed Changes**: a third sample in `SpotlightCard`: `<CardHeader spotlight="soft"
    tone="info">` with its title text in both languages.

##### 26. `packages/ds/registry.json` and `apps/web/public/r/*.json` (Regenerate)

*   **Proposed Changes**: `pnpm --filter @fma-ds/ds build`; never edited by hand.

#### PR 3: `StatCard`

##### 27. `packages/ds/src/blocks/stat-cards/stat-cards.tsx` (Modify)

*   **Type / Scope**: block.
*   **Proposed Changes**:
    *   `STAT_TONE: Record<StatTone, Tone>` (`default` → `primary`, `muted` → `neutral`, the rest by
        name), so a new stat tone fails the type check until it is mapped.
    *   `StatCard`, `StatCardButton`, `StatCardLink` and `StatCardToggle` accept `SpotlightProps`;
        with it set they add `toneVariants[STAT_TONE[tone ?? "default"]]` and
        `data-spotlight={spotlightAttr(spotlight)}`. The existing `data-spotlight:text-[...]`
        class already sets the ink.
    *   States: `bg-accent` stays (visible when the fill is `none`, since the images are then
        transparent). Each state also adds an inset shadow, which paints above the background
        images and composes with the ring: hover
        `inset-shadow-[0_0_0_999px_color-mix(in_oklab,currentColor_calc(var(--spotlight-on,0)*8%),transparent)]`,
        pressed and selected at 14%. With the fill off the shadow is transparent. The percentages
        are tuned by eye in the story.
    *   `StatIcon` on a spotlight card: its `--tone-soft` becomes
        `color-mix(in oklab, <toneSurface value for the variant> calc(var(--spotlight-on,0)*100%),
        <today's tile color>)`, so the tile uses `toneSurface.soft`'s backdrop on a soft card,
        `toneSurface.solid`'s shaded soft on a solid card, and today's color when the fill is
        `none`. The variant reaches `StatIcon` through `group-data-[spotlight=soft]/stat:` classes
        (literal strings), not context.
    *   `StatLabel` and `StatValue`: on a spotlight card their color is
        `color-mix(in oklab, var(--spotlight-tone-foreground) calc(var(--spotlight-on,0)*100%),
        <today's color>)`, the `card.tsx` pattern.

##### 28. `packages/ds/src/blocks/stat-cards/stat-cards.stories.tsx` (Modify)

*   **Proposed Changes**: the `Spotlight` story becomes `<StatCard tone="success" spotlight>`
    (drops `toneVariants.success` and the `text-current` workaround). New `SoftSpotlight` story with
    a `StatCardToggle` group, so hover and selected states are visible; `play` checks that the
    selected card's computed `box-shadow` contains an inset layer.

##### 29. `packages/ds/src/blocks/stat-cards/meta.json`, `apps/web/src/site/i18n/*` (Modify)

*   **Proposed Changes**: description mentions `spotlight` and `spotlight="soft"`; pt-BR texts for
    the new story.

##### 30. `packages/ds/registry.json` and `apps/web/public/r/*.json` (Regenerate)

### Verification Plan

*   **Per change**: `pnpm check:changed` (Biome, type-check, unit, Storybook interaction tests of the
    touched items).
*   **Unit**: `pnpm test`, in particular `tests/themes.test.ts` (the 23 themes pass the new rows),
    `tests/lib/theme/contrast.test.ts`, `tests/lib/theme-spotlight.test.ts`,
    `tests/spotlight-css.test.ts`, `tests/tone-variants.test.ts`,
    `tests/registry-import-names.test.ts`, `tests/theme-editor-coverage.test.ts`,
    `tests/site-translations.test.ts`.
*   **Type check**: `pnpm type-check`. A compile-time check in the sidebar story file
    (`// @ts-expect-error` on `<Sidebar spotlight="soft">` without a tone).
*   **Storybook**: `pnpm --filter @fma-ds/ds test:storybook` for card, dialog, sidebar and
    stat-cards. The author reviews `SpotlightMatrix` and `SoftSpotlight` by eye in light and dark,
    with the texture on (CI does not run these).
*   **E2E**: `pnpm --filter web test:e2e` (the editor round trip with `flat` and the mix slider),
    because the change reaches the editor and shared theme code.
*   **Before each commit**: `pnpm verify`, with `registry.json` and `public/r` regenerated and
    included.
*   **Manual compatibility check**: an old `spotlight.css` (from `main`) with the new components
    renders `spotlight="soft"` as solid.

--------------------------------------------------------------------------------

*Drafted with EGM*
