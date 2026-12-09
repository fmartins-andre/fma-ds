# AGENTS.md

Instruções para agentes de IA que trabalham neste repositório. **As regras dos componentes
(`packages/ds` e `packages/registry`) estão em [`packages/ds/AGENTS.md`](packages/ds/AGENTS.md):
leia os dois antes de mexer em `packages/`.** Este arquivo cobre o resto. `CLAUDE.md`,
`GEMINI.md` e `.github/copilot-instructions.md` apenas apontam para os dois. Detalhes
adicionais e motivações estão no `CONTRIBUTING.md`.

## O que é

`fma-ds`: registro pessoal de componentes compatível com o formato do
[shadcn/ui](https://ui.shadcn.com). Os componentes são distribuídos via
`shadcn add @fma-ds/<nome>` (o consumidor registra o namespace no `components.json`), não
publicados no npm. Tudo instala em pastas `fma-ds` (`components/fma-ds/`, `hooks/fma-ds/`,
`lib/fma-ds/`) e as dependências entre itens são `@fma-ds/<nome>`, para nunca colidir com o
shadcn oficial. Base de interação: **react-aria-components** (style `aria-nova` do
shadcn CLI, em `packages/ds/components.json`). Site publicado (docs, `/themes`, `/storybook/`,
registro em `/r/`): https://ds.fmartinsandre.dev.br.

## Estrutura

```
packages/registry/, packages/ds/  → ver packages/ds/AGENTS.md (estrutura e regras)
distribution.json   → identidade da distribuição (ver seção "Distribuição")
apps/web/           → TanStack Start; serve public/r/<nome>.json (GERADO — não editar à mão)
  src/guides/                         guias do /docs em markdown (index.ts lista); site e llms.txt
                                      leem o mesmo texto; {{dep}} vira a versão do package.json
  src/i18n/                           i18next do site (instância por requisição, idiomas); os textos ficam em
                                      src/site/i18n/ e src/theme-editor/i18n/ (<idioma>.ts), com pt-BR checado
                                      contra o inglês; texto novo de interface entra nos dois. Conteúdo: guias em
                                      src/guides/pt-BR/, descrições em src/site/i18n/items-pt-BR.json e
                                      stories-pt-BR.json; o texto dos exemplos em story-text-pt-BR.json e story-text-en.json (o arquivo
                                      da story não muda: o site o lê com `?lang=<idioma>`, e Preview e Code saem do
                                      dicionário); tests/site-translations.test.ts impõe guias, itens e exemplos
  src/theme-editor/                   editor de temas em /themes (estilo tweakcn); importa a UI
                                      de packages/ds via alias @/* (tsconfig paths)
  src/site/, src/routes/_site/        site de docs (estilo shadcn): home, /docs, /components/<nome>,
                                      /blocks/<nome>; lê registry.json e renderiza as stories como
                                      exemplos (portable stories); stories fullscreen/blocos em
                                      iframe (/preview/...)
  storybook-static.ts                 plugin Vite: serve o build estático do Storybook
                                      (packages/ds/storybook-static) em /storybook/. No build,
                                      reaproveita se estiver em dia com src/ e .storybook/, senão
                                      roda build-storybook, e copia pra public/storybook (ignorado
                                      pelo git); no dev, usa o build se existir (senão link pra :6006)
  story-snippets.ts                   plugin Vite: `<arquivo>.stories.tsx?snippets`, o código de
                                      cada story como componente copiável (aba Code do site)
  llms-txt.ts                         plugin Vite: gera /llms.txt e /llms-full.txt a partir do
                                      registry.json (no build, em public/, ignorado pelo git; no
                                      dev, a cada request)
.devcontainer/      → ambiente de desenvolvimento padrão (ver seção "Dev container")
```

## Dev container

O ambiente de desenvolvimento esperado é o dev container em `.devcontainer/`. Provavelmente
você está rodando dentro dele (`/workspaces/fma-ds`, usuário `node`).

- **Imagem**: `mcr.microsoft.com/devcontainers/typescript-node:4-24-trixie` (Node 24, Debian
  trixie). Feature `github-cli` (comando `gh`; autenticar com `gh auth login`). pnpm vem do
  corepack via `packageManager`.
- **`post-create.sh`** (uma vez, na criação): configura busca de histórico no `~/.inputrc` e
  instala o Claude Code (`~/.local/bin`).
- **`post-start.sh`** (a cada start): credenciais do git pro `github.com` via `gh` (`gh auth
  git-credential`, o mesmo do `gh auth setup-git`), em vez do helper do VS Code, que pergunta
  ao git do host e cai num askpass gráfico; a extensão `gh stack` (se o `gh` estiver logado);
  `pnpm install --frozen-lockfile`; e o Chromium do
  Playwright + libs do SO (necessários pro `test:storybook`). O browser é baixado como
  usuário `node` (cache em `~/.cache/ms-playwright`); só o `install-deps` usa `sudo`.
- **Portas encaminhadas**: `3000` (`apps/web`, `pnpm dev`), `6006` (Storybook) e `8787`
  (`pnpm --filter web preview`, wrangler).
- **VS Code**: Biome é o formatter padrão, com quick-fix e organize imports ao salvar;
  `git.terminalAuthentication: false` (o git do terminal autentica pelo `gh`, sem askpass);
  extensões de Tailwind, GitLens, npm-intellisense e corretor ortográfico (en + pt-BR).

Ao mexer no dev container:

- Mantenha os scripts idempotentes e com `set -euo pipefail`; `post-start.sh` roda em todo
  start, então nada caro ou destrutivo ali sem guarda.
- Não rode `pnpm`/`playwright install` sob `sudo` (instalaria em `/root` e ficaria invisível
  pro usuário `node`); `sudo` só pra dependências do SO, como já é feito.
- A versão do Node da imagem deve continuar compatível com `.nvmrc` e `engines.node`
  (`>=24.14.0 <25`); ao trocar uma, alinhe as outras (inclusive `@types/node` no catalog).
- Novas portas de serviços do repo vão em `forwardPorts`.
- Mudanças em `.devcontainer/` só valem após **Rebuild Container** — não dá pra validar de
  dentro do container atual; diga isso ao usuário em vez de afirmar que funcionou.
- Se estiver fora do dev container, reproduza o `post-start.sh` manualmente (Node 24 +
  `corepack enable` + `pnpm install` + `pnpm --filter @fma-ds/ds exec playwright install
  --with-deps chromium`).

## Comandos

Use **sempre `pnpm`** (npm/yarn são bloqueados). Node 24.x (`.nvmrc`), pnpm 12.x;
`engineStrict: true` faz o install falhar fora dessas versões.

```bash
pnpm install
pnpm lint                              # biome check (format + lint)
pnpm exec biome check --write <files>  # corrige formatação/lint
pnpm type-check                        # tsc --noEmit em todos os pacotes
pnpm test                              # vitest --project unit
pnpm check:changed                     # ciclo rápido: só o que mudou desde a main (ver abaixo)
pnpm verify                            # gate completo antes do commit: lint, tipos, build, unit
pnpm build                             # type-check + gera registry.json + public/r
pnpm --filter @fma-ds/ds build         # build só do pacote ui (regenera o registro)
pnpm --filter @fma-ds/ds test:storybook  # testes de interação (Playwright/Chromium)
pnpm --filter web test:e2e             # e2e do site e do editor de temas (build + wrangler dev)
pnpm --filter web preview              # serve o build no workerd local (porta 8787)
pnpm --filter web deploy:worker        # wrangler deploy do último build (Cloudflare Workers)
pnpm storybook                         # dev server na porta 6006
pnpm add:shadcn <nomes...> | all       # vendoriza componentes oficiais do shadcn
pnpm add:registry <url | @ns/nome>     # baixa componente de registro de terceiros
```

## Variáveis de ambiente

`FMA_DS_SITE_URL` (URL pública do `apps/web`: `homepage` do registro e custom domain do
Worker) é obrigatória pro gerador do registro e pro dev/build do `apps/web`. Defina no ambiente
ou num `.env` na raiz (copie `.env.example`; git-ignorado). Schema zod e mensagens em
`packages/registry/src/env.ts` (`@fma-ds/registry/env`, só Node). No CI vem da repository
variable `FMA_DS_SITE_URL`; no Cloudflare, das variáveis de build. Variável nova: adicione ao
`RegistryEnvSchema`, ao `.env.example` e ao `env:` do workflow. Nunca escreva o domínio no código.

## Distribuição

`packages/` (o `ds` e o `registry`) pode servir de base para outra distribuição do registro,
trazido por `git subtree` (`git subtree split --prefix=packages upstream/main`, depois
`git subtree add` ou `git subtree merge --prefix=packages`, **sem `--squash`**, para manter a
base comum do merge). O que muda entre distribuições fica no `distribution.json` da raiz, fora
do subtree:

- `namespace`: o namespace do registro (`@fma-ds`);
- `installDir`: a pasta de instalação nos consumidores (`fma-ds`);
- `registryOutDir`: onde o build escreve os `<item>.json` (`apps/web/public/r`);
- `themes`: `"*"` ou a lista de `src/themes/*.json` publicados (sempre com `default`);
- `textures`: `"*"` (padrão) ou a lista de `src/textures/*.svg` publicados.

O pacote funciona sem `apps/web`: os testes que leem o site são pulados quando a pasta não
existe (`packages/ds/tests/web-dir.ts`). O que fica fora do subtree e quem usa a base precisa
acompanhar à mão: o catálogo e as políticas de supply chain do `pnpm-workspace.yaml`, o
`packageManager`/`engines` do `package.json` e o `.nvmrc`. Identidade nova (um campo que muda
entre distribuições) entra no `DistributionSchema`, neste arquivo e num teste em
`packages/ds/tests/distribution*.test.ts`.

## Estilo de código

- Biome, TypeScript strict, Tailwind v4 e o `catalog:`: em `packages/ds/AGENTS.md` ("Estilo de
  código"), e valem para o repositório inteiro.
- `nitro` está fixado em versão exata de propósito; não troque por `^`/`latest`.
- `apps/web` faz deploy no **Cloudflare Workers** (preset `cloudflare_module` no `vite.config.ts`;
  `wrangler.jsonc` é mesclado no `.output/server/wrangler.json` gerado). O Worker tem limite de
  tamanho: código pesado que só roda no cliente (stories/Storybook, shiki) entra por `import()`
  atrás de `import.meta.env.SSR` pra ficar fora do bundle do servidor. Nada de APIs só de Node
  em runtime (`fs` etc.).
- Políticas de supply chain no `pnpm-workspace.yaml` (`minimumReleaseAge` de 7 dias,
  `trustPolicy`, `blockExoticSubdeps`, `allowBuilds`): nunca as relaxe nem adicione exclusões
  pra fazer um install passar; espere a versão envelhecer ou fixe uma anterior. Install script
  novo entra em `allowBuilds` como `false`, salvo decisão explícita. Actions do CI fixadas por
  SHA (com `# vX.Y.Z`).

## Git

- Conventional Commits em inglês, com escopo quando fizer sentido:
  `feat(ui): ...`, `fix(web): ...`, `chore: ...`, `test(ui): ...`, `ci: ...`, `docs: ...`.
  Um lote de trabalho vira um commit (ou poucos, se os assuntos forem bem distintos) e um PR,
  feitos só no fim do lote; ver "Fluxo de trabalho".
- `main` é protegida por ruleset: sem push direto/force-push; tudo via PR, com os checks de
  drift do registro e e2e do editor passando antes do merge.
- Hooks do lefthook: **pre-commit** roda lint → type-check → registry-check;
  **pre-push** roda type-check → test → build → build-storybook. Não use `--no-verify`;
  corrija a causa.
- **PRs dependentes = stack nativo** (`gh stack`, extensão `github/gh-stack`), nunca PR com
  base num branch montado à mão. Use quando uma mudança depende de outra ainda não mergeada
  ou quando um PR grande fica melhor revisado em camadas; mudanças independentes vão em PRs
  separados contra `main`. Fluxo: `gh stack init <branch>` (adota existentes) →
  `gh stack add <branch>` → `gh stack submit --auto`; atualizar com `gh stack sync` /
  `gh stack rebase` + `gh stack push`; mergear com `gh stack merge <pr> --merge` e limpar
  com `gh stack sync --prune`. Nunca `gh pr merge --delete-branch` na base de um stack: o
  GitHub **fecha** o PR de cima em vez de redirecioná-lo. Conflito em `registry.json` /
  `public/r` num rebase: regenere com `pnpm --filter @fma-ds/ds build`, não resolva à mão.
  Detalhes no `CONTRIBUTING.md` ("PRs empilhados").

## Fluxo de trabalho

Rápido por padrão: o que custa tempo é commit, push e CI, então eles acontecem uma vez por lote.

1. **Branch e lote local.** Um branch a partir da `main`; as correções se acumulam no working
   tree, sem commit nem push no meio.
2. **Ciclo rápido a cada mudança**: `pnpm check:changed` (uns 10–25s). Pega os arquivos
   alterados desde a `main` (commitados, staged, não staged e novos) e roda Biome neles com
   `--write`, o type-check (que pelo turbo também regenera `registry.json` e `public/r`), a suíte
   unit e os testes de interação do Storybook **só dos itens tocados** (`src/core/<nome>`,
   `src/blocks/<nome>`). `--no-stories` pula o Storybook. O CI não roda esses testes de
   interação: este é o lugar deles.
3. **Fim do lote**: `pnpm verify`, depois um commit com tudo (inclusive os arquivos gerados), um
   push e um PR. Os hooks rodam uma vez só.
4. **Merge sem esperar**: `gh pr merge <n> --merge --auto` mergeia quando o CI passar (exige
   auto-merge habilitado no repositório). Siga trabalhando no próximo lote enquanto isso; se o
   CI falhar, corrija no mesmo branch.

Testes mais amplos (Storybook de tudo, `pnpm --filter web test:e2e`) só quando a mudança atinge
peças compartilhadas (tokens, `styles.css`, `lib/`, componentes muito usados) ou o site/editor.

```bash
pnpm check:changed        # durante o trabalho
pnpm verify               # antes do commit único
git status                # registry.json / public/r alterados? inclua-os no commit
```
