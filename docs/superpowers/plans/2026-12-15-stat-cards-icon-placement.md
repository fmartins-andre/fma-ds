# stat-cards: `iconPlacement` e padrão de tendência: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `Stat`, `StatCard`, `StatCardButton`, `StatCardLink` e `StatCardToggle` aceitam `iconPlacement="start" | "end"`, e uma story `Trend` mostra a variação com seta sem API nova.

**Architecture:** a prop vira `data-icon-placement` no elemento raiz (como `data-size`). A própria grade lê o atributo: a raiz troca as colunas e as partes mudam de coluna por `group-data-[icon-placement=start]/stat:`. Nenhum seletor de fora.

**Tech Stack:** React, react-aria-components, Tailwind v4, cva, Storybook (`play` com `storybook/test`).

**Spec:** a issue #116 (`gh issue view 116`); não há design separado. Classe B.

## Global Constraints

- Regras de `packages/ds/AGENTS.md`, em especial a 7 (a story é o exemplo copiável) e a 14 (sem API redundante: `StatTrend` fica de fora, como a issue decide).
- Padrão `end` = o visual de hoje, sem mudança para quem não usa a prop.
- Classes literais (o Tailwind não gera classe montada).
- Textos das stories em pt-BR no arquivo; en e pt-BR nos dicionários do site (`story-text-*.json`, `stories-pt-BR.json`) e no `items-pt-BR.json`. Reusar texto que já existe quando der.
- Repositório público: nenhum nome de projeto privado.
- Um commit só, no fim; entre as tarefas, `pnpm check:changed`. `docs/handoff.md` não entra.

## Review Focus

- `iconPlacement="start"` sem `StatIcon`: sobra a coluna `auto` vazia e o `gap-x-3` recua o rótulo. Limite documentado no JSDoc da prop (`shortcut:`), sem teste.
- `StatCardToggle` e os outros cartões não podem vazar `iconPlacement` para o DOM: o `play` confere `data-icon-placement` no cartão.
- A descrição fica sob o rótulo, não sob o ícone (`col-start-2`): o `play` compara a posição horizontal.
- `isLoading` / `isUnavailable` no `start`: o skeleton e o "—" ficam na coluna 2; sem trabalho extra, conferido a olho na story.

---

### Task 1: `iconPlacement`

**Files:**
- Modify: `packages/ds/src/blocks/stat-cards/stat-cards.tsx`
- Modify: `packages/ds/src/blocks/stat-cards/stat-cards.stories.tsx`
- Modify: `packages/ds/src/blocks/stat-cards/meta.json`, `apps/web/src/site/i18n/items-pt-BR.json` (`stat-cards`)
- Modify: `apps/web/src/site/i18n/story-text-pt-BR.json`, `story-text-en.json`, `stories-pt-BR.json` (só o que o teste pedir)
- Regenerated: `packages/ds/registry.json`, `apps/web/public/r/stat-cards.json`

**Interfaces:**
- Produces: `StatVariantProps` ganha `iconPlacement?: "start" | "end"`; `statAttributes` devolve também `"data-icon-placement": iconPlacement ?? "end"`.

- [ ] **Step 1: Escrever a story `IconStart` com `play` (falha antes da implementação)**

`StatGrid` com um `StatCard iconPlacement="start"` e um `StatCardLink`/`StatCardToggle` não precisa: um `StatCard` com `StatLabel` "Total de pedidos", `StatValue`, `StatIcon` (`FileTextIcon`) e `StatDescription` "Pronto para uso imediato" (texto que já existe) e um segundo, `tone="success"`, "Pedidos validados". O `play`, por cartão: `getByText(label)`, `closest("[data-slot=stat-card]")`; asserções:

```ts
const icon = card.querySelector("[data-slot=stat-icon]")!.getBoundingClientRect();
const label = within(card).getByText(name).getBoundingClientRect();
const description = card.querySelector("[data-slot=stat-description]")!.getBoundingClientRect();
await expect(icon.left).toBeLessThan(label.left);
await expect(description.left).toBe(label.left);
await expect(card).toHaveAttribute("data-icon-placement", "start");
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `pnpm --filter @fma-ds/ds exec vitest run --project storybook stat-cards`
Expected: FAIL em `IconStart` (ícone depois do rótulo).

- [ ] **Step 3: Implementar em `stat-cards.tsx`**

- `StatVariantProps`: `iconPlacement?: "start" | "end"`, com JSDoc ("`start` puts the icon before the label; use it with a `StatIcon`" + `// shortcut: sem StatIcon sobra a coluna vazia, só se alguém precisar disso`).
- `statAttributes` repassa o atributo; os cinco componentes desestruturam `iconPlacement` (senão ele vaza para o DOM) e o passam a `statAttributes`.
- `statVariants` (base): `data-[icon-placement=start]:grid-cols-[auto_minmax(0,1fr)]`.
- `StatIcon`: `group-data-[icon-placement=start]/stat:col-start-1`. `StatLabel` e `StatValue`: `group-data-[icon-placement=start]/stat:col-start-2`. `StatDescription`: `group-data-[icon-placement=start]/stat:col-span-1 group-data-[icon-placement=start]/stat:col-start-2`.

- [ ] **Step 4: Rodar e ver passar**

Run: o mesmo comando do Step 2. Expected: PASS.

- [ ] **Step 5: Docs e traduções**

Linha de `iconPlacement` ao lado de `tone` e `size="lg"` em `meta.json` e a tradução no `items-pt-BR.json`; JSDoc da story `IconStart` (o `stories-pt-BR.json` pede a tradução). Rodar `pnpm exec vitest run --project unit site-translations` e preencher só as chaves que faltarem (en e pt-BR).

### Task 2: story `Trend`

**Files:**
- Modify: `packages/ds/src/blocks/stat-cards/stat-cards.stories.tsx`
- Modify: os três dicionários acima, se a story trouxer texto novo.

- [ ] **Step 1: Story `Trend`, sem `play` (é um padrão de uso, não um comportamento)**

Três `StatCard` num `StatGrid`; cada um com `StatDescription className="flex items-center gap-1"`: ícone `ArrowUpIcon` / `ArrowDownIcon` / `MinusIcon` (`lucide-react`, `className="size-3.5"`, `aria-hidden`), a variação num `<span className="font-medium">` e o texto da direção ("12% a mais que no mês anterior"). Tom escolhido pelo contexto, na classe do próprio trecho: `text-success-text` (subiu e é bom), `text-destructive-text` (subiu e é ruim, ou desceu e é ruim) e neutro (sem classe) para a direção que não é boa nem ruim. JSDoc: o texto diz a direção, a seta só reforça; o tom é do consumidor.

- [ ] **Step 2: Verificar**

Run: `pnpm check:changed` (Biome, tipos, registro, unit, stories de `blocks/stat-cards`). Expected: tudo passa; `registry.json` e `public/r/stat-cards.json` regenerados.

- [ ] **Step 3: Conferir no navegador** (`pnpm storybook`, ou o `/components/stat-cards` do site): `IconStart` com e sem descrição, claro e escuro; `Trend` nos três tons. Dizer na resposta o que foi e o que não foi visto.
