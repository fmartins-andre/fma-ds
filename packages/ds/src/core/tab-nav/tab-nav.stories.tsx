import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import {
  BadgeCheckIcon,
  BuildingIcon,
  ChartColumnIcon,
  FileBoxIcon,
  FileTextIcon,
  LandmarkIcon,
  PowerIcon,
  ReceiptIcon,
  SettingsIcon,
  UploadIcon,
} from "lucide-react";
import * as React from "react";
import { RouterProvider } from "react-aria-components";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { Card, CardContent, CardHeader } from "@/core/card/card";
import { TONES } from "@/lib/tone";
import { resolveColor } from "../../../.storybook/color-helpers";
import meta from "./meta.json";
import { TabNav, TabNavItem, TabNavSeparator } from "./tab-nav";

/** A tiny in-memory router: links navigate and the current path feeds `currentHref`. */
const withRouter =
  (initial: string): Decorator =>
  (Story, context) => {
    const [path, setPath] = React.useState(initial);
    return (
      <RouterProvider navigate={setPath}>
        <Story args={{ ...context.args, currentHref: path }} />
      </RouterProvider>
    );
  };

const componentMeta = {
  title: "ds/TabNav",
  component: TabNav,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    docs: { description: { component: meta.description } },
  },
  argTypes: {
    variant: { control: "radio", options: ["soft", "solid", "ghost"] },
    tone: { control: "select", options: TONES },
  },
  args: { "aria-label": "Contratos" },
  decorators: [withRouter("/contratos/comprar")],
} satisfies Meta<typeof TabNav>;

export default componentMeta;
type Story = StoryObj<typeof componentMeta>;

/** Two pages of an area; the current one comes from `currentHref` (the router's path). */
export const Default: Story = {
  render: (args) => (
    <TabNav {...args}>
      <TabNavItem href="/contratos/comprar">Comprar contrato</TabNavItem>
      <TabNavItem href="/contratos">Contratos adquiridos</TabNavItem>
    </TabNav>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole("navigation", { name: "Contratos" });
    const buy = within(nav).getByRole("link", { name: "Comprar contrato" });
    const bought = within(nav).getByRole("link", { name: "Contratos adquiridos" });
    await expect(buy).toHaveAttribute("aria-current", "page");
    await userEvent.click(bought);
    await expect(bought).toHaveAttribute("aria-current", "page");
    await expect(buy).not.toHaveAttribute("aria-current");
  },
};

/** `soft` (the default) is a segmented strip on a light tint, `solid` the same on the full tone, for an area's main sections, and `ghost` an underline with no strip. */
export const Variants: Story = {
  render: (args) => (
    <div className="flex flex-col items-center gap-4">
      {(["soft", "solid", "ghost"] as const).map((variant) => (
        <TabNav {...args} key={variant} aria-label={`Contratos ${variant}`} variant={variant}>
          <TabNavItem href="/contratos/comprar">Comprar contrato</TabNavItem>
          <TabNavItem href="/contratos">Contratos adquiridos</TabNavItem>
        </TabNav>
      ))}
    </div>
  ),
};

/**
 * `tone` picks the color of any variant: the current item reads in it, `solid` fills the strip
 * with it and `ghost` draws the underline in it. `tone="primary"` on `ghost` marks the current
 * page in the theme color.
 */
export const Tones: Story = {
  render: (args) => (
    <div className="flex flex-col gap-4">
      {(["soft", "solid", "ghost"] as const).map((variant) => (
        <div key={variant} className="flex flex-wrap gap-3">
          {TONES.map((tone) => (
            <TabNav
              {...args}
              key={tone}
              aria-label={`${variant} ${tone}`}
              variant={variant}
              tone={tone}
            >
              <TabNavItem href="/contratos/comprar">{tone}</TabNavItem>
              <TabNavItem href="/contratos">Adquiridos</TabNavItem>
            </TabNav>
          ))}
        </div>
      ))}
    </div>
  ),
};

/**
 * A separator between groups that are really apart (the module's pages, then
 * its setup); it reads best on `ghost`. Short navs don't need one: order the
 * items by group instead.
 */
export const Grouped: Story = {
  args: { "aria-label": "Análise de Vendas", variant: "ghost" },
  decorators: [withRouter("/vendas/dashboard")],
  render: (args) => (
    <TabNav {...args}>
      <TabNavItem href="/vendas/dashboard">
        <ChartColumnIcon />
        Dashboard
      </TabNavItem>
      <TabNavItem href="/vendas/importar-documentos">
        <UploadIcon />
        Importar documentos
      </TabNavItem>
      <TabNavSeparator />
      <TabNavItem href="/vendas/configuracoes">
        <SettingsIcon />
        Configurações
      </TabNavItem>
      <TabNavItem href="/vendas/habilitacao">
        <PowerIcon />
        Habilitação
      </TabNavItem>
    </TabNav>
  ),
};

/**
 * In a narrow space the strip scrolls sideways and keeps the current page in view. The
 * side that hides items fades out and, with a pointer on larger screens, shows an arrow
 * that turns a page.
 */
export const Overflow: Story = {
  args: { "aria-label": "Cliente", className: "w-72" },
  decorators: [withRouter("/clientes/42/mensalidades")],
  render: (args) => (
    <TabNav {...args}>
      <TabNavItem href="/clientes/42/info">
        <BuildingIcon />
        Informações
      </TabNavItem>
      <TabNavItem href="/clientes/42/enderecos">
        <LandmarkIcon />
        Endereços
      </TabNavItem>
      <TabNavItem href="/clientes/42/modulos">
        <FileBoxIcon />
        Módulos
      </TabNavItem>
      <TabNavItem href="/clientes/42/contrato">
        <BadgeCheckIcon />
        Contrato de serviço
      </TabNavItem>
      <TabNavItem href="/clientes/42/pedidos">
        <FileTextIcon />
        Pedidos
      </TabNavItem>
      <TabNavItem href="/clientes/42/mensalidades">
        <ReceiptIcon />
        Mensalidades
      </TabNavItem>
    </TabNav>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const current = canvas.getByRole("link", { name: "Mensalidades" });
    const scroller = current.closest("ul")?.parentElement as HTMLElement;
    await expect(scroller.scrollLeft).toBeGreaterThan(0);
    const box = current.getBoundingClientRect();
    const view = scroller.getBoundingClientRect();
    await expect(box.right).toBeLessThanOrEqual(view.right + 1);

    // at the end: only the start arrow, and it's out of the accessibility tree
    const arrow = (side: string) =>
      canvasElement.querySelector<HTMLElement>(
        `[data-slot=tab-nav-scroll-arrow][data-side=${side}]`,
      );
    await waitFor(() => expect(arrow("start")).not.toBeNull());
    await expect(arrow("end")).toBeNull();
    await expect(arrow("start")).toHaveAttribute("aria-hidden", "true");
    await expect(arrow("start")?.querySelector("button")).toHaveAttribute("tabindex", "-1");

    // a page back: the end arrow shows up; at the start, the start arrow goes away
    const before = scroller.scrollLeft;
    arrow("start")?.querySelector("button")?.click();
    await waitFor(() => expect(scroller.scrollLeft).toBeLessThan(before));
    await waitFor(() => expect(arrow("end")).not.toBeNull());
    scroller.scrollLeft = 0;
    await waitFor(() => expect(arrow("start")).toBeNull());

    // the keyboard reveals a hidden item on focus
    const pedidos = canvas.getByRole("link", { name: "Pedidos" });
    pedidos.focus();
    await waitFor(() =>
      expect(pedidos.getBoundingClientRect().right).toBeLessThanOrEqual(
        scroller.getBoundingClientRect().right + 1,
      ),
    );
  },
};

/** When everything fits, no arrow and no fade. */
export const ShouldNotShowArrowsWhenItFits: Story = {
  tags: ["!autodocs"],
  args: { "aria-label": "Contratos", className: "w-96" },
  render: (args) => (
    <TabNav {...args}>
      <TabNavItem href="/contratos/comprar">Comprar</TabNavItem>
      <TabNavItem href="/contratos">Adquiridos</TabNavItem>
    </TabNav>
  ),
  play: async ({ canvasElement }) => {
    const scroller = canvasElement.querySelector("ul")?.parentElement as HTMLElement;
    await expect(scroller).not.toHaveAttribute("data-overflow-start");
    await expect(scroller).not.toHaveAttribute("data-overflow-end");
    await expect(canvasElement.querySelector("[data-slot=tab-nav-scroll-arrow]")).toBeNull();
  },
};

/**
 * Tabs in a card header: a `ghost` strip on the header's bottom border, its items sharing
 * the width (`listClassName="min-w-full"`) while they fit, scrolling when they don't. A
 * `sticky` header keeps the tabs in view while the card scrolls; without its side, top
 * and bottom padding, the strip sits flush with the card's top, the label centered and
 * the underline on the border.
 */
export const InCardHeader: Story = {
  parameters: { layout: "padded" },
  args: { "aria-label": "Cliente", variant: "ghost" },
  decorators: [withRouter("/clientes/42/info")],
  render: (args) => (
    <Card className="w-full max-w-3xl">
      <CardHeader sticky className="px-0 pt-0 [.border-b]:pb-0">
        <TabNav {...args} listClassName="min-w-full">
          <TabNavItem href="/clientes/42/info">Informações</TabNavItem>
          <TabNavItem href="/clientes/42/modulos">Módulos</TabNavItem>
          <TabNavItem href="/clientes/42/notas">Notas fiscais</TabNavItem>
          <TabNavItem href="/clientes/42/certificado">Certificado digital</TabNavItem>
        </TabNav>
      </CardHeader>
      <CardContent>Dados cadastrais do cliente.</CardContent>
    </Card>
  ),
  play: async ({ canvas }) => {
    // the items share the strip's width
    const nav = canvas.getByRole("navigation", { name: "Cliente" });
    const items = within(nav).getAllByRole("link");
    const width = (element: Element) => element.getBoundingClientRect().width;
    const total = items.reduce((sum, item) => sum + width(item), 0);
    await expect(total).toBeGreaterThan(width(nav) - items.length * 8);
  },
};

/** `matchPrefix` keeps an item current on its sub-pages. */
export const MatchPrefix: Story = {
  args: { "aria-label": "Minha conta" },
  decorators: [withRouter("/minha-conta/plano-e-faturas/2026-09")],
  render: (args) => (
    <TabNav {...args}>
      <TabNavItem href="/minha-conta/dados-conta">Dados da conta</TabNavItem>
      <TabNavItem href="/minha-conta/plano-e-faturas" matchPrefix>
        Plano e faturas
      </TabNavItem>
    </TabNav>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Plano e faturas" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  },
};

/** The indicator slides straight to the new page: sideways only, then under it. */
export const ShouldMoveIndicator: Story = {
  tags: ["!autodocs"],
  render: (args) => (
    <TabNav {...args}>
      <TabNavItem href="/contratos/comprar">Comprar contrato</TabNavItem>
      <TabNavItem href="/contratos">Contratos adquiridos</TabNavItem>
    </TabNav>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const buy = canvas.getByRole("link", { name: "Comprar contrato" });
    const bought = canvas.getByRole("link", { name: "Contratos adquiridos" });
    const indicator = await waitFor(() => {
      const element = canvasElement.querySelector<HTMLElement>("[data-slot=tab-nav-indicator]");
      if (!element) throw new Error("no indicator");
      return element;
    });
    const rect = (element: Element) => element.getBoundingClientRect();
    // settled on the current page (it may arrive sliding from a nav with the same items
    // just unmounted)
    await waitFor(() => {
      expect(indicator.getAnimations()).toHaveLength(0);
      expect(rect(indicator).left).toBeCloseTo(rect(buy).left, 0);
      expect(rect(indicator).top).toBeCloseTo(rect(buy).top, 0);
    });
    const offset = rect(indicator).top - rect(buy).top;

    await userEvent.click(bought);
    // while it moves, it stays on the items' row
    for (let frame = 0; frame < 6; frame++) {
      await new Promise(requestAnimationFrame);
      await expect(rect(indicator).top - rect(bought).top).toBeCloseTo(offset, 0);
    }
    await waitFor(() => expect(rect(indicator).left).toBeCloseTo(rect(bought).left, 0));
    await expect(rect(indicator).width).toBeCloseTo(rect(bought).width, 0);
    await expect(canvasElement.querySelectorAll("[data-slot=tab-nav-indicator]")).toHaveLength(1);
  },
};

/**
 * Each route renders its own nav (here keyed by the path, as a page would): the new
 * instance's indicator starts where the old one was and slides to the current page.
 */
export const ShouldSlideAcrossRouteRemounts: Story = {
  tags: ["!autodocs"],
  render: (args) => (
    <TabNav key={args.currentHref} {...args}>
      <TabNavItem href="/contratos/comprar">Comprar contrato</TabNavItem>
      <TabNavItem href="/contratos">Contratos adquiridos</TabNavItem>
    </TabNav>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const indicator = () => canvasElement.querySelector("[data-slot=tab-nav-indicator]");
    const buy = canvas.getByRole("link", { name: "Comprar contrato" });
    await waitFor(() => {
      expect(indicator()?.getAnimations()).toHaveLength(0);
      expect(indicator()?.getBoundingClientRect().left).toBeCloseTo(
        buy.getBoundingClientRect().left,
        0,
      );
    });
    const before = indicator()?.getBoundingClientRect().left ?? 0;

    await userEvent.click(canvas.getByRole("link", { name: "Contratos adquiridos" }));
    const bought = canvas.getByRole("link", { name: "Contratos adquiridos" });
    await expect(bought).toHaveAttribute("aria-current", "page");
    // a new nav, its indicator still on its way from the old position
    await new Promise(requestAnimationFrame);
    const left = indicator()?.getBoundingClientRect().left ?? 0;
    await expect(left).toBeLessThan(bought.getBoundingClientRect().left - 2);
    await expect(left).toBeGreaterThanOrEqual(before - 1);
    await waitFor(() =>
      expect(indicator()?.getBoundingClientRect().left).toBeCloseTo(
        bought.getBoundingClientRect().left,
        0,
      ),
    );
  },
};

/** One instance of the regression stories below, found by its test id. */
function Sample({
  withDisabled,
  ...props
}: React.ComponentProps<typeof TabNav> & { withDisabled?: boolean }) {
  return (
    <TabNav aria-label="Contratos" currentHref="/contratos/comprar" {...props}>
      <TabNavItem href="/contratos/comprar">Comprar contrato</TabNavItem>
      <TabNavItem href="/contratos">Contratos adquiridos</TabNavItem>
      {withDisabled && (
        <TabNavItem href="/contratos/adquiridos" isDisabled>
          Contratos adquiridos
        </TabNavItem>
      )}
    </TabNav>
  );
}

/**
 * What `css` resolves to inside `scope`, to compare with computed colors. It touches the DOM,
 * so call it outside `waitFor`, which runs again on every mutation.
 */
function paint(scope: Element, css: string) {
  const probe = scope.appendChild(document.createElement("span"));
  probe.style.color = css;
  const color = resolveColor(getComputedStyle(probe).color);
  probe.remove();
  return color;
}
const bg = (element: Element) => resolveColor(getComputedStyle(element).backgroundColor);
const fg = (element: Element) => resolveColor(getComputedStyle(element).color);
const radius = (element: Element) => getComputedStyle(element).borderTopLeftRadius;

function parts(canvasElement: HTMLElement, testId: string) {
  const root = within(canvasElement).getByTestId(testId);
  const [current, idle, disabled] = within(root).getAllByRole("link") as [
    HTMLElement,
    HTMLElement,
    HTMLElement,
  ];
  const indicator = () => root.querySelector("[data-slot=tab-nav-indicator]") as Element;
  return { list: within(root).getByRole("list"), current, idle, disabled, indicator };
}

export const ShouldPaintTheTones: Story = {
  tags: ["!autodocs"],
  render: () => (
    <div className="flex flex-col gap-4">
      <Sample data-testid="soft" />
      <Sample data-testid="info" tone="info" />
      <Sample data-testid="solid" variant="solid" withDisabled />
      <Sample data-testid="ghost" variant="ghost" />
      <div className="dark bg-background">
        <Sample data-testid="dark" />
        <Sample data-testid="dark-ghost" variant="ghost" />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const dimmed = "color-mix(in oklab, var(--foreground) 80%, transparent)";
    const soft = parts(canvasElement, "soft");
    await expect(bg(soft.list)).toBe(paint(soft.list, "var(--tone-soft)"));
    await expect(fg(soft.idle)).toBe(paint(soft.list, dimmed));
    await expect(fg(soft.current)).toBe(paint(soft.list, "var(--neutral-text)"));

    // a tone on the soft strip only colors the current label
    const info = parts(canvasElement, "info");
    await expect(fg(info.idle)).toBe(paint(info.list, dimmed));
    await expect(fg(info.current)).toBe(paint(info.list, "var(--info-text)"));

    const dark = parts(canvasElement, "dark");
    await expect(fg(dark.idle)).toBe(
      paint(dark.list, "color-mix(in oklab, var(--foreground) 90%, transparent)"),
    );
    await expect(fg(dark.current)).toBe(paint(dark.list, "var(--neutral-text)"));

    const solid = parts(canvasElement, "solid");
    await expect(bg(solid.list)).toBe(paint(solid.list, "var(--primary)"));
    await expect(fg(solid.idle)).toBe(paint(solid.list, "var(--primary-foreground)"));
    await expect(fg(solid.current)).toBe(paint(solid.list, "var(--primary-text)"));
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const hovered = paint(
      solid.list,
      "color-mix(in oklab, var(--tone), var(--tone-shade, var(--tone-foreground)) 12%)",
    );
    await user.hover(solid.idle);
    await waitFor(() => expect(bg(solid.idle)).toBe(hovered));
    for (const item of [solid.current, solid.disabled]) {
      await user.hover(item);
      await expect(getComputedStyle(item).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    }

    // an idle ghost item brightens under the pointer
    for (const [testId, resting] of [
      ["ghost", "color-mix(in oklab, var(--foreground) 60%, transparent)"],
      ["dark-ghost", "var(--muted-foreground)"],
    ] as const) {
      const ghost = parts(canvasElement, testId);
      await expect(fg(ghost.idle)).toBe(paint(ghost.list, resting));
      const bright = paint(ghost.list, "var(--foreground)");
      await user.hover(ghost.idle);
      await waitFor(() => expect(fg(ghost.idle)).toBe(bright));
    }
  },
};

export const ShouldHighlightTheCurrentTabInPrimary: Story = {
  tags: ["!autodocs"],
  render: () => (
    <div className="flex flex-col gap-4">
      <Sample data-testid="primary" variant="ghost" tone="primary" />
      <Sample data-testid="neutral" variant="ghost" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const primary = parts(canvasElement, "primary");
    const themeColor = paint(primary.list, "var(--primary)");
    await waitFor(() => expect(bg(primary.indicator())).toBe(themeColor));
    await expect(fg(primary.current)).toBe(paint(primary.list, "var(--primary-text)"));
    const neutral = parts(canvasElement, "neutral");
    await expect(bg(neutral.indicator())).toBe(paint(neutral.list, "var(--foreground)"));
    await expect(fg(neutral.current)).toBe(paint(neutral.list, "var(--neutral-text)"));
  },
};

export const ShouldShapeTabsFromVariables: Story = {
  tags: ["!autodocs"],
  render: () => (
    <div className="flex flex-col gap-4">
      <Sample data-testid="plain" />
      <Sample data-testid="pill" className="[--tabs-radius:9999px] [--tabs-item-px:--spacing(3)]" />
      <Sample data-testid="square" className="[--tabs-radius:0]" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const cases = [
      ["plain", "10px", "8px", "10px"],
      ["pill", "9999px", "9996px", "12px"],
      ["square", "0px", "0px", "10px"],
    ] as const;
    for (const [testId, strip, segment, padding] of cases) {
      const { list, current, indicator } = parts(canvasElement, testId);
      await waitFor(() => expect(indicator()).not.toBeNull());
      await expect(radius(list)).toBe(strip);
      await expect(radius(indicator())).toBe(segment);
      await expect(radius(current)).toBe(segment);
      await expect(getComputedStyle(current).paddingLeft).toBe(padding);
    }
  },
};
