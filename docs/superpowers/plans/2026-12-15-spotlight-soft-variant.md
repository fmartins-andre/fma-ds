# Spotlight `soft`, preenchimento `flat` e gradiente até a outra variante: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o componente escolhe a variante do spotlight (`solid` | `soft`) e o tema escolhe só o preenchimento (`none` | `flat` | `gradient`) e a textura; o gradiente de cada variante termina em direção à outra, com um gate de contraste 3:1 no fim; o `StatCard` ganha o spotlight `soft`.

**Architecture:** `spotlight.css` mapeia a variante para quatro variáveis locais (`--spotlight-tone`, `--spotlight-tone-foreground`, `--spotlight-pole`, mix) numa regra `[data-spotlight]` e numa regra plana `[data-spotlight="soft"]`; preenchimento, gradiente, textura e texto só leem as locais. O tema emite `--spotlight-gradient-mix` (porcentagem, máx. 50%). `checkContrast` ganha duas linhas por tom gateado, calculadas no mix do próprio tema.

**Tech Stack:** CSS (Tailwind v4, `@layer components`), React, react-aria-components, zod, vitest, Storybook (testes de interação), Playwright (e2e do editor).

**Spec:** [2026-12-15-spotlight-soft-variant-design.md](../specs/2026-12-15-spotlight-soft-variant-design.md). É a autoridade: ler junto, em especial "The CSS core", "The contrast gate", "Components" e "Detailed Implementation Plan" (os itens 1–30 citados abaixo são de lá).

## Global Constraints

- Regras de `packages/ds/AGENTS.md`, em especial 1 (gerados), 9/10 (temas e editor), 14 (sem API redundante) e 15 (variante × tom). Classes Tailwind literais, nunca montadas.
- Quebra **sem leitor de compatibilidade**: `fill: "solid"` e `gradientStrength` são rejeitados; JSON antigo no `localStorage` cai no tema padrão (já acontece por `ThemeSchema.safeParse` em `apps/web/src/site/theme.ts`, nada a mudar).
- `gradientMix`: string `Percent` (`"25%"`), máximo `50%`, padrão `25%` (no CSS e em `SPOTLIGHT_MIX_DEFAULT = 0.25`). O mesmo para `sidebar.gradientMix`.
- Variáveis novas: `--spotlight-gradient-mix`, `--sidebar-spotlight-gradient-mix`, `--spotlight-mix` (local, substitui `--spotlight-strength`), `--spotlight-pole`, `--spotlight-flat` (substitui `--spotlight-solid`). `--spotlight-on` e `--spotlight-gradient` não mudam.
- `spotlight?: boolean | "solid" | "soft"`; `true` e `"solid"` são o mesmo valor. Tom padrão `primary` nas duas variantes (não `defaultTone("soft")`).
- Sidebar: sempre termina no shade (preto/branco); `soft` só com `tone` (o tipo recusa sem).
- Gate: 3:1 nas linhas `spotlight-end(--<tone>)` e `spotlight-soft-end(--<tone>)`, para todo tema, qualquer `fill`.
- Textos de site, editor, guias e stories em en **e** pt-BR. "Gradiente" em pt-BR (não "degradê"). Repositório público: nenhum nome de projeto privado.
- Três PRs num stack nativo (`gh stack`), **um commit por PR, no fim do PR** (fluxo do `AGENTS.md`); entre tarefas, `pnpm check:changed`. `docs/handoff.md`, `concepts_brief.md` e `design_draft.md` não entram nos commits.
- Branches a partir da `main` atualizada: `feat/spotlight-fill-flat` (PR 1), `feat/spotlight-soft-variant` (PR 2), `feat/stat-card-spotlight` (PR 3).

### Pontos sinalizados (o design não decide; este plano escolhe o mínimo)

1. **Rejeitar `gradientStrength`**: o zod descarta chaves desconhecidas, então o teste do design ("o schema rejeita `gradientStrength`") só passa com `.strict()` em `ThemeSpotlightSchema` e no objeto `sidebar`. O plano aplica `.strict()` só nesses dois objetos.
2. **`spotlightMixOf(theme)`** sem `mode`: `gradientMix` não varia por modo, e um parâmetro não usado cai no lint. O design escreve `spotlightMixOf(theme, mode)`.
3. **`tests/spotlight-css.test.ts` não fixa declarações**, só seletores; no PR 1 basta um teste novo dos nomes renomeados (item 11 do design).

## Review Focus

- `data-spotlight="soft"` num elemento **sem classe de tom** deve pintar igual ao `solid` (primary), nunca vazio. → Tarefa 8, `play` do `SpotlightMatrix`.
- Tema **sem spotlight** (ou `fill: "none"`): `spotlight="soft"` não muda nada (cor = a do header comum). → Tarefa 8, story `ShouldSoftSpotlightStayOffWithoutTheme`.
- CSS colado com `--spotlight-gradient-mix: 80%` ou `abc`: limita a `50%` / ignora, sem quebrar o import. → Tarefa 1, teste de `parseThemeCss`.
- `<Sidebar spotlight="soft">` sem `tone` é erro de tipo; `<Sidebar spotlight>` segue sólido. → Tarefa 5, `@ts-expect-error` na story.
- `StatCardToggle` selecionado num card spotlight: o estado continua visível com o fill ligado (sombra inset) e desligado (`bg-accent`). → Tarefa 9, `play` do `SoftSpotlight`.

---

## PR 1 — `feat(ui)!: rename the spotlight fill solid to flat and gradientStrength to gradientMix`

### Task 1: schema, variáveis e import do tema

**Files:**
- Modify: `packages/ds/src/lib/theme/schema.ts:100-131`
- Modify: `packages/ds/src/lib/theme/css.ts:42-44,88-96`
- Modify: `packages/ds/src/lib/theme/parse.ts:129-160` (`spotlightFrom`)
- Test: `packages/ds/tests/lib/theme-spotlight.test.ts`, `packages/ds/tests/texture-svg.test.ts:17`

**Interfaces:**
- Produces: `ThemeSpotlight.fill: "none" | "flat" | "gradient"`; `ThemeSpotlight.gradientMix?: string` e `ThemeSpotlight.sidebar.gradientMix?: string` (`Percent`, ≤ 50%); variáveis `--spotlight-gradient-mix` / `--sidebar-spotlight-gradient-mix` emitidas como escritas.

- [ ] **Step 1: Criar o branch:** `git switch main && git pull && git switch -c feat/spotlight-fill-flat`.
- [ ] **Step 2: Atualizar os testes existentes e escrever os novos** em `tests/lib/theme-spotlight.test.ts`: todo `fill: "solid"` vira `"flat"`; `gradientStrength: 0.5` vira `gradientMix: "40%"`, `1.5` vira `"10%"`. Casos novos:

```ts
it("the schema rejects the old values and a mix above 50%", () => {
  expect(ThemeSpotlightSchema.safeParse({ fill: "solid" }).success).toBe(false);
  expect(ThemeSpotlightSchema.safeParse({ fill: "flat", gradientStrength: 1 }).success).toBe(false);
  expect(ThemeSpotlightSchema.safeParse({ fill: "flat", sidebar: { gradientStrength: 1 } }).success).toBe(false);
  expect(ThemeSpotlightSchema.safeParse({ fill: "gradient", gradientMix: "51%" }).success).toBe(false);
  expect(ThemeSpotlightSchema.safeParse({ fill: "gradient", gradientMix: "50%" }).success).toBe(true);
});
it("gradientMix becomes --spotlight-gradient-mix as written", () => {
  const vars = spotlightVars(withSpotlight({ fill: "gradient", gradientMix: "25%", sidebar: { gradientMix: "40%" } }), cat);
  expect(vars["--spotlight-gradient-mix"]).toBe("25%");
  expect(vars["--sidebar-spotlight-gradient-mix"]).toBe("40%");
  expect(vars).not.toHaveProperty("--spotlight-gradient-strength");
});
it("pasted css clamps the mix to 0–50% and ignores garbage", () => {
  const read = (body: string) =>
    parseThemeInput(`:root { ${body} }`, DEFAULT_THEME, { name: "x", title: "X" }).spotlight;
  expect(read("--spotlight-on: 1; --spotlight-gradient: 1; --spotlight-gradient-mix: 80%;")?.gradientMix).toBe("50%");
  expect(read("--spotlight-on: 1; --spotlight-gradient: 1; --spotlight-gradient-mix: abc;")?.gradientMix).toBeUndefined();
  expect(read("--spotlight-on: 1; --spotlight-gradient: 0;")?.fill).toBe("flat");
});
```

O round trip existente (linhas 110-120) passa a esperar `flat` e o mesmo `gradientMix`. Em `tests/texture-svg.test.ts:17`, `"solid"` → `"flat"`.
- [ ] **Step 3: Rodar e ver falhar:** `pnpm --filter @fma-ds/ds exec vitest run --project unit tests/lib/theme-spotlight.test.ts tests/texture-svg.test.ts` → FAIL (enum e campos antigos).
- [ ] **Step 4: Implementar.** Schema: `fill: z.enum(["none", "flat", "gradient"])`; `const SpotlightMix = Percent.refine((v) => Number.parseFloat(v) <= 50, "a percentage from 0% to 50%")`; `gradientMix: SpotlightMix.optional()` no topo e no `sidebar`; `.strict()` nos dois objetos (ponto sinalizado 1); comentário: "how far the far end moves toward the other variant; unset = 25%". `css.ts`: troca os dois nomes em `THEME_VARS` e emite `spotlight.gradientMix` / `spotlight.sidebar.gradientMix` sem conversão. `parse.ts`: `"solid"` → `"flat"`; lê `spotlight-gradient-mix` e `sidebar-spotlight-gradient-mix` com o `num(name, 0, 50)` existente e grava `` `${n}%` ``; as `-strength` não são lidas.
- [ ] **Step 5: Rodar os testes do passo 3 e `tests/lib/theme`** → PASS. `pnpm type-check` vai acusar o editor; ele é a Tarefa 3.

### Task 2: `spotlight.css` e sidebar com a porcentagem

**Files:**
- Modify: `packages/ds/src/styles/spotlight/spotlight.css`
- Modify: `packages/ds/src/core/sidebar/sidebar.tsx:179`
- Test: `packages/ds/tests/spotlight-css.test.ts`

**Interfaces:**
- Consumes: `--spotlight-gradient-mix` (Tarefa 1).
- Produces: `--spotlight-mix` (local que componentes podem definir) e a camada `--spotlight-flat`; fim do gradiente = `color-mix(in oklab, var(--spotlight-tone) calc(100% - MIX), var(--spotlight-shade))` com `MIX = var(--spotlight-mix, var(--spotlight-gradient-mix, 25%))`.

- [ ] **Step 1: Teste que falha**, em `tests/spotlight-css.test.ts`:

```ts
it("the far end mixes by a percentage, 25% by default", () => {
  expect(css).toContain("var(--spotlight-mix, var(--spotlight-gradient-mix, 25%))");
  expect(css).not.toMatch(/--spotlight-(gradient-)?strength|--spotlight-solid\b/);
  expect(css).toMatch(/--spotlight-flat\b/);
});
```

- [ ] **Step 2:** `pnpm --filter @fma-ds/ds exec vitest run --project unit tests/spotlight-css.test.ts` → FAIL.
- [ ] **Step 3: Implementar** conforme o item 4 do design: `--spotlight-solid` → `--spotlight-flat` (declaração e as duas leituras); `calc(100% - 20% * var(--spotlight-strength, …))` → `calc(100% - var(--spotlight-mix, var(--spotlight-gradient-mix, 25%)))`; no comentário do topo, `--spotlight-strength` → `--spotlight-mix` e `--spotlight-gradient-strength` → `--spotlight-gradient-mix`. Em `sidebar.tsx:179`, `[--spotlight-strength:var(--sidebar-spotlight-gradient-strength)]` → `[--spotlight-mix:var(--sidebar-spotlight-gradient-mix)]`.
- [ ] **Step 4:** o teste do passo 2 → PASS.

### Task 3: editor, e2e e guia `theming.md`

**Files:**
- Modify: `apps/web/src/theme-editor/spotlight-section.tsx:16,88-96,186-197`
- Modify: `apps/web/src/theme-editor/i18n/en.ts:110-128`, `apps/web/src/theme-editor/i18n/pt-BR.ts` (mesmas chaves)
- Modify: `apps/web/src/guides/theming.md:82-94`, `apps/web/src/guides/pt-BR/theming.md` (trecho equivalente)
- Test: `apps/web/e2e/theme-editor.spec.ts:169,318,329`

**Interfaces:**
- Consumes: `ThemeSpotlight.gradientMix`, `sidebar.gradientMix` (Tarefa 1).
- Produces: chave i18n `other.spotlightGradientMix` e `other.spotlightSidebar.gradientMix` (substituem as `…Strength`); opção "Flat" no select de preenchimento.

- [ ] **Step 1: e2e primeiro:** linha 169 `fill: "solid"` → `"flat"`; linha 318 `--sidebar-spotlight-gradient-strength` → `--sidebar-spotlight-gradient-mix`; linha 329 opção `"Solid"` → `"Flat"`. Caso novo no teste do spotlight que já seleciona "Gradient": o slider "Gradient mix" começa em 25, ao mover para 45 `rootVar(page, "--spotlight-gradient-mix")` vira `"45%"`, e o slider tem `max` 50 (`toHaveAttribute("aria-valuemax", "50")` no `slider`).
- [ ] **Step 2: Implementar.** `FILLS = ["none", "flat", "gradient"]`. Slider geral: `value={Number.parseFloat(spotlight.gradientMix ?? "25%")}`, `min={0} max={50} step={1} unit="%"`, `onChange={(v) => set({ gradientMix: `${Math.min(50, Math.max(0, v))}%` })}`. O da sidebar igual, com valor `sidebar.gradientMix ?? spotlight.gradientMix ?? "25%"` e `setSidebar`. i18n (item 7 do design): `spotlightFills: { none: "None", flat: "Flat", gradient: "Gradient" }` / `"Nenhum", "Chapado", "Gradiente"`; `spotlightGradientMix: "Gradient mix"` / `"Mistura do gradiente"` (e a da sidebar); a nota diz que o componente escolhe o tom e a variante (solid ou soft) e que a textura aparece com qualquer preenchimento menos "none".
- [ ] **Step 3: Guias** (item 8 do design, en e pt-BR): `fill` é `none`, `flat` ou `gradient`; o parágrafo de `gradientStrength` vira `gradientMix` (`"0%"` a `"50%"`, padrão `"25%"`); a sidebar cita `--sidebar-spotlight-gradient-mix`; nota "What changed" / "O que mudou" com os dois renomes e que JSON antigo é rejeitado.
- [ ] **Step 4: Verificar:** `pnpm type-check` → sem erros; `pnpm check:changed --no-stories` → PASS; `pnpm --filter web test:e2e --workers 2 theme-editor` → PASS.
- [ ] **Step 5: Fechar o PR 1:** `pnpm verify` → PASS; `git status` (registry/public/r inclusos se mudaram); um commit `feat(ui)!: rename the spotlight fill solid to flat and gradientStrength to gradientMix` (corpo com `BREAKING CHANGE:` e o rodapé `Co-Authored-By` da sessão); `gh stack init feat/spotlight-fill-flat`.

---

## PR 2 — `feat(ui)!: soft spotlight variant, gradient toward the other variant, end-contrast gate`

Antes da Tarefa 4: `gh stack add feat/spotlight-soft-variant`.

### Task 4: polo do gradiente e regra `soft` no CSS

**Files:**
- Modify: `packages/ds/src/styles/spotlight/spotlight.css`
- Test: `packages/ds/tests/spotlight-css.test.ts`

**Interfaces:**
- Produces: `[data-spotlight="soft"]` (regra plana, logo depois de `[data-spotlight]`) e a local `--spotlight-pole`. Valores exatos: tabela "The CSS core" do design e item 12.

- [ ] **Step 1: Testes que falham:**

```ts
const softRule = /\[data-spotlight="soft"\]\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
it("the soft rule reassigns the three locals and never reads --spotlight-tone", () => {
  expect(softRule).toMatch(/--spotlight-tone:\s*var\(--tone-soft, var\(--tone, var\(--primary\)\)\)/);
  expect(softRule).toMatch(/--spotlight-tone-foreground:\s*var\(--tone-text, var\(--tone-foreground, var\(--primary-foreground\)\)\)/);
  expect(softRule).toMatch(/--spotlight-pole:\s*var\(--tone, var\(--spotlight-shade\)\)/);
  expect(softRule).not.toMatch(/var\(--spotlight-tone\)/); // sem ciclo
  for (const m of softRule.matchAll(/var\((--tone[\w-]*)(,?)/g)) expect(m[2]).toBe(","); // todo --tone-* com fallback
});
it("the far end mixes toward the pole", () => {
  expect(css).toMatch(/--spotlight-pole:\s*var\(--tone-soft, var\(--spotlight-shade\)\)/);
  expect(css).toMatch(/calc\(100% - var\(--spotlight-mix[^;]*var\(--spotlight-pole\)/s);
});
```

No teste do item de registro, a lista de chaves de `@layer components` passa a ser `["[data-spotlight]", "[data-spotlight=\"soft\"]", "[data-spotlight]::after", "@supports (color: oklch(from red l c h))"]` (a ordem que o gerador produzir; o `@supports` não muda).
- [ ] **Step 2:** `vitest run … tests/spotlight-css.test.ts` → FAIL.
- [ ] **Step 3: Implementar** o item 12 do design: `--spotlight-pole` em `[data-spotlight]`, fim do gradiente mistura com `var(--spotlight-pole)` em vez de `var(--spotlight-shade)`, a regra `soft` plana, e o comentário do topo reescrito como contrato (valor do atributo escolhe a variante; as quatro locais e quem as lê; `--spotlight-gradient-to` sobrescreve o fim; `soft` precisa de classe de tom e cai no `solid` sem ela).
- [ ] **Step 4:** → PASS.

### Task 5: prop compartilhada e os três componentes

**Files:**
- Modify: `packages/ds/src/styles/spotlight/spotlight-props.ts`
- Modify: `packages/ds/src/core/card/card.tsx:38-46`, `packages/ds/src/core/dialog/dialog.tsx:136-158`, `packages/ds/src/core/sidebar/sidebar.tsx:170-180,190-200,242,288`
- Create: `packages/ds/tests/spotlight-props.test.ts`
- Test: `packages/ds/src/core/sidebar/sidebar.stories.tsx` (checagem de tipo)

**Interfaces:**
- Produces: `type SpotlightProps = { spotlight?: boolean | "solid" | "soft" }`; `const SPOTLIGHT_VARIANTS = ["solid", "soft"] as const`; `function spotlightAttr(value: SpotlightProps["spotlight"]): "soft" | "" | undefined`. `SPOTLIGHT_ATTR` fica.

- [ ] **Step 1: Teste:**

```ts
it.each([["soft", "soft"], [true, ""], ["solid", ""], [false, undefined], [undefined, undefined]] as const)(
  "spotlightAttr(%s) is %s", (input, out) => expect(spotlightAttr(input)).toBe(out));
```

- [ ] **Step 2:** `vitest run … tests/spotlight-props.test.ts` → FAIL.
- [ ] **Step 3: Implementar** `spotlight-props.ts` e trocar os quatro `spotlight ? "" : undefined` por `spotlightAttr(spotlight)` (import de valor; `tests/registry-import-names.test.ts` deve aceitar, o nome do arquivo é único). Card e Dialog: tom padrão continua `primary`; JSDoc cita `spotlight="soft"`. Sidebar (item 16): tipo local `SidebarSpotlightProps = { spotlight?: boolean | "solid"; tone?: Tone } | { spotlight: "soft"; tone: Tone }` no lugar de `SpotlightProps & { tone?: Tone }`; `spotlightClassName` ganha sempre `[--spotlight-pole:var(--spotlight-shade)]` e, com tom, `[--tone-base:var(--sidebar)]`. Usar `spotlight` como booleano (`spotlight && spotlightClassName(tone)`) continua valendo: `"soft"`/`"solid"` são truthy.
- [ ] **Step 4: Checagem de tipo** em `sidebar.stories.tsx`, dentro de uma story `Soft` (Tarefa 8) ou já agora num trecho não renderizado: `// @ts-expect-error soft needs a tone` sobre `<Sidebar spotlight="soft">`.
- [ ] **Step 5:** `vitest run … tests/spotlight-props.test.ts tests/registry-import-names.test.ts` e `pnpm type-check` → PASS.

### Task 6: gate de contraste no fim do gradiente

**Files:**
- Modify: `packages/ds/src/lib/theme/contrast.ts:88-96,171-202`
- Test: `packages/ds/tests/lib/theme/contrast.test.ts`

**Interfaces:**
- Consumes: `ThemeSpotlight.gradientMix` (Tarefa 1); `softBase`, `softMixOf`, `mixColors` (existentes).
- Produces: `SPOTLIGHT_MIX_DEFAULT = 0.25`; `spotlightMixOf(theme: Theme): number` (ponto sinalizado 2); linhas `ContrastResult` com `background` `spotlight-end(--<tone>)` / foreground `--<tone>-foreground` e `spotlight-soft-end(--<tone>)` / `--<tone>-text`, mínimo 3, para os 7 `GATED_TONES`.

- [ ] **Step 1: Testes:**

```ts
it("adds the two spotlight end rows per gated tone, passing on the default theme", () => {
  for (const mode of ["light", "dark"] as const) {
    const rows = checkContrast(DEFAULT_THEME, mode).filter((r) => r.background.startsWith("spotlight-"));
    expect(rows).toHaveLength(14);
    expect(rows.every((r) => r.minimum === 3 && r.passes)).toBe(true);
    expect(rows.find((r) => r.background === "spotlight-soft-end(--info)")?.foreground).toBe("--info-text");
  }
});
it("the rows follow the theme's own gradientMix", () => {
  const at50 = { ...DEFAULT_THEME, spotlight: { fill: "flat" as const, gradientMix: "50%" } };
  const end = (t: Theme) => checkContrast(t, "light").find((r) => r.background === "spotlight-end(--primary)")?.backgroundValue;
  expect(end(at50)).not.toBe(end(DEFAULT_THEME));
  expect(spotlightMixOf(at50)).toBe(0.5);
});
it("SPOTLIGHT_MIX_DEFAULT matches spotlight.css", () => {
  const css = readFileSync(join(__dirname, "../../../src/styles/spotlight/spotlight.css"), "utf8");
  expect(css).toContain(`var(--spotlight-gradient-mix, ${SPOTLIGHT_MIX_DEFAULT * 100}%)`);
});
```

- [ ] **Step 2:** `vitest run … tests/lib/theme/contrast.test.ts` → FAIL.
- [ ] **Step 3: Implementar** (item 17): em `checkContrast`, para cada tom, `soft = mixColors(softBase(colors), colors[tone], softMixOf(theme, mode), 6)`; `spotlight-end` = `mixColors(colors[tone], soft, mix, 6)` contra `-foreground`; `spotlight-soft-end` = `mixColors(soft, colors[tone], mix, 6)` contra `-text`; anexar ao retorno depois de `icons`. `iconMixFor` não muda (só lê `icon(`).
- [ ] **Step 4:** → PASS. `tests/themes.test.ts` agora falha nos 19 temas listados no item 19 do design: é a Tarefa 7.

### Task 7: corrigir os 19 temas curados

**Files:**
- Create (fora do repositório): `/tmp/claude-1000/s/308625491607/scratchpad/fix-spotlight-themes.ts`
- Modify: os 19 `packages/ds/src/themes/*.json` do item 19 do design; `packages/ds/src/themes/THIRD_PARTY_NOTICES.md`
- Test: `packages/ds/tests/themes.test.ts` (sem mudança)

- [ ] **Step 1: Script one-off** (regra "Fix rule" do design): para cada tema, modo e tom de `GATED_TONES` com alguma linha do tom reprovada em `checkContrast` (linhas cujo `background` ou `foreground` cita `--<tone>`, incluindo `icon(--<tone>)`): mover só o `L` do `oklch` do tom com `shiftLightness(value, ±0.005)` (de `src/lib/theme/color.ts`), no sentido que afasta da luminosidade do `-foreground`, até todas as linhas do tom passarem; `C` e `H` ficam. Se `primary` e `brand` tinham o mesmo valor, mover os dois juntos. Gravar o JSON com a formatação do Biome. Imprimir, por tema, os pares (modo, tom, L antes → depois).
- [ ] **Step 2: Rodar** (`pnpm --filter @fma-ds/ds exec tsx <script>`) e conferir: só os 19 temas mudam, `default.json` não (senão parar: `styles.css` teria de mudar e o design diz que não muda).
- [ ] **Step 3: `THIRD_PARTY_NOTICES.md`**: um parágrafo em "Changes made here" listando, por tema de terceiros, os tons ajustados para o fim do gradiente manter 3:1 (saída do passo 1).
- [ ] **Step 4:** `vitest run … tests/themes.test.ts tests/theme-tokens.test.ts tests/distribution-themes.test.ts` → PASS.

### Task 8: stories, descrições, guias, showcase e PR 2

**Files:**
- Modify: `packages/ds/src/core/card/card.stories.tsx`, `packages/ds/src/core/dialog/dialog.stories.tsx`, `packages/ds/src/core/sidebar/sidebar.stories.tsx`
- Modify: `meta.json` de `core/card`, `core/dialog`, `core/sidebar`, `styles/spotlight`
- Modify: `apps/web/src/site/i18n/items-pt-BR.json`, `stories-pt-BR.json`, `story-text-en.json`, `story-text-pt-BR.json`
- Modify: `apps/web/src/guides/tones.md` (linha 32), `apps/web/src/guides/pt-BR/tones.md`, `theming.md` en e pt-BR
- Modify: `apps/web/src/theme-editor/showcase.tsx` (`SpotlightCard`), `apps/web/src/theme-editor/i18n/showcase-en.ts`, `showcase-pt-BR.ts`

- [ ] **Step 1: Stories** (item 21), todas com `decorators: [withSpotlightTheme]` salvo a última:
  - `Soft` em card, dialog e sidebar (`<CardHeader spotlight="soft" tone="info">`, idem dialog; sidebar com `tone="primary" spotlight="soft"`, levando o `@ts-expect-error` da Tarefa 5).
  - `SpotlightMatrix` em `card.stories.tsx`, `tags: ["!autodocs"]`: cada `TONES` × `solid`/`soft` + um `<div data-spotlight="soft">` cru. `play`: o `background-image` computado de um header soft não é `none`; e o `color` computado do div cru é igual ao de um `<div data-spotlight>` cru ao lado (Review Focus 1).
  - `ShouldSoftSpotlightStayOffWithoutTheme` em `card.stories.tsx`, `tags: ["!autodocs"]`, **sem** decorator: `play` compara o `color` computado de `<CardHeader spotlight="soft" tone="info">` com o de um `<CardHeader>` comum → iguais (Review Focus 2).
- [ ] **Step 2: Textos:** `meta.json` citam `spotlight="soft"` (sidebar: só com `tone`; spotlight: o atributo `soft`, preenchimento `flat`/`gradient`, fim em direção à outra variante). Traduções pt-BR e textos das stories novas nos quatro JSON do site ("Gradiente" no lugar de "degradê"). Guias (item 24): `tones.md` en/pt-BR — tom e variante do componente, padrão `primary` nas duas (diferente do soft do Button), `true` = `"solid"`; `theming.md` en/pt-BR — fim em direção à outra variante, `soft` precisa de classe de tom, sidebar fica no preto/branco, gate 3:1 no fim, e a nota "What changed" ganha o novo fim do `solid` e os 19 temas ajustados.
- [ ] **Step 3: Showcase** (item 25): terceiro exemplo `<CardHeader spotlight="soft" tone="info">` com título nas duas línguas.
- [ ] **Step 4: Verificar:** `pnpm check:changed` → PASS (inclui Storybook de card, dialog, sidebar); `vitest run … tests/site-translations.test.ts tests/story-snippets.test.ts tests/theme-editor-coverage.test.ts` → PASS; `pnpm --filter web test:e2e --workers 2` → PASS. Revisão visual do `SpotlightMatrix` em claro e escuro **pelo usuário** (o CI não roda): pedir e esperar.
- [ ] **Step 5: Compatibilidade manual:** com o `spotlight.css` da `main` (`git show main:packages/ds/src/styles/spotlight/spotlight.css`) colado no lugar temporariamente, a story `Soft` do card pinta como solid; restaurar o arquivo.
- [ ] **Step 6: Fechar o PR 2:** `pnpm verify` → PASS; commit único `feat(ui)!: soft spotlight variant, gradient toward the other variant, end-contrast gate` com registry e `public/r` regenerados; `gh stack push`.

---

## PR 3 — `feat(ui): spotlight prop on StatCard`

Antes: `gh stack add feat/stat-card-spotlight`.

### Task 9: `StatCard` com `spotlight`

**Files:**
- Modify: `packages/ds/src/blocks/stat-cards/stat-cards.tsx`
- Modify: `packages/ds/src/blocks/stat-cards/stat-cards.stories.tsx:180-200` e nova story
- Modify: `packages/ds/src/blocks/stat-cards/meta.json`, `apps/web/src/site/i18n/*` (textos da story nova)

**Interfaces:**
- Consumes: `SpotlightProps`, `spotlightAttr` (Tarefa 5); `toneVariants`, `toneSurface`, `Tone` de `@/lib/tone`.
- Produces: `STAT_TONE: Record<StatTone, Tone>` (`default`→`primary`, `muted`→`neutral`, os demais pelo nome), onde `StatTone` = as chaves de `statVariants.tone`; `StatCard`, `StatCardButton`, `StatCardLink`, `StatCardToggle` aceitam `SpotlightProps`.

- [ ] **Step 1: Stories que falham** (item 28): `Spotlight` vira `<StatCard tone="success" spotlight>` sem `toneVariants` nem `text-current`. Nova `SoftSpotlight` com `withSpotlightTheme`: um grupo de `StatCardToggle tone=… spotlight="soft"`, um deles selecionado. `play`: o `box-shadow` computado do selecionado contém `inset` (Review Focus 5); o `color` computado do `StatValue` de um card soft é diferente do de um `StatCard` sem spotlight.
- [ ] **Step 2:** `pnpm --filter @fma-ds/ds test:storybook stat-cards` → FAIL (prop inexistente / type-check).
- [ ] **Step 3: Implementar** (item 27):
  - Com `spotlight` definido, os quatro componentes somam `toneVariants[STAT_TONE[tone ?? "default"]]` e `data-spotlight={spotlightAttr(spotlight)}`; a classe `data-spotlight:text-[…]` de `statCardClassName` já cuida da tinta.
  - Estados: `bg-accent` fica; hover soma `data-hovered:inset-shadow-[0_0_0_999px_color-mix(in_oklab,currentColor_calc(var(--spotlight-on,0)*8%),transparent)]`, pressionado e selecionado o mesmo a 14% (ajustar por olho na story).
  - `StatIcon`: em card spotlight, `--tone-soft` = `color-mix(in oklab, <valor de toneSurface para a variante> calc(var(--spotlight-on,0)*100%), <cor de hoje do tile>)`, com classes literais `group-data-[spotlight]/stat:` (solid, valor do `toneSurface.solid` para `--tone-soft`) e `group-data-[spotlight=soft]/stat:` (soft, `var(--tone-base,var(--background))`), escuro incluído onde a cor de hoje tem `dark:`.
  - `StatLabel` e `StatValue`: com `group-data-[spotlight]/stat:`, `text-[color-mix(in_oklab,var(--spotlight-tone-foreground)_calc(var(--spotlight-on,0)*100%),<cor de hoje>)]`.
- [ ] **Step 4:** `pnpm check:changed` → PASS (Storybook do stat-cards incluso). Revisão visual da `SoftSpotlight` pelo usuário, claro e escuro, com textura.
- [ ] **Step 5: Textos:** `meta.json` cita `spotlight` e `spotlight="soft"`; pt-BR e textos da story nova nos JSON do site; `vitest run … tests/site-translations.test.ts tests/story-snippets.test.ts tests/interaction-tokens.test.ts` → PASS.
- [ ] **Step 6: Fechar o PR 3:** `pnpm verify` → PASS; commit único `feat(ui): spotlight prop on StatCard` com os gerados; `gh stack submit --auto`.
