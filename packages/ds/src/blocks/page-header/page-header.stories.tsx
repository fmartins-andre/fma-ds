import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { ChevronRightIcon, RefreshCwIcon, UserPlusIcon } from "lucide-react";
import * as React from "react";
import { RouterProvider } from "react-aria-components";
import { expect, userEvent, within } from "storybook/test";
import { Button } from "@/core/button/button";
import { DatePicker } from "@/core/date-picker/date-picker";
import { Input } from "@/core/input/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/select/select";
import { TabNav, TabNavItem } from "@/core/tab-nav/tab-nav";
import meta from "./meta.json";
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderBreadcrumbs,
  PageHeaderContent,
  PageHeaderDescription,
  PageHeaderHeading,
  PageHeaderNav,
  PageHeaderTitle,
} from "./page-header";

/** An in-memory router, so tab links switch the current page. */
const withRouter =
  (initial: string): Decorator =>
  (Story) => {
    const [path, setPath] = React.useState(initial);
    return (
      <RouterProvider navigate={setPath}>
        <CurrentPath.Provider value={path}>
          <Story />
        </CurrentPath.Provider>
      </RouterProvider>
    );
  };
const CurrentPath = React.createContext("/");
const useCurrentPath = () => React.useContext(CurrentPath);

const componentMeta = {
  title: "blocks/PageHeader",
  component: PageHeader,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    docs: { description: { component: meta.description } },
  },
} satisfies Meta<typeof PageHeader>;

export default componentMeta;
type Story = StoryObj<typeof componentMeta>;

/** A list page: title, description and the main action. */
export const Default: Story = {
  render: () => (
    <PageHeader>
      <PageHeaderContent>
        <PageHeaderHeading>
          <PageHeaderTitle>Meus clientes</PageHeaderTitle>
          <PageHeaderDescription>
            Todos os clientes cadastrados na plataforma.
          </PageHeaderDescription>
        </PageHeaderHeading>
        <PageHeaderActions>
          <Button variant="outline" size="icon" aria-label="Atualizar lista">
            <RefreshCwIcon />
          </Button>
          <Button>
            <UserPlusIcon />
            Cadastrar cliente
          </Button>
        </PageHeaderActions>
      </PageHeaderContent>
    </PageHeader>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("heading", { level: 1, name: "Meus clientes" })).toBeVisible();
  },
};

/**
 * A record page: breadcrumbs back to the list, a status beside the title,
 * an action, and the record's sub-pages as tabs.
 */
export const WithNavigation: Story = {
  decorators: [withRouter("/clientes/42/info")],
  render: function WithNavigationExample() {
    const currentPath = useCurrentPath();
    return (
      <PageHeader>
        <PageHeaderBreadcrumbs
          aria-label="Navegação estrutural"
          items={[{ label: "Meus clientes", href: "/clientes" }, { label: "Padaria Pão Quente" }]}
        />
        <PageHeaderContent>
          <PageHeaderHeading className="sm:flex-row sm:items-center sm:gap-3">
            <PageHeaderTitle>Padaria Pão Quente</PageHeaderTitle>
            <Select aria-label="Situação" defaultValue="ativo" className="w-36">
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem id="ativo">Ativo</SelectItem>
                <SelectItem id="bloqueado">Bloqueado</SelectItem>
                <SelectItem id="cancelado">Cancelado</SelectItem>
              </SelectContent>
            </Select>
          </PageHeaderHeading>
          <PageHeaderActions>
            <Button>
              Acessar gestor de pedidos
              <ChevronRightIcon />
            </Button>
          </PageHeaderActions>
        </PageHeaderContent>
        <PageHeaderNav>
          <TabNav aria-label="Seções do cliente" currentHref={currentPath}>
            <TabNavItem href="/clientes/42/info">Informações</TabNavItem>
            <TabNavItem href="/clientes/42/enderecos">Endereços</TabNavItem>
            <TabNavItem href="/clientes/42/modulos">Módulos</TabNavItem>
            <TabNavItem href="/clientes/42/contrato">Contrato de serviço</TabNavItem>
            <TabNavItem href="/clientes/42/pedidos">Pedidos</TabNavItem>
            <TabNavItem href="/clientes/42/mensalidades">Mensalidades</TabNavItem>
          </TabNav>
        </PageHeaderNav>
      </PageHeader>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trail = canvas.getByRole("navigation", { name: "Navegação estrutural" });
    await expect(within(trail).getByRole("link", { name: "Meus clientes" })).toBeVisible();
    const tabs = canvas.getByRole("navigation", { name: "Seções do cliente" });
    await expect(within(tabs).getByRole("link", { name: "Informações" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await userEvent.click(within(tabs).getByRole("link", { name: "Módulos" }));
    await expect(within(tabs).getByRole("link", { name: "Módulos" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  },
};

/**
 * With few sections, the tabs sit beside the title, in `PageHeaderActions`,
 * and drop below it only when they don't fit. `primary` marks them as the
 * area's main navigation.
 */
export const TabsBesideTheTitle: Story = {
  decorators: [withRouter("/planos")],
  render: function TabsBesideTheTitleExample() {
    const currentPath = useCurrentPath();
    return (
      <PageHeader>
        <PageHeaderContent>
          <PageHeaderHeading>
            <PageHeaderTitle>Planos</PageHeaderTitle>
            <PageHeaderDescription>Seu plano atual e as faturas.</PageHeaderDescription>
          </PageHeaderHeading>
          <PageHeaderActions>
            <TabNav aria-label="Seções de planos" currentHref={currentPath} variant="primary">
              <TabNavItem href="/planos">Planos</TabNavItem>
              <TabNavItem href="/planos/faturas">Faturas</TabNavItem>
            </TabNav>
          </PageHeaderActions>
        </PageHeaderContent>
      </PageHeader>
    );
  },
};

/**
 * Outline and ghost buttons and field triggers have no fill, so on a `sticky` header the
 * content scrolls right behind them. Where the page needs it, give them one with
 * `className="bg-card"`. A `DatePicker`'s `className` goes to its wrapper, so aim it at
 * the input group.
 */
export const StickyWithFilledControls: Story = {
  render: () => (
    <div className="h-64 overflow-auto rounded-xl border">
      {/* The padding sits inside the scroller, so the header sticks flush to its top. */}
      <div className="px-4 pt-4 [--page-gutter:--spacing(4)]">
        <PageHeader sticky>
          <PageHeaderContent>
            <PageHeaderHeading>
              <PageHeaderTitle>Meus clientes</PageHeaderTitle>
            </PageHeaderHeading>
            <PageHeaderActions>
              <Input aria-label="Buscar cliente" placeholder="Buscar" className="w-36 bg-card" />
              <Select aria-label="Situação" defaultValue="ativo" className="w-36">
                <SelectTrigger className="w-full bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem id="ativo">Ativo</SelectItem>
                  <SelectItem id="bloqueado">Bloqueado</SelectItem>
                </SelectContent>
              </Select>
              <DatePicker
                aria-label="Cadastrado em"
                className="*:data-[slot=input-group]:bg-card"
              />
              <Button variant="ghost" className="bg-card">
                Limpar filtros
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Atualizar lista"
                className="bg-card"
              >
                <RefreshCwIcon />
              </Button>
            </PageHeaderActions>
          </PageHeaderContent>
        </PageHeader>
        <ul>
          {[
            "Padaria Pão Quente",
            "Mercado Central",
            "Farmácia São João",
            "Oficina do Carlos",
            "Restaurante Sabor da Serra",
            "Papelaria Ponto Final",
            "Açougue Boi Nobre",
            "Floricultura Jardim",
          ].map((name) => (
            <li key={name} className="border-b py-3 text-sm">
              {name}
            </li>
          ))}
        </ul>
      </div>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const probe = canvasElement.appendChild(document.createElement("div"));
    probe.className = "bg-card";
    const card = getComputedStyle(probe).backgroundColor;
    probe.remove();
    const controls = [
      canvas.getByRole("textbox", { name: "Buscar cliente" }),
      canvas.getByRole("button", { name: /Situação/ }),
      canvasElement.querySelector("[data-slot=date-picker] [data-slot=input-group]"),
      canvas.getByRole("button", { name: "Limpar filtros" }),
      canvas.getByRole("button", { name: "Atualizar lista" }),
    ];
    for (const control of controls) {
      if (!control) throw new Error("missing control");
      await expect(getComputedStyle(control).backgroundColor).toBe(card);
    }
  },
};

/** While the record loads, the title is a skeleton. */
export const Loading: Story = {
  render: () => (
    <PageHeader>
      <PageHeaderBreadcrumbs
        items={[{ label: "Meus clientes", href: "/clientes" }, { label: "…" }]}
      />
      <PageHeaderContent>
        <PageHeaderHeading>
          <PageHeaderTitle isLoading />
        </PageHeaderHeading>
      </PageHeaderContent>
    </PageHeader>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("heading", { level: 1 })).toHaveAttribute("aria-busy", "true");
  },
};

/** The actions sit beside the heading while they fit, and drop below only when they don't. */
export const ShouldWrapActionsOnlyWhenOutOfRoom: Story = {
  tags: ["!autodocs"],
  render: () => (
    <div className="flex flex-col gap-8">
      {[640, 320].map((width) => (
        <div key={width} data-testid={`header-${width}`} style={{ width }}>
          <PageHeader>
            <PageHeaderContent>
              <PageHeaderHeading>
                <PageHeaderTitle>Meus clientes</PageHeaderTitle>
              </PageHeaderHeading>
              <PageHeaderActions>
                <Button>
                  <UserPlusIcon />
                  Cadastrar cliente
                </Button>
              </PageHeaderActions>
            </PageHeaderContent>
          </PageHeader>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const parts = (width: number) => {
      const root = canvasElement.querySelector(`[data-testid=header-${width}]`);
      const heading = root?.querySelector("[data-slot=page-header-heading]");
      const actions = root?.querySelector("[data-slot=page-header-actions]");
      if (!heading || !actions) throw new Error("missing heading or actions");
      return { heading: heading.getBoundingClientRect(), actions: actions.getBoundingClientRect() };
    };
    const wide = parts(640);
    await expect(wide.actions.top).toBeLessThan(wide.heading.bottom);
    const narrow = parts(320);
    await expect(narrow.actions.top).toBeGreaterThanOrEqual(narrow.heading.bottom);
  },
};

/** The title uses the theme's heading font, like the titles of cards and dialogs. */
export const ShouldUseTheHeadingFont: Story = {
  tags: ["!autodocs"],
  decorators: [
    (Story) => (
      <div style={{ "--font-heading": "monospace" } as React.CSSProperties}>
        <Story />
      </div>
    ),
  ],
  render: () => (
    <PageHeader>
      <PageHeaderContent>
        <PageHeaderHeading>
          <PageHeaderTitle>Meus clientes</PageHeaderTitle>
        </PageHeaderHeading>
      </PageHeaderContent>
    </PageHeader>
  ),
  play: async ({ canvas }) => {
    const title = canvas.getByRole("heading", { level: 1 });
    await expect(getComputedStyle(title).fontFamily).toBe("monospace");
  },
};
