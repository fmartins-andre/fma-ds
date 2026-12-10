# Controles sobre a superfície do próprio tom (`surface`)

Status: aprovado em 2026-12-10. Substitui a proposta anterior (`toneSurface` + `surfaceAction` com
`--surface` / `--surface-foreground`), descartada: botões de tom qualquer sobre superfície de tom
qualquer não são um padrão a suportar.

## Por quê

Um controle do tom X sobre uma superfície do mesmo tom X (ação dentro de um `Alert` solid ou soft,
CTA no card da marca) hoje quebra: o solid sobre o solid tem o fundo igual à superfície e some; o
soft sobre o soft some; o hover do outline/ghost sobre o soft some; o texto do outline/ghost sobre o
solid é o `-text` do tom, ilegível na cor cheia. Medido nos 23 temas × 2 modos × 7 tons
(bancada em https://claude.ai/artifact/Gfbbfhuo9oNbJzhLPDmnWU).

## Objetivo

Uma prop `surface?: "page" | "solid" | "soft"` (padrão `"page"`, comportamento de hoje) no `Button`
(e `LinkButton`, `buttonVariants`) e no `Toggle`. Ela diz sobre o que o controle está; o tom do
controle é o tom da superfície.

Não-objetivos: tons diferentes do da superfície (sem garantia, sem validação em runtime); outros
componentes com tom (Badge, IconTile, Alert etc.); superfícies muted/card.

## Receitas

Sobre `solid` (fundo `--X`, texto `--X-foreground`):

| variante | repouso | hover |
|---|---|---|
| solid | fundo `--tone-foreground`, texto `--tone` | `--tone-foreground` 85 % com `--tone` |
| soft | fundo `--tone` 85 % com `--tone-shade`, texto `--tone-foreground` | 75 % com `--tone-shade` |
| outline | linha `--tone` 55 % com `--tone-foreground`; texto `--tone-foreground` | `--tone` 88 % com `--tone-shade` |
| ghost | texto `--tone-foreground` | `--tone` 88 % com `--tone-shade` |

Sobre `soft` (fundo = soft do tom, texto `--X-text`):

| variante | repouso | hover |
|---|---|---|
| solid | como hoje | como hoje |
| soft | fundo `--tone-base` | `--tone` a 0,4 × `--tone-soft-mix` sobre `--tone-base` |
| outline / ghost | como hoje | `--tone-base` |

Ícone segue o texto (`--tone-icon` = `--tone-foreground` sobre o solid).

## `--<tom>-shade` (derivado, não editável)

Como o `--tone-base`, é calculado pelo tema em `lib/theme/css.ts` (`modeThemeVars`), por modo, para
os 7 tons; não entra em `COLOR_TOKENS` nem no editor. É a cor para onde o hover anda sobre a cor
cheia: preto se o `-foreground` for mais claro que o tom, branco se for mais escuro; se 12 % nessa
direção mudar menos de 1,1:1 (tom já no extremo), o próprio `-foreground`. O `toneVariants[tom]`
declara `--tone-shade: var(--<tom>-shade)`; as receitas leem `var(--tone-shade, var(--tone-foreground))`
(tema antigo sem o derivado cai no véu do `-foreground`). `styles.css` traz os valores do tema
default em `:root` e `.dark`.

Medido nos 23 temas: hover de outline/ghost sobre o solid fica no limite do próprio par
`X`/`X-foreground` (2 casos abaixo de 3, os mesmos do par); soft sobre o solid, 0 abaixo de 3;
sobre o soft, 0 abaixo de 4,5 e 9 casos (tons quase brancos) em que o soft/base mal se distingue.
O solid invertido herda o par do tema; o hover dele (85 %) tem 29 casos abaixo de 3, o mesmo custo
do hover do solid de hoje.

## Toggle

O `Toggle` ganha `tone?: Tone` (padrão `neutral`, hoje fixo) e `surface`. Texto passa a ser
`--tone-text` só quando `surface` não é `page` (na página continua herdando, como hoje). Sobre
`solid`/`soft`, o pressionado usa o hover mais forte da receita (soft-hover da superfície) no lugar
do `accent`, que é token de página.

## Implementação (decidido)

- `lib/tone.ts` exporta `SURFACES` / `Surface` e `toneSurface: Record<Surface, string>` genérico
  (lê `--tone-*`, nada por tom), com versão `dark:` das variáveis que o `toneVariants` tem em `dark:`.
- Componentes aplicam `toneSurface[surface]` depois de `toneVariants[tone]` no `cn` (o merge
  substitui a variável).
- O solid invertido não troca `--tone`/`--tone-foreground` (ciclo): é `compoundVariants` da receita.
- `data-surface` no elemento, como `data-tone`.

## Documentação

`tones.md` (en + pt-BR): seção "Sobre a superfície do tom". `meta.json` do Button e do Toggle.
Stories: `OnSurface` (Button) com Alert solid e soft; Toggle com `surface`.
