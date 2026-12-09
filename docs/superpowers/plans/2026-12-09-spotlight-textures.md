# Spotlight, texturas e itens de CSS — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Superfícies marcadas com `spotlight` ganham fundo, degradê e textura no tom do componente quando o tema pede; texturas extensíveis por arquivos; itens de registro feitos só de CSS.

**Architecture:** O tema (`ThemeSchema.spotlight`) vira variáveis CSS numéricas (`--spotlight-on`, `--spotlight-gradient`) e a textura vira data URI (`--spotlight-texture`). Um item de CSS `spotlight` (regras sobre `[data-spotlight]`, lendo `--tone-*`) é mesclado pelo shadcn no CSS global do consumidor. `DialogHeader`, `CardHeader` e `Sidebar` ganham a prop `spotlight` (que renderiza `data-spotlight`) e ajustam só o próprio encaixe.

**Tech Stack:** TypeScript 7, React 19, react-aria-components, Tailwind v4, zod, Vitest, Storybook (play functions), TanStack Start (`apps/web`), shadcn CLI 4.

**Spec:** `docs/superpowers/specs/2026-12-08-spotlight-textures-design.md`

## Global Constraints

- Branch `feat/spotlight-textures` a partir de `main`. **Sem commits por tarefa**: o trabalho se acumula no working tree; cada tarefa termina com `pnpm check:changed` verde; um commit e um PR no fim (Tarefa 8), com o trailer de co-autor do fma-ds.
- Regras de `packages/ds/AGENTS.md`: 4 (dependências detectadas pelos imports), 9–10 (todo campo de tema editável no editor, `SETTINGS_COVERED`), 12 (sem rede), 13 (textos de componente via `useFmaMessages`), 14 (componente só conhece as próprias partes), 15 (tom pelo `tone.ts`).
- `fill` ausente = `"none"`; com `none`, `spotlight` não muda nenhuma propriedade (cor, padding, margem, borda, raio).
- O tema nunca define tom. Sem classe de tom, o spotlight usa `primary`; na Sidebar sem `tone`, as cores da própria sidebar.
- Gancho único `data-spotlight`; sem classe `.spotlight`. Sem style queries, sem JS para o visual.
- `distribution.json#textures`: `"*" | string[]`, opcional, padrão `"*"`.
- Texturas iniciais `original`: `waves` (240px 120px), `grid` (16px 16px), `dots` (12px 12px), `diagonals` (10px 10px); paths copiados de `/workspaces/painel-preview/src/themes/layout.css` (bloco `@style texturas`), só o `<svg>` decodificado.
- Nenhum nome, marca ou dado de distribuição no fma-ds.
- Nenhuma dependência npm nova.
- Textos novos do editor e guias em en + pt-BR.

## Review Focus

1. **Tema sem `spotlight` (todos os atuais) e `fill: "none"`**: elemento com `data-spotlight` renderiza igual a sem o atributo. Teste na Tarefa 5 (story `ShouldNotChangeWithoutFill`, compara estilos computados).
2. **SVG importado inválido** (não-SVG, com `<script>`, sem `width`/`height`): o editor recusa com mensagem e o tema não muda. Teste na Tarefa 7.
3. **Tema publicado com textura fora do subconjunto do `distribution.json`**: o build do registro falha com mensagem nomeando tema e textura. Teste na Tarefa 1.
4. **Tema escuro**: degradê e textura usam `--tone`/`--tone-foreground` do modo; nada lê `--background`/`--foreground`. Coberto pelo teste de CSS da Tarefa 4 (proíbe essas variáveis no arquivo).
5. **DialogHeader com `spotlight` que não é o primeiro filho**: não sangra. Teste na Tarefa 5.

---

### Tarefa 0: Prova do formato no shadcn CLI (descartável)

Decide duas coisas antes de qualquer código: o tipo de item para "só CSS" e se um data URI longo passa como cssVar.

**Files:**
- Create (temporário, apagar no fim): `/tmp/claude-1000/s/465158010393/scratchpad/shadcn-spike/` (registro local com 2 itens JSON e um app Vite mínimo com `components.json`)

- [ ] **Step 1:** Montar dois itens: (a) `type: "registry:style"` com `css: { "[data-x]": { color: "red" }, "[data-x]::after": { content: "\"\"" }, "@media (min-width: 768px)": { "[data-x]": { color: "blue" } } }` e sem `files`; (b) um `registry:theme` com `cssVars.light["spotlight-texture"]` = data URI de ~3 KB (o SVG `waves`).
- [ ] **Step 2:** Servir com `pnpm dlx serve` (ou `python3 -m http.server`) e rodar `pnpm exec shadcn add http://localhost:<porta>/<item>.json` no app (o binário vem de `packages/ds/node_modules/.bin/shadcn`).
- [ ] **Step 3:** Conferir o CSS do app: as regras de (a) aparecem fora de `@theme`, com `::after` e `@media` intactos; o data URI de (b) aparece inteiro em `:root`. Se `registry:style` falhar, repetir com `registry:item`; se o data URI quebrar, parar e reportar ao usuário (o spec manda trazer alternativa).
- [ ] **Step 4:** Anotar o resultado (tipo escolhido, `STYLE_ITEM_TYPE`) numa linha no fim deste plano, seção "Resultado da Tarefa 0", e apagar a pasta.

---

### Tarefa 1: Catálogo de texturas

**Files:**
- Create: `packages/ds/src/textures/{waves,grid,dots,diagonals}.svg`, `…/<nome>.meta.json`, `packages/ds/src/textures/index.ts`, `packages/ds/src/textures/THIRD_PARTY_NOTICES.md` (cabeçalho, sem linhas)
- Create: `packages/ds/src/lib/theme/texture.ts`
- Modify: `packages/registry/src/distribution.ts` (`textures`), `packages/ds/scripts/gen-registry-json.ts` (`loadTextures`), `AGENTS.md` da raiz (seção "Distribuição": linha de `textures`)
- Test: `packages/ds/tests/textures.test.ts`, `packages/ds/tests/distribution-textures.test.ts`

**Interfaces:**
- Produces (`src/lib/theme/texture.ts`, sem Vite, usável no Node):
  - `TextureMetaSchema = z.object({ title: z.string().min(1), size: z.string().regex(/^\d+px \d+px$/), source: z.enum(["original","third-party"]).default("original"), origin: z.string().optional() })` com refine: `third-party` exige `origin`.
  - `type Texture = { name: string; svg: string; size: string; title: string }`
  - `type TextureCatalog = Record<string, Pick<Texture, "svg" | "size">>`
  - `textureDataUri(svg: string): string` → `url("data:image/svg+xml,<encodeURIComponent com aspas simples>")`
  - `selectTextures(all: Texture[], wanted: "*" | string[]): Texture[]` (nome desconhecido lança `Unknown texture in distribution.json: <nome>`)
- Produces (`src/textures/index.ts`, Vite/Vitest): `ALL_TEXTURES: Texture[]` (por nome), `TEXTURES` (filtrado por `DISTRIBUTION.textures`), `getTexture(name)`, `textureCatalog(list: Texture[]): TextureCatalog`.
- Produces (gerador, Node): `loadTextures(root = ".", wanted = DISTRIBUTION.textures): Texture[]` lendo `src/textures` com `fs`.
- Produces (`DistributionSchema`): `textures: z.union([z.literal("*"), z.array(z.string().regex(FOLDER)).nonempty()]).default("*")`.

- [ ] **Step 1: Testes que falham** em `tests/textures.test.ts`:
  - `"every svg has a valid meta and vice versa"`: para cada `.svg` em `src/textures`, existe `<nome>.meta.json` que passa no `TextureMetaSchema`, e o inverso.
  - `"third-party textures need origin and a notice line"`.
  - `"textureDataUri encodes an svg that a CSS url() accepts"`: `textureDataUri('<svg xmlns="http://www.w3.org/2000/svg"/>')` começa com `url("data:image/svg+xml,` e não contém `"` nem `#` cru depois do prefixo.
  - `"ALL_TEXTURES matches loadTextures"`: mesmos nomes e svgs (Vite vs Node).
  E em `tests/distribution-textures.test.ts`, no molde de `distribution-themes.test.ts`: `"'*' keeps every texture"`, `"a list keeps only those"`, `"an unknown name fails loudly"`, `"textures defaults to '*' when absent"` (`parseDistribution` sem o campo).
- [ ] **Step 2:** `pnpm --filter @fma-ds/ds exec vitest run --project unit tests/textures.test.ts tests/distribution-textures.test.ts` → FAIL (módulos inexistentes).
- [ ] **Step 3:** Implementar os arquivos acima; SVGs pintados em preto (`stroke='black'`/`fill='black'`), `width`/`height` iguais ao `size`.
- [ ] **Step 4:** Mesmo comando → PASS. Depois `pnpm check:changed --no-stories` → verde.

---

### Tarefa 2: Campo `spotlight` no tema

**Files:**
- Modify: `packages/ds/src/lib/theme/schema.ts`, `css.ts`, `registry.ts`, `parse.ts`, `index.ts` (re-exports), `packages/ds/scripts/gen-registry-json.ts` (`processThemes` passa o catálogo e valida)
- Test: `packages/ds/tests/lib/theme-spotlight.test.ts`; Modify: `packages/ds/tests/themes.test.ts`

**Interfaces:**
- Consumes: `TextureCatalog`, `textureDataUri`, `loadTextures`, `TEXTURES`, `ALL_TEXTURES`, `textureCatalog` (Tarefa 1).
- Produces:
  - `ThemeSpotlightSchema = z.object({ fill: z.enum(["none","solid","gradient"]), texture: z.union([z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/), z.object({ svg: z.string().min(1), size: z.string().regex(/^\d+px \d+px$/) })]).optional() })`; `ThemeSchema.spotlight: ThemeSpotlightSchema.optional()`; `type ThemeSpotlight`.
  - `spotlightVars(theme: Theme, textures: TextureCatalog, { textureName = false } = {}): Record<string, string>` em `css.ts`: `--spotlight-on` (`"1"` em solid/gradient, `"0"` senão), `--spotlight-gradient` (`"1"` só em gradient), `--spotlight-texture` (`textureDataUri(svg)` ou `none`), `--spotlight-texture-size` (o size ou `auto`), e com `textureName` e textura nomeada, `--spotlight-texture-name`. Sem `theme.spotlight`: `{}` (nada emitido). Nome fora do catálogo lança `Theme "<tema>" uses unknown texture "<nome>"`.
  - `sharedThemeVars(theme, textures?)`, `generateThemeCss(theme, options & { textures?: TextureCatalog })`, `applyTheme(el, theme, mode, textures?)`, `themeRegistryItem(theme, textures?)`: parâmetro opcional com padrão `textureCatalog(TEXTURES)` só nos pontos que rodam em Vite; `themeRegistryItem` e o gerador recebem o catálogo explícito (Node não tem `import.meta.glob`). As 5 variáveis entram em `THEME_VARS`.
  - `themeRegistryItem`: as variáveis do spotlight em `cssVars.light` (sem o prefixo `--`, como as outras) e nada em `dark` (são iguais nos dois modos).
  - `processThemes(root, wanted, textures = textureCatalog(loadTextures(root)))`.
  - `parse.ts`: `themeFromCssVars` lê `--spotlight-on`/`--spotlight-gradient` → `fill`; `--spotlight-texture-name` → `texture: <nome>`; sem nome e com data URI → decodifica para `{ svg, size }` usando `--spotlight-texture-size`.

- [ ] **Step 1: Testes que falham** em `tests/lib/theme-spotlight.test.ts`:
  - `"no spotlight emits nothing"`: `spotlightVars(themeWithout, cat)` → `{}`.
  - `"fill maps to on/gradient"`: none → `{on:"0",gradient:"0"}`, solid → `1/0`, gradient → `1/1`.
  - `"named texture becomes a data uri and size"`; `"inline svg texture becomes a data uri"`.
  - `"unknown texture name throws naming theme and texture"`.
  - `"css round-trip keeps fill and texture"`: para `{fill:"gradient",texture:"waves"}`, `{fill:"solid",texture:{svg,size}}` e sem spotlight, `parseThemeInput(generateThemeCss(t), base, id).spotlight` igual ao original.
  - `"registry item puts spotlight vars in cssVars.light, without the name"`.
  - `"the generator fails when a published theme names an unpublished texture"`: `processThemes(fixtureRoot, "*", {})` com um tema fixture `{texture:"waves"}` lança.
  Em `themes.test.ts`, um caso `"every theme's texture exists in ALL_TEXTURES"`.
- [ ] **Step 2:** `pnpm --filter @fma-ds/ds exec vitest run --project unit tests/lib/theme-spotlight.test.ts tests/themes.test.ts` → FAIL.
- [ ] **Step 3:** Implementar conforme Interfaces.
- [ ] **Step 4:** Mesmo comando → PASS; `pnpm check:changed --no-stories` → verde (o type-check do `apps/web` aponta `SETTINGS_COVERED` faltando `spotlight`: esperado, a Tarefa 7 fecha; se bloquear o `check:changed`, adicionar `"spotlight"` provisoriamente a `OTHER_SETTINGS` com um `// TODO Tarefa 7` removido lá).

---

### Tarefa 3: Itens de CSS no gerador

**Files:**
- Create: `packages/ds/scripts/css-to-registry.ts`, `packages/ds/src/styles/README.md` (uma linha: o que é a pasta)
- Modify: `packages/ds/scripts/gen-registry-json.ts` (`discoverStyles`, `processStyle`, chamada no `main`), `packages/ds/.storybook/preview.ts` (glob eager de `../src/styles/*/*.css`), `packages/ds/tests/item-categories.test.ts` (`<STYLE_ITEM_TYPE>: ["style"]`), `apps/web/src/site/registry.ts` (onde o site agrupa itens por tipo: itens de estilo aparecem junto das libs; `CATEGORY_TITLES` ganha `style` só se o teste de títulos exigir)
- Test: `packages/ds/tests/css-to-registry.test.ts`, `packages/ds/tests/style-items.test.ts`

**Interfaces:**
- Consumes: `STYLE_ITEM_TYPE` (Resultado da Tarefa 0).
- Produces:
  - `cssToRegistryObject(css: string): Record<string, unknown>` — remove comentários; cada regra vira `{ "<seletor>": { "<prop>": "<valor>" } }`; at-rules com bloco (`@media`, `@supports`, `@layer`) viram chaves com o objeto aninhado; seletores repetidos fazem merge; valores com `;` dentro de `url("…")` preservados. Lança em CSS desbalanceado.
  - `discoverStyles(root = "."): { id: string; dir: string; cssPath: string; metaPath: string; files: string[] }[]` para `src/styles/<id>/` com `<id>.css` e `meta.json`.
  - `processStyle(style): RegistryItem` → `{ name: id, type: STYLE_ITEM_TYPE, categories: ["style"], css: cssToRegistryObject(...), files: <os .ts da pasta, alvo lib/<installDir>/<id>/…, type registry:lib>, registryDependencies detectadas dos .ts }`. Item sem `.ts` tem `files: []`.
  - Meta das pastas de estilo: `ComponentMetaSchema` com `category: "style"` (adicionar `style` às categorias aceitas para esse tipo).

- [ ] **Step 1: Testes que falham** em `css-to-registry.test.ts`: `"flat rules"`, `"pseudo-elements and attribute selectors"` (`[data-spotlight]::after`), `"nested @media"`, `"comments are dropped"`, `"url() with ; and quotes survives"`, `"repeated selectors merge"`, `"unbalanced braces throw"`. Em `style-items.test.ts` (fixture em `tests/fixtures/styles/demo/`): `"a style folder becomes a css item with category style"`, `"ts files in the folder are published as lib files"`, `"a folder without meta.json is ignored"`.
- [ ] **Step 2:** `pnpm --filter @fma-ds/ds exec vitest run --project unit tests/css-to-registry.test.ts tests/style-items.test.ts` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Mesmo comando → PASS; `pnpm check:changed --no-stories` → verde.

---

### Tarefa 4: Item de CSS `spotlight`

**Files:**
- Create: `packages/ds/src/styles/spotlight/spotlight.css`, `…/meta.json`, `…/index.ts`
- Modify: `apps/web` — importar `@/styles/spotlight/spotlight.css` no CSS/entrada do site e do editor (mesmo arquivo que importa `styles.css`)
- Test: `packages/ds/tests/spotlight-css.test.ts`

**Interfaces:**
- Produces (`src/styles/spotlight/index.ts`): `export type SpotlightProps = { spotlight?: boolean }` e `export const SPOTLIGHT_ATTR = "data-spotlight"`. Componentes importam daqui (o gerador detecta a dependência `spotlight`).
- Produces (CSS, contrato para Tarefas 5–6): regras em `[data-spotlight]`:
  - tom padrão: `--spotlight-tone: var(--tone, var(--primary))`, `--spotlight-tone-foreground: var(--tone-foreground, var(--primary-foreground))`;
  - fundo só quando `--spotlight-on` é 1, sem condicional: `background-color: color-mix(in oklab, var(--spotlight-tone) calc(var(--spotlight-on, 0) * 100%), transparent)` e `color` pelo mesmo truque entre `currentColor` herdado e `--spotlight-tone-foreground`; degradê em `background-image` com paradas multiplicadas por `--spotlight-gradient` (referência: `color-mix(--tone 80%, black)` 0%, tom 55%, `color-mix(--tone 84%, white)` 100%, ângulo `var(--spotlight-angle, 100deg)`);
  - textura em `[data-spotlight]::after` conforme o spec, com `opacity: calc(var(--spotlight-on, 0) * var(--spotlight-texture-opacity, 0.16))`, `--spotlight-fade` padrão `linear-gradient(to left, black, transparent 80%)`;
  - `position: relative; isolation: isolate` valem sempre (não dá para condicionar sem style queries). Não mudam o layout, só a referência de filhos absolutos e o empilhamento; se alguma story existente mudar, reportar em vez de contornar.
- Meta: `category: "style"`, descrição em inglês: o que o atributo faz, que o tema decide (`spotlight.fill`) e que o tom vem do `tone.ts`.

- [ ] **Step 1: Testes que falham** em `spotlight-css.test.ts`: `"only reads theme and tone variables"` (toda `var(--x)` do arquivo está em `THEME_VARS`, nas variáveis `--tone*` do `tone.ts` ou nas locais `--spotlight-*`); `"never reads --background or --foreground"`; `"no fixed Tailwind grays"` (reaproveitar o regex de `fixed-palette.test.ts`); `"the registry item carries the css and category style"`.
- [ ] **Step 2:** Rodar → FAIL. **Step 3:** Implementar. **Step 4:** Rodar → PASS; `pnpm check:changed --no-stories` → verde.

---

### Tarefa 5: `DialogHeader` e `CardHeader` com `spotlight`

**Files:**
- Modify: `packages/ds/src/core/dialog/dialog.tsx` (`DialogHeader`), `dialog.stories.tsx`, `meta.json` (frase sobre `spotlight`, `source` vira `customized` se for `shadcn`); `packages/ds/src/core/card/card.tsx` (`CardHeader`), `card.stories.tsx`, `meta.json`
- Modify: `apps/web/src/site/i18n/story-text-pt-BR.json` e `story-text-en.json` (textos das stories novas, se houver texto visível)

**Interfaces:**
- Consumes: `SpotlightProps` (Tarefa 4); `Tone`, `toneVariants` (`src/lib/tone.ts`).
- Produces:
  - `DialogHeader(props: React.ComponentProps<"div"> & SpotlightProps & { tone?: Tone })`: com `spotlight`, `data-spotlight=""` e `toneVariants[tone ?? "primary"]`; classes de encaixe só quando primeiro filho, multiplicadas por `--spotlight-on`: margem `calc(var(--spacing) * -4 * var(--spotlight-on, 0))` em cima e nos lados, padding `calc(var(--spacing) * 4 * var(--spotlight-on, 0))` (direita com espaço para o botão de fechar, `12`), `rounded-t-xl`. Descrição a 80% via `[&_[data-slot=dialog-description]]` (parte própria). O botão de fechar do `DialogContent` acompanha com `has-[>[data-slot=dialog-header][data-spotlight]:first-child]` no próprio Dialog (partes próprias).
  - `CardHeader(... & SpotlightProps & { tone?: Tone })`: idem com `--card-spacing` no lugar de `--spacing * 4` (margem superior negativa só quando é o primeiro filho e o Card não tem `pt-0`), raio `rounded-t-xl` já existente.
- Stories (com `decorators` aplicando um tema de teste `{...default, spotlight:{fill:"gradient",texture:"waves"}}` via `applyTheme`): `Dialog › Spotlight` (dois diálogos: padrão e `tone="success"`), `Card › Spotlight`; regressão com `tags: ["!autodocs"]`: `Dialog › ShouldNotChangeWithoutFill` (tema default: `getComputedStyle(header)` de margem, padding e background iguais com e sem `spotlight`), `Dialog › ShouldNotBleedWhenNotFirstChild`.

- [ ] **Step 1:** Escrever as stories com `play` (asserts: header tem `data-spotlight`; com o tema de teste, `marginTop` negativo e `backgroundImage` ≠ `none`; os dois casos de regressão acima).
- [ ] **Step 2:** `pnpm --filter @fma-ds/ds test:storybook -- --includeTags dialog card` (ou o filtro que o `check:changed` usa) → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `pnpm check:changed` (com stories) → verde, inclusive as stories existentes de Dialog e Card.

---

### Tarefa 6: `Sidebar` com `spotlight`, e o exemplo com `data-spotlight` direto

**Files:**
- Modify: `packages/ds/src/core/sidebar/sidebar.tsx` (`Sidebar`: o painel `sidebar-inner` e o ramo mobile `data-mobile="true"`), `sidebar.stories.tsx`, `meta.json`; `packages/ds/src/blocks/stat-cards/stat-cards.stories.tsx` (story `Spotlight`, só composição)

**Interfaces:**
- Consumes: `SpotlightProps`, `Tone`, `toneVariants`.
- Produces: `Sidebar(... & SpotlightProps & { tone?: Tone })`: `data-spotlight` no `sidebar-inner` (e no conteúdo mobile). Sem `tone`, define no próprio painel `--tone: var(--sidebar)` e `--tone-foreground: var(--sidebar-foreground)`; com `tone`, `toneVariants[tone]`. Variáveis locais: `--spotlight-angle: 180deg`, `--spotlight-texture-opacity: 0.08`, `--spotlight-fade: linear-gradient(to top, black, transparent 45%)`. Degradê vertical de referência: `color-mix(--tone 88%, white)` 0%, tom 55%, `color-mix(--tone 82%, black)` 100% — se o degradê do item `spotlight` não puder ser parametrizado só com variáveis para isso, expor `--spotlight-gradient-image` no item (Tarefa 4) com o degradê padrão como fallback e sobrescrever aqui.
- Stories: `Sidebar › Spotlight` (sem tom e com `tone="brand"`), `StatCards › Spotlight` (um card com `data-spotlight` e `className={toneVariants.success}`), mesmo decorator de tema da Tarefa 5 (extrair para `packages/ds/.storybook/spotlight-theme.ts` se usado em 3+ arquivos).

- [ ] **Step 1:** Stories com `play` (sidebar-inner com `data-spotlight` e `backgroundImage` ≠ `none` no tema de teste; mobile idem abrindo o sheet; no tema default, `backgroundColor` igual ao sem spotlight).
- [ ] **Step 2:** Rodar → FAIL. **Step 3:** Implementar. **Step 4:** `pnpm check:changed` → verde.

---

### Tarefa 7: Editor `/themes` e guias

**Files:**
- Create: `apps/web/src/theme-editor/spotlight-section.tsx`
- Modify: `apps/web/src/theme-editor/other-panel.tsx` (`OTHER_SETTINGS` ganha `"spotlight"`, renderiza a seção), `showcase.tsx` e/ou `sidebar-preview.tsx` (prévia), `apps/web/src/theme-editor/i18n/*`, `apps/web/src/guides/theming.md`, `apps/web/src/guides/pt-BR/theming.md`, `apps/web/src/guides/tones.md`, `apps/web/src/guides/pt-BR/tones.md`
- Modify: `packages/ds/src/lib/theme/texture.ts` (`parseTextureSvg`; o `apps/web` não tem runner unit, os testes unit moram em `packages/ds/tests`)
- Test: `packages/ds/tests/texture-svg.test.ts`, `apps/web/e2e/theme-editor.spec.ts` (casos novos)

**Interfaces:**
- Consumes: `TEXTURES`, `getTexture` (Tarefa 1), `ThemeSpotlight` (Tarefa 2), `FileUpload` e `Select` do DS.
- Produces:
  - `parseTextureSvg(text: string): { svg: string; size: string } | { error: "not-svg" | "unsafe" | "no-size" }` em `packages/ds/src/lib/theme/texture.ts`: exige raiz `<svg>`, recusa `<script`, `on*=`, `href="http`/`javascript:` e `<foreignObject`; tamanho de `width`/`height` em px (ou do `viewBox`).
  - `SpotlightSection({ theme, dispatch })`: Select `fill` (none/solid/gradient), Select de textura (`TEXTURES` + "Nenhuma" + "Importada" quando houver), prévia do ladrilho, botão "Importar SVG"; editar = `dispatch({ type: "edit", update: (t) => ({ ...t, spotlight: … }), at })`.
  - Prévia: um `DialogHeader spotlight` estático (fora de Dialog aberto, ou um Dialog já aberto no showcase), um `CardHeader spotlight tone="success"` e a sidebar de prévia com `spotlight`.
- Guias: `theming.md` (en + pt-BR) seção "Spotlight": o campo, o limite (tema não muda tom), como marcar (`spotlight` / `data-spotlight` + tom), como adicionar textura (SVG preto + meta + licença + `distribution.json#textures`), itens de CSS (`src/styles/<nome>/`). `tones.md`: uma linha.

- [ ] **Step 1: Testes que falham**: `texture-svg.test.ts` — `"accepts a plain svg and reads its size"`, `"rejects non-svg"`, `"rejects script, event handlers, external hrefs and foreignObject"`, `"falls back to viewBox size"`. E2E: `"spotlight: picking gradient and a texture shows it in the preview and in the exported JSON"`; `"importing an invalid svg shows an error and keeps the theme"`.
- [ ] **Step 2:** `pnpm --filter @fma-ds/ds exec vitest run --project unit tests/texture-svg.test.ts` → FAIL.
- [ ] **Step 3:** Implementar; textos em en + pt-BR.
- [ ] **Step 4:** Unit → PASS; `pnpm --filter web test:e2e` → PASS; `pnpm check:changed` → verde (o `SETTINGS_COVERED` fecha sem o provisório da Tarefa 2).

---

### Tarefa 8: Verificação e PR

- [ ] **Step 1:** `pnpm verify` → verde; `pnpm --filter @fma-ds/ds test:storybook` (tudo, porque Dialog, Card e Sidebar são muito usados) → verde.
- [ ] **Step 2:** `git status`: `registry.json` e `apps/web/public/r` alterados (novos `spotlight.json`, temas com `spotlight` não mudam porque nenhum tema do fma-ds liga o campo).
- [ ] **Step 3:** Conferir `apps/web/public/r/spotlight.json`: tipo `STYLE_ITEM_TYPE`, `css` com `[data-spotlight]` e `::after`.
- [ ] **Step 4:** Um commit `feat(ui): spotlight surfaces, extensible textures and css items` (trailer do fma-ds), push, `gh pr create` com resumo e link do spec, `gh pr merge <n> --merge --auto` só se o usuário pedir.

---

## Resultado da Tarefa 0

`STYLE_ITEM_TYPE = registry:style; data URI em cssVar: ok` (regras caem no fim do CSS, fora de `@theme`, com `::after` e `@media` intactos; atenção: `registry:theme` com cssVar também emite `@theme inline { --x: var(--x) }`, auto-referência circular, então a textura não deve ser lida via utilitário do Tailwind, só por `var()` direto).
