# packages/ds/AGENTS.md

Regras dos componentes, para agentes de IA. Valem para `packages/ds` e `packages/registry`
e moram aqui, e não no `AGENTS.md` da raiz, porque `packages/` pode ser levado para outro
repositório por `git subtree`, e as regras vão junto. O `AGENTS.md` da raiz cobre o resto do
repositório (ambiente, comandos da raiz, git, fluxo de trabalho). Detalhes e motivações estão
no `CONTRIBUTING.md` do fma-ds.

## O que é

`@fma-ds/ds`: componentes, blocos, libs, hooks e temas publicados como registro compatível
com o formato do [shadcn/ui](https://ui.shadcn.com) (`shadcn add <namespace>/<nome>`), não no
npm. Namespace, pasta de instalação, pasta de saída do registro e temas publicados vêm do
`distribution.json` da raiz do repositório (schema em `packages/registry/src/distribution.ts`).
Tudo instala em pastas `<installDir>` (`components/<installDir>/`, `hooks/<installDir>/`,
`lib/<installDir>/`), e as dependências entre itens são `<namespace>/<nome>`, para nunca
colidir com o shadcn oficial. Base de interação: **react-aria-components** (style `aria-nova`
do shadcn CLI, em `packages/ds/components.json`).

## Estrutura

```
packages/registry/  → @fma-ds/registry: schemas zod do formato registry.json (ComponentMetaSchema etc.)
packages/ds/        → @fma-ds/ds: os componentes
  src/core/<nome>/<nome>.tsx          código do componente
  src/core/<nome>/meta.json           metadata (fonte única da descrição)
  src/core/<nome>/<nome>.stories.tsx  story do Storybook (obrigatória)
  src/lib/, src/hooks/                libs e hooks publicados como registry:lib / registry:hook
                                      (<nome>.ts + <nome>.meta.json, ou pasta <nome>/ com meta.json)
  src/blocks/<nome>/                  blocos (registry:block): composições multi-arquivo de
                                      componentes, com meta.json e <nome>.stories.tsx
  src/design-tokens/                  stories dos tokens; tokens em src/styles.css (Tailwind v4)
  src/themes/<nome>.json              temas curados (registry:theme "theme-<nome>"); descobertos por index.ts; o distribution.json filtra
  src/lib/theme/                      lib de temas (schema, CSS, import, item de registro); não publicada
  scripts/                            gen-registry-json, add-shadcn, add-from-registry,
                                      registry-build, story-snippets (código dos exemplos do site)
  tests/                              testes unit (vitest) + gates estruturais
  registry.json                       GERADO — não editar à mão
```

## Comandos (de `packages/ds`, ou com `pnpm --filter @fma-ds/ds` da raiz)

```bash
pnpm build             # tsc + gera registry.json + <registryOutDir>/*.json
pnpm exec vitest run --project unit   # testes unit e gates
pnpm test:storybook    # testes de interação (Playwright/Chromium)
pnpm storybook         # dev server na porta 6006
pnpm build-storybook   # build estático em storybook-static/
pnpm add:shadcn <nomes...> | all      # vendoriza componentes oficiais do shadcn
pnpm add:registry <url | @ns/nome>    # baixa componente de registro de terceiros
```

`FMA_DS_SITE_URL` (o `homepage` do registro) é obrigatória para o build; schema em
`packages/registry/src/env.ts`.

## Regras essenciais

1. **Arquivos gerados**: `packages/ds/registry.json` e `<registryOutDir>/*.json` (do
   `distribution.json`; no fma-ds, `apps/web/public/r`) são saída de
   `pnpm --filter @fma-ds/ds build`. Nunca edite à mão. Depois de qualquer mudança em `packages/ds/src/core/**` (ou nos scripts), rode o build e **commite os arquivos
   gerados junto** — o CI e o hook de pre-commit falham se estiverem fora de sincronia.
2. **Todo componente** em `src/core/<nome>/` precisa de `<nome>.tsx`, `meta.json` válido
   contra `ComponentMetaSchema` (`packages/registry/src/schema.ts`) e `<nome>.stories.tsx`.
   O teste `tests/registry-consistency.test.ts` impõe isso.
   Libs/hooks em `src/lib` e `src/hooks` só são publicados se tiverem metadata
   (`<nome>.meta.json` ao lado do arquivo, ou `meta.json` dentro da pasta da lib); em vez de
   story, exigem testes unit em `tests/` importando `@/lib/<nome>` / `@/hooks/<nome>`.
   `src/lib/utils.ts` não é publicado. Testes unit rodam com `TZ=UTC`.
   Blocos em `src/blocks/<nome>/` publicam todos os `.ts(x)` da pasta (menos stories) e
   instalam em `components/<installDir>/<nome>/`; em vez de teste unit, exigem `<nome>.stories.tsx`.
3. **`meta.json`**:
   - `source`: `"shadcn"` (vendorizado como está), `"customized"` (oficial alterado — mude
     pra isso ao editar um componente `shadcn`), `"original"` (nosso) ou `"third-party"`
     (exige `origin` com a URL/ref; confira a licença antes de republicar).
   - `category` é uma lista fechada (`tests/item-categories.test.ts`); categoria nova entra lá e,
     se o repositório tiver `apps/web`, em `CATEGORY_TITLES` (`apps/web/src/site/registry.ts`).
   - `description` é a **única** fonte da descrição: a story lê via
     `parameters.docs.description.component: meta.description`. Não duplique o texto.
4. **Dependências são detectadas automaticamente** pelos imports (`detectNpmDependencies` /
   `detectRegistryDependencies` em `scripts/gen-registry-json.ts`). Não as declare à mão.
   Toda dependência npm importada por um componente precisa estar em
   `packages/ds/package.json#dependencies` (verificado por `tests/registry-dependencies.test.ts`).
   O `@types/<dep>` que estiver em `devDependencies` vai junto, como `devDependencies` do item.
5. **Imports nos componentes**: `cn` vem do pacote npm `cn` (`import { cn } from "cn"`);
   `src/lib/utils.ts` é só re-export. Outros componentes do registro via
   `@/core/<outro>/<outro>` ou `../<outro>/<outro>`. Libs em pasta são importadas por um
   arquivo (`@/lib/date-fns-compat/index`), nunca pela pasta: o CLI do shadcn só reescreve
   imports que nomeiam arquivos, e pelo nome, não pelo caminho: arquivo importado por alias precisa
   de nome único no registro, e `export ... from "@/..."` não é reescrito: importe e exporte em
   separado (`tests/registry-import-names.test.ts`). Variantes com
   `class-variance-authority`.
   Ícones de `lucide-react`.
6. **API react-aria**: os componentes seguem a API do react-aria-components, não a do Radix
   (ex.: `isDisabled` em vez de `disabled`, sem `asChild` — `LinkButton` pra link com cara
   de botão). Leia o componente existente antes de assumir a API do shadcn padrão.
7. **Stories**: formato CSF3 com `satisfies Meta<typeof X>`, `tags: ["autodocs"]`, título
   `ds/<Nome>`. Testes de interação são `play` functions dentro da story (sem `.test.tsx`
   separado), usando `storybook/test`. Siga uma story existente (ex.: `core/badge/`).
   O render de cada story **é o exemplo copiável** do site (`scripts/story-snippets.ts`
   converte em `export function`, resolvendo `{...args}`/`args.x`, tirando spies `fn()`,
   `play`, `decorators` e `data-testid`): escreva o uso real do componente. Ambiente de teste
   (providers fixos, fixtures, leitura do valor, `RouterProvider` com spy) vai em `decorators`;
   stories só de regressão (`Should*`) levam `tags: ["!autodocs"]`. Detalhes no
   `CONTRIBUTING.md` ("A story é o exemplo do site"); `tests/story-snippets.test.ts` impõe.
8. **Novo componente vindo do shadcn**: use `pnpm add:shadcn <nome>` em vez de copiar código
   — o script instala deps, move pra `src/core/<nome>/` e cria o `meta.json` stub (edite
   descrição/categoria/tags depois).

9. **Temas**: `src/themes/<nome>.json` segue `ThemeSchema` (`src/lib/theme/schema.ts`) com
   todos os tokens de `tests/required-tokens.ts`. O `src/themes/index.ts` descobre os arquivos
   sozinho, e o `themes` do `distribution.json` escolhe quais são publicados.
   `default.json` precisa bater com `styles.css`. Terceiros: `source: "third-party"`, `origin`
   e linha em `src/themes/THIRD_PARTY_NOTICES.md`. `*-foreground` é texto sobre a cor cheia em
   todos os tons, como `primary-foreground`; `*-text` é texto no tom (sobre a página ou o soft),
   valor inicial de `deriveToneText`. Ícone no tom = mistura do tom com o `-text` (`iconMix`).
   O neutral tem `--neutral` / `-foreground` / `-text` (valor inicial: `muted-foreground`,
   `background`, `foreground`). `--input` é a borda dos campos (por padrão, o valor do `--border`)
   e o fundo deles é `bg-input-background` (`--input-mix`: 0% claro, 30% escuro). Componentes leem
   os tokens, nunca derivam de `--background` / `--foreground`, nem usam os cinzas fixos do
   Tailwind (`neutral-100`, `zinc-500`, `gray-*`, `slate-*`, `stone-*`;
   `tests/fixed-palette.test.ts`). O `tests/themes.test.ts` impõe essas regras dos tokens de tema
   e o gate de contraste.
   `--secondary` e `--invert` foram aposentados: ao vendorizar, troque por muted ou um tom
   (`tests/retired-tokens.test.ts`). Se o repositório tiver `apps/web`, o guia `theming.md` explica o
   sistema ao usuário: token ou configuração nova entra nele (en + pt-BR).
10. **Todo token de tema é editável no editor (`/themes`, quando há `apps/web`)**. Token novo: declare em
   `styles.css` (`:root`, `.dark`, `@theme inline`), em `COLOR_TOKENS`
   (`src/lib/theme/schema.ts`) **e** em `tests/required-tokens.ts`, adicione-o a um grupo
   de `COLOR_GROUPS` (`src/lib/theme/editor-controls.ts`) e preencha-o em todos os
   `src/themes/*.json`. Configuração nova que não seja cor (campo no `ThemeSchema`): gere a
   variável em `src/lib/theme/css.ts` e, se houver `apps/web`, renderize um controle numa seção
   de `apps/web/src/theme-editor/` (listado em `TYPOGRAPHY_SETTINGS` ou `OTHER_SETTINGS`).
   `tests/theme-editor-coverage.test.ts` e o type-check do `apps/web` (`SETTINGS_COVERED`)
   falham se faltar algum elo.
11. **Tokens de estado** (doc de theming do shadcn): `accent` / `accent-foreground` = destaque de
   **item numa coleção** (hover, foco, selecionado, hoje, intervalo; menu, listbox, combobox,
   calendário, linha de tabela). Controles neutros (botões e triggers fora de coleção) fazem
   hover, foco e pressionado pelo tom neutral: `toneVariants.neutral` + `bg-(--tone-hover)`
   (`src/lib/tone.ts`). A família `muted` é **só estática**: zebra, footer, skeleton e texto
   secundário. Nunca `bg-muted` nem `bg-foreground/N` em estado de interação — os estilos
   `*-nova` do shadcn fazem isso; corrija ao vendorizar. Exigido em
   componentes `customized`/`original` e blocos por `tests/interaction-tokens.test.ts`
   (exceções no `ALLOWED`, com motivo). Detalhes no `CONTRIBUTING.md`.

12. **Sem requisições de rede em código publicado**: `fetch`, WebSocket e URLs fixas exigem exceção
   declarada em `tests/external-requests.test.ts` e, se houver `apps/web`, no guia `offline.md`.

13. **Textos de componente**: nada de inglês fixo. Declare o tipo e o inglês no próprio item, estenda
   `FmaNamespaces` com `declare global` e leia com `useFmaMessages("<item>", <item>En, props.i18n)`;
   o arquivo precisa de `"use client"`. `tests/i18n-coverage.test.ts` impõe.

14. **Itens pragmáticos, dependências invertidas**: busque sempre a melhor prática de arquitetura,
   principalmente a inversão de dependências.
   - **Componentes (`core`)** resolvem o próprio problema e não conhecem outros itens: nada de
     seletor, `data-slot`, variável CSS ou prop pensados para um componente ou bloco específico
     (o `Card` procurando o `DataGrid`, o `DataGrid` procurando o `PanelCard`). Um componente
     só conhece as próprias partes.
   - **Blocos** podem compor componentes, mas também devem ser o mais pragmáticos possível.
   - **Sem API redundante**, em nenhum dos dois: nada de preset ou helper que só reempacota a lib
     por baixo (uma `ColumnDef` pronta), e nada de efeito para o que o estado inicial já resolve
     (`initialState`). Antes de criar prop, variante ou export, veja se o consumidor já consegue
     com a API existente; se consegue, mostre o padrão numa story em vez de criar API.
   - **Dependências apontam de cima para baixo**: o nível mais alto (bloco, app) configura o mais
     baixo por props, `className` ou variáveis CSS neutras com fallback (`--sticky-offset`,
     `--page-gutter`, `--sticky-top`, `--sticky-edge`), nunca o contrário. Um bloco não depende de outro que
     depende dele: quem compõe é quem mede e repassa (o `AppShellMain` mede o `PageHeader`).

15. **Variantes e tons**: componente com cor expõe `variant` (`solid` | `soft` | `outline` |
   `ghost`) × `tone` (`brand` | `primary` | `neutral` | `success` | `warning` | `info` |
   `destructive`) pela lib `src/lib/tone.ts`: as classes das variantes leem as variáveis
   `--tone-*`, e o tom vem de `toneVariants[tone ?? defaultTone(variant)]` (`primary` no solid,
   `neutral` nas outras). Sem nomes próprios nem aliases (`default`, `secondary`, `link`,
   `*-light`, `*-dot`, `invert`); o componente aceita só as variantes que fazem sentido para ele,
   e todo tom vale em todas elas. Borda transparente em todas as variantes, para o tamanho não
   mudar. As classes do `tone.ts` ficam literais (o Tailwind não gera classe montada em loop).
   `tests/tone-variants.test.ts` impõe o contrato. Mudança de variante, tom ou padrão entra no
   `description` do `meta.json` e, se houver `apps/web`, no guia `tones.md` (a referência do
   usuário, com a tabela de migração dos nomes antigos), em en + pt-BR.

## Estilo de código

- Biome é lint + formatter (sem ESLint/Prettier): 2 espaços, aspas duplas, ponto-e-vírgula,
  trailing commas, largura 100.
- TypeScript 7 strict: sem `baseUrl` (só `paths` com `@/*` → `src/*`); evite `!` não-nulo.
- Tailwind v4 CSS-first; tokens e variantes customizadas em `packages/ds/src/styles.css`.
- Versões compartilhadas (react, typescript, vite, tailwind, @types/*) ficam no `catalog:`
  do `pnpm-workspace.yaml` — use `"catalog:"` nos `package.json` em vez de versões soltas.
