A theme is a set of CSS variables in `:root` (light) and `.dark` (dark): colors, radius, fonts, spacing and shadows. Components never hard-code a color or derive one from another; they read these variables, so changing a theme restyles everything at once.

## Install a theme

Every curated theme is a registry item. Installing one writes its variables into your stylesheet, replacing the ones there:

```bash
npx shadcn@latest add @fma-ds/theme-<name>
```

Theme fonts come along as `@fontsource` packages. Every theme has both palettes; see [Dark mode](/docs/dark-mode) for switching between them.

## The tokens

Colors come in pairs: a surface and the text that goes on it.

| Tokens | For |
| --- | --- |
| `background`, `foreground` | The page and its text |
| `card`, `popover` (+ `-foreground`) | Raised surfaces |
| `primary` | The main color: main actions, selection, focus |
| `brand` | A second identity color, for announcements and labels, never for status |
| `neutral` | The neutral tone: quiet actions, neutral badges and the hover of neutral controls |
| `success`, `warning`, `info`, `destructive` | Status |
| `muted`, `muted-foreground` | Quiet static surfaces (zebra rows, footers, skeletons) and secondary text. Never hover, focus or selection |
| `accent`, `accent-foreground` | The highlighted item in a collection: menu, listbox, calendar, table row |
| `border`, `input`, `ring` | Lines; field borders (the same value as `border` unless you change it) and, by `--input-mix`, the field fill; the focus ring |
| `sidebar-*` | The sidebar's own palette |

Each tone (`primary`, `brand`, `neutral` and the four statuses) has three tokens:

- `--<tone>`: the color itself, for fills, borders and icons.
- `--<tone>-foreground`: text on the solid color. On a saturated color it is usually the page background, but a light yellow `warning` can take dark text instead.
- `--<tone>-text`: text in the tone, on the page or on the soft tint. It is the tone moved toward `--foreground` until it is readable.

`--neutral` starts as the muted text color, with `--background` as its `-foreground` and `--foreground` as its `-text`. Its soft tint and hover are mixed from it like any other tone, so they follow your background in every theme. One difference: a neutral outline uses `--border`, so it matches the inputs. See [Tones and variants](/docs/tones) for how components use them.

`bg-neutral` and `text-neutral` are the theme token. Tailwind's `neutral-50` to `neutral-950` are a separate, fixed palette that ignores your theme: fma-ds components never use it, or any other fixed gray (`gray`, `zinc`, `slate`, `stone`). DaisyUI also defines `--color-neutral`; if you use both, whichever stylesheet loads last wins.

### Settings

| Setting | Variable | Default |
| --- | --- | --- |
| Radius | `--radius` | per theme |
| Fonts | `--font-sans`, `--font-serif`, `--font-mono`, `--font-heading` | Tailwind's |
| Spacing | `--spacing` | `0.25rem` |
| Letter spacing | `--tracking-normal` | `0` |
| Shadows | `--shadow-*` | per theme |
| Icon mix | `--tone-icon-mix` | `42%`: how far icons and dots move from the tone toward its `-text` |
| Soft mix | `--tone-soft-mix` | `10%` light, `28%` dark: the strength of soft tints |
| Tone base | `--tone-base` | derived: a gray with the card's lightness and no hue, what soft tints, outline borders and solid hovers mix with |
| Input mix | `--input-mix` | `0%` light, `30%` dark: the share of `--input` in the field fill (`bg-input-background`) |

## Customize it

The theme editor at [/themes](/themes) is the easiest way. Load a curated theme or import your own (a shadcn `styles.css`, a tweakcn theme or a theme item URL), then edit the colors of each mode, the fonts, radius, spacing, shadows and tone mixes, with the components previewed live. Every color pair shows its contrast and fails below the minimum. Next to each `-text` token, **Derive from tone** recalculates it after you change the tone. Export the result as a registry item to install with `shadcn add`, or as CSS to paste.

When you import a theme that lacks fma-ds tokens, such as one from tweakcn, the missing status colors come from the default theme, the neutral tone starts at the muted text, and the editor derives the `-text` tokens and the icon mix so that they pass the contrast check.

You can also edit the variables by hand. Change the tone and its `-text` together, in both modes:

```css
:root {
  --primary: oklch(0.55 0.2 260);
  --primary-foreground: oklch(0.98 0 0);
  --primary-text: oklch(0.45 0.18 260);
}
.dark {
  --primary: oklch(0.7 0.15 260);
  --primary-foreground: oklch(0.15 0 0);
  --primary-text: oklch(0.8 0.1 260);
}
```

Keep these contrast minimums, which the curated themes meet:

- 4.5:1 for body text, including `-text` on the page and on the soft tint.
- 3:1 for every solid color with its `-foreground`, and for icons and borders against the page.

## Spotlight

A theme can fill the surfaces a component marks as spotlight (dialog and card headers, the sidebar), with a flat color or a gradient and an optional texture. In the theme JSON:

```json
{ "spotlight": { "fill": "gradient", "texture": "waves" } }
```

- `fill` is `none` (the default), `flat` or `gradient`. With `none` nothing changes: no color, padding, margin, border or radius. Textures only show with a fill.
- `texture` is the name of a catalog texture, or `{ "svg": "...", "size": "16px 16px" }` for your own (the editor's **Import SVG** builds it).
- `textureOpacity` (optional, `{ "light": 1, "dark": 1 }`, each `0` to `4`) multiplies the texture opacity each surface sets, on light and on dark surfaces: a dark texture on a light sidebar stands out more than a light one on a dark header, so the two are tuned apart. Surfaces in between blend the two by their text lightness (browsers without relative colors use the average).
- `textureRotate` (optional, `-180` to `180` degrees) turns the texture's pattern on every spotlight surface, sidebar included, without moving where it sits or fades. Turned, the texture becomes an SVG pattern covering the whole surface (`--spotlight-texture-size: 100% 100%`), so any angle tiles without seams.
- `gradientRotate` (optional, `-180` to `180` degrees) turns every surface's gradient by that much, on top of its own angle. Every gradient starts at the surface color: headers end on the right, the sidebar at the bottom.
- `gradientMix` (optional, `"0%"` to `"50%"`, default `"25%"`) is how far the gradient's far end moves toward the component's other variant: a `solid` surface (the full tone) ends toward the tone's soft color, a `soft` surface ends toward the full tone. Any surface without a tone class ends toward black or white instead (darker on light surfaces, lighter on dark ones), and so does the sidebar, unless its `tone` sends the end toward `sidebar-primary` or `primary` (the global one). The contrast check tests the text at the far end, at 3:1, at the theme's own mix.
- `sidebar` (optional) gives the sidebar its own `gradientRotate`, `gradientMix` and `textureOpacity` (here one number, `0` to `4`, since the sidebar is one surface). Each one left out follows the general setting. In the CSS they are `--sidebar-spotlight-gradient-rotate`, `--sidebar-spotlight-gradient-mix` and `--sidebar-spotlight-texture-opacity`.
- The theme never picks the tone or the variant. The component, or whoever composes it, does.

What changed: the fill `solid` is now `flat`, and `gradientStrength` (a multiplier) is now `gradientMix` (a percentage, `--spotlight-gradient-mix` in the CSS). Theme JSON with the old values no longer parses. A `solid` surface's gradient now ends toward the tone's soft color instead of toward black or white, and the tones of 20 curated themes got a little darker (or lighter in dark mode) so the text keeps 3:1 at that end.

Mark a surface with the `spotlight` prop on `DialogHeader`, `CardHeader` and `Sidebar` (plus `tone`), or with `data-spotlight` and a tone class on anything else:

```tsx
<CardHeader spotlight tone="success" />
<CardHeader spotlight="soft" tone="info" />
<CardHeader spotlight="ghost" tone="warning" />
<div data-spotlight="soft" className={toneVariants.info}>...</div>
```

The spotlight CSS comes with `DialogHeader`, `CardHeader` and `Sidebar` when you install them; for a bare `data-spotlight`, install it with `npx shadcn@latest add @fma-ds/spotlight`.

The component picks the variant: `spotlight` (or `"solid"`) paints the full tone with its `-foreground`, `spotlight="soft"` the tone's soft tint with its `-text`, `spotlight="ghost"` keeps the component's own background, with the `-text` and the gradient ending on the soft tint (the flat fill shows only the texture). `soft` needs a tone class: a bare `data-spotlight="soft"` without one looks like `solid`. Without a tone it is `primary`; a `Sidebar` always paints its own colors and has no `soft`: its `tone` (`sidebar-primary` or `primary`) only picks where the gradient ends. The spotlight CSS lives in `@layer components`, so a utility on the same element wins over it: don't give a spotlight element its own `text-*`. `Card` and `StatCard` set their own text color; for other components with a text color of their own, override it yourself.

On a `solid` spotlight with a fill, a ghost `Button` rests in the surface's text color and, on hover, shows a light chip in its own tone (a destructive action turns red); a `DescriptionTerm` reads that text color at 75% and a `DescriptionDetails` at full strength. Both read two inherited variables the spotlight sets: `--ghost-ink` (the text color) and `--ghost-ink-on` (`0` to `1`). A `soft` or `ghost` spotlight, and any surface inside that paints its own background (`bg-background`, `bg-card`, `bg-popover`, `bg-input-background`, `bg-sidebar`), set `--ghost-ink-on: 0` for what they hold; give a surface of your own `[--ghost-ink-on:0]` when it uses another background. To read the text color in a component of yours: `color-mix(in oklab, var(--ghost-ink, transparent) calc(var(--ghost-ink-on, 0) * 100%), <its usual color>)`.

Override locally with CSS variables on the element or a parent: `--spotlight-angle`, `--spotlight-gradient-from`, `--spotlight-gradient-mid`, `--spotlight-gradient-to`, `--spotlight-texture-opacity` and `--spotlight-fade`.

To add a texture, put a black SVG in `src/textures/<name>.svg` with a `<name>.meta.json` (`title`, `size`, `source`; third-party ones also need `origin` and a line in `THIRD_PARTY_NOTICES.md` with the license). The distribution's `distribution.json#textures` (`"*"` by default, or a list of names) says which are published.

The spotlight CSS itself is a CSS item (`registry:style`): a folder `src/styles/<name>/` with `<name>.css`, `meta.json` and, optionally, `<name>-props.ts`. `shadcn add` merges it into your global CSS.

## Coming from shadcn

fma-ds themes use the shadcn token names and add `brand`, `neutral`, the statuses and the `-text` tokens. They don't define `--secondary` or `--invert`. A stock shadcn theme lacks the fma-ds tokens, so fma-ds components need an fma-ds theme, or a theme imported into the editor and exported again. An official shadcn component that uses `bg-secondary` needs that token added to your theme, or a switch to the muted family or a tone. Official components also hover neutral controls with `bg-muted`; in fma-ds, `muted` is static, so give them the neutral tone (`toneVariants.neutral` with `hover:bg-(--tone-hover)`).
