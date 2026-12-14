# Abas com `variant` × `tone` e forma por variáveis (`Tabs`, `TabNav`)

Status: aprovado em 2026-12-14, com o `soft` neutro na receita dos tons e, depois, o texto
das inativas no `soft` a 80% (escuro: 90%), confirmado antes da implementação. Issue #115.

## Por quê

- No `line`, a aba atual fica na cor do texto. Destacar com a cor do tema exige seletor interno e
  classe em cada item.
- A variante `primary` usa nome de tom como variante (fora da regra 15) e reprova em contraste:
  rótulo atual abaixo de 4,5:1 em 16 de 46 tema × modo, inativas (80%) abaixo de 3:1 em 8.
- Mudar a forma exige conhecer `data-slot` e `group-data`.

Os contrastes deste documento foram calculados dos tokens. Depois de implementar, `soft` e `solid`
foram medidos no navegador (23 temas, claro e escuro; tons neutral, primary, brand e info).

## Objetivo

`variant` (`soft`, `solid`, `ghost`) × `tone` (os 7) no `TabsList` e no `TabNav`; cor do tema na
linha com `tone="primary"`; forma por `--tabs-radius` e `--tabs-item-px`; contraste da `primary`
corrigido.

**Não-objetivos:** `outline`, `stepper`, pílula como padrão, token de tema novo, prop `surface`.
**Fracasso, mesmo funcionando:** o visual padrão mudar sem o consumidor pedir, ou a forma continuar
exigindo seletor interno. (Mudam de propósito: o `solid`, por contraste, e o `soft` neutro, na faixa e nas inativas.)

## Abordagens

1. **Contrato.** Só trocar o padrão do `line` para primário (proposta original, sem quebra) ou
   adotar `variant` × `tone`. **Escolhido: `variant` × `tone`**, com quebra de API.
2. **Onde ficam as classes.** Cada componente com as suas ou um módulo comum. **Cada um com as
   suas:** a seleção (`data-selected` × `aria-current`) e a linha diferem, sobra pouco para dividir
   e o módulo seria mais um item no registro.
3. **Forma no `Tabs`.** O indicador fica fora do `TabListPrimitive`. (A) variáveis na raiz `<Tabs>`;
   (B) no `TabsList`, com o indicador copiando o raio por JavaScript. **Escolhido: A**, sem código
   extra e com a mesma regra do `TabNav`.

## API

| hoje | depois |
|---|---|
| `default` | `soft` (padrão) |
| `line` | `ghost` |
| `primary` | `solid` |

- Sem alias. `tone` segue `defaultTone`: `primary` no `solid`, `neutral` nas outras.
- `tone` fica ao lado do `variant`: no `TabsList` e no `TabNav`.
- As chaves de `tabsListVariants` e `tabNavListVariants` mudam junto.
- `data-variant` passa a ter os nomes novos. Seletores `[variant=default|line|primary]` de quem
  consome deixam de casar **sem erro de tipo**: entra na tabela de migração.

As classes de tom vão no `tabs-list-container` (que envolve lista e indicador) e no `<nav>`.

## Receitas

| parte | `soft` | `solid` | `ghost` |
|---|---|---|---|
| faixa | `--tone-soft` | `--tone` | sem fundo |
| indicador | segmento como o `default` de hoje | segmento como o `primary` de hoje | sublinhado em `--tone`; neutral: `bg-foreground` |
| rótulo atual | `--tone-text` | `--tone-text` | `--tone-text` |
| inativas | `foreground` a 80% (escuro: 90%) | `--tone-foreground` 100% | como hoje |
| hover nas inativas | como hoje | fundo (abaixo) | como hoje |

- O rótulo atual não muda de cor no hover. Tudo vale nos dois modos.
- No neutral, `--tone-text` é igual a `foreground` em todos os temas: o rótulo atual não muda.
- **O `soft` neutro segue a receita dos tons** (decisão do usuário): a faixa do padrão muda em 35
  de 46.
- **Inativas no `soft`** (escolha minha, feita depois da aprovação): como hoje (60%; no escuro,
  `muted-foreground`), o texto ficaria abaixo de 4,5:1 sobre a faixa nova em 20 de 23 temas
  escuros. Com 80% no claro e 90% no escuro há menos reprovados que hoje nos dois modos (claro: de
  19 para 2; escuro: de 4 para 1 no neutral e 2 nos tons). No escuro, o hover (100%) quase não se
  nota.
- **Hover no `solid`** (escolha minha, visual novo): com as inativas já em 100%, a cor do texto não
  serve de resposta. A aba sob o ponteiro ganha o fundo que um botão `ghost` tem sobre o tom cheio
  (mistura de 12% de `--tone` com `--tone-shade`, o `--tone-hover` de `toneSurface.solid`). Não
  aplicar `toneSurface.solid` na faixa: ele troca o `--tone-text` que o rótulo atual lê.
  **O hover nunca pinta a aba selecionada:** as abas ficam acima do indicador (`z-10`) e o fundo
  cobriria o segmento.

## Forma

| variável | quem lê | sem a variável |
|---|---|---|
| `--tabs-radius` | faixa | `--radius-lg` (hoje) |
| `--tabs-radius` | indicador de segmento e abas: `calc(var(--tabs-radius, calc(var(--radius-md) + 3px)) - 3px)` | `--radius-md` (hoje) |
| `--tabs-item-px` | respiro lateral das abas | `Tabs`: `--spacing(1.5)`; `TabNav`: `--spacing(2.5)`; `solid` nos dois: `--spacing(4)` |

O fallback interno não sai do da faixa de propósito: `--radius-lg - 3px` dá 7px, e a fórmula
mantém os 8px de hoje.

- Os componentes só leem com fallback, nunca declaram. Não são tokens de tema.
- Uso: `<Tabs className="[--tabs-radius:9999px]">` e `<TabNav className="…">`.
- Limites, a registrar no guia: no `TabsList` ou no `listClassName` a variável não alcança o
  indicador; abas aninhadas num painel herdam a forma.
- O recuo lateral do lado do ícone e o sublinhado do `ghost` continuam como hoje, e a faixa do
  `ghost` segue sem raio.

## Riscos aceitos

- `soft` com tom, no escuro: o rótulo atual sobre o segmento fica abaixo de 4,5:1 em 5 de 23
  (mínimo 4,17). No neutral passa em todos.
- Sublinhado em `--primary` abaixo de 3:1 sobre o card em 6 de 46 (amber-minimal claro,
  kodama-grove claro, elegant-luxury escuro, starry-night escuro, supabase nos dois); `brand`, 9.
  `--tone-icon` passaria em tudo, mas mostra menos a cor. No supabase claro, o rótulo atual e o
  inativo também ficam quase iguais. Só afeta quem pede o tom.
- `solid`: o rótulo inativo (`--tone-foreground` sobre `--tone`) fica abaixo de 4,5:1 em parte dos
  temas (mínimo medido 3,04); é o par do próprio tema, o mesmo de um botão `solid`.
- `solid`: segmento atual abaixo de 3:1 contra a faixa em 8 (primary) e 10 (brand), como a
  `primary` de hoje (escolha minha).

## Alcance

- `core/tabs/tabs.tsx`, `core/tab-nav/tab-nav.tsx` (inclusive o comentário que ensina a estilizar o
  indicador por `data-slot`).
- `core/emoji-picker/emoji-picker.tsx`: `line` → `ghost`, sem mudança visual.
- Stories de tabs, tab-nav, page-header, app-shell e dialog.
- Site: `story-preview.tsx`, `item-page.tsx`, `showcase.tsx`.
- Guias `tabs.md` e `tones.md` (en e pt-BR, com a tabela de migração), os dois `meta.json`,
  `items-pt-BR.json`, registro gerado.

## Testes

- `tests/tone-variants.test.ts`: um `describe` próprio para cada componente (variantes, tom padrão,
  a faixa de cada variante). Fora do laço `recipes`, que exige `border` na receita: a faixa não tem
  borda, e pôr uma mudaria a altura. A borda transparente já está nas abas.
- Stories `!autodocs` nos dois: `ShouldPaintTheTones` (faixa, rótulos, hover do `solid`, modo
  escuro), `ShouldHighlightTheCurrentTabInPrimary` (`ghost` + `tone="primary"`: indicador em
  `--primary`, rótulo em `--primary-text`; e o neutral em `foreground`) e
  `ShouldShapeTabsFromVariables` (raio computado da faixa, do indicador e da aba atual).
- Fim do lote: `pnpm verify`, `test:storybook` completo e `pnpm --filter web test:e2e`.
- Conferir no navegador, porque só foi calculado: inativas e rótulo atual no `soft` e o hover do
  `solid`.

## Fica para quem implementar

Classes exatas, se `tone` entra no `cva` ou no `cn`, como limitar o hover às abas não selecionadas e
as stories de exemplo de variantes e tons. Um branch e um PR.
