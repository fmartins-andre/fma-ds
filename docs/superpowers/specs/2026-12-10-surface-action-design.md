# Controles sobre superfícies coloridas (`surfaceAction`)

Status: proposta, para discussão. Plano preliminar em
`docs/superpowers/plans/2026-12-10-surface-action.md`.

## Problema

Um botão (ou outro controle com `variant` × `tone`) posto sobre uma superfície colorida fica com
texto, borda e hover errados. Exemplo no próprio repositório: o card "Marca" do showcase do editor
de temas (`apps/web/src/theme-editor/showcase.tsx`) tem um `<Button variant="outline" size="sm">`
sobre `brandSurface`. Sobre a cor da marca:

- o texto sai em `--neutral-text` (escuro no claro), não no `--brand-foreground` da superfície;
- a borda é o `--border`, um cinza claro calibrado para o card;
- o hover é o soft do neutral, um cinza **opaco** misturado com `--tone-base` (o card): o botão
  vira um bloco cinza sobre a marca.

### Por que acontece

Os tons (`src/lib/tone.ts`) são calculados contra a página: `--tone-text` foi feito para ler sobre
ela, e `--tone-soft`, `--tone-soft-hover` e `--tone-line` misturam o tom com `--tone-base`, o cinza
do card. O `toneVariants[tone]` declara essas variáveis **no próprio elemento** do controle, então o
controle não herda nada da superfície em que está (por isso o `--ring` do `brandSurface` funciona e
o resto não: o anel não é redeclarado pelo tom).

O `tone` diz qual é a cor do controle, não sobre o que ele está. Trocar o tom não resolve:

| variante | sobre uma superfície colorida, com qualquer tom |
|---|---|
| `solid` | funciona só se a cor do tom contrastar com a da superfície **naquele tema**; o gate de contraste não mede cor cheia sobre cor cheia (no tema `default`, `--brand` e `--primary` são o mesmo quase preto). Do mesmo tom da superfície, some. |
| `outline` | texto `--tone-text` e borda misturada com o card: feitos para a página. |
| `soft`, `ghost` | fundo e hover opacos, misturados com o card. |

O que falta é o tom "contrário da superfície": texto e borda no `-foreground` dela e hover como um
véu translúcido desse foreground. Hoje quem compõe precisa montar isso à mão, redefinindo
`--tone-*` no `className` do controle.

Afeta toda superfície colorida, não só a de marca: o `AuthLayout` já tem `brandSurface="primary"`
(`SURFACE_CLASSES` em `src/blocks/auth/auth.tsx`), e qualquer painel em `success`, `warning` etc.
cai no mesmo caso.

## Proposta

Duas peças, ligadas por variáveis CSS neutras (regra 14: nenhuma conhece a outra).

### 1. A superfície publica as próprias cores

```
--surface             o fundo da superfície
--surface-foreground  o texto sobre ela
```

- `toneSurface: Record<Tone, string>`: uma superfície cheia por tom, com classes literais (como o
  `toneVariants`). Ex.: `success` →
  `bg-success text-success-foreground [--ring:var(--success-foreground)] [--surface:var(--success)] [--surface-foreground:var(--success-foreground)]`.
- `brandSurface` passa a declarar as duas variáveis (e pode virar `toneSurface.brand`).
- `SURFACE_CLASSES` do `AuthLayout` usa `toneSurface.primary` / `brandSurface`.

### 2. Um único `surfaceAction` para o controle

String de classes que redefine o tom do controle a partir da superfície:

| variável | valor | efeito |
|---|---|---|
| `--tone` | `var(--surface-foreground)` | solid: fundo no texto da superfície |
| `--tone-foreground` | `var(--surface)` | solid: rótulo na cor da superfície |
| `--tone-base` | `var(--surface)` | as misturas (hover do solid) vão para a superfície, não para o card |
| `--tone-text`, `--tone-icon` | `var(--surface-foreground)` | outline, ghost, soft |
| `--tone-line` | foreground ~60% translúcido | borda do outline |
| `--tone-hover` | foreground ~15% translúcido | hover do outline e do ghost |
| `--tone-soft` / `--tone-soft-hover` | foreground ~15% / ~25% translúcido | soft |

```tsx
<div className={toneSurface.success}>
  <Button variant="outline" className={surfaceAction}>Ver detalhes</Button>
</div>
```

Qualquer variante funciona sobre qualquer superfície, e o contraste já está coberto: todo par
`X` / `X-foreground` dos sete tons está em `CONTRAST_PAIRS`. Vale para todo componente que lê
`--tone-*` (Button, Badge, IconTile, Alert, Bubble, Glance), sem que eles saibam da superfície.

Por que nomes novos e não o `--tone` do pai: o controle redeclara `--tone` em si mesmo, e uma
variável que se referencia é inválida no CSS. A superfície precisa publicar com outro nome.

### Pontos de atenção

- **`dark:` dos tons**: o `toneVariants` declara `dark:[--tone-soft…]`, `dark:[--tone-soft-hover…]`
  e, nos tons coloridos, `dark:[--tone-line…]`. O `cn` não substitui uma classe `dark:` por uma sem
  variante, e no escuro ela vence. O `surfaceAction` precisa declarar também as versões `dark:`
  dessas variáveis (um teste fixa o conjunto contra o `toneVariants`).
- **Fallback**: fora de uma superfície, `--surface` / `--surface-foreground` caem em
  `--background` / `--foreground`; um `surfaceAction` esquecido fora de lugar vira um controle
  invertido sobre a página, sem quebrar.
- **Continua manual**: quem esquece o `surfaceAction` volta ao problema. A alternativa que tira
  isso do consumidor é o próprio `tone.ts` ler `--surface*` com fallback (os tons passariam a se
  calcular contra a superfície herdada); é mais geral e mais invasiva, fica registrada como
  evolução possível, fora deste escopo.
- **Identidade da marca**: o `brand.ts` diz que a marca é só identidade (nunca estado). O
  `surfaceAction` sobre `brandSurface` não usa a marca para o estado do controle: o hover é um véu
  do foreground.

## Decisões em aberto

1. Nomes: `surfaceAction` / `toneSurface` / `--surface*`, ou `onSurface`, `surfaces`...
2. Onde mora: nova lib `src/lib/surface.ts` (registry:lib, meta e testes próprios) ou dentro do
   `tone.ts`.
3. `brandSurface` continua em `brand.ts` (só ganha as variáveis) ou vira alias de
   `toneSurface.brand`.
4. Percentuais do véu (60 / 15 / 25%): fixos ou configuráveis no tema, como o `softMix`.
