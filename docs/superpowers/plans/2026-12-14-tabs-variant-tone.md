# Abas com `variant` × `tone`: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `Tabs` e `TabNav` passam a usar `variant` (`soft` | `solid` | `ghost`) × `tone`, com forma ajustável por `--tabs-radius` e `--tabs-item-px`.

**Architecture:** cada componente mantém as próprias receitas e lê as `--tone-*` de `lib/tone.ts`. As classes de tom vão no elemento que envolve lista e indicador (`tabs-list-container` e `<nav>`). As variáveis de forma são só lidas, com fallback no valor de hoje.

**Tech Stack:** React, react-aria-components, Tailwind v4, cva, vitest, Storybook (testes de interação).

**Spec:** [2026-12-14-tabs-variant-tone-design.md](../specs/2026-12-14-tabs-variant-tone-design.md). Ler junto.

## Global Constraints

- Regras de `packages/ds/AGENTS.md`, em especial a 11, a 14 e a 15. Classes literais, nunca montadas.
- Quebra de API **sem alias**: `default`→`soft`, `line`→`ghost`, `primary`→`solid`. Padrão: `soft`.
- `tone ?? defaultTone(variant)`: `primary` no `solid`, `neutral` nas outras.
- As inativas do `soft` a 80% (escuro: 90%) foram confirmadas pelo usuário.
- Sem token de tema novo, sem prop `surface`, sem `outline`, sem módulo comum entre os dois. `stepper` fica fora.
- Textos do site e das stories em en e pt-BR. Repositório público: nenhum nome de projeto privado.
- Branch `feat/tabs-variant-tone`, criado antes da Tarefa 1. **Um commit só, no fim** (fluxo do
  `AGENTS.md`); entre as tarefas, `pnpm check:changed`. `docs/handoff.md` não entra.

### Cores por estado (valem nos dois componentes)

| parte | `soft` | `solid` | `ghost` |
|---|---|---|---|
| faixa | `bg-(--tone-soft)` | `bg-(--tone)` | `bg-transparent` |
| indicador | o do `default` de hoje | o do `primary` de hoje | `--tone`; com `tone` neutral, `bg-foreground` |
| rótulo atual (também no hover) | `--tone-text` | `--tone-text` | `--tone-text` |
| inativas | `foreground/80`; escuro `foreground/90` | `--tone-foreground` | como hoje |
| hover nas inativas | `foreground` | fundo (abaixo) | como hoje |

Fundo do hover no `solid`: `color-mix(in oklab, var(--tone), var(--tone-shade, var(--tone-foreground)) 12%)`,
com `data-hovered:` (o `hover:` do CSS não dispara nos testes) e **nunca na aba selecionada**. Não
aplicar `toneSurface.solid`: ele troca `--tone-text`.

### Forma (valem nos dois componentes)

- Faixa (`soft`, `solid`): `rounded-[var(--tabs-radius,var(--radius-lg))]`; no `ghost`, sem raio.
- Indicador de segmento e abas: `rounded-[calc(var(--tabs-radius,calc(var(--radius-md)_+_3px))_-_3px)]`.
  Não derivar de `--radius-lg`: daria 7px em vez dos 8px de hoje.
- Respiro lateral: `px-[var(--tabs-item-px,--spacing(N))]`, N = 1.5 (`Tabs`), 2.5 (`TabNav`), 4
  (`solid`, nos dois). O recuo do lado do ícone (`pr-1`/`pl-1`) continua.

## Review Focus

Cada item tem asserção nas tarefas 1 e 2.

1. Modo escuro: o `dark:text-muted-foreground` de hoje não pode sobrar no `soft` nem no rótulo atual.
2. Aba desabilitada sob o ponteiro no `solid`: não ganha fundo.
3. `[--tabs-radius:0]`, sem unidade: tudo quadrado.
4. `soft` com tom (ex.: `info`): só o rótulo atual vai no tom; as inativas seguem na cor do texto.
5. `Tabs` vertical no `ghost` com tom: a linha lateral também vai no tom.

---

### Task 1: `Tabs`

**Files:**
- Modify: `packages/ds/src/core/tabs/tabs.tsx`, `tabs.stories.tsx`, `meta.json`
- Modify (usos): `packages/ds/src/core/emoji-picker/emoji-picker.tsx:2307`,
  `packages/ds/src/core/dialog/dialog.stories.tsx:598`, `apps/web/src/site/story-preview.tsx:76`,
  `apps/web/src/site/item-page.tsx:116`, `apps/web/src/theme-editor/showcase.tsx:585` (`line`→`ghost`)
- Modify: `apps/web/src/site/i18n/items-pt-BR.json`, `stories-pt-BR.json`
- Test: `packages/ds/tests/tone-variants.test.ts`, `tabs.stories.tsx`

**Interfaces:**
- Produces: `TabsList` aceita `variant?: "soft" | "solid" | "ghost"` e `tone?: Tone`; exporta
  `tabsListVariantsConfig: { variant: Record<"soft" | "solid" | "ghost", string> }` e
  `tabsListVariants` (só `variant`). O tom vai por `cn` no `tabs-list-container`.

- [ ] **Step 1: Teste unit que falha**, em `tone-variants.test.ts`

```ts
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Tabs, TabsList, TabsTrigger, tabsListVariantsConfig } from "../src/core/tabs/tabs";
import { type Tone } from "../src/lib/tone"; // junto do import que já existe

describe("Tabs", () => {
  const render = (props: { variant?: "soft" | "solid" | "ghost"; tone?: Tone }) =>
    renderToStaticMarkup(
      createElement(Tabs, null,
        createElement(TabsList, { "aria-label": "x", ...props },
          createElement(TabsTrigger, { id: "a" }, "A"))),
    );

  it("supports soft, solid and ghost, painting the strip from the tone", () => {
    expect(tabsListVariantsConfig.variant).toEqual({
      soft: "bg-(--tone-soft)",
      solid: "bg-(--tone)",
      ghost: "bg-transparent",
    });
  });

  it("applies the default tone: primary for solid, neutral otherwise", () => {
    expect(render({ variant: "solid" })).toContain("[--tone:var(--primary)]");
    for (const variant of [undefined, "soft", "ghost"] as const) {
      expect(render({ variant })).toContain("[--tone:var(--neutral)]");
    }
  });

  it("applies the requested tone", () => {
    for (const tone of TONES) {
      expect(render({ variant: "ghost", tone })).toContain(`[--tone:var(--${tone})]`);
    }
  });
});
```

Fica fora do laço `recipes`, que exige `border`: a faixa não tem, e pôr uma mudaria a altura.

- [ ] **Step 2:** `pnpm --filter @fma-ds/ds exec vitest run --project unit tests/tone-variants.test.ts`
  → FAIL porque `tabsListVariantsConfig` é `undefined`. Um erro do render no servidor não é a
  falha esperada: resolver antes de seguir.

- [ ] **Step 3: Stories de regressão que falham** (`tags: ["!autodocs"]`) em `tabs.stories.tsx`.
  Para não criar textos a traduzir, usar `aria-label="Settings"`, "Account", "Password" e separar as
  instâncias por `data-testid` no `<Tabs>`, todas com `defaultSelectedKey="account"`. Helpers
  (`resolveColor` vem de `../../../.storybook/color-helpers`):

```ts
/** What `css` resolves to inside `scope`, to compare with computed colors. */
function paint(scope: Element, css: string) {
  const probe = scope.appendChild(document.createElement("span"));
  probe.style.color = css;
  const color = resolveColor(getComputedStyle(probe).color);
  probe.remove();
  return color;
}
const bg = (element: Element) => resolveColor(getComputedStyle(element).backgroundColor);
const fg = (element: Element) => resolveColor(getComputedStyle(element).color);
const radius = (element: Element) => getComputedStyle(element).borderTopLeftRadius;
// in each play
const parts = (id: string) => {
  const root = within(canvasElement).getByTestId(id);
  const [selected, idle, disabled] = within(root).getAllByRole("tab");
  const indicator = () => root.querySelector("[data-slot=tabs-indicator]") as Element;
  return { list: within(root).getByRole("tablist"), selected, idle, disabled, indicator };
};
```

`ShouldPaintTheTones`: instâncias `soft` (sem props), `info` (`tone="info"`), `solid`
(`variant="solid"`, com uma terceira aba `id="other"` `isDisabled`, rótulo "Password") e `dark` (sem props,
dentro de `<div className="dark bg-background">`):

```ts
const soft = parts("soft");
await expect(bg(soft.list)).toBe(paint(soft.list, "var(--tone-soft)"));
await expect(fg(soft.idle)).toBe(paint(soft.list, "color-mix(in oklab, var(--foreground) 80%, transparent)"));
await expect(fg(soft.selected)).toBe(paint(soft.list, "var(--neutral-text)"));

const info = parts("info");
await expect(fg(info.idle)).toBe(paint(info.list, "color-mix(in oklab, var(--foreground) 80%, transparent)"));
await expect(fg(info.selected)).toBe(paint(info.list, "var(--info-text)"));

const dark = parts("dark");
await expect(fg(dark.idle)).toBe(paint(dark.list, "color-mix(in oklab, var(--foreground) 90%, transparent)"));
await expect(fg(dark.selected)).toBe(paint(dark.list, "var(--neutral-text)"));

const solid = parts("solid");
await expect(bg(solid.list)).toBe(paint(solid.list, "var(--primary)"));
await expect(fg(solid.idle)).toBe(paint(solid.list, "var(--primary-foreground)"));
await expect(fg(solid.selected)).toBe(paint(solid.list, "var(--primary-text)"));
const user = userEvent.setup({ pointerEventsCheck: 0 });
await user.hover(solid.idle);
await waitFor(() => expect(bg(solid.idle)).toBe(paint(solid.list,
  "color-mix(in oklab, var(--tone), var(--tone-shade, var(--tone-foreground)) 12%)")));
for (const tab of [solid.selected, solid.disabled]) {
  await user.hover(tab);
  await expect(getComputedStyle(tab).backgroundColor).toBe("rgba(0, 0, 0, 0)");
}
```

`ShouldHighlightTheCurrentTabInPrimary`: `primary` (`variant="ghost" tone="primary"`), `neutral`
(`variant="ghost"`) e `vertical` (`orientation="vertical"`, `variant="ghost" tone="info"`):

```ts
const primary = parts("primary");
await waitFor(() => expect(bg(primary.indicator())).toBe(paint(primary.list, "var(--primary)")));
await expect(fg(primary.selected)).toBe(paint(primary.list, "var(--primary-text)"));
const neutral = parts("neutral");
await expect(bg(neutral.indicator())).toBe(paint(neutral.list, "var(--foreground)"));
await expect(fg(neutral.selected)).toBe(paint(neutral.list, "var(--neutral-text)"));
const vertical = parts("vertical");
await expect(bg(vertical.indicator())).toBe(paint(vertical.list, "var(--info)"));
```

`ShouldShapeTabsFromVariables`: `plain`, `pill`
(`className="[--tabs-radius:9999px] [--tabs-item-px:--spacing(3)]"`) e `square`
(`className="[--tabs-radius:0]"`). Esperar o indicador com `waitFor` antes de medir.

| | faixa | indicador | aba atual | `paddingLeft` da aba |
|---|---|---|---|---|
| `plain` | `10px` | `8px` | `8px` | `6px` |
| `pill` | `9999px` | `9996px` | `9996px` | `12px` |
| `square` | `0px` | `0px` | `0px` | `6px` |

- [ ] **Step 4:** `pnpm --filter @fma-ds/ds test:storybook src/core/tabs` → as três FAIL.

- [ ] **Step 5: Implementar** em `tabs.tsx` pelas duas tabelas. `TabsList` resolve
  `variant ?? "soft"`; o indicador recebe `bg-foreground` por `cn` quando `ghost` + `neutral`;
  `data-[variant=line]:` e `group-data-[variant=primary]` passam aos nomes novos. Atualizar o
  comentário do indicador.

- [ ] **Step 6: Exemplos e usos.** Trocar `LineVariant` e `PrimaryVariant` por `Variants` (os três)
  e `Tones` (os 7 tons), com o `play` de troca de cor da antiga `PrimaryVariant` na instância
  `solid` de `Variants`. Na descrição de `InCardHeader`, `line`→`ghost`. Trocar os cinco usos
  listados em **Files**.

- [ ] **Step 7: Textos.** `meta.json`: variantes e tons, e um item sobre a forma (as duas variáveis,
  na raiz `<Tabs>`). Espelhar em `items-pt-BR.json`. Cada JSDoc novo ou alterado vira chave em
  `stories-pt-BR.json`; apagar as chaves das stories removidas.

- [ ] **Step 8:** `pnpm check:changed` e `pnpm --filter @fma-ds/ds test:storybook src/core/tabs src/core/dialog src/core/emoji-picker` → PASS.

---

### Task 2: `TabNav`

**Files:**
- Modify: `packages/ds/src/core/tab-nav/tab-nav.tsx`, `tab-nav.stories.tsx`, `meta.json`
- Modify (usos): `packages/ds/src/blocks/page-header/page-header.stories.tsx:168`,
  `packages/ds/src/blocks/app-shell/app-shell.stories.tsx:789` (`primary`→`solid`)
- Modify: `apps/web/src/site/i18n/items-pt-BR.json`, `stories-pt-BR.json`
- Test: `tests/tone-variants.test.ts`, `tab-nav.stories.tsx`

**Interfaces:**
- Produces: `TabNav` aceita `variant?: "soft" | "solid" | "ghost"` e `tone?: Tone`; exporta
  `tabNavListVariantsConfig` e `tabNavListVariants`. O tom vai por `cn` no `<nav>`.

- [ ] **Step 1: Teste unit**: `describe("TabNav")` igual ao de `Tabs`, com
  `createElement(TabNav, { "aria-label": "x", ...props }, createElement(TabNavItem, { href: "/a" }, "A"))`.
  A config esperada carrega o resto da faixa:

```ts
const strip = "h-8 rounded-[var(--tabs-radius,var(--radius-lg))] px-1 py-[3px]";
expect(tabNavListVariantsConfig.variant).toEqual({
  soft: `${strip} bg-(--tone-soft)`,
  solid: `${strip} bg-(--tone)`,
  ghost: "h-9",
});
```

No componente as duas strings são escritas por extenso.

- [ ] **Step 2:** rodar o unit → FAIL.
- [ ] **Step 3: As mesmas três stories** em `tab-nav.stories.tsx`, com estas diferenças: `data-testid`
  e variáveis no `<TabNav>`; `aria-label="Contratos"`, `currentHref="/contratos/comprar"`, itens
  "Comprar contrato" (atual) e "Contratos adquiridos"; no `solid`, um terceiro item `isDisabled`;
  abas por `getAllByRole("link")`, faixa por `getByRole("list")`, indicador
  `[data-slot=tab-nav-indicator]`; sem a instância `vertical`; `paddingLeft` `10px` em `plain` e
  `square`.
- [ ] **Step 4:** `pnpm --filter @fma-ds/ds test:storybook src/core/tab-nav` → as três FAIL.
- [ ] **Step 5: Implementar** em `tab-nav.tsx` pelas duas tabelas, incluindo
  `focus-visible:ring-inset` no `ghost`. O comentário do indicador deixa de ensinar o seletor por
  `data-slot` e aponta `tone="primary"`. A inserção e a medida do indicador não mudam.
- [ ] **Step 6: Exemplos e usos.** Trocar `Line`, `Primary` e `IndicatorColor` por `Variants` e
  `Tones`; `argTypes` com `["soft", "solid", "ghost"]` e `tone` com `TONES`; em `InCardHeader`,
  `line`→`ghost`. Nas duas stories de bloco, `primary`→`solid`, inclusive nas descrições.
- [ ] **Step 7: Textos**, como na Tarefa 1. No `meta.json`, o item "Motion" deixa de dizer que o
  indicador é estilizado pelo `className`.
- [ ] **Step 8:** `pnpm check:changed` e
  `pnpm --filter @fma-ds/ds test:storybook src/core/tab-nav src/blocks/page-header src/blocks/app-shell` → PASS.

---

### Task 3: guias e fechamento

**Files:**
- Modify: `apps/web/src/guides/tabs.md`, `tones.md` e os dois em `apps/web/src/guides/pt-BR/`
- Commit: inclui `packages/ds/registry.json`, `apps/web/public/r`, a spec e este plano

- [ ] **Step 1: `tabs.md` (en e pt-BR).** Na seção de variantes: `primary`→`solid`, `default`→`soft`,
  `line`→`ghost` (também no exemplo do cabeçalho do card), uma frase sobre `tone="primary"` na
  linha e um parágrafo sobre a forma, com os dois limites: no `TabsList` ou no `listClassName` a
  variável não alcança o indicador, e abas aninhadas num painel herdam a forma.
- [ ] **Step 2: `tones.md` (en e pt-BR).** Na tabela de componentes:
  `| Tabs, TabNav | soft, solid, ghost | soft / neutral |`. Na de migração, uma linha para cada:
  Tabs/TabNav `default` → `variant="soft"` ou nada; `line` → `variant="ghost"`; `primary` →
  `variant="solid"`. Avisar que seletores `data-[variant=…]` / `group-data-[variant=…]` com os nomes
  antigos deixam de casar sem erro de tipo.
- [ ] **Step 3: Seletores com os nomes antigos**, que o type-check não pega (as props ele pega):

```bash
grep -rnE '\[variant=(line|primary|default)\]/(tabs-list|tab-nav)|data-\[variant=line\]' packages/ds/src apps/web/src
```

  → vazio.
- [ ] **Step 4:** `pnpm verify`, `pnpm --filter @fma-ds/ds test:storybook` e
  `pnpm --filter web test:e2e` → PASS.
- [ ] **Step 5: No navegador** (`pnpm storybook`, stories `Variants` e `Tones`, claro e escuro):
  inativas e rótulo atual no `soft`, e o hover do `solid`. Os contrastes da spec foram só calculados.
- [ ] **Step 6:** commit único:

```bash
git add -u && git add docs/superpowers
git status --short   # docs/handoff.md fica de fora
git commit -m "feat(ui)!: variant × tone and shape variables for Tabs and TabNav" \
  -m "BREAKING CHANGE: variant default/line/primary are now soft/ghost/solid, with a tone prop. Selectors on data-variant with the old names stop matching." \
  -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

Push e PR: confirmar com o usuário antes.
