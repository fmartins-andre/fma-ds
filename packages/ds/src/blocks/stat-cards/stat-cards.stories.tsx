import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  BanIcon,
  CircleCheckIcon,
  CircleXIcon,
  FileBadgeIcon,
  FileTextIcon,
  FileXIcon,
  GaugeIcon,
  MinusIcon,
  UsersRoundIcon,
  WalletIcon,
} from "lucide-react";
import * as React from "react";
import { RouterProvider } from "react-aria-components";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { Badge } from "@/core/badge/badge";
import { Button } from "@/core/button/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/card/card";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/core/dialog/dialog";
import { TONES } from "@/lib/tone";
import { isTransparentImage, resolveColor } from "../../../.storybook/color-helpers";
import { withSpotlightTheme } from "../../../.storybook/spotlight-theme";
import meta from "./meta.json";
import {
  Stat,
  StatCard,
  StatCardButton,
  StatCardGroup,
  StatCardLink,
  StatCardToggle,
  StatDescription,
  StatGrid,
  type StatI18n,
  StatIcon,
  StatLabel,
  StatValue,
} from "./stat-cards";

const componentMeta = {
  title: "blocks/StatCards",
  component: StatCard,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    docs: { description: { component: meta.description } },
  },
} satisfies Meta<typeof StatCard>;

export default componentMeta;
type Story = StoryObj<typeof componentMeta>;

const body = within(document.body);

const ptBR: StatI18n = { labels: { loading: "Carregando", unavailable: "Indisponível" } };

/**
 * The totals above the orders list: one card per status, the tone
 * matching the status.
 */
export const Default: Story = {
  render: () => (
    <StatGrid i18n={ptBR} className="max-w-4xl">
      <StatCard>
        <StatLabel>Total de pedidos</StatLabel>
        <StatValue>1.284</StatValue>
        <StatIcon>
          <FileTextIcon />
        </StatIcon>
      </StatCard>
      <StatCard tone="success">
        <StatLabel>Pedidos validados</StatLabel>
        <StatValue>1.197</StatValue>
        <StatIcon>
          <CircleCheckIcon />
        </StatIcon>
      </StatCard>
      <StatCard tone="destructive">
        <StatLabel>Pedidos cancelados</StatLabel>
        <StatValue>87</StatValue>
        <StatIcon>
          <CircleXIcon />
        </StatIcon>
      </StatCard>
    </StatGrid>
  ),
};

/**
 * `iconPlacement="start"` puts the icon before the label; the description lines up with the
 * label, not under the icon. Use it with a `StatIcon`.
 */
export const IconStart: Story = {
  render: () => (
    <StatGrid i18n={ptBR} className="max-w-4xl">
      <StatCard iconPlacement="start">
        <StatLabel>Total de pedidos</StatLabel>
        <StatValue>1.284</StatValue>
        <StatIcon>
          <FileTextIcon />
        </StatIcon>
        <StatDescription>Vendas de contratos</StatDescription>
      </StatCard>
      <StatCard tone="success" iconPlacement="start">
        <StatLabel>Pedidos validados</StatLabel>
        <StatValue>1.197</StatValue>
        <StatIcon>
          <CircleCheckIcon />
        </StatIcon>
        <StatDescription>Em produtos e serviços</StatDescription>
      </StatCard>
    </StatGrid>
  ),
  play: async ({ canvas }) => {
    for (const name of ["Total de pedidos", "Pedidos validados"]) {
      const card = canvas.getByText(name).closest("[data-slot=stat-card]") as HTMLElement;
      const left = (slot: string) =>
        (card.querySelector(`[data-slot=${slot}]`) as HTMLElement).getBoundingClientRect().left;
      await expect(card).toHaveAttribute("data-icon-placement", "start");
      await expect(left("stat-icon")).toBeLessThan(left("stat-label"));
      await expect(left("stat-description")).toBe(left("stat-label"));
    }
  },
};

/**
 * A trend is a `StatDescription` with an arrow, no part of its own: the text says the direction
 * and the arrow only reinforces it (`aria-hidden`). The tone follows what the change means in
 * context, not the direction: fewer cancellations are good (`text-success-text`), a rise that is
 * bad would be `text-destructive-text`, and no tone at all when neither applies.
 */
export const Trend: Story = {
  render: () => (
    <StatGrid i18n={ptBR} className="max-w-4xl">
      <StatCard>
        <StatLabel>Total de pedidos</StatLabel>
        <StatValue>1.284</StatValue>
        <StatDescription className="flex items-center gap-1">
          <span className="inline-flex items-center gap-1 font-medium text-success-text">
            <ArrowUpIcon aria-hidden="true" className="size-3.5" />
            12%
          </span>
          a mais que no mês anterior
        </StatDescription>
      </StatCard>
      <StatCard>
        <StatLabel>Pedidos cancelados</StatLabel>
        <StatValue>87</StatValue>
        <StatDescription className="flex items-center gap-1">
          <span className="inline-flex items-center gap-1 font-medium text-success-text">
            <ArrowDownIcon aria-hidden="true" className="size-3.5" />
            8%
          </span>
          a menos que no mês anterior
        </StatDescription>
      </StatCard>
      <StatCard>
        <StatLabel>Pedidos validados</StatLabel>
        <StatValue>1.197</StatValue>
        <StatDescription className="flex items-center gap-1">
          <span className="inline-flex items-center gap-1 font-medium">
            <MinusIcon aria-hidden="true" className="size-3.5" />
            0%
          </span>
          igual ao mês anterior
        </StatDescription>
      </StatCard>
    </StatGrid>
  ),
};

/** Reads a CSS color expression as rendered pixels, to compare with a computed color. */
function colorOf(value: string) {
  const probe = document.createElement("div");
  probe.style.color = value;
  document.body.append(probe);
  const color = resolveColor(getComputedStyle(probe).color);
  probe.remove();
  return color;
}

/** Every standard tone tints the icon (`--stat-icon`) and the value (the tone's `-text`). */
export const ShouldTakeEveryTone: Story = {
  tags: ["!autodocs"],
  render: () => (
    <StatGrid i18n={ptBR}>
      {TONES.map((tone) => (
        <StatCard key={tone} tone={tone}>
          <StatLabel>{tone}</StatLabel>
          <StatValue>42</StatValue>
        </StatCard>
      ))}
    </StatGrid>
  ),
  play: async ({ canvas }) => {
    for (const tone of TONES) {
      const stat = canvas.getByText(tone).closest<HTMLElement>("[data-slot=stat-card]");
      const value = stat?.querySelector("[data-slot=stat-value]");
      if (!stat || !value) throw new Error(tone);
      await expect(resolveColor(getComputedStyle(stat).getPropertyValue("--stat-icon"))).toBe(
        colorOf(`var(--${tone})`),
      );
      // The neutral value stays as gray as its icon: its -text is the page's foreground.
      await expect(resolveColor(getComputedStyle(value).color)).toBe(
        colorOf(tone === "neutral" ? "var(--neutral)" : `var(--${tone}-text)`),
      );
    }
  },
};

/**
 * `spotlight` fills the card in its tone when the theme asks for it (`spotlight.fill`); the label,
 * value and icon follow the tone's foreground.
 */
export const Spotlight: Story = {
  decorators: [withSpotlightTheme],
  render: () => (
    <StatGrid i18n={ptBR} className="max-w-4xl">
      <StatCard>
        <StatLabel>Total de pedidos</StatLabel>
        <StatValue>1.284</StatValue>
      </StatCard>
      <StatCard tone="success" spotlight>
        <StatLabel>Pedidos validados</StatLabel>
        <StatValue>1.197</StatValue>
        <StatIcon>
          <CircleCheckIcon />
        </StatIcon>
        <StatDescription>93% do total</StatDescription>
      </StatCard>
    </StatGrid>
  ),
  play: async ({ canvas }) => {
    const card = canvas.getByText("Pedidos validados").closest("[data-spotlight]");
    if (!card) throw new Error();
    const style = getComputedStyle(card);
    await expect(style.backgroundImage).not.toBe("none");
    await expect(resolveColor(style.color)).toBe(colorOf("var(--success-foreground)"));
    for (const text of ["Pedidos validados", "1.197"])
      await expect(resolveColor(getComputedStyle(canvas.getByText(text)).color)).toBe(
        resolveColor(style.color),
      );
    // The icon takes the ink too, on a shaded tile, so it never sits tone-on-tone.
    const tile = card.querySelector("[data-slot=stat-icon]");
    if (!tile) throw new Error();
    await expect(resolveColor(getComputedStyle(tile).color)).toBe(resolveColor(style.color));
    // A shade of the card's own tone (the tone lib's solid surface), not the tile's neutral.
    await expect(resolveColor(getComputedStyle(tile).backgroundColor)).toBe(
      colorOf("color-mix(in oklab, var(--success), var(--success-shade) 15%)"),
    );
    // The description reads on the fill instead of staying muted gray.
    await expect(resolveColor(getComputedStyle(canvas.getByText("93% do total")).color)).not.toBe(
      colorOf("var(--muted-foreground)"),
    );
  },
};

/** In dark mode each icon tile keeps its stat's tint, with or without a spotlight. */
export const ShouldTintIconTilesInDarkMode: Story = {
  tags: ["!autodocs"],
  render: () => (
    <div className="dark bg-background p-4 text-foreground">
      <StatGrid i18n={ptBR}>
        {(["success", "destructive"] as const).map((tone) => (
          <StatCard key={tone} tone={tone}>
            <StatLabel>{tone}</StatLabel>
            <StatValue>1</StatValue>
            <StatIcon data-testid={`tile-${tone}`}>
              <CircleCheckIcon />
            </StatIcon>
          </StatCard>
        ))}
      </StatGrid>
    </div>
  ),
  play: async ({ canvas }) => {
    const bg = (id: string) =>
      resolveColor(getComputedStyle(canvas.getByTestId(id)).backgroundColor);
    await expect(bg("tile-success")).not.toBe(bg("tile-destructive"));
  },
};

/**
 * `spotlight="soft"`: a normal-looking card with a light tint of its tone, the theme's gradient
 * and texture. Hover, press and selection stay visible over the fill.
 */
export const SoftSpotlight: Story = {
  decorators: [withSpotlightTheme],
  render: () => (
    <StatCardGroup
      aria-label="Filtrar por situação"
      selectionMode="single"
      defaultSelectedKeys={["ativo"]}
      i18n={ptBR}
      className="max-w-4xl"
    >
      <StatCardToggle id="todos" spotlight="soft">
        <StatLabel>Todos</StatLabel>
        <StatValue>{CLIENTS.length}</StatValue>
        <StatIcon>
          <UsersRoundIcon />
        </StatIcon>
      </StatCardToggle>
      <StatCardToggle id="ativo" tone="success" spotlight="soft">
        <StatLabel>Ativos</StatLabel>
        <StatValue>{count("ativo")}</StatValue>
        <StatIcon>
          <CircleCheckIcon />
        </StatIcon>
      </StatCardToggle>
      <StatCardToggle id="bloqueado" tone="destructive" spotlight="soft">
        <StatLabel>Bloqueados</StatLabel>
        <StatValue>{count("bloqueado")}</StatValue>
        <StatIcon>
          <BanIcon />
        </StatIcon>
      </StatCardToggle>
      <StatCardToggle id="cancelado" tone="neutral" spotlight="soft">
        <StatLabel>Cancelados</StatLabel>
        <StatValue>{count("cancelado")}</StatValue>
        <StatIcon>
          <CircleXIcon />
        </StatIcon>
      </StatCardToggle>
    </StatCardGroup>
  ),
  play: async ({ canvas }) => {
    const selected = canvas.getByRole("radio", { name: /Ativos/, checked: true });
    await expect(selected).toHaveAttribute("data-spotlight", "soft");
    await expect(getComputedStyle(selected).backgroundImage).not.toBe("none");
    // The selection paints over the fill's images, so it doesn't rely on the ring alone.
    await expect(getComputedStyle(selected).boxShadow).toContain("inset");
    // The label follows the soft ink (the tone's -text), not the muted color.
    await expect(resolveColor(getComputedStyle(canvas.getByText("Ativos")).color)).toBe(
      colorOf("var(--success-text)"),
    );
  },
};

/**
 * `spotlight="ghost"`: the card keeps its own background, and the theme's gradient ends on the
 * tone's light tint. Its icon sits on a tile in the page's color; a `soft` card keeps the soft tile.
 */
export const GhostSpotlight: Story = {
  decorators: [withSpotlightTheme],
  render: () => (
    <StatGrid className="max-w-4xl sm:grid-cols-3">
      <StatCard tone="success" spotlight="ghost" data-testid="ghost">
        <StatLabel>Ativos</StatLabel>
        <StatValue>{count("ativo")}</StatValue>
        <StatIcon data-testid="tile-ghost">
          <CircleCheckIcon />
        </StatIcon>
      </StatCard>
      <StatCard tone="success" spotlight="soft">
        <StatLabel>Ativos</StatLabel>
        <StatValue>{count("ativo")}</StatValue>
        <StatIcon data-testid="tile-soft">
          <CircleCheckIcon />
        </StatIcon>
      </StatCard>
      <StatCard tone="success" data-testid="plain">
        <StatLabel>Ativos</StatLabel>
        <StatValue>{count("ativo")}</StatValue>
        <StatIcon data-testid="tile-plain">
          <CircleCheckIcon />
        </StatIcon>
      </StatCard>
    </StatGrid>
  ),
  play: async ({ canvas }) => {
    const style = (id: string) => getComputedStyle(canvas.getByTestId(id));
    await expect(canvas.getByTestId("ghost")).toHaveAttribute("data-spotlight", "ghost");
    await expect(isTransparentImage(style("ghost").backgroundImage)).toBe(false);
    await expect(style("ghost").backgroundColor).toBe(style("plain").backgroundColor);
    await expect(style("tile-soft").backgroundColor).toBe(style("tile-plain").backgroundColor);
    const probe = document.createElement("span");
    probe.style.backgroundColor = "var(--tone-base, var(--background))";
    canvas.getByTestId("ghost").append(probe);
    const page = resolveColor(getComputedStyle(probe).backgroundColor);
    probe.remove();
    await expect(resolveColor(style("tile-ghost").backgroundColor)).toBe(page);
  },
};

/**
 * A stripe in the tone's color on the card's leading edge. The tone sets
 * `--stat-icon` on the card, so a border class can reuse it.
 */
export const ToneStripe: Story = {
  render: () => (
    <StatGrid i18n={ptBR} className="max-w-4xl">
      <StatCard className="border-s-4 border-s-(--stat-icon)">
        <StatLabel>Total de pedidos</StatLabel>
        <StatValue>1.284</StatValue>
        <StatIcon>
          <FileTextIcon />
        </StatIcon>
      </StatCard>
      <StatCard tone="success" className="border-s-4 border-s-(--stat-icon)">
        <StatLabel>Pedidos validados</StatLabel>
        <StatValue>1.197</StatValue>
        <StatIcon>
          <CircleCheckIcon />
        </StatIcon>
      </StatCard>
      <StatCard tone="destructive" className="border-s-4 border-s-(--stat-icon)">
        <StatLabel>Pedidos cancelados</StatLabel>
        <StatValue>87</StatValue>
        <StatIcon>
          <CircleXIcon />
        </StatIcon>
      </StatCard>
    </StatGrid>
  ),
};

/**
 * While the totals load, each value shows a skeleton; a metric not offered
 * yet shows "—", with the reason in the description.
 */
export const LoadingAndUnavailable: Story = {
  render: function LoadingExample() {
    const [isLoading, setIsLoading] = React.useState(true);
    return (
      <div className="flex max-w-4xl flex-col items-start gap-4">
        <Button variant="outline" size="sm" onPress={() => setIsLoading(!isLoading)}>
          {isLoading ? "Mostrar dados" : "Recarregar"}
        </Button>
        <StatGrid i18n={ptBR} className="w-full">
          <StatCard>
            <StatLabel>Clientes monitorados</StatLabel>
            <StatValue isLoading={isLoading}>342</StatValue>
            <StatIcon>
              <UsersRoundIcon />
            </StatIcon>
          </StatCard>
          <StatCard tone="destructive">
            <StatLabel>Mensalidades vencidas</StatLabel>
            <StatValue isLoading={isLoading}>12</StatValue>
            <StatIcon>
              <FileXIcon />
            </StatIcon>
          </StatCard>
          <StatCard tone="destructive">
            <StatLabel>Contratos vencidos</StatLabel>
            <StatValue isLoading={isLoading}>5</StatValue>
            <StatIcon>
              <FileBadgeIcon />
            </StatIcon>
          </StatCard>
          <StatCard tone="neutral">
            <StatLabel>Clientes no limite</StatLabel>
            <StatValue isLoading={isLoading} isUnavailable>
              0
            </StatValue>
            <StatIcon>
              <GaugeIcon />
            </StatIcon>
            <StatDescription>Em breve</StatDescription>
          </StatCard>
        </StatGrid>
      </div>
    );
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText("Carregando")).toHaveLength(4);
    await userEvent.click(canvas.getByRole("button", { name: "Mostrar dados" }));
    await expect(canvas.getByText("342")).toBeInTheDocument();
    await expect(canvas.getByText("Indisponível")).toBeInTheDocument();
    await expect(canvas.queryByText("Carregando")).not.toBeInTheDocument();
    // An unavailable value never shows the placeholder number.
    await expect(canvas.queryByText("0")).not.toBeInTheDocument();
  },
};

type Status = "ativo" | "bloqueado" | "cancelado";

const CLIENTS: { name: string; status: Status }[] = [
  { name: "Padaria Pão Quente Ltda", status: "ativo" },
  { name: "João Silva", status: "ativo" },
  { name: "Oficina Duas Rodas", status: "bloqueado" },
  { name: "Clínica Bem Estar S/A", status: "ativo" },
  { name: "Mercado Bom Preço", status: "cancelado" },
];

const STATUS: Record<
  Status,
  { label: string; variant: "ghost" | "soft"; tone: "success" | "destructive" | "neutral" }
> = {
  ativo: { label: "Ativo", variant: "ghost", tone: "success" },
  bloqueado: { label: "Bloqueado", variant: "ghost", tone: "destructive" },
  cancelado: { label: "Cancelado", variant: "soft", tone: "neutral" },
};

const count = (status: Status) => CLIENTS.filter((client) => client.status === status).length;

/**
 * The totals filter the list, like radios: pressing a card shows only that
 * status, "Todos" shows everything. The selection is controlled, so the app
 * keeps it in a search param.
 */
export const FilterSingle: Story = {
  render: function FilterSingleExample() {
    const [status, setStatus] = React.useState<Status | "todos">("todos");
    const clients = CLIENTS.filter((client) => status === "todos" || client.status === status);
    return (
      <div className="flex max-w-4xl flex-col gap-4">
        <StatCardGroup
          aria-label="Filtrar por situação"
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[status]}
          onSelectionChange={(keys) => setStatus([...keys][0] as Status | "todos")}
          i18n={ptBR}
        >
          <StatCardToggle id="todos">
            <StatLabel>Todos</StatLabel>
            <StatValue>{CLIENTS.length}</StatValue>
            <StatIcon>
              <UsersRoundIcon />
            </StatIcon>
          </StatCardToggle>
          <StatCardToggle id="ativo" tone="success">
            <StatLabel>Ativos</StatLabel>
            <StatValue>{count("ativo")}</StatValue>
            <StatIcon>
              <CircleCheckIcon />
            </StatIcon>
          </StatCardToggle>
          <StatCardToggle id="bloqueado" tone="destructive">
            <StatLabel>Bloqueados</StatLabel>
            <StatValue>{count("bloqueado")}</StatValue>
            <StatIcon>
              <BanIcon />
            </StatIcon>
          </StatCardToggle>
          <StatCardToggle id="cancelado" tone="neutral">
            <StatLabel>Cancelados</StatLabel>
            <StatValue>{count("cancelado")}</StatValue>
            <StatIcon>
              <CircleXIcon />
            </StatIcon>
          </StatCardToggle>
        </StatCardGroup>
        <ul className="divide-y rounded-lg border">
          {clients.map((client) => (
            <li key={client.name} className="flex items-center justify-between gap-3 p-3">
              <span className="truncate font-medium">{client.name}</span>
              <Badge variant={STATUS[client.status].variant} tone={STATUS[client.status].tone}>
                {STATUS[client.status].label}
              </Badge>
            </li>
          ))}
        </ul>
      </div>
    );
  },
  play: async ({ canvas }) => {
    const group = canvas.getByRole("radiogroup", { name: "Filtrar por situação" });
    const all = within(group).getByRole("radio", { name: /Todos/ });
    const blocked = within(group).getByRole("radio", { name: /Bloqueados/ });
    await expect(all).toBeChecked();
    await expect(canvas.getAllByRole("listitem")).toHaveLength(5);

    await userEvent.click(blocked);
    await expect(blocked).toBeChecked();
    await expect(all).not.toBeChecked();
    await expect(canvas.getAllByRole("listitem")).toHaveLength(1);
    await expect(canvas.getByText("Oficina Duas Rodas")).toBeInTheDocument();

    // `disallowEmptySelection`: pressing the picked card again keeps it.
    await userEvent.click(blocked);
    await expect(blocked).toBeChecked();
  },
};

/**
 * Like checkboxes: each card adds its status to the filter; none picked
 * means no filter.
 */
export const FilterMultiple: Story = {
  render: function FilterMultipleExample() {
    const [statuses, setStatuses] = React.useState<Status[]>([]);
    const clients = CLIENTS.filter(
      (client) => statuses.length === 0 || statuses.includes(client.status),
    );
    return (
      <div className="flex max-w-4xl flex-col gap-4">
        <StatCardGroup
          aria-label="Filtrar por situação"
          selectionMode="multiple"
          selectedKeys={statuses}
          onSelectionChange={(keys) => setStatuses([...keys] as Status[])}
          i18n={ptBR}
        >
          <StatCardToggle id="ativo" tone="success">
            <StatLabel>Ativos</StatLabel>
            <StatValue>{count("ativo")}</StatValue>
            <StatIcon>
              <CircleCheckIcon />
            </StatIcon>
          </StatCardToggle>
          <StatCardToggle id="bloqueado" tone="destructive">
            <StatLabel>Bloqueados</StatLabel>
            <StatValue>{count("bloqueado")}</StatValue>
            <StatIcon>
              <BanIcon />
            </StatIcon>
          </StatCardToggle>
          <StatCardToggle id="cancelado" tone="neutral">
            <StatLabel>Cancelados</StatLabel>
            <StatValue>{count("cancelado")}</StatValue>
            <StatIcon>
              <CircleXIcon />
            </StatIcon>
          </StatCardToggle>
        </StatCardGroup>
        <p className="text-sm text-muted-foreground">{clients.length} clientes</p>
      </div>
    );
  },
  play: async ({ canvas }) => {
    const blocked = canvas.getByRole("button", { name: /Bloqueados/ });
    const cancelled = canvas.getByRole("button", { name: /Cancelados/ });
    await expect(canvas.getByText("5 clientes")).toBeInTheDocument();

    await userEvent.click(blocked);
    await userEvent.click(cancelled);
    await expect(blocked).toHaveAttribute("aria-pressed", "true");
    await expect(cancelled).toHaveAttribute("aria-pressed", "true");
    await expect(canvas.getByText("2 clientes")).toBeInTheDocument();

    await userEvent.click(blocked);
    await expect(blocked).toHaveAttribute("aria-pressed", "false");
    await expect(canvas.getByText("1 clientes")).toBeInTheDocument();
  },
};

/** A card that opens a dialog with the details behind the total. */
export const OpensDialog: Story = {
  render: () => (
    <StatGrid i18n={ptBR} className="max-w-sm">
      <DialogTrigger>
        <StatCardButton tone="destructive">
          <StatLabel>Contratos vencidos</StatLabel>
          <StatValue>5</StatValue>
          <StatIcon>
            <FileBadgeIcon />
          </StatIcon>
          <StatDescription>Ver clientes afetados</StatDescription>
        </StatCardButton>
        <Dialog>
          <DialogHeader>
            <DialogTitle>Contratos vencidos</DialogTitle>
            <DialogDescription>5 clientes estão com o contrato vencido.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button slot="close">Entendi</Button>
          </DialogFooter>
        </Dialog>
      </DialogTrigger>
    </StatGrid>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /Contratos vencidos/ }));
    const dialog = await body.findByRole("dialog", { name: "Contratos vencidos" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Entendi" }));
    await waitFor(() => expect(body.queryByRole("dialog")).not.toBeInTheDocument());
  },
};

// Links go through react-aria's router instead of navigating the preview.
const navigate = fn();

/** Cards that lead to the list, already filtered by their status. */
export const Links: Story = {
  decorators: [
    (Story) => (
      <RouterProvider navigate={navigate}>
        <Story />
      </RouterProvider>
    ),
  ],
  render: () => (
    <StatGrid i18n={ptBR} className="max-w-4xl">
      <StatCardLink href="/clientes?situacao=ativo" tone="success">
        <StatLabel>Clientes ativos</StatLabel>
        <StatValue>298</StatValue>
        <StatIcon>
          <CircleCheckIcon />
        </StatIcon>
      </StatCardLink>
      <StatCardLink href="/clientes?situacao=bloqueado" tone="destructive">
        <StatLabel>Clientes bloqueados</StatLabel>
        <StatValue>31</StatValue>
        <StatIcon>
          <BanIcon />
        </StatIcon>
      </StatCardLink>
    </StatGrid>
  ),
  play: async ({ canvas }) => {
    navigate.mockClear();
    await userEvent.click(canvas.getByRole("link", { name: /Clientes bloqueados/ }));
    await expect(navigate).toHaveBeenCalledWith("/clientes?situacao=bloqueado", undefined);
  },
};

/**
 * Several figures in one card, without a surface each; `size="lg"` for the
 * one card that highlights a single balance.
 */
export const InsideACard: Story = {
  render: () => (
    <div className="flex max-w-5xl flex-col gap-4 lg:flex-row">
      <Card className="grow">
        <CardHeader>
          <CardTitle>Resumo do período</CardTitle>
          <CardDescription>Movimentações de cashback</CardDescription>
        </CardHeader>
        <CardContent>
          <StatGrid i18n={ptBR}>
            <Stat>
              <StatLabel>Saldo inicial</StatLabel>
              <StatValue>R$ 1.250,00</StatValue>
              <StatDescription>Saldo anterior ao período</StatDescription>
            </Stat>
            <Stat tone="success">
              <StatLabel>Total ganho</StatLabel>
              <StatValue>R$ 480,00</StatValue>
              <StatDescription>Vendas de contratos</StatDescription>
            </Stat>
            <Stat tone="destructive">
              <StatLabel>Total utilizado</StatLabel>
              <StatValue>R$ 320,00</StatValue>
              <StatDescription>Em produtos e serviços</StatDescription>
            </Stat>
            <Stat tone="warning">
              <StatLabel>Total expirado</StatLabel>
              <StatValue>R$ 45,00</StatValue>
              <StatDescription>Valor não utilizado</StatDescription>
            </Stat>
          </StatGrid>
        </CardContent>
      </Card>
      <StatCard size="lg" className="lg:w-80">
        <StatLabel>Saldo disponível</StatLabel>
        <StatValue>R$ 1.365,00</StatValue>
        <StatIcon>
          <WalletIcon />
        </StatIcon>
        <StatDescription>Pronto para uso imediato</StatDescription>
      </StatCard>
    </div>
  ),
};
