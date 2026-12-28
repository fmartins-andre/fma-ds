Um tema é um conjunto de variáveis CSS em `:root` (claro) e `.dark` (escuro): cores, radius, fontes, espaçamento e sombras. Os componentes nunca fixam uma cor nem derivam uma da outra; eles leem essas variáveis, então trocar o tema muda o visual de tudo de uma vez.

## Instale um tema

Cada tema curado é um item do registro. Instalar um escreve as variáveis dele no seu stylesheet, substituindo as que estão lá:

```bash
npx shadcn@latest add @fma-ds/theme-<name>
```

As fontes do tema vêm junto, como pacotes `@fontsource`. Todo tema tem as duas paletas; veja [Modo escuro](/docs/dark-mode) para alternar entre elas.

## Os tokens

As cores vêm em pares: uma superfície e o texto que vai sobre ela.

| Tokens | Para |
| --- | --- |
| `background`, `foreground` | A página e o texto dela |
| `card`, `popover` (+ `-foreground`) | Superfícies elevadas |
| `primary` | A cor principal: ações principais, seleção, foco |
| `brand` | Uma segunda cor de identidade, para anúncios e rótulos, nunca para status |
| `neutral` | O tom neutro: ações discretas, badges neutros e o hover dos controles neutros |
| `success`, `warning`, `info`, `destructive` | Status |
| `muted`, `muted-foreground` | Superfícies estáticas discretas (zebra, rodapé, skeleton) e texto secundário. Nunca hover, foco ou seleção |
| `accent`, `accent-foreground` | O item em destaque numa coleção: menu, listbox, calendário, linha de tabela |
| `border`, `input`, `ring` | Linhas; borda dos campos (o mesmo valor do `border`, a menos que você mude) e, pelo `--input-mix`, o fundo deles; o anel de foco |
| `sidebar-*` | A paleta própria da sidebar |

Cada tom (`primary`, `brand`, `neutral` e os quatro status) tem três tokens:

- `--<tom>`: a cor em si, para preenchimentos, bordas e ícones.
- `--<tom>-foreground`: texto sobre a cor cheia. Numa cor saturada costuma ser o fundo da página, mas um `warning` amarelo-claro pode usar texto escuro.
- `--<tom>-text`: texto no tom, sobre a página ou sobre a tinta do soft. É o tom puxado para o `--foreground` até ficar legível.

O `--neutral` começa com a cor do texto muted, com `--background` como `-foreground` e `--foreground` como `-text`. A tinta do soft e o hover saem da mistura dele, como em qualquer tom, então acompanham o fundo em todos os temas. Uma diferença: o outline neutro usa o `--border`, para casar com os campos. Veja [Tons e variantes](/docs/tones) para como os componentes os usam.

`bg-neutral` e `text-neutral` são o token do tema. O `neutral-50` a `neutral-950` do Tailwind é outra paleta, fixa, que ignora o tema: os componentes do fma-ds nunca a usam, nem outro cinza fixo (`gray`, `zinc`, `slate`, `stone`). A DaisyUI também define `--color-neutral`; se você usar as duas, vale a folha de estilo que carregar por último.

### Configurações

| Configuração | Variável | Padrão |
| --- | --- | --- |
| Radius | `--radius` | do tema |
| Fontes | `--font-sans`, `--font-serif`, `--font-mono`, `--font-heading` | as do Tailwind |
| Espaçamento | `--spacing` | `0.25rem` |
| Espaçamento entre letras | `--tracking-normal` | `0` |
| Sombras | `--shadow-*` | do tema |
| Mistura do ícone | `--tone-icon-mix` | `42%`: quanto ícones e pontos saem do tom em direção ao `-text` |
| Mistura do soft | `--tone-soft-mix` | `10%` no claro, `28%` no escuro: a força das tintas soft |
| Base dos tons | `--tone-base` | derivada: um cinza com a luz do card e sem matiz, com o qual as tintas soft, as bordas do outline e o hover dos sólidos são misturados |
| Mistura do input | `--input-mix` | `0%` no claro, `30%` no escuro: a parte do `--input` no fundo dos campos (`bg-input-background`) |

## Customize

O editor de temas em [/themes](/themes) é o caminho mais fácil. Carregue um tema curado ou importe o seu (um `styles.css` do shadcn, um tema do tweakcn ou a URL de um item de tema), e edite as cores de cada modo, fontes, radius, espaçamento, sombras e as misturas dos tons, com os componentes no preview ao vivo. Cada par de cores mostra o contraste e reprova abaixo do mínimo. Ao lado de cada token `-text`, **Derivar do tom** recalcula o valor depois que você muda o tom. Exporte o resultado como item de registro, para instalar com `shadcn add`, ou como CSS para colar.

Ao importar um tema sem os tokens do fma-ds, como um do tweakcn, os status que faltam vêm do tema padrão, o tom neutro começa no texto muted, e o editor deriva os tokens `-text` e a mistura do ícone para passarem no contraste.

Você também pode editar as variáveis à mão. Mude o tom e o `-text` juntos, nos dois modos:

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

Respeite estes mínimos de contraste, que os temas curados cumprem:

- 4.5:1 para texto corrido, inclusive o `-text` sobre a página e sobre a tinta do soft.
- 3:1 para toda cor cheia com o seu `-foreground`, e para ícones e bordas contra a página.

## Spotlight

Um tema pode preencher as superfícies que um componente marca como spotlight (cabeçalhos de dialog e card, a sidebar), com cor chapada ou gradiente e uma textura opcional. No JSON do tema:

```json
{ "spotlight": { "fill": "gradient", "texture": "waves" } }
```

- `fill` é `none` (o padrão), `flat` ou `gradient`. Com `none` nada muda: nem cor, padding, margem, borda ou raio. A textura só aparece com um preenchimento.
- `texture` é o nome de uma textura do catálogo, ou `{ "svg": "...", "size": "16px 16px" }` para a sua (o **Importar SVG** do editor monta isso).
- `textureOpacity` (opcional, `{ "light": 1, "dark": 1 }`, cada um de `0` a `4`) multiplica a opacidade de textura que cada superfície define, em superfícies claras e escuras: uma textura escura numa sidebar clara salta mais que uma clara num cabeçalho escuro, então os dois se ajustam separados. Superfícies intermediárias misturam os dois pela luminosidade do texto (navegadores sem relative colors usam a média).
- `textureRotate` (opcional, de `-180` a `180` graus) gira o desenho da textura em todas as superfícies spotlight, a barra lateral inclusive, sem mudar onde ela fica nem como esmaece. Girada, a textura vira um padrão SVG que cobre a superfície inteira (`--spotlight-texture-size: 100% 100%`), então qualquer ângulo emenda sem costura.
- `gradientRotate` (opcional, de `-180` a `180` graus) gira o gradiente de toda superfície, somado ao ângulo dela. Todo gradiente começa na cor da superfície: os cabeçalhos terminam à direita, a sidebar embaixo.
- `gradientMix` (opcional, de `"0%"` a `"50%"`, padrão `"25%"`) é o quanto a ponta final do gradiente anda em direção à outra variante do componente: uma superfície `solid` (o tom cheio) termina em direção à cor soft do tom, uma superfície `soft` termina em direção ao tom cheio. Qualquer superfície sem classe de tom termina em direção ao preto ou ao branco (escurece em superfícies claras, clareia nas escuras), e a sidebar também, a menos que o `tone` dela leve a ponta para `sidebar-primary` ou `primary` (o global). A checagem de contraste testa o texto na ponta final, a 3:1, na mistura do próprio tema.
- `sidebar` (opcional) dá à barra lateral `gradientRotate`, `gradientMix` e `textureOpacity` próprios (aqui um número só, de `0` a `4`, porque a barra lateral é uma superfície só). Cada um que ficar de fora segue o ajuste geral. No CSS, são `--sidebar-spotlight-gradient-rotate`, `--sidebar-spotlight-gradient-mix` e `--sidebar-spotlight-texture-opacity`.
- O tema nunca escolhe o tom nem a variante. Quem escolhe é o componente, ou quem o compõe.

O que mudou: o preenchimento `solid` agora é `flat`, e `gradientStrength` (um multiplicador) agora é `gradientMix` (uma porcentagem, `--spotlight-gradient-mix` no CSS). JSON de tema com os valores antigos não é mais aceito. O gradiente de uma superfície `solid` agora termina em direção à cor soft do tom, e não ao preto ou ao branco, e os tons de 20 temas curados ficaram um pouco mais escuros (ou mais claros no modo escuro) para o texto manter 3:1 nessa ponta.

Marque uma superfície com a prop `spotlight` em `DialogHeader`, `CardHeader` e `Sidebar` (mais `tone`), ou com `data-spotlight` e uma classe de tom em qualquer outro elemento:

```tsx
<CardHeader spotlight tone="success" />
<CardHeader spotlight="soft" tone="info" />
<CardHeader spotlight="ghost" tone="warning" />
<div data-spotlight="soft" className={toneVariants.info}>...</div>
```

O CSS do spotlight vem junto com `DialogHeader`, `CardHeader` e `Sidebar` quando você os instala; para um `data-spotlight` solto, instale-o com `npx shadcn@latest add @fma-ds/spotlight`.

O componente escolhe a variante: `spotlight` (ou `"solid"`) pinta o tom cheio com o `-foreground` dele, `spotlight="soft"` a tinta soft do tom com o `-text`, `spotlight="ghost"` mantém o fundo do próprio componente, com o `-text` e o gradiente terminando na tinta soft (o preenchimento flat mostra só a textura). O `soft` precisa de uma classe de tom: um `data-spotlight="soft"` solto, sem ela, fica igual ao `solid`. Sem tom, é `primary`; uma `Sidebar` sempre pinta as próprias cores e não tem `soft`: o `tone` dela (`sidebar-primary` ou `primary`) só escolhe onde o gradiente termina. O CSS do spotlight fica em `@layer components`, então uma utility no mesmo elemento vence: não dê ao elemento spotlight um `text-*` próprio. `Card` e `StatCard` definem a própria cor de texto; em outros componentes com cor de texto própria, sobrescreva você mesmo.

Num spotlight `solid` com preenchimento, um `Button` ghost fica em repouso na cor do texto da superfície e, no hover, mostra uma ficha clara no próprio tom (uma ação destructive fica vermelha); um `DescriptionTerm` usa essa cor de texto a 75% e um `DescriptionDetails`, por inteiro. Os dois leem duas variáveis herdadas que o spotlight define: `--ghost-ink` (a cor do texto) e `--ghost-ink-on` (de `0` a `1`). Um spotlight `soft` ou `ghost`, e qualquer superfície dentro dele que pinte o próprio fundo (`bg-background`, `bg-card`, `bg-popover`, `bg-input-background`, `bg-sidebar`), definem `--ghost-ink-on: 0` para o que contêm; dê `[--ghost-ink-on:0]` a uma superfície sua que use outro fundo. Para usar a cor do texto num componente seu: `color-mix(in oklab, var(--ghost-ink, transparent) calc(var(--ghost-ink-on, 0) * 100%), <a cor de sempre>)`.

Sobrescreva localmente com variáveis CSS no elemento ou num ancestral: `--spotlight-angle`, `--spotlight-gradient-from`, `--spotlight-gradient-mid`, `--spotlight-gradient-to`, `--spotlight-texture-opacity` e `--spotlight-fade`.

Para adicionar uma textura, ponha um SVG preto em `src/textures/<nome>.svg` com um `<nome>.meta.json` (`title`, `size`, `source`; as de terceiros também precisam de `origin` e de uma linha em `THIRD_PARTY_NOTICES.md` com a licença). O `distribution.json#textures` da distribuição (`"*"` por padrão, ou uma lista de nomes) diz quais são publicadas.

O próprio CSS do spotlight é um item de CSS (`registry:style`): uma pasta `src/styles/<nome>/` com `<nome>.css`, `meta.json` e, opcionalmente, `index.ts`. O `shadcn add` o mescla no seu CSS global.

## Vindo do shadcn

Os temas do fma-ds usam os nomes de token do shadcn e acrescentam `brand`, `neutral`, os status e os tokens `-text`. Eles não definem `--secondary` nem `--invert`. Um tema padrão do shadcn não tem os tokens do fma-ds, então os componentes do fma-ds precisam de um tema do fma-ds, ou de um tema importado no editor e exportado de novo. Um componente oficial do shadcn que usa `bg-secondary` precisa desse token no seu tema, ou de uma troca para a família muted ou para um tom. Os componentes oficiais também fazem o hover dos controles neutros com `bg-muted`; no fma-ds o `muted` é estático, então use o tom neutro (`toneVariants.neutral` com `hover:bg-(--tone-hover)`).
