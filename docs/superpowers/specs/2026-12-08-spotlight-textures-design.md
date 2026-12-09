# Spotlight, texturas e itens de CSS — design

Data: 2026-12-08 (revisado em 2026-12-09). Status: aguardando aprovação.

## Intenção

Produtos white label são a mesma aplicação com temas diferentes. Eles precisam marcar certas
superfícies como **de destaque** (header de modal, header de card, sidebar, card de indicador,
qualquer outra) sem condicional nos componentes nem na montagem, e deixar o **tema** decidir
como esse destaque aparece: nada, um fundo no tom, ou um degradê com textura.

A marca é o **spotlight**:

- quem monta a tela declara a intenção e o tom: `<DialogHeader spotlight tone="success">`;
- o tema declara só a aparência: `"spotlight": { "fill": "gradient", "texture": "waves" }`;
- o tema nunca troca o tom nem a intenção: ele só diz como dar vida ao tom pedido.

Além disso, uma distribuição do registro (projeto que traz `packages/` por `git subtree`)
precisa adicionar texturas novas soltando arquivos numa pasta, e publicar CSS próprio (traços
de layout sobre os componentes) sem editar arquivos que vêm do upstream.

## Metas

1. Campo `spotlight` no `ThemeSchema`: `{ fill: "none" | "solid" | "gradient", texture?: <nome> | { svg, size } }`.
   Ausente = `fill: "none"`. O tema `default` usa `none`: marcar uma superfície não muda nada
   até um tema pedir.
2. Catálogo de texturas extensível por arquivos (`src/textures/`), descoberto automaticamente
   e filtrado pelo `distribution.json`.
3. Prop booleana `spotlight` nas partes que precisam se encaixar: `DialogHeader`, `CardHeader`
   e a `Sidebar` (painel interno). A prop renderiza `data-spotlight`, o gancho do CSS.
   Qualquer outra superfície usa `data-spotlight` direto, com a classe do tom do `tone.ts`.
4. Itens de CSS: um `.css` com meta vira item de registro cujo CSS o shadcn mescla no CSS
   global do consumidor. O próprio spotlight é distribuído assim, e uma distribuição publica
   os seus traços de layout do mesmo jeito.
5. Editor `/themes` com os controles do spotlight (fill, textura, "importar SVG") e prévia;
   a exportação inclui o campo.
6. Guia `theming.md` (en + pt-BR) explica o spotlight, como adicionar textura e os itens de CSS;
   `tones.md` menciona que o spotlight segue o tom.

## Não-metas

- Catálogo extensível de fontes ou de receitas de degradê (decidido: só texturas).
- Sombras predefinidas.
- Tom do spotlight no tema (decidido pelo usuário: o tom é do componente).
- Tratamento diferente por superfície no tema (ex.: degradê na sidebar mas não nos cards):
  um tratamento único; cada componente ajusta só detalhes locais. Exceção aprovada em
  2026-12-09: a sidebar, que já tem tokens próprios, pode ter rotação, força do degradê e força
  da textura próprias (ver "Ajustes aprovados depois do plano"); fill e textura continuam únicos.
- Prop `spotlight` em AlertDialog, Sheet ou outros componentes além dos três da meta 3.
- Classe CSS própria (`.spotlight`): o gancho é só `data-spotlight` (decidido pelo usuário).

## Anti-metas

- Componente que conhece outro (regra 14): a Sidebar não sabe do Dialog; ninguém mira
  `data-slot` de outro item.
- Tema mudando tom ou intenção do componente.
- Tela de quem já usa o DS mudando: com `fill: "none"`, `spotlight` não altera cor, padding,
  margem nem borda.
- Requisição de rede: textura embutida como data URI.
- Nome ou identidade de qualquer distribuição no fma-ds.

## Abordagens consideradas

- **Onde vive** (escolhida a C): A, tudo no fork (conflita a cada sync); B, tudo genérico,
  inclusive traços de marca (põe identidade no DS); C, spotlight e texturas genéricos no
  fma-ds, traços de marca na distribuição como item de CSS.
- **Quem decide onde aparece** (escolhida a combinação, proposta do usuário): só o tema
  (tema dita composição, um campo por superfície); só quem monta (cada marca precisaria de
  código próprio); **marca no componente + aparência no tema**.
- **Quem decide o tom** (decidido pelo usuário): o componente. Tom no tema foi descartado
  porque atropelaria a intenção (um header `success` viraria `primary`).
- **Gancho** (decidido pelo usuário): prop nas partes que se encaixam + `data-spotlight`;
  sem classe própria. Nome `spotlight` (descartados: `emphasis`, abstrato; `prominent`, muda
  de forma entre prop e tema; `highlight` e `featured`, já têm outro sentido no DS).

## Design

### Tema

- `ThemeSchema.spotlight` opcional, como na meta 1. Fill e textura são independentes no schema,
  mas a textura só aparece quando `fill` não é `none`.
- `src/lib/theme/css.ts` gera:
  - duas variáveis numéricas que entram em `calc()` e `color-mix()` (um único valor
    `none`/`solid`/`gradient` não serve sem style queries): `--spotlight-on` (`1` em solid e
    gradient) e `--spotlight-gradient` (`1` só em gradient).
  - `--spotlight-texture`: `url("data:image/svg+xml,...")`, ou `linear-gradient(transparent,
    transparent)` sem textura (o Chrome descarta uma camada `none` da máscara e o esmaecimento
    sozinho pintaria); `--spotlight-texture-size`.
  - Nomes finais com quem implementa; a regra é: tudo resolvido por variáveis com fallback,
    sem style queries e sem JS.
- O item `registry:theme` (`src/lib/theme/registry.ts`) leva essas variáveis em
  `cssVars.light`/`dark`. Conferir no build que o shadcn aceita o data URI longo como cssVar;
  se não aceitar, o plano para e traz a alternativa.
- Round-trip: o CSS do editor (opção `shadowRecipe`, a mesma que já emite a receita de sombra)
  também emite `--spotlight-texture-name` para textura do catálogo; `parse.ts` lê o nome, ou
  decodifica o data URI de volta para `{ svg, size }` quando a textura foi importada. O item de
  registro não leva o nome. Teste cobre nome, SVG e ausência.

### Catálogo de texturas

- `packages/ds/src/textures/<nome>.svg` (ladrilho em preto; vira máscara) + `<nome>.meta.json`
  validado por `TextureMetaSchema`: `title`, `size` (`"240px 120px"`), `source`
  (`original` | `third-party`), `origin` obrigatório em `third-party`; terceiros numa linha de
  `src/textures/THIRD_PARTY_NOTICES.md`.
- `src/textures/index.ts` descobre os pares com `import.meta.glob` (SVG `?raw`), como
  `src/themes/index.ts`: `ALL_TEXTURES`, `selectTextures`, `TEXTURES`, `getTexture`.
- `distribution.json` ganha `textures: "*" | string[]`, opcional com padrão `"*"` (não quebra
  distribuições existentes). Campo novo de identidade: `DistributionSchema`, seção
  "Distribuição" do `AGENTS.md` da raiz e um teste em `tests/distribution*.test.ts`.
- `css.ts` continua puro e recebe o catálogo como parâmetro opcional (`textures = TEXTURES`).
  O build do registro passa o subconjunto publicado e falha se um tema publicado nomeia
  textura fora dele; testes de tema usam `ALL_TEXTURES`; o editor usa `TEXTURES`.
- Texturas iniciais (`original`): `waves`, `grid`, `dots`, `diagonals` (SVGs já existem num
  protótipo; copiar os paths).

### O CSS do spotlight

Um item de CSS (seção seguinte) chamado `spotlight`, com regras sobre `[data-spotlight]`:

- **Tom**: lê `--tone-solid`, `--tone-foreground` etc. do `tone.ts`. Sem classe de tom no
  elemento, cai em `primary` (mesmo padrão do `solid`).
- **Fundo**: com `--spotlight-on: 1`, fundo no tom e texto no `-foreground` do tom; com
  `--spotlight-gradient: 1`, degradê que começa no tom e termina sombreado (revisto em
  2026-12-09: sem o lado esbranquiçado, para manter a fidelidade ao tom; a sombra escurece em
  superfície clara e clareia em escura, ver "Ajustes aprovados depois do plano"). Com `--spotlight-on: 0`, nenhuma propriedade muda.
- **Textura**: camada `::after` (absoluta, `pointer-events: none`, `border-radius: inherit`,
  `z-index: -1` com `isolation: isolate` no elemento) pintada no `-foreground` do tom e
  recortada por `mask-image: var(--spotlight-texture), var(--spotlight-fade)` com
  `mask-composite: intersect`. Opacidade e esmaecimento em variáveis locais com fallback
  (`--spotlight-texture-opacity`, `--spotlight-fade`), que componentes e quem compõe podem
  sobrescrever. Some quando não há fundo ou a textura é `none`.

### Componentes com a prop

Cada um importa algo do item `spotlight` (para o gerador detectar a dependência pelos imports,
regra 4) e só ajusta o próprio encaixe:

- **DialogHeader**: com `spotlight`, encosta nas bordas do conteúdo quando é o primeiro filho
  (o conteúdo tem um único `p-4`; mesmo padrão do `DialogFooter`, que já usa `-mx-4 -mb-4`):
  `-mx-4 -mt-4 p-4 rounded-t-xl`, multiplicados por `--spotlight-on` (com `0`, nada muda).
  Descrição a 80% do texto; botão de fechar acompanha o `-foreground` do tom.
- **CardHeader**: mesmo raciocínio com o padding do Card (`--card-spacing`) e o raio do Card.
- **Sidebar**: `spotlight` no painel interno (`sidebar-inner` e a versão mobile). Decisão do
  autor: sem `tone`, o "tom" da sidebar são as próprias cores (`--sidebar`,
  `--sidebar-foreground`), com degradê vertical e textura de opacidade baixa; com `tone`, o tom.
- Prop `tone` nesses três: só onde ainda não existe, com os valores do `tone.ts`.
- Stories: `Dialog › Spotlight`, `Card › Spotlight`, `Sidebar › Spotlight`, e um exemplo com
  `data-spotlight` direto (ex.: no `StatCards`), aplicando um tema com `fill: "gradient"` por
  `decorators` (a story é o exemplo copiável).

### Itens de CSS

- Uma pasta `src/styles/<nome>/` com `<nome>.css`, `meta.json` e, se componentes dependem dele,
  um `index.ts` com o que eles importam (ex.: o tipo da prop). O spotlight mora em
  `src/styles/spotlight/`.
- `scripts/gen-registry-json.ts` converte o `.css` no campo `css` do item (o formato de objeto do
  shadcn; usar o parser de CSS que já estiver no workspace, ex. `postcss`, sem dependência
  nova se der). O tipo do item (`registry:style` ou outro aceito pelo CLI para "só CSS") é
  decidido testando o `shadcn add` local; o plano começa por esse teste.
- Categoria nova `style` (`tests/item-categories.test.ts` e `CATEGORY_TITLES` do `apps/web`);
  aparece no site e no `llms.txt`.
- `.storybook/preview.ts` importa `src/styles/*/*.css` com `import.meta.glob` eager, e o
  `apps/web` (site e editor) importa o `spotlight`.
- Testes: meta válido; nenhum cinza fixo do Tailwind (reaproveitar `fixed-palette.test.ts`);
  o CSS só usa variáveis de tema e de tom.

### Editor `/themes` (`apps/web/src/theme-editor/`)

- `other-panel.tsx`: seção "Spotlight" com fill (`none`/`solid`/`gradient`), textura (Select das
  `TEXTURES` com prévia do ladrilho e "Nenhuma") e "Importar SVG" (`FileUpload`, valida SVG,
  guarda `{ svg, size }`). Em `OTHER_SETTINGS`, para o `SETTINGS_COVERED` fechar.
- Prévia (`showcase.tsx` / `sidebar-preview.tsx`): sidebar, um header de card e um header de
  diálogo com `spotlight`, em dois tons, para o usuário ver o efeito.
- Textos nos dois idiomas (`src/theme-editor/i18n/`).

### Documentação

- `theming.md` (en + pt-BR): o campo `spotlight`, o limite (tema não muda tom), como adicionar
  textura, itens de CSS.
- `tones.md` (en + pt-BR): uma linha sobre o spotlight seguir o tom.
- `meta.json` de Dialog, Card e Sidebar: a prop `spotlight` na descrição.

## Ajustes aprovados depois do plano (2026-12-09)

Pedidos do usuário durante a revisão do PR #98, já implementados nele:

- **Sombra conforme a superfície**: o fim do degradê mistura o tom com `--spotlight-shade`,
  calculado pela luminosidade do texto da superfície (`--spotlight-tone-foreground`) com
  relative colors (`d = clamp(0, (l - 0.45) / 0.35, 1)`: preto em superfície clara, branco em
  escura). Sem suporte a relative colors, sempre escurece. Decidido manter o cálculo, não um
  seletor manual "escurece/clareia" (o modo claro/escuro e os tons por componente o quebrariam).
- **Sentido**: todo degradê começa no tom e termina sombreado; cada componente mantém o próprio
  ângulo (header 100°, sombra à direita; sidebar 180°, sombra embaixo).
- **Campos novos em `ThemeSpotlightSchema`** (todos opcionais, editáveis no `/themes`, com
  round-trip pelo CSS):
  - `textureOpacity: { light, dark }` (0–4): multiplica a opacidade da textura em superfícies
    claras e escuras; o CSS mistura os dois pela mesma luminosidade (`--spotlight-texture-light`
    / `-dark`).
  - `gradientRotate` (−180–180°): soma ao ângulo de cada componente (`--spotlight-gradient-rotate`).
  - `gradientStrength` (0–4): quanto a ponta se afasta do tom (`--spotlight-gradient-strength`).
  - `textureRotate` (−180–180°): gira o desenho da textura em todas as superfícies, sidebar
    inclusive. Girada, a textura vira um `<pattern>` SVG com `patternTransform` que cobre a
    superfície (`--spotlight-texture-size: 100% 100%`), sem costura em qualquer ângulo; sem
    rotação, o CSS é o de antes. `parse.ts` desfaz o envelope (`readTextureLayer`).
  - `sidebar: { gradientRotate, gradientStrength, textureOpacity }`: valores próprios da sidebar
    (`--sidebar-spotlight-*`); cada um ausente segue o geral. O CSS do spotlight não conhece a
    sidebar: ele lê variáveis neutras de superfície (`--spotlight-rotate`, `--spotlight-strength`,
    `--spotlight-texture-scale`) antes das do tema, e a sidebar as aponta para as suas; uma
    referência indefinida deixa a variável inválida e o valor geral vale (regra 14).
- **Editor**: sliders para os campos acima; a sidebar aparece atrás de um interruptor
  "Personalizar a barra lateral" (desligado = sem o objeto `sidebar`).
- **Correções no caminho**: o decorator de spotlight do Storybook só define as variáveis do
  spotlight (não sobrescreve o tema do site); o `sr-only` das reticências de Pagination e
  Breadcrumb ganhou `relative` (escapava do contêiner com rolagem); `THEME_VARS` lista todas as
  variáveis do spotlight.
- **Limite conhecido**: a textura girada é rasterizada no tamanho do ladrilho antes de girar e
  fica levemente serrilhada em telas 1x.

## Restrições

- `packages/ds/AGENTS.md`: regras 4, 9, 10 (`theme-editor-coverage`), 12, 14, 15; registro
  gerado commitado.
- Fluxo da raiz: um branch, `pnpm check:changed` a cada passo, `pnpm verify` e um PR no fim;
  `pnpm --filter web test:e2e` roda porque o editor muda; stories de Dialog, Card, Sidebar,
  StatCards com os testes de interação passando.

## Deixado para quem implementa

- Nomes finais das variáveis e a escrita das regras, desde que neutros e só com variáveis.
- Opacidades e esmaecimentos por superfície (referência: sidebar 0.08, headers 0.16).
- Ângulos dos degradês por componente (referência: header 100°, sidebar vertical).
- Onde mora o `TextureMetaSchema` (`packages/registry` ou `src/lib/theme`).
