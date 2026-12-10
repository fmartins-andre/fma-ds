# Plano preliminar: `surfaceAction`

Design: `docs/superpowers/specs/2026-12-10-surface-action-design.md`. Preliminar: fechar as
decisões em aberto do spec antes de executar.

## Tarefas

- [ ] **1. Lib `surface`** (`packages/ds/src/lib/surface.ts` + `surface.meta.json`, `source:
  "original"`): `toneSurface` (classes literais por tom, com `--surface`, `--surface-foreground` e
  `--ring`) e `surfaceAction` (as `--tone-*` da tabela do spec, com as versões `dark:` que o
  `toneVariants` declara). Fallback de `--surface*` para `--background` / `--foreground`.
- [ ] **2. Testes unit** (`packages/ds/tests/lib/surface.test.ts`, importando `@/lib/surface`):
  - `toneSurface` tem os sete tons de `TONES`, com classes literais;
  - toda variável que o `toneVariants` declara (com e sem `dark:`) é redeclarada pelo
    `surfaceAction`, para nenhum tom vencer no escuro;
  - `cn(buttonVariants({ variant, tone }), surfaceAction)` não guarda nenhuma `--tone-*` do tom.
- [ ] **3. `brandSurface`** (`src/lib/brand.ts`): declara `--surface` / `--surface-foreground`;
  atualizar `brand.meta.json`.
- [ ] **4. `AuthLayout`** (`src/blocks/auth/auth.tsx`): `SURFACE_CLASSES.primary` vira
  `toneSurface.primary`.
- [ ] **5. Stories**: uma story da lib (ou em `core/button`) com a matriz superfície (sete tons) ×
  variante (`solid`, `soft`, `outline`, `ghost`) usando `surfaceAction`; `play` conferindo, num
  caso, que a cor do texto do outline é o `-foreground` da superfície.
- [ ] **6. Showcase** (`apps/web/src/theme-editor/showcase.tsx`): o botão "Start" do card de
  marca passa a usar `surfaceAction`.
- [ ] **7. Guias** (en + pt-BR): `tones.md` ganha a seção "sobre superfícies coloridas"
  (`toneSurface` + `surfaceAction`, e por que trocar o tom não resolve); `theming.md` cita as
  variáveis `--surface*`.
- [ ] **8. Gates**: confirmar `interaction-tokens`, `tone-variants`, `fixed-palette`,
  `registry-import-names` e `story-snippets`; `pnpm --filter @fma-ds/ds build` e commit do registro
  gerado; `pnpm verify`.

## Fora do escopo

- Fazer o `tone.ts` ler `--surface*` sozinho (os controles se ajustariam sem `surfaceAction`).
- Superfícies soft / gradiente (`brandGradient`): o véu translúcido do foreground não se aplica
  direto; avaliar depois.
