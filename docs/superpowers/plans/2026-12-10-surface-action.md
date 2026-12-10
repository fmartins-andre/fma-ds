# Controles sobre a superfície do tom (`surface`): plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** prop `surface` (`page` | `solid` | `soft`) no Button e no Toggle para usar um controle do tom X sobre a superfície do mesmo tom.

**Architecture:** um derivado de tema `--<tom>-shade` (calculado em `lib/theme/css.ts`, como `--tone-base`) dá a direção do hover sobre a cor cheia; `lib/tone.ts` ganha `toneSurface`, classes genéricas que reatribuem as `--tone-*`; Button e Toggle aplicam `toneSurface[surface]` depois do tom.

**Tech Stack:** TypeScript, Tailwind v4, class-variance-authority, `cn`, vitest, Storybook.

**Spec:** `docs/superpowers/specs/2026-12-10-surface-action-design.md`

## Global Constraints

- Branch `docs/surface-action`; um commit no fim (fluxo do `AGENTS.md`), `pnpm check:changed` a cada task, `pnpm verify` antes do commit.
- Classes de `tone.ts` literais (Tailwind não gera classe montada); espaços como `_` dentro de `[...]`.
- `--<tom>-shade` não entra em `COLOR_TOKENS`, `required-tokens.ts` nem no editor: é derivado, como `--tone-base`.
- Percentuais: soft/solid 15 % e 25 % de `--tone-shade`; hover outline/ghost/solid 12 %; linha 45 % de `--tone-foreground`; solid invertido hover 15 % de `--tone`; soft/soft hover `0.4 × --tone-soft-mix` (10 % claro / 28 % escuro de fallback).
- Fallback do shade: `var(--tone-shade,var(--tone-foreground))`.
- Texto novo de story entra em `apps/web/src/site/i18n/story-text-pt-BR.json` e `story-text-en.json` (`tests/site-translations.test.ts`).
- Regenerar `registry.json` e `apps/web/public/r` com `pnpm --filter @fma-ds/ds build` e commitar juntos.

## Review Focus

- `surface="page"` (e ausente) não muda nenhuma classe de hoje: Button/Toggle idênticos ao `main`.
- Modo escuro: as variáveis de `toneSurface` precisam vencer as `dark:[--tone-soft…]` do `toneVariants` (o `cn` só deduplica com o mesmo modificador).
- `className` do consumidor continua vencendo `toneSurface` (vem por último no `cn`).
- Tema sem `--<tom>-shade` (CSS antigo instalado): cai no véu do `-foreground`, nunca em `transparent`.
- Tom no extremo (brand `#171717` com texto branco): shade = `-foreground`, hover visível.

---

### Task 1: derivado `--<tom>-shade`

**Files:**
- Modify: `packages/ds/src/lib/theme/contrast.ts` (ao lado de `softBase`)
- Modify: `packages/ds/src/lib/theme/css.ts` (`THEME_VARS`, `modeThemeVars`)
- Modify: `packages/ds/src/styles.css` (`:root` e `.dark`, depois de `--tone-base`)
- Test: `packages/ds/tests/lib/tone.test.ts`, `packages/ds/tests/lib/theme/css.test.ts`

**Interfaces:**
- Produces: `toneShade(colors: ThemeColors, tone: GatedTone): string` (cor em `oklch(...)`, 3 casas, como `mixColors`); variáveis CSS `--brand-shade`, `--primary-shade`, `--neutral-shade`, `--success-shade`, `--warning-shade`, `--info-shade`, `--destructive-shade`.

- [ ] **Step 1: testes que falham** (em `describe("toneShade")` de `tests/lib/tone.test.ts`)
  - `"is black when the foreground is lighter than the tone"`: `toneShade({...DEFAULT_THEME.light, info: "#155dfc", "info-foreground": "#ffffff"}, "info")` tem lightness OKLCH `0`.
  - `"is white when the foreground is darker"`: tom `#f59e09`, foreground `#000000` → lightness `1`.
  - `"falls back to the foreground at an extreme"`: tom `#171717`, foreground `#ffffff` → igual a `toOklch("#ffffff")`.
  - `"is set for every tone in every theme var block"`: `modeThemeVars(DEFAULT_THEME, mode)["--<t>-shade"] === toneShade(DEFAULT_THEME[mode], t)` para os 7 tons e os 2 modos.
  - `"styles.css carries the default theme's shades"`: `parseCssVars(STYLES)` light/dark `"<t>-shade"` igual a `toneShade(DEFAULT_THEME[mode], t)`.
  - Em `css.test.ts`, o teste "only the tone and input settings are non-color declarations of .dark" passa a esperar também os 7 `<t>-shade`, na ordem em que ficarem no `.dark`.
- [ ] **Step 2:** `pnpm --filter @fma-ds/ds exec vitest run --project unit tests/lib/tone.test.ts tests/lib/theme/css.test.ts` → FAIL (`toneShade` não existe).
- [ ] **Step 3: implementar.** Regra: `away` = `#000000` se `contrastRatio`-luminância do foreground > a do tom, senão `#ffffff`; se `contrastRatio(tom, mixColors(tom, away, 0.12)) < 1.1`, devolve o foreground; senão `away` — todos em `toOklch`. `modeThemeVars` grava os 7 logo após `--tone-base`; `THEME_VARS` ganha os 7 nomes. Valores do `styles.css`: rodar `toneShade` no default (o teste mostra o esperado).
- [ ] **Step 4:** mesmo comando → PASS; `pnpm check:changed --no-stories` verde (o `themes.test.ts` não deve reclamar: não é token).

### Task 2: `toneSurface` em `lib/tone.ts`

**Files:**
- Modify: `packages/ds/src/lib/tone.ts`
- Test: `packages/ds/tests/lib/tone.test.ts`

**Interfaces:**
- Consumes: `--<tom>-shade` (Task 1).
- Produces: `SURFACES = ["page", "solid", "soft"] as const`, `type Surface`, `toneSurface: Record<Surface, string>`; `toneVariants[t]` passa a declarar `[--tone-shade:var(--<t>-shade)]`.

- [ ] **Step 1: testes que falham** (`describe("toneSurface")`)
  - `"page adds nothing"`: `toneSurface.page === ""`.
  - `"every tone declares its shade"`: `toneVariants[t]` contém `[--tone-shade:var(--${t}-shade)]`.
  - `"solid takes text, icon, line, hover and soft from the foreground and the shade"`: `toneSurface.solid` contém `[--tone-text:var(--tone-foreground)]`, `[--tone-icon:var(--tone-foreground)]`, `[--tone-line:color-mix(in_oklab,var(--tone),var(--tone-foreground)_45%)]`, `[--tone-hover:color-mix(in_oklab,var(--tone),var(--tone-shade,var(--tone-foreground))_12%)]`, `[--tone-soft:…_15%)]`, `[--tone-soft-hover:…_25%)]`.
  - `"overrides every variable toneVariants sets under dark:"`: para cada classe `dark:[--X:` de `toneVariants.brand` cujo `--X` está em `toneSurface.solid`/`soft`, existe `dark:[--X:` no mesmo `toneSurface`.
  - `"soft lifts the soft back to the base"`: `toneSurface.soft` contém `[--tone-soft:var(--tone-base,var(--background))]`, `[--tone-hover:var(--tone-base,var(--background))]` e `calc(var(--tone-soft-mix,10%)_*_0.4)` / `calc(var(--tone-soft-mix,28%)_*_0.4)` em `--tone-soft-hover`.
  - `"wins over the tone in cn"`: `cn(toneVariants.brand, toneSurface.solid)` não contém mais `[--tone-text:var(--brand-text)]` nem `dark:[--tone-soft:color-mix(in_oklab,var(--brand)`.
  - Estender os testes existentes "emits no raw spaces" e o de literais para `toneSurface`.
- [ ] **Step 2:** `vitest run tests/lib/tone.test.ts` → FAIL.
- [ ] **Step 3:** implementar; comentário de uma linha dizendo por que o solid invertido não está aqui (ciclo `--tone` ↔ `--tone-foreground`).
- [ ] **Step 4:** PASS.

### Task 3: `surface` no Button

**Files:**
- Modify: `packages/ds/src/core/button/button.tsx`, `meta.json`, `button.stories.tsx`
- Modify: `apps/web/src/site/i18n/story-text-pt-BR.json`, `story-text-en.json`
- Test: `packages/ds/tests/tone-variants.test.ts` (`describe("Button")`)

**Interfaces:**
- Consumes: `Surface`, `toneSurface` (Task 2).
- Produces: `ButtonVariantProps.surface?: Surface` em `Button`, `LinkButton`, `buttonVariants`; `data-surface` no elemento.

- [ ] **Step 1: testes que falham**
  - `"page is today's button"`: `buttonVariants({ variant, tone })` igual a `buttonVariants({ variant, tone, surface: "page" })` nas 4 variantes.
  - `"solid on solid inverts"`: `buttonVariants({ variant: "solid", tone: "brand", surface: "solid" })` contém `bg-(--tone-foreground)`, `text-(color:--tone)`, `hover:bg-[color-mix(in_oklab,var(--tone-foreground)_85%,var(--tone))]` e não contém `bg-(--tone) `.
  - `"other variants on a surface take toneSurface"`: `buttonVariants({ variant: "ghost", tone: "info", surface: "soft" })` contém `[--tone-hover:var(--tone-base,var(--background))]`.
  - `"className still wins"`: `buttonVariants({ surface: "solid", className: "[--tone-text:red]" })` termina com `[--tone-text:red]` e não contém `[--tone-text:var(--tone-foreground)]`.
  - Render: `<Button tone="brand" surface="solid">` tem `data-surface="solid"`; sem a prop, `data-surface="page"`.
- [ ] **Step 2:** `vitest run tests/tone-variants.test.ts` → FAIL.
- [ ] **Step 3:** `surface` como variant do cva (`page: ""`, `solid: ""`, `soft: ""`) com `compoundVariants: [{ variant: "solid", surface: "solid", class: … }]`; `cn(buttonCva(...), toneVariants[tone], toneSurface[surface], className)`.
- [ ] **Step 4:** story `OnSurface`: `Alert variant="solid" tone="brand"` com `Button tone="brand" surface="solid"` (solid) e `variant="ghost"`; `Alert variant="soft" tone="warning"` com `variant="soft"` e `variant="outline"` `surface="soft"`. Textos nos dois dicionários. `meta.json`: uma frase sobre `surface` no `description`.
- [ ] **Step 5:** `pnpm check:changed` (inclui Storybook do button) verde.

### Task 4: `tone` e `surface` no Toggle

**Files:**
- Modify: `packages/ds/src/core/toggle/toggle.tsx`, `meta.json`, `toggle.stories.tsx`, dicionários de story
- Test: `packages/ds/tests/tone-variants.test.ts` (novo `describe("Toggle")`)

**Interfaces:**
- Consumes: `Tone`, `toneVariants`, `Surface`, `toneSurface`.
- Produces: `Toggle` aceita `tone?: Tone` (padrão `"neutral"`) e `surface?: Surface`; `data-tone`, `data-surface`.

- [ ] **Step 1: testes que falham**
  - `"page and neutral are today's toggle"`: classes de `toggleVariants({})` iguais às de hoje (snapshot da string atual, colada no teste).
  - `"tone feeds the tone variables"`: `toggleVariants({ tone: "brand" })` contém `[--tone:var(--brand)]`.
  - `"on a surface the text and pressed state come from the tone"`: `toggleVariants({ tone: "brand", surface: "solid" })` contém `text-(color:--tone-text)`, `aria-pressed:bg-(--tone-soft-hover)` e não contém `aria-pressed:bg-accent`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** implementar com `compoundVariants` para `surface: ["solid", "soft"]`; o `toneVariants.neutral` fixo vira `toneVariants[tone]`.
- [ ] **Step 4:** story `OnSurface` (toggles numa faixa `brandSurface`), textos nos dicionários, `meta.json`.
- [ ] **Step 5:** `pnpm check:changed` verde.

### Task 5: guia e fechamento

**Files:**
- Modify: `apps/web/src/guides/tones.md`, `apps/web/src/guides/pt-BR/tones.md`

- [ ] **Step 1:** seção "On the tone's own surface" / "Sobre a superfície do tom": quando usar (ação dentro de Alert, CTA no card da marca), a tabela das receitas do spec resumida, o exemplo do Alert, e "só o mesmo tom".
- [ ] **Step 2:** `pnpm verify` verde; `pnpm --filter @fma-ds/ds test:storybook` só se o `check:changed` tiver pulado algo.
- [ ] **Step 3:** conferir no Storybook (claro e escuro, tema default e um tema de brand clara) que `OnSurface` bate com a bancada.
- [ ] **Step 4:** um commit `feat(ui): surface prop for controls on their tone's surface` com spec, plano, fonte e gerados; push; PR contra `main`.
