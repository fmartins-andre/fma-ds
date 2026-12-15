import { CalendarDate } from "@internationalized/date";
import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { type RangeValue, TextField } from "react-aria-components";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { Badge } from "@/core/badge/badge";
import { DateInput } from "@/core/date-field/date-field";
import {
  DatePicker,
  DatePickerContent,
  DatePickerTrigger,
  DateRangePicker,
} from "@/core/date-picker/date-picker";
import { FieldLabel } from "@/core/field/field";
import { InputGroup, InputGroupAddon } from "@/core/input-group/input-group";
import { MaskedInput } from "@/core/masked-input/masked-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/select/select";
import { ToggleGroupItem } from "@/core/toggle-group/toggle-group";
import { pinLocale } from "../../../.storybook/pin-locale";
import {
  type FilterChip,
  FilterChips,
  FilterQuickToggles,
  FilterRefresh,
  FilterSearch,
  FilterSheet,
  FilterToolbar,
  FilterToolbarActions,
  type FilterToolbarI18n,
} from "./filter-toolbar";
import meta from "./meta.json";

const withPtBR = pinLocale("pt-BR");

const componentMeta = {
  title: "blocks/FilterToolbar",
  component: FilterToolbar,
  tags: ["autodocs"],
  decorators: [withPtBR],
  parameters: {
    layout: "padded",
    docs: { description: { component: meta.description } },
  },
} satisfies Meta<typeof FilterToolbar>;

export default componentMeta;
type Story = StoryObj<typeof componentMeta>;

const body = within(document.body);

const ptBR: FilterToolbarI18n = {
  labels: {
    search: "Buscar",
    searchPlaceholder: "Buscar…",
    clearSearch: "Limpar busca",
    quickFilters: "Filtros rápidos",
    filters: "Filtros",
    filtersTrigger: (active) => (active > 0 ? `Filtros, ${active} ativos` : "Filtros"),
    filtersTitle: "Filtrar resultados",
    apply: "Aplicar",
    clear: "Limpar",
    activeFilters: "Filtros ativos",
    clearAll: "Limpar filtros",
    refresh: "Atualizar lista",
  },
};

type Client = {
  name: string;
  document: string;
  status: "ativo" | "bloqueado";
  size: "pequena" | "media" | "grande";
  modules: ("pedidos" | "vendas")[];
  createdAt: CalendarDate;
};

const CLIENTS: Client[] = [
  {
    name: "Padaria Pão Quente Ltda",
    document: "12.345.678/0001-90",
    status: "ativo",
    size: "media",
    modules: ["pedidos", "vendas"],
    createdAt: new CalendarDate(2026, 2, 10),
  },
  {
    name: "João Silva",
    document: "45.987.321/0001-12",
    status: "ativo",
    size: "pequena",
    modules: ["pedidos"],
    createdAt: new CalendarDate(2026, 5, 3),
  },
  {
    name: "Oficina Duas Rodas",
    document: "08.112.443/0001-55",
    status: "bloqueado",
    size: "media",
    modules: [],
    createdAt: new CalendarDate(2025, 11, 21),
  },
  {
    name: "Clínica Bem Estar S/A",
    document: "33.004.876/0001-07",
    status: "ativo",
    size: "grande",
    modules: ["vendas"],
    createdAt: new CalendarDate(2026, 8, 18),
  },
  {
    name: "Maria Souza",
    document: "123.456.789-09",
    status: "ativo",
    size: "pequena",
    modules: [],
    createdAt: new CalendarDate(2026, 9, 1),
  },
];

const STATUS_LABELS = { ativo: "Ativo", bloqueado: "Bloqueado" };
const SIZE_LABELS = { pequena: "Pequena", media: "Média", grande: "Grande" };

/** What the app would keep in the route's search params. */
type ClientFilters = {
  search: string;
  modules: string[];
  status: keyof typeof STATUS_LABELS | null;
  size: keyof typeof SIZE_LABELS | null;
  createdAt: RangeValue<CalendarDate> | null;
};

const NO_FILTERS: ClientFilters = {
  search: "",
  modules: [],
  status: null,
  size: null,
  createdAt: null,
};

function applyFilters(clients: Client[], filters: ClientFilters) {
  const term = filters.search.toLowerCase();
  return clients.filter(
    (client) =>
      (!term || `${client.name} ${client.document}`.toLowerCase().includes(term)) &&
      filters.modules.every((module) =>
        module === "nenhum"
          ? client.modules.length === 0
          : client.modules.includes(module as "pedidos" | "vendas"),
      ) &&
      (!filters.status || client.status === filters.status) &&
      (!filters.size || client.size === filters.size) &&
      (!filters.createdAt ||
        (client.createdAt.compare(filters.createdAt.start) >= 0 &&
          client.createdAt.compare(filters.createdAt.end) <= 0)),
  );
}

const formatDate = (date: CalendarDate) =>
  date.toDate("UTC").toLocaleDateString("pt-BR", { timeZone: "UTC" });

/** The applied advanced filters, formatted for the chips. */
function activeChips(filters: ClientFilters): FilterChip[] {
  const chips: FilterChip[] = [];
  if (filters.status) {
    chips.push({ id: "status", label: "Situação", value: STATUS_LABELS[filters.status] });
  }
  if (filters.size) {
    chips.push({ id: "size", label: "Porte", value: SIZE_LABELS[filters.size] });
  }
  if (filters.createdAt) {
    const { start, end } = filters.createdAt;
    chips.push({
      id: "createdAt",
      label: "Cadastro",
      value: `${formatDate(start)} – ${formatDate(end)}`,
    });
  }
  return chips;
}

/** "Sem módulos" can't be combined with a module, and vice versa. */
function nextModules(previous: string[], selected: string[]) {
  const added = selected.filter((key) => !previous.includes(key));
  if (added.includes("nenhum")) return ["nenhum"];
  return added.length ? selected.filter((key) => key !== "nenhum") : selected;
}

/**
 * A customer list: search on Enter, module quick filters, the less frequent
 * filters in the sheet, removable chips and refresh. Every value maps to a
 * search param; the sheet edits a draft until "Aplicar".
 */
export const Default: Story = {
  render: function DefaultExample() {
    const [filters, setFilters] = React.useState(NO_FILTERS);
    const [draft, setDraft] = React.useState(NO_FILTERS);
    const [isRefreshing, setIsRefreshing] = React.useState(false);
    const chips = activeChips(filters);
    const clients = applyFilters(CLIENTS, filters);

    function refresh() {
      setIsRefreshing(true);
      setTimeout(() => setIsRefreshing(false), 800);
    }

    return (
      <div className="flex w-full max-w-4xl flex-col gap-4">
        <FilterToolbar i18n={ptBR}>
          <FilterSearch
            value={filters.search}
            onChange={(search) => setFilters({ ...filters, search })}
            placeholder="Nome, CNPJ ou CPF"
            maxLength={120}
          />
          <FilterQuickToggles
            selectionMode="multiple"
            size="sm"
            selectedKeys={filters.modules}
            onSelectionChange={(keys) =>
              setFilters({
                ...filters,
                modules: nextModules(filters.modules, [...keys].map(String)),
              })
            }
          >
            <ToggleGroupItem id="pedidos">Pedidos</ToggleGroupItem>
            <ToggleGroupItem id="vendas">Vendas</ToggleGroupItem>
            <ToggleGroupItem id="nenhum">Sem módulos</ToggleGroupItem>
          </FilterQuickToggles>
          <FilterToolbarActions>
            <FilterSheet
              activeCount={chips.length}
              onOpenChange={(isOpen) => isOpen && setDraft(filters)}
              onApply={() => {
                setFilters({ ...filters, ...draft, search: filters.search });
                return undefined;
              }}
              onClear={() => setDraft({ ...draft, status: null, size: null, createdAt: null })}
            >
              <Select
                placeholder="Todas"
                selectedKey={draft.status}
                onSelectionChange={(status) =>
                  setDraft({ ...draft, status: status as ClientFilters["status"] })
                }
                className="flex w-full flex-col gap-2"
              >
                <FieldLabel>Situação</FieldLabel>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem id="ativo">Ativo</SelectItem>
                  <SelectItem id="bloqueado">Bloqueado</SelectItem>
                </SelectContent>
              </Select>
              <Select
                placeholder="Todos"
                selectedKey={draft.size}
                onSelectionChange={(size) =>
                  setDraft({ ...draft, size: size as ClientFilters["size"] })
                }
                className="flex w-full flex-col gap-2"
              >
                <FieldLabel>Porte da empresa</FieldLabel>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem id="pequena">Pequena</SelectItem>
                  <SelectItem id="media">Média</SelectItem>
                  <SelectItem id="grande">Grande</SelectItem>
                </SelectContent>
              </Select>
              <DateRangePicker
                value={draft.createdAt}
                onChange={(createdAt) =>
                  setDraft({
                    ...draft,
                    createdAt: createdAt as RangeValue<CalendarDate> | null,
                  })
                }
              >
                <FieldLabel>Data de cadastro</FieldLabel>
                <InputGroup>
                  <DateInput slot="start" />
                  <span aria-hidden="true" className="text-muted-foreground">
                    –
                  </span>
                  <DateInput slot="end" />
                  <InputGroupAddon align="inline-end" className="ml-auto">
                    <DatePickerTrigger />
                  </InputGroupAddon>
                </InputGroup>
                <DatePickerContent />
              </DateRangePicker>
            </FilterSheet>
            <FilterRefresh onRefresh={refresh} isPending={isRefreshing} />
          </FilterToolbarActions>
          <FilterChips
            items={chips}
            onRemove={(id) => setFilters({ ...filters, [id]: null })}
            onClearAll={() => setFilters(NO_FILTERS)}
          />
        </FilterToolbar>
        <p className="text-sm text-muted-foreground">{clients.length} clientes</p>
        <ul className="divide-y rounded-lg border">
          {clients.map((client) => (
            <li key={client.document} className="flex items-center justify-between gap-3 p-3">
              <div className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{client.name}</span>
                <span className="text-sm text-muted-foreground">{client.document}</span>
              </div>
              <Badge variant="ghost" tone={client.status === "ativo" ? "success" : "destructive"}>
                {STATUS_LABELS[client.status]}
              </Badge>
            </li>
          ))}
        </ul>
      </div>
    );
  },
  play: async ({ canvas }) => {
    const count = () => canvas.getByText(/\d+ clientes/);
    await expect(count()).toHaveTextContent("5 clientes");

    // Typing alone doesn't search; Enter does.
    const search = canvas.getByRole("searchbox", { name: "Buscar" });
    await userEvent.type(search, "padaria");
    await expect(count()).toHaveTextContent("5 clientes");
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(count()).toHaveTextContent("1 clientes"));
    await userEvent.click(canvas.getByRole("button", { name: "Limpar busca" }));
    await waitFor(() => expect(count()).toHaveTextContent("5 clientes"));

    // "Sem módulos" excludes the modules.
    await userEvent.click(canvas.getByRole("button", { name: "Pedidos" }));
    await waitFor(() => expect(count()).toHaveTextContent("2 clientes"));
    await userEvent.click(canvas.getByRole("button", { name: "Sem módulos" }));
    await expect(canvas.getByRole("button", { name: "Pedidos" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await waitFor(() => expect(count()).toHaveTextContent("2 clientes"));
    await userEvent.click(canvas.getByRole("button", { name: "Sem módulos" }));

    // The sheet edits a draft; "Aplicar" commits it and shows a chip.
    await userEvent.click(canvas.getByRole("button", { name: "Filtros" }));
    const sheet = await body.findByRole("dialog", { name: "Filtrar resultados" });
    // `size="md"`: 448px wide, not the default 384px.
    await expect(sheet.closest("[data-slot=sheet-content]")).toHaveAttribute("data-size", "md");
    await waitFor(() =>
      expect(sheet.closest("[data-slot=sheet-content]")?.getBoundingClientRect().width).toBe(448),
    );
    await userEvent.click(within(sheet).getByRole("button", { name: /Situação/ }));
    await userEvent.click(await body.findByRole("option", { name: "Bloqueado" }));
    await userEvent.click(within(sheet).getByRole("button", { name: "Aplicar" }));
    await waitFor(() => expect(sheet).not.toBeInTheDocument());
    await expect(count()).toHaveTextContent("1 clientes");
    await expect(canvas.getByRole("button", { name: "Filtros, 1 ativos" })).toBeVisible();

    const chips = canvas.getByRole("grid", { name: "Filtros ativos" });
    await expect(within(chips).getByRole("row", { name: /Situação: Bloqueado/ })).toBeVisible();
    await userEvent.click(within(chips).getByRole("button", { name: /Remov/ }));
    await waitFor(() => expect(count()).toHaveTextContent("5 clientes"));
    await expect(canvas.queryByRole("grid", { name: "Filtros ativos" })).not.toBeInTheDocument();
  },
};

type Invoice = {
  number: number;
  customer: string;
  kind: "propria" | "terceiros";
  status: keyof typeof INVOICE_STATUS;
  issuedAt: CalendarDate;
  total: number;
};

const INVOICE_STATUS = {
  autorizada: "Autorizada",
  cancelada: "Cancelada",
  denegada: "Denegada",
} as const;

const INVOICES: Invoice[] = [
  {
    number: 1729,
    customer: "Embalagens Rápidas ME",
    kind: "terceiros",
    status: "autorizada",
    issuedAt: new CalendarDate(2026, 12, 10),
    total: 46785.59,
  },
  {
    number: 1747,
    customer: "Atacadão Central Ltda",
    kind: "terceiros",
    status: "cancelada",
    issuedAt: new CalendarDate(2026, 12, 8),
    total: 14339.6,
  },
  {
    number: 1801,
    customer: "Padaria Pão Quente Ltda",
    kind: "propria",
    status: "autorizada",
    issuedAt: new CalendarDate(2026, 12, 4),
    total: 820.5,
  },
  {
    number: 1812,
    customer: "Moinho Dourado S.A.",
    kind: "terceiros",
    status: "denegada",
    issuedAt: new CalendarDate(2026, 11, 28),
    total: 38535.45,
  },
  {
    number: 1820,
    customer: "Padaria Pão Quente Ltda",
    kind: "propria",
    status: "autorizada",
    issuedAt: new CalendarDate(2026, 11, 20),
    total: 2310,
  },
];

/** Typed values, as the app would parse them from the route's search params. */
type InvoiceFilters = {
  search: string;
  kinds: string[];
  statuses: (keyof typeof INVOICE_STATUS)[];
  issuedFrom: CalendarDate | null;
  /** In reais; the masked field keeps the formatted text apart. */
  minTotal: number | null;
};

const NO_INVOICE_FILTERS: InvoiceFilters = {
  search: "",
  kinds: [],
  statuses: [],
  issuedFrom: null,
  minTotal: null,
};

const brl = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Each typed value formatted for its chip: the field's label and the value, never a raw key. */
function invoiceChips(filters: InvoiceFilters): FilterChip[] {
  const chips: FilterChip[] = [];
  if (filters.statuses.length > 0) {
    chips.push({
      id: "statuses",
      label: "Status",
      value: filters.statuses.map((status) => INVOICE_STATUS[status]).join(", "),
    });
  }
  if (filters.issuedFrom) {
    chips.push({
      id: "issuedFrom",
      label: "Emitida a partir de",
      value: formatDate(filters.issuedFrom),
    });
  }
  if (filters.minTotal !== null) {
    chips.push({ id: "minTotal", label: "Valor mínimo", value: brl(filters.minTotal) });
  }
  return chips;
}

const CLEARED: Record<string, Partial<InvoiceFilters>> = {
  statuses: { statuses: [] },
  issuedFrom: { issuedFrom: null },
  minTotal: { minTotal: null },
};

/**
 * A filter panel with typed fields: a multiple select, a date and an amount.
 * The draft keeps the parsed values (the amount as a number, from the masked
 * field's raw value), and each chip shows the field's label with the value
 * formatted.
 */
export const TypedFields: Story = {
  render: function TypedFieldsExample() {
    const [filters, setFilters] = React.useState(NO_INVOICE_FILTERS);
    const [draft, setDraft] = React.useState(NO_INVOICE_FILTERS);
    const [isRefreshing, setIsRefreshing] = React.useState(false);
    const chips = invoiceChips(filters);
    const term = filters.search.toLowerCase();
    const invoices = INVOICES.filter(
      (invoice) =>
        (!term || `${invoice.number} ${invoice.customer}`.toLowerCase().includes(term)) &&
        (filters.kinds.length === 0 || filters.kinds.includes(invoice.kind)) &&
        (filters.statuses.length === 0 || filters.statuses.includes(invoice.status)) &&
        (!filters.issuedFrom || invoice.issuedAt.compare(filters.issuedFrom) >= 0) &&
        (filters.minTotal === null || invoice.total >= filters.minTotal),
    );

    return (
      <div className="flex w-full max-w-4xl flex-col gap-4">
        <FilterToolbar i18n={ptBR}>
          <FilterSearch
            value={filters.search}
            onChange={(search) => setFilters({ ...filters, search })}
            placeholder="Número ou cliente"
          />
          <FilterQuickToggles
            selectionMode="multiple"
            size="sm"
            selectedKeys={filters.kinds}
            onSelectionChange={(keys) => setFilters({ ...filters, kinds: [...keys].map(String) })}
          >
            <ToggleGroupItem id="propria">Própria</ToggleGroupItem>
            <ToggleGroupItem id="terceiros">Terceiros</ToggleGroupItem>
          </FilterQuickToggles>
          <FilterToolbarActions>
            <FilterSheet
              activeCount={chips.length}
              onOpenChange={(isOpen) => isOpen && setDraft(filters)}
              onApply={() => {
                setFilters({ ...draft, search: filters.search, kinds: filters.kinds });
                return undefined;
              }}
              onClear={() => setDraft({ ...draft, statuses: [], issuedFrom: null, minTotal: null })}
            >
              <Select
                placeholder="Todos"
                selectionMode="multiple"
                value={draft.statuses}
                onChange={(keys) =>
                  setDraft({ ...draft, statuses: keys as InvoiceFilters["statuses"] })
                }
                className="flex w-full flex-col gap-2"
              >
                <FieldLabel>Status</FieldLabel>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(INVOICE_STATUS).map(([id, label]) => (
                    <SelectItem key={id} id={id}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <DatePicker
                value={draft.issuedFrom}
                onChange={(issuedFrom) =>
                  setDraft({ ...draft, issuedFrom: issuedFrom as CalendarDate | null })
                }
              >
                <FieldLabel>Emitida a partir de</FieldLabel>
                <InputGroup>
                  <DateInput />
                  <InputGroupAddon align="inline-end">
                    <DatePickerTrigger />
                  </InputGroupAddon>
                </InputGroup>
                <DatePickerContent />
              </DatePicker>
              <TextField className="flex flex-col gap-2">
                <FieldLabel>Valor mínimo</FieldLabel>
                <MaskedInput
                  mask={{ type: "decimal", prefix: "R$ " }}
                  value={draft.minTotal === null ? "" : String(draft.minTotal)}
                  onValueChange={(raw) =>
                    setDraft({ ...draft, minTotal: raw ? Number(raw) : null })
                  }
                />
              </TextField>
            </FilterSheet>
            <FilterRefresh
              onRefresh={() => {
                setIsRefreshing(true);
                setTimeout(() => setIsRefreshing(false), 800);
              }}
              isPending={isRefreshing}
            />
          </FilterToolbarActions>
          <FilterChips
            items={chips}
            onRemove={(id) => setFilters({ ...filters, ...CLEARED[id] })}
            onClearAll={() => setFilters(NO_INVOICE_FILTERS)}
          />
        </FilterToolbar>
        <p className="text-sm text-muted-foreground">{invoices.length} notas</p>
        <ul className="divide-y rounded-lg border">
          {invoices.map((invoice) => (
            <li key={invoice.number} className="flex items-center justify-between gap-3 p-3">
              <div className="flex min-w-0 flex-col">
                <span className="truncate font-medium">
                  {invoice.number} · {invoice.customer}
                </span>
                <span className="text-sm text-muted-foreground">
                  {formatDate(invoice.issuedAt)} · {brl(invoice.total)}
                </span>
              </div>
              <Badge
                variant="soft"
                tone={
                  invoice.status === "autorizada"
                    ? "success"
                    : invoice.status === "cancelada"
                      ? "destructive"
                      : "warning"
                }
              >
                {INVOICE_STATUS[invoice.status]}
              </Badge>
            </li>
          ))}
        </ul>
      </div>
    );
  },
  play: async ({ canvas }) => {
    const count = () => canvas.getByText(/\d+ notas/);
    await expect(count()).toHaveTextContent("5 notas");

    await userEvent.click(canvas.getByRole("button", { name: "Filtros" }));
    const sheet = await body.findByRole("dialog", { name: "Filtrar resultados" });
    await userEvent.click(within(sheet).getByRole("button", { name: /Status/ }));
    await userEvent.click(await body.findByRole("option", { name: "Autorizada" }));
    await userEvent.click(await body.findByRole("option", { name: "Cancelada" }));
    await userEvent.keyboard("{Escape}");
    await userEvent.type(within(sheet).getByRole("textbox", { name: "Valor mínimo" }), "1000");
    await userEvent.click(within(sheet).getByRole("button", { name: "Aplicar" }));
    await waitFor(() =>
      expect(body.queryByRole("dialog", { name: "Filtrar resultados" })).not.toBeInTheDocument(),
    );

    await expect(count()).toHaveTextContent("3 notas");
    const chips = canvas.getByRole("grid", { name: "Filtros ativos" });
    await expect(
      within(chips).getByRole("row", { name: /Status: Autorizada, Cancelada/ }),
    ).toBeVisible();
    await expect(
      within(chips).getByRole("row", { name: /Valor mínimo: R\$\s1\.000,00/ }),
    ).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "Limpar filtros" }));
    await expect(count()).toHaveTextContent("5 notas");
  },
};

/** With `debounceMs`, the search also fires a moment after the user stops typing. */
export const DebouncedSearch: Story = {
  render: function DebouncedSearchExample() {
    const [search, setSearch] = React.useState("");
    const clients = applyFilters(CLIENTS, { ...NO_FILTERS, search });
    return (
      <div className="flex w-full max-w-md flex-col gap-3">
        <FilterToolbar i18n={ptBR}>
          <FilterSearch value={search} onChange={setSearch} debounceMs={300} />
        </FilterToolbar>
        <ul className="text-sm">
          {clients.map((client) => (
            <li key={client.document}>{client.name}</li>
          ))}
        </ul>
      </div>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole("searchbox", { name: "Buscar" }), "maria");
    await waitFor(() => expect(canvas.getAllByRole("listitem")).toHaveLength(1));
    await expect(canvas.getByText("Maria Souza")).toBeVisible();
  },
};

/** Applied filters without the sheet: chips can come from anywhere (e.g. a column filter). */
export const Chips: Story = {
  render: function ChipsExample() {
    const [chips, setChips] = React.useState<FilterChip[]>([
      { id: "status", label: "Situação", value: "Ativo" },
      { id: "size", label: "Porte", value: "Pequena" },
      { id: "uf", label: "UF", value: "SP" },
    ]);
    return (
      <FilterToolbar i18n={ptBR}>
        <FilterChips
          items={chips}
          onRemove={(id) => setChips(chips.filter((chip) => chip.id !== id))}
          onClearAll={() => setChips([])}
        />
      </FilterToolbar>
    );
  },
  play: async ({ canvas }) => {
    const grid = canvas.getByRole("grid", { name: "Filtros ativos" });
    await userEvent.click(within(grid).getByRole("row", { name: /Porte: Pequena/ }));
    await userEvent.keyboard("{Backspace}");
    await waitFor(() => expect(within(grid).getAllByRole("row")).toHaveLength(2));
    await userEvent.click(canvas.getByRole("button", { name: "Limpar filtros" }));
    await waitFor(() => expect(grid).not.toBeInTheDocument());
  },
};
