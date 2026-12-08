# Design: `packages/` usável como base de outra distribuição

Data: 2026-12-08 · Status: implementado (revisão 2: só `packages/`)

## Intenção

O fma-ds é público e pode servir de base para outras distribuições, do mesmo jeito que o
fma-ds usa o shadcn e o ReUI como base. A base que se compartilha é **`packages/`**
(`packages/ds` e `packages/registry`): componentes, blocos, libs, hooks, temas, o gerador
do registro, os testes de gate e as stories. Quem usa essa base traz `packages/` por
`git subtree` e monta o resto do repositório (raiz, documentação, hospedagem) por conta
própria. Hoje isso não funciona por três motivos:

1. O namespace e a pasta de instalação estão fixos no código: `NAMESPACE = "@fma-ds"` e
   `INSTALL_DIR = "fma-ds"` em `packages/ds/scripts/gen-registry-json.ts`, e
   `@/components/fma-ds/` em `packages/ds/scripts/story-snippets.ts`.
2. O `packages/ds` depende de `apps/web`:
   - `registry:build` escreve em `../../apps/web/public/r`, e `prune-registry-output.ts` e
     `registry-orphans.test.ts` leem essa pasta;
   - `site-translations.test.ts`, `theme-editor-coverage.test.ts`, `item-categories.test.ts`
     (`CATEGORY_TITLES`) e `retired-tokens.test.ts` leem `apps/web/src`.
3. As regras dos componentes estão no `AGENTS.md` da raiz, que não viaja com `packages/`.

## Objetivos

- `distribution.json` na **raiz do repositório** (fora de `packages/`, então cada repositório
  tem o seu e ele nunca conflita) define `namespace`, `installDir`, `registryOutDir` e
  `themes`.
- Com o `distribution.json` do fma-ds, o build gera exatamente o mesmo `registry.json` e
  `apps/web/public/r` de hoje (`git diff` vazio).
- `packages/` funciona num repositório sem `apps/web`: `build`, `test` e `type-check` do
  `@fma-ds/ds` passam.
- As regras dos componentes moram em `packages/ds/AGENTS.md`.

## Fora do escopo

- Identidade do site (nome exibido, URL do repositório, títulos, chaves de storage, textos e
  guias) e preset de hospedagem do `apps/web`: só serviriam a quem usasse a aplicação web,
  e hoje ninguém precisa. Ficam para quando alguém precisar.
- Renomear nomes internos (`@fma-ds/ds`, `@fma-ds/registry`, `useFmaMessages`,
  `FmaNamespaces`, `FMA_DS_SITE_URL`) e defaults de props em código publicado.
- Qualquer menção a uma distribuição específica.

## Anti-objetivos

- Mudar a saída do registro com a configuração padrão.
- Pular testes do site **no fma-ds**: a ausência de `apps/web` é a única condição para pular.
- Duplicar regras entre os dois `AGENTS.md`.

## Abordagens consideradas

1. **Subtree de `packages/` (escolhida).** A base é só o que importa. A sincronização é
   `git subtree split` + `git subtree merge`, com merge de três vias. O resto do repositório
   é do consumidor.
2. **Fork completo.** Leva junto o site, que o consumidor talvez nem use, e obriga a
   sincronizá-lo.
3. **Copiar pelo registro (`shadcn add`).** Sem ligação de git: perde os scripts, os testes
   e o merge.
4. **Arquivos `.patch` aplicados num build.** Patch em duas vias falha sempre que a base muda
   perto da alteração, e seria ferramenta nossa.

## Como (decidido)

### `distribution.json` (raiz)

```jsonc
{
  "namespace": "@fma-ds",
  "installDir": "fma-ds",
  "registryOutDir": "apps/web/public/r",
  "themes": "*"
}
```

- Schema zod em `@fma-ds/registry` e falha rápida com a mensagem e o campo. Regras:
  - `namespace` começa com `@`;
  - `installDir` é um nome de pasta simples;
  - `registryOutDir` é um caminho relativo à raiz, sem `..`;
  - `themes` é `"*"` ou uma lista não vazia que inclui `default`.
- O `packages/registry` lê o arquivo de `../../distribution.json`, relativo ao próprio
  pacote: a raiz do repositório.

### Onde é lido

| Lugar | Usa |
|---|---|
| `gen-registry-json.ts`: targets, `registryDependencies`, `author` (`<namespace>/ds`), `registry.name` | `namespace`, `installDir` |
| `story-snippets.ts` (`installedImport`) | `installDir` |
| `registry:build` (passa a ser um script tsx que roda `shadcn build --output <dir>` e o prune) e `prune-registry-output.ts` | `registryOutDir` |
| `src/themes/index.ts` e `processThemes` | `themes` |

### Temas

- O `index.ts` descobre os JSON da pasta (`import.meta.glob`). `ALL_THEMES` traz todos, com
  `default` primeiro e os outros em ordem alfabética. `THEMES` traz os filtrados por `themes`.
- Um nome desconhecido dá erro. Os testes de tema validam `ALL_THEMES`.
- Assim um consumidor acrescenta temas em `src/themes/` sem editar o índice nem apagar os da
  base.

### Testes que dependem do site

Cada caso que lê `apps/web` usa `describe.skipIf(!existsSync(WEB_DIR))` / `it.skipIf`, com
`WEB_DIR` = `<raiz>/apps/web`. Os casos internos ao pacote continuam rodando, como as partes
de `theme-editor-coverage` sobre `COLOR_GROUPS` e `item-categories` sobre o registro.

### `packages/ds/AGENTS.md`

- **Vai para lá:** o que o pacote é e sua estrutura; as regras essenciais 1 a 15; o estilo de
  código dos componentes (`cn`, imports, cva, lucide, tons); os comandos do pacote.
  Referências ao site viram condicionais ("se o repositório tiver `apps/web`, ...").
- **Fica no `AGENTS.md` da raiz:** monorepo, dev container, comandos da raiz, variáveis de
  ambiente, `apps/web`, git, fluxo de trabalho e supply chain. Ganha também uma seção
  "Distribuição", que explica o `distribution.json` e o uso de `packages/` por subtree.
- O `CLAUDE.md` da raiz importa os dois (`@AGENTS.md` e `@packages/ds/AGENTS.md`), e o
  `GEMINI.md` e o `.github/copilot-instructions.md` apontam para os dois.

## Decisões da revisão (chamadas minhas)

- **Saída idêntica:** com a configuração padrão e o mesmo `FMA_DS_SITE_URL` do CI, o build
  não altera `registry.json` nem `public/r`. O `registry.name` segue o `namespace`, como hoje.
- **Caminhos virtuais:** as pastas de `src/` não mudam. `installDir` só aparece na saída gerada.
- **Ordem do seletor de temas:** `default` primeiro, depois ordem alfabética.

## Para quem for construir decidir

- O formato do erro de validação e o nome das funções de leitura.
- A divisão exata do texto entre os dois `AGENTS.md`, respeitando a lista acima.
