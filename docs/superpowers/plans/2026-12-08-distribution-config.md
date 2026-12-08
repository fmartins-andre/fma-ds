# `packages/` como base de outra distribuição — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `packages/` funciona como base de outra distribuição, trazida por `git subtree`:
namespace, pasta de instalação, pasta de saída do registro e temas vêm do `distribution.json`
da raiz; o pacote roda sem `apps/web`; e as regras dos componentes vão junto, em
`packages/ds/AGENTS.md`.

**Architecture:** `distribution.json` na raiz, validado por zod e exportado como `DISTRIBUTION`
por `@fma-ds/registry`. O gerador, o código copiável, o build e o prune do registro e o
índice de temas leem dali. Os testes que leem `apps/web` são pulados quando a pasta não existe.

**Tech Stack:** TypeScript 7, zod 4, Vite (`import.meta.glob`), Vitest, shadcn CLI (`shadcn build`).

**Spec:** `docs/superpowers/specs/2026-12-08-distribution-config-design.md`

## Global Constraints

- Com o `distribution.json` padrão e o mesmo `FMA_DS_SITE_URL`, `pnpm --filter @fma-ds/ds build` não altera `packages/ds/registry.json` nem `apps/web/public/r/` (`git diff --exit-code`).
- Padrão: `{ "namespace": "@fma-ds", "installDir": "fma-ds", "registryOutDir": "apps/web/public/r", "themes": "*" }`.
- Regras de validação:
  - `namespace` casa com `^@[a-z0-9][a-z0-9-]*$`;
  - `installDir` casa com `^[a-z0-9][a-z0-9-]*$`;
  - `registryOutDir` é relativo, sem `..` nem barra inicial;
  - `themes` é `"*"` ou uma lista não vazia que contém `"default"`.
- Não renomear nomes internos (`@fma-ds/ds`, `@fma-ds/registry`, `useFmaMessages`, `FmaNamespaces`, `FMA_DS_SITE_URL`) nem as pastas de `src/`.
- Nenhuma menção a uma distribuição específica.
- Ciclo: `pnpm check:changed` a cada tarefa. Um commit só no fim (regra do `AGENTS.md`): os passos "Stage" fazem só `git add`.

## Review Focus

1. **`distribution.json` ausente ou inválido**: o gerador falha antes de escrever qualquer arquivo, com o campo e a mensagem. Teste na tarefa 1.
2. **`themes` sem `default` ou com um nome inexistente**: erro claro, e não uma lista menor em silêncio. Testes nas tarefas 1 e 3.
3. **Outro namespace**: nenhum `@fma-ds/` em `registryDependencies`, `target` nem `author`. Teste na tarefa 2.
4. **`registryOutDir` diferente**: o build escreve lá, e o prune e o teste de orphans leem de lá. O prune nunca apaga fora dessa pasta. Teste na tarefa 2.
5. **Repositório sem `apps/web`**: `pnpm --filter @fma-ds/ds test` e `type-check` passam, e os casos pulados aparecem como "skipped", não como "passed". Verificação na tarefa 4.

---

### Task 1: `distribution.json` e `DISTRIBUTION`

**Files:**
- Create: `distribution.json` (raiz), `packages/registry/src/distribution.ts`
- Modify: `packages/registry/src/index.ts` (re-export), `packages/registry/package.json` (export `"./distribution"`)
- Test: `packages/ds/tests/distribution.test.ts`

**Interfaces:**
- Produces:
  - `DistributionSchema` e `type Distribution = { namespace: string; installDir: string; registryOutDir: string; themes: "*" | string[] }`;
  - `parseDistribution(value: unknown): Distribution`: lança `Error("distribution.json:\n  - <campo> <mensagem>...")`;
  - `DISTRIBUTION: Distribution`, lido de `../../distribution.json` (import JSON `with { type: "json" }`);
  - `REPO_ROOT: string`, a raiz do repositório (`join(import.meta.dirname, "..", "..")`), exportado só de `@fma-ds/registry/distribution`: depende de Node e não entra no `index.ts`;
  - `namespacedItem(name: string): string` → `` `${namespace}/${name}` ``.

- [ ] **Step 1: Escrever os testes que falham**

```ts
it("the default distribution keeps today's output", () => {
  expect(DISTRIBUTION).toEqual({ namespace: "@fma-ds", installDir: "fma-ds", registryOutDir: "apps/web/public/r", themes: "*" });
});
it.each([
  [{ namespace: "fma-ds" }, /namespace/],
  [{ installDir: "a/b" }, /installDir/],
  [{ registryOutDir: "../out" }, /registryOutDir/],
  [{ registryOutDir: "/abs" }, /registryOutDir/],
  [{ themes: ["nature"] }, /themes.*default/],
  [{ themes: [] }, /themes/],
])("rejects %o", (patch, message) => {
  expect(() => parseDistribution({ ...DISTRIBUTION, ...patch })).toThrow(message);
});
it("namespacedItem prefixes the namespace", () => expect(namespacedItem("button")).toBe("@fma-ds/button"));
```
- [ ] **Step 2:** `pnpm --filter @fma-ds/ds exec vitest run --project unit tests/distribution.test.ts` → FAIL.
- [ ] **Step 3:** criar `distribution.json` e implementar `distribution.ts` no estilo de `env.ts` (`.describe()` por campo, erro agregado).
- [ ] **Step 4:** o mesmo comando → PASS; `pnpm type-check` → OK.
- [ ] **Step 5 (Stage):** `git add distribution.json packages/registry packages/ds/tests/distribution.test.ts`

### Task 2: gerador, código copiável e saída do registro

**Files:**
- Modify: `packages/ds/scripts/gen-registry-json.ts:19-25,65-67,170,175,227-228,285,374`, `packages/ds/scripts/story-snippets.ts:136-155`, `packages/ds/scripts/prune-registry-output.ts:11`
- Create: `packages/ds/scripts/registry-build.ts` (roda `shadcn build --cwd . --output <REPO_ROOT>/<registryOutDir>` e depois o prune)
- Modify: `packages/ds/package.json` (`"registry:build": "tsx scripts/registry-build.ts"`; o `registry:prune` continua existindo), `packages/ds/tests/gen-registry-json.test.ts` e `story-snippets.test.ts` (os literais `fma-ds` são montados a partir de `DISTRIBUTION`), `packages/ds/tests/registry-orphans.test.ts` (texto do teste)
- Test: `packages/ds/tests/distribution-generator.test.ts`

**Interfaces:**
- Consumes: `DISTRIBUTION`, `namespacedItem`, `REPO_ROOT` (tarefa 1).
- Produces:
  - `NAMESPACE` continua exportado, agora igual a `DISTRIBUTION.namespace`;
  - `author` = `` `${namespace}/ds` ``; `registry.name` = `namespace`;
  - `OUTPUT_DIR` (prune) = `join(REPO_ROOT, DISTRIBUTION.registryOutDir)`;
  - `registryBuildArgs(distribution: Distribution, root = REPO_ROOT): string[]` em `registry-build.ts`, exportado para teste.

- [ ] **Step 1: Escrever o teste que falha.** `vi.mock("@fma-ds/registry", ...)` e `vi.mock("@fma-ds/registry/distribution", ...)` devolvem o módulo real com `DISTRIBUTION = { namespace: "@acme", installDir: "acme", registryOutDir: "public/r", themes: "*" }`. Importar os scripts depois do mock:

```ts
it("a fork's namespace and folders reach every generated path", () => {
  const item = processComponent("menubar");
  expect(item?.author).toBe("@acme/ds");
  expect(item?.files?.[0]?.target).toBe("components/acme/menubar.tsx");
  expect(item?.registryDependencies?.every((d) => d.startsWith("@acme/"))).toBe(true);
  expect(JSON.stringify(item)).not.toContain("fma-ds");
});
it("copyable code imports from the fork's folders", () => {
  expect(installedImport("./badge", "badge", "core")).toBe("@/components/acme/badge");
  expect(installedImport("@/hooks/use-mobile", "x", "core")).toBe("@/hooks/acme/use-mobile");
});
it("the registry is built into registryOutDir and pruned there", () => {
  expect(registryBuildArgs(DISTRIBUTION, "/repo")).toEqual(["build", "--cwd", ".", "--output", "/repo/public/r"]);
  expect(OUTPUT_DIR).toBe(join(REPO_ROOT, "public/r"));
});
```
- [ ] **Step 2:** rodar o teste → FAIL.
- [ ] **Step 3:** trocar as constantes e literais pelos valores de `DISTRIBUTION`. O `registry-build.ts` executa `shadcn` com `execFileSync("pnpm", ["exec", "shadcn", ...registryBuildArgs(DISTRIBUTION)], { stdio: "inherit" })` e depois chama o prune já existente.
- [ ] **Step 4:** `pnpm test` → PASS; `pnpm --filter @fma-ds/ds build && git diff --exit-code packages/ds/registry.json apps/web/public/r` → sem diff.
- [ ] **Step 5 (Stage):** `git add packages/ds`

### Task 3: temas descobertos sozinhos e filtrados

**Files:**
- Modify: `packages/ds/src/themes/index.ts` (todo o arquivo), `gen-registry-json.ts` (`processThemes`), `packages/ds/tests/themes.test.ts:27-28` e os outros testes que validam todos os temas (`app-sidebar-badge-contrast.test.ts`)
- Test: `packages/ds/tests/distribution-themes.test.ts`

**Interfaces:**
- Consumes: `DISTRIBUTION.themes`.
- Produces, em `@/themes/index`:
  - `ALL_THEMES: Theme[]`, via `import.meta.glob("./*.json", { eager: true, import: "default" })`: `default` primeiro, depois ordem alfabética de `name`;
  - `selectThemes(all: Theme[], wanted: "*" | string[]): Theme[]`: mantém a ordem e lança `Error("Unknown theme in distribution.json: <nome>")`;
  - `THEMES = selectThemes(ALL_THEMES, DISTRIBUTION.themes)`;
  - `DEFAULT_THEME` e `getTheme` sem mudança de assinatura;
  - `processThemes(root = ".", wanted = DISTRIBUTION.themes)`, com o mesmo erro.

- [ ] **Step 1: Escrever os testes que falham**

```ts
it("'*' keeps every theme, default first", () => {
  expect(selectThemes(ALL_THEMES, "*")).toEqual(ALL_THEMES);
  expect(ALL_THEMES[0]?.name).toBe("default");
});
it("a list keeps only those themes, in display order", () => {
  expect(selectThemes(ALL_THEMES, ["nature", "default"]).map((t) => t.name)).toEqual(["default", "nature"]);
});
it("an unknown name fails loudly", () => {
  expect(() => selectThemes(ALL_THEMES, ["default", "nope"])).toThrow("Unknown theme in distribution.json: nope");
  expect(() => processThemes(".", ["default", "nope"])).toThrow("nope");
});
it("the generator publishes only the selected themes", () => {
  expect(processThemes(".", ["default", "nature"])).toHaveLength(2);
});
```
- [ ] **Step 2:** rodar → FAIL.
- [ ] **Step 3:** reescrever o `index.ts` e o `processThemes`. Os testes que validam todos os arquivos passam a usar `ALL_THEMES`.
- [ ] **Step 4:** `pnpm test` → PASS; rodar o build e conferir com `git diff --exit-code` que o registro não mudou.
- [ ] **Step 5 (Stage):** `git add packages/ds`

### Task 4: o pacote roda sem `apps/web`

**Files:**
- Modify: `packages/ds/tests/site-translations.test.ts`, `theme-editor-coverage.test.ts` (só os casos que leem `apps/web`), `item-categories.test.ts:39-47`, `retired-tokens.test.ts:9` (varre `apps/web/src` só se existir)
- Create: `packages/ds/tests/web-dir.ts` → `export const WEB_DIR = join(REPO_ROOT, "apps", "web"); export const HAS_WEB = existsSync(WEB_DIR);`

- [ ] **Step 1:** envolver cada caso que lê `apps/web` em `describe.skipIf(!HAS_WEB)` / `it.skipIf(!HAS_WEB)` e usar `WEB_DIR` no lugar dos caminhos `../../../apps/web` desses arquivos.
- [ ] **Step 2:** `pnpm test` → PASS, com o mesmo número de testes executados que antes (nenhum "skipped" novo no fma-ds).
- [ ] **Step 3 (verificação sem `apps/web`):** `git worktree add /tmp/claude-1000/s/999500752955/scratchpad/noweb HEAD`. Copiar para lá os arquivos staged e não commitados, apagar `apps/` e ajustar o `pnpm-workspace.yaml` desse worktree para só `packages/*`. Então rodar `pnpm install && pnpm --filter @fma-ds/ds exec tsc --noEmit && pnpm --filter @fma-ds/ds test`, com `distribution.json` usando `"registryOutDir": "public/r"` → PASS, com os casos do site como "skipped". Depois `pnpm --filter @fma-ds/ds build`, que escreve `public/r/*.json` na raiz do worktree. Ao final, `git worktree remove --force`.
- [ ] **Step 4 (Stage):** `git add packages/ds/tests`

### Task 5: `packages/ds/AGENTS.md`, documentação, verificação e PR

**Files:**
- Create: `packages/ds/AGENTS.md`. Leva do `AGENTS.md` da raiz:
  - o que é o pacote e a estrutura de `packages/ds` e `packages/registry`;
  - as "Regras essenciais" 1 a 15;
  - o estilo de código dos componentes;
  - os comandos do pacote.

  Referências a `apps/web` (guias, editor, `CATEGORY_TITLES`, `SETTINGS_COVERED`) viram "se o repositório tiver `apps/web`, ...".
- Modify:
  - `AGENTS.md` da raiz: remover o que foi movido, apontar para `packages/ds/AGENTS.md` logo no início e acrescentar a seção "Distribuição" (o `distribution.json` e seus campos; o uso de `packages/` por `git subtree split --prefix=packages` + `subtree merge`, sem `--squash`; o que fica fora do subtree, isto é catálogo, políticas e engines).
  - `CLAUDE.md`: `@AGENTS.md` + `@packages/ds/AGENTS.md`.
  - `GEMINI.md` e `.github/copilot-instructions.md`: apontar para os dois.
  - `CONTRIBUTING.md`: corrigir as referências às seções movidas.
  - Spec: status "implementado".

- [ ] **Step 1:** conferir que nenhuma regra ficou duplicada nem se perdeu: `diff` entre a lista de regras do `AGENTS.md` antigo (`git show main:AGENTS.md`) e a união dos dois novos.
- [ ] **Step 2:** `pnpm verify` → OK.
- [ ] **Step 3:** `pnpm --filter @fma-ds/ds test:storybook` → PASS. Rodar tudo porque o `themes/index.ts` é compartilhado.
- [ ] **Step 4:** `git diff --exit-code main -- packages/ds/registry.json apps/web/public/r` → sem diff.
- [ ] **Step 5:** commit único, push e PR com auto-merge:

```bash
git add -A
git commit -m "feat(ui): make packages/ usable as the base of another distribution

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push -u origin feat/distribution-config
gh pr create --fill   # corpo terminando com a linha de atribuição do Claude Code
gh pr merge <n> --merge --auto
```
