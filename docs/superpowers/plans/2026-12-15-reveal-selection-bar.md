# `Reveal` e a transição da barra de seleção do data-grid: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** um item novo `Reveal` (wrapper sem gatilho que abre e fecha conteúdo com altura + fade) e o `DataGridSelectionBar` usando-o, para a barra deixar de aparecer e sumir de uma vez.

**Architecture:** `Reveal` fica sempre montado: uma região `grid` anima `grid-template-rows` (`0fr` → `1fr`), opacidade e margem; o filho interno tem `min-h-0 overflow-hidden`. Fechado, é `inert` e `aria-hidden`, e guarda o último conteúdo que mostrou. A margem entra na transição para o consumidor cancelar o `gap` do pai por `className` (configuração de cima para baixo, regra 14). Sem dependência nova.

**Tech Stack:** React 19, Tailwind v4 (`cn` do pacote `cn`), Storybook (`play` com `storybook/test`), vitest.

**Spec:** a issue #111 (`gh issue view 111`) e os achados do spike abaixo; não há design separado. Classe B.

## Por que um item novo e não as opções existentes

Validado em 2026-12-15 (a pedido, antes de codar):

| Opção | Resultado |
| --- | --- |
| `CollapsibleContent` (react-aria `DisclosurePanel`) | Spike: anima, mas sem gatilho precisa de três contornos: não fica `inert` durante o fechamento; `aria-labelledby` aponta para um id que não existe (e `aria-labelledby={undefined}` não o remove); `hidden="until-found"` deixa o Ctrl+F reabrir o painel. |
| `tw-animate-css` / `data-entering` e `data-exiting` | Só servem a componentes do react-aria que desmontam (popover, modal); nada para um `div` qualquer. O `animate-accordion-*` depende de `--disclosure-panel-height`. |
| CSS `interpolate-size` / `calc-size()` | Só Chrome e Edge 129+ (guia Modern Web Guidance `animate-to-intrinsic-sizes`); Firefox e Safari pulam. |
| `motion` (`AnimatePresence` + `m.div`, MIT) | Não está no repositório. Resolveria, mas o `shadcn add` instalaria a lib em todo consumidor (inclusive o Emitte) por um wrapper de ~15 linhas, e exigiria `MotionConfig reducedMotion="user"`. Sem necessidade aqui: não há spring, gesto nem layout animation. Se o DS passar a precisar disso, a decisão é outra, e `isOpen` esconde a implementação. |
| `grid-template-rows` `0fr` → `1fr` | Sem dependência, entre navegadores, sem medir. Escolhido. |

## Global Constraints

- `"use client"` no arquivo (usa `useState`); `cn` vem de `import { cn } from "cn"`.
- Biome (`pnpm exec biome check --write`), TypeScript strict, classes Tailwind literais.
- Regra 14: sem API redundante. `Reveal` só tem `isOpen`, `className`, `children` e as props de `div`.
- Sem texto de interface novo (nada de inglês fixo; `tests/i18n-coverage.test.ts`).
- Duração `duration-200`, `ease-out`, `motion-reduce:transition-none`.
- Item novo: `meta.json`, story com `play`, entrada em `apps/web/src/site/i18n/items-pt-BR.json`; registro regenerado e commitado.
- Não editar o emitte-ds: ele recebe por `git subtree`.
- Commit/PR só no fim do lote (Conventional Commits em inglês).

## Review Focus

- Região fechada dentro de pai com `gap` deixa 10px sobrando → story `RemovesParentGap` mede a altura do pai fechado.
- O conteúdo muda no mesmo render em que fecha (contagem → 0) → story `KeepsContentWhileClosing`.
- Abrir, fechar e reabrir rápido → `Default` termina aberto, sem `inert`.
- Foco dentro do conteúdo quando ele fecha (botão "Limpar seleção") → o `DataGridSelectionBar` continua devolvendo o foco à grid (assert já existente em `SelectionBar`).
- `prefers-reduced-motion`: o runner do Storybook não alterna a media query; checado à mão na verificação final (Task 2, passo 9).

## File Structure

- Create `packages/ds/src/core/reveal/reveal.tsx`: o componente.
- Create `packages/ds/src/core/reveal/meta.json`: metadata e descrição (fonte única).
- Create `packages/ds/src/core/reveal/reveal.stories.tsx`: exemplos e testes de interação.
- Modify `packages/ds/src/core/data-grid/data-grid.tsx` (`DataGridSelectionBar`, ~l.1463-1520), `data-grid.stories.tsx` (`SelectionBar`, ~l.370-410), `meta.json` (uma frase em `DataGridSelectionBar`).
- Modify `apps/web/src/site/i18n/items-pt-BR.json` (`reveal` novo e `data-grid` com a frase nova), `stories-pt-BR.json` e `story-text-*.json` conforme o gate pedir.
- Regenerados: `packages/ds/registry.json`, `apps/web/public/r/*.json`.

---

### Task 1: item `Reveal`

**Files:**
- Create: `packages/ds/src/core/reveal/reveal.tsx`, `meta.json`, `reveal.stories.tsx`
- Modify: `apps/web/src/site/i18n/items-pt-BR.json`, e os JSONs de story que o gate listar

**Interfaces:**
- Produces: `Reveal` exportado de `@/core/reveal/reveal`:
  `type RevealProps = React.ComponentProps<"div"> & { isOpen: boolean }` e `function Reveal(props: RevealProps)`.
  Marcação: região externa `data-slot="reveal"` com `data-open` (presente quando aberto), `inert={!isOpen}` e `aria-hidden={!isOpen || undefined}`; filho `data-slot="reveal-content"`.

- [ ] **Step 1: escrever a story com os testes (falham porque `./reveal` não existe)**

`meta.json` com `name: "reveal"`, `category: "disclosure"`, `status: "stable"`, `source: "original"`, `tags: ["disclosure", "animation", "fade", "collapse"]` e esta `description` (inglês, fonte única):
"Shows or hides its content with a height and fade transition, with no trigger: control it with `isOpen`.\n\n- Always mounted. Closed, the content is `inert` and `aria-hidden` (out of the focus order and the accessibility tree) and keeps the last content it showed, so it doesn't change while it fades out.\n- Animates `grid-template-rows`, opacity and margin in 200ms, and not at all with `prefers-reduced-motion`. It clips its children: leave room for focus rings.\n- The margin is part of the transition so a closed region can cancel the `gap` of a flex or grid parent: `className=\"-my-1.25 data-open:my-0\"` for a `gap-2.5` parent (see `RemovesParentGap`).\n\nFor a disclosure with a trigger, use `Collapsible`."

`reveal.stories.tsx` (CSF3, `title: "ds/Reveal"`, `tags: ["autodocs"]`, `parameters.docs.description.component: meta.description`), cada story com `render: function Example()` usando `useState` e `Button` de `@/core/button/button`:
  - `Default`: botão alterna `isOpen`. `play`: fechado → região `[data-slot=reveal]` tem `inert` e `aria-hidden="true"`, e `queryByRole("button", { name: "Inner" })` é nulo; clica; `waitFor` região sem `inert` e `getComputedStyle(region).opacity === "1"`; `getComputedStyle(region).transitionProperty` contém `grid-template-rows`; clica três vezes seguidas (aberto → fechado → aberto) e `waitFor` termina sem `inert`.
  - `KeepsContentWhileClosing`: conteúdo `{count} selected`, botão "Clear" põe `count` em 0 e `isOpen={count > 0}`. `play`: seleciona 3, clica "Clear", `waitFor` `inert`, e `region` `toHaveTextContent("3 selected")`.
  - `RemovesParentGap`: pai `flex flex-col gap-2.5` com botão, `<Reveal className="-my-1.25 data-open:my-0">` e um `<p>` (`data-testid` no pai e no `<p>`; o conversor de snippet os remove). `play`: fechado, `pai.getBoundingClientRect().height` é igual (±1px) a `botão.offsetHeight + 10 + p.offsetHeight`; aberto e assentado (`waitFor` opacidade `"1"`), é maior.

- [ ] **Step 2: rodar e ver falhar**

Run: `pnpm --filter @fma-ds/ds exec vitest run --project storybook src/core/reveal 2>&1 | tail -20`
Expected: FAIL (`Failed to resolve import "./reveal"`).

- [ ] **Step 3: implementar `Reveal` em `reveal.tsx`**

Região externa: `grid grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity,margin] duration-200 ease-out motion-reduce:transition-none data-open:grid-rows-[1fr] data-open:opacity-100`, mesclada com `className` por `cn`; filho `min-h-0 overflow-hidden`. O conteúdo guardado: `const [shown, setShown] = useState(children); if (isOpen && shown !== children) setShown(children);` e renderiza `isOpen ? children : shown` no filho (padrão de estado derivado no render, sem ref nem efeito). Comentário `shortcut:` na linha do estado: "re-renders once per parent render while open; only the last open frame is kept".

- [ ] **Step 4: rodar e ver passar**

Run: `pnpm --filter @fma-ds/ds exec vitest run --project storybook src/core/reveal 2>&1 | tail -20`
Expected: 3 passed.

- [ ] **Step 5: textos e gates**

Acrescentar `reveal` (tradução da `description`) a `apps/web/src/site/i18n/items-pt-BR.json`. Rodar `pnpm --filter @fma-ds/ds exec vitest run --project unit site-translations story-snippets registry-consistency item-categories 2>&1 | tail -30` e preencher só as chaves que ele listar em `stories-pt-BR.json` e `story-text-pt-BR.json` / `story-text-en.json`, copiando o padrão das entradas vizinhas.
Expected: PASS.

---

### Task 2: `DataGridSelectionBar` usa `Reveal`

**Files:**
- Modify: `packages/ds/src/core/data-grid/data-grid.tsx`, `data-grid.stories.tsx`, `meta.json`; `apps/web/src/site/i18n/items-pt-BR.json`

**Interfaces:**
- Consumes: `Reveal` de `@/core/reveal/reveal` (import por arquivo, regra 5).
- Produces: `DataGridSelectionBar` com a mesma API (`children`, `className`); a barra `[data-slot=data-grid-selection-bar]` fica sempre montada dentro de `[data-slot=reveal]`.

- [ ] **Step 1: atualizar o `play` de `SelectionBar` (falha antes da mudança)**

Depois de clicar "Clear selection": `waitFor` a região `[data-slot=reveal]` ter `inert`; a barra `[data-slot=data-grid-selection-bar]` continua com `toHaveTextContent("6 selected (5 on other pages)")`; `getComputedStyle(region).transitionProperty` contém `grid-template-rows`. Na abertura, trocar o `getByRole("button", { name: "Export" })).toBeVisible()` por `await canvas.findByRole("button", { name: "Export" })` seguido de `waitFor` opacidade `"1"` da região. Manter as asserções de status vazio, `queryByRole(Export)` nulo e foco na grid.

- [ ] **Step 2: rodar e ver falhar**

Run: `pnpm --filter @fma-ds/ds exec vitest run --project storybook src/core/data-grid -t "SelectionBar" 2>&1 | tail -20`
Expected: FAIL (não existe `[data-slot=reveal]`).

- [ ] **Step 3: implementar em `data-grid.tsx`**

`DataGridSelectionBar`: trocar `{selected.length > 0 && (<div …>)}` por `<Reveal isOpen={selected.length > 0} className="-my-1.25 data-open:my-0">` envolvendo a barra (sempre renderizada, mesmo `ref`, mesmas classes). Comentário na linha da margem: "cancels the root's `gap-2.5` (2 × 5px) while closed". Atualizar o comentário de `clear` ("the bar unmounts with the selection" vira "the bar closes and goes inert with the selection; focus goes back to the grid") e a docstring ("Opens while rows are selected"). A região `role="status"` e o `summary` não mudam.

- [ ] **Step 4: docs**

Em `data-grid/meta.json`, na linha de `DataGridSelectionBar`, acrescentar "It opens and closes with a transition." e o mesmo em `items-pt-BR.json` (`data-grid`), no mesmo ponto.

- [ ] **Step 5: rodar e ver passar**

Run: `pnpm --filter @fma-ds/ds exec vitest run --project storybook src/core/data-grid src/core/reveal 2>&1 | tail -20`
Expected: tudo passa (inclusive as stories de data-grid que não mexemos).

- [ ] **Step 6: ciclo rápido**

Run: `pnpm check:changed 2>&1 | tail -30`
Expected: Biome, type-check, unit e stories dos itens tocados passam; `registry.json` e `public/r` regenerados (aparecem em `git status`).

- [ ] **Step 7: verificação visual no navegador**

Com `pnpm storybook` rodando, abrir `ds/DataGrid → SelectionBar` e `ds/Reveal → RemovesParentGap` (Playwright MCP, só para explorar): a tabela não pula (o topo do `DataGridContainer` fica no mesmo `y` fechado e aberto, a menos da altura da barra), o anel de foco dos botões da barra não é cortado.

- [ ] **Step 8: gate completo**

Run: `pnpm verify 2>&1 | tail -30`
Expected: lint, tipos, build e unit passam.

- [ ] **Step 9: movimento reduzido (à mão)**

No mesmo navegador, `browser_emulate_media` com `reducedMotion: "reduce"` e conferir `getComputedStyle(region).transitionDuration === "0s"`.

- [ ] **Step 10: commit e PR (com o ok do usuário)**

```bash
git add packages/ds apps/web docs/superpowers/plans/2026-12-15-reveal-selection-bar.md
git commit -m "feat(ui): Reveal wrapper and an animated data-grid selection bar"
```
PR com `Closes #111` e auto-merge, como nos lotes anteriores.

---

## Fora do escopo

- `CollapsibleContent` não muda (fica com o `DisclosurePanel`).
- Adoção na sidebar do preview do radar XML: acontece no emitte-ds, depois do sync do subtree.
- Lib `motion`: descartada acima.

## Self-review

- Cobertura da #111: abre/fecha suave (Task 1/2), sempre montada, última contagem (`KeepsContentWhileClosing`), `inert` + `aria-hidden`, sem animação com `prefers-reduced-motion` (classe + passo 9), story espera o fade e confere `inert` e `grid-template-rows` (Task 2 passo 1), frase no `description` (passo 4). O "passo seguinte" da issue vira o `Reveal`, não o `Collapsible`; a issue deve ser comentada ao abrir o PR.
- Nomes consistentes: `Reveal`, `isOpen`, `data-slot="reveal"`, `data-open`, `reveal-content` em todas as tasks.
