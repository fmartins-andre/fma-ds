import { zodResolver } from "@hookform/resolvers/zod";
import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import type { Key } from "react-aria-components";
import { flushSync } from "react-dom";
import { Controller, type FieldErrors, useForm } from "react-hook-form";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import * as z from "zod";
import { Badge } from "@/core/badge/badge";
import { Button } from "@/core/button/button";
import { Card, CardContent, CardHeader } from "@/core/card/card";
import { Checkbox } from "@/core/checkbox/checkbox";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/core/field/field";
import { Input } from "@/core/input/input";
import { Label } from "@/core/label/label";
import { Textarea } from "@/core/textarea/textarea";
import { TONES } from "@/lib/tone";
import { resolveColor } from "../../../.storybook/color-helpers";
import meta from "./meta.json";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

const componentMeta = {
  title: "ds/Tabs",
  component: Tabs,
  tags: ["autodocs"],
  parameters: {
    docs: { description: { component: meta.description } },
  },
  args: {
    defaultSelectedKey: "account",
    className: "w-96",
  },
  render: (args) => (
    <Tabs {...args}>
      <TabsList aria-label="Settings">
        <TabsTrigger id="account">Account</TabsTrigger>
        <TabsTrigger id="password">Password</TabsTrigger>
      </TabsList>
      <TabsContent id="account">Make changes to your account here.</TabsContent>
      <TabsContent id="password">Change your password here.</TabsContent>
    </Tabs>
  ),
} satisfies Meta<typeof Tabs>;

export default componentMeta;
type Story = StoryObj<typeof componentMeta>;

export const Default: Story = {};

/** `soft` (the default) is a segmented strip on a light tint, `solid` the same on the full tone, and `ghost` an underline with no strip. */
export const Variants: Story = {
  render: (args) => (
    <div className="flex flex-col gap-6">
      <Tabs {...args}>
        <TabsList aria-label="Settings" variant="soft">
          <TabsTrigger id="account">Account</TabsTrigger>
          <TabsTrigger id="password">Password</TabsTrigger>
        </TabsList>
        <TabsContent id="account">Make changes to your account here.</TabsContent>
        <TabsContent id="password">Change your password here.</TabsContent>
      </Tabs>
      <Tabs {...args}>
        <TabsList aria-label="Settings" variant="solid">
          <TabsTrigger id="account">Account</TabsTrigger>
          <TabsTrigger id="password">Password</TabsTrigger>
        </TabsList>
        <TabsContent id="account">Make changes to your account here.</TabsContent>
        <TabsContent id="password">Change your password here.</TabsContent>
      </Tabs>
      <Tabs {...args}>
        <TabsList aria-label="Settings" variant="ghost">
          <TabsTrigger id="account">Account</TabsTrigger>
          <TabsTrigger id="password">Password</TabsTrigger>
        </TabsList>
        <TabsContent id="account">Make changes to your account here.</TabsContent>
        <TabsContent id="password">Change your password here.</TabsContent>
      </Tabs>
    </div>
  ),
  play: async ({ canvas }) => {
    // the text colors swap on the solid strip
    const solid = within(canvas.getAllByRole("tablist")[1] as HTMLElement);
    const account = solid.getByRole("tab", { name: "Account" });
    const password = solid.getByRole("tab", { name: "Password" });
    const unselected = getComputedStyle(password).color;
    await userEvent.click(password);
    await expect(password).toHaveAttribute("aria-selected", "true");
    // the colors transition: wait for them to settle
    await waitFor(() => expect(getComputedStyle(password).color).not.toBe(unselected));
    await waitFor(() => expect(getComputedStyle(account).color).toBe(unselected));
  },
};

/**
 * `tone` picks the color of any variant: the current tab reads in it, `solid` fills the strip
 * with it and `ghost` draws the underline in it. `tone="primary"` on `ghost` marks the current
 * tab in the theme color.
 */
export const Tones: Story = {
  args: { className: "w-fit" },
  render: (args) => (
    <div className="flex flex-col gap-4">
      {(["soft", "solid", "ghost"] as const).map((variant) => (
        <div key={variant} className="flex flex-wrap gap-3">
          {TONES.map((tone) => (
            <Tabs {...args} key={tone}>
              <TabsList aria-label={tone} variant={variant} tone={tone}>
                <TabsTrigger id="account">{tone}</TabsTrigger>
                <TabsTrigger id="password">Password</TabsTrigger>
              </TabsList>
            </Tabs>
          ))}
        </div>
      ))}
    </div>
  ),
};

const REPORTS = ["Overview", "Sales", "Customers", "Products", "Invoices", "Taxes", "Settings"];

/**
 * Tabs that don't fit scroll sideways and keep the selected one in view. The side that
 * hides tabs fades out and, with a pointer on larger screens, shows an arrow that turns a
 * page; the keyboard reveals each tab as it moves.
 */
export const Overflow: Story = {
  args: { defaultSelectedKey: "Settings", className: "w-72" },
  render: (args) => (
    <Tabs {...args}>
      <TabsList aria-label="Reports" variant="ghost">
        {REPORTS.map((report) => (
          <TabsTrigger key={report} id={report}>
            {report}
          </TabsTrigger>
        ))}
      </TabsList>
      {REPORTS.map((report) => (
        <TabsContent key={report} id={report}>
          {report} report.
        </TabsContent>
      ))}
    </Tabs>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const selected = canvas.getByRole("tab", { name: "Settings" });
    const scroller = canvas.getByRole("tablist").parentElement as HTMLElement;
    const right = (element: Element) => element.getBoundingClientRect().right;
    await waitFor(() => expect(scroller.scrollLeft).toBeGreaterThan(0));
    await expect(right(selected)).toBeLessThanOrEqual(right(scroller) + 1);

    const arrow = (side: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-slot=tabs-scroll-arrow][data-side=${side}]`);
    await waitFor(() => expect(arrow("start")).not.toBeNull());
    await expect(arrow("end")).toBeNull();
    await expect(arrow("start")).toHaveAttribute("aria-hidden", "true");

    const before = scroller.scrollLeft;
    arrow("start")?.querySelector("button")?.click();
    await waitFor(() => expect(scroller.scrollLeft).toBeLessThan(before));
    await waitFor(() => expect(arrow("end")).not.toBeNull());

    // arrow keys move to tabs out of view and reveal them
    await userEvent.click(canvas.getByRole("tab", { name: "Overview" }));
    await waitFor(() => expect(arrow("start")).toBeNull());
    for (let i = 0; i < REPORTS.length - 1; i++) await userEvent.keyboard("{ArrowRight}");
    await expect(selected).toHaveFocus();
    await waitFor(() => expect(right(selected)).toBeLessThanOrEqual(right(scroller) + 1));
  },
};

/**
 * Tabs in a card header: a `ghost` list on the header's bottom border, its tabs sharing the
 * width (`min-w-full`) while they fit, scrolling when they don't. A `sticky` header keeps
 * the tabs in view while the card scrolls; without its side, top and bottom padding, the
 * list sits flush with the card's top, the label centered and the underline on the border.
 */
export const InCardHeader: Story = {
  parameters: { layout: "padded" },
  args: { defaultSelectedKey: "products", className: "w-full max-w-3xl" },
  render: (args) => (
    <Tabs {...args}>
      <Card>
        <CardHeader sticky className="px-0 pt-0 [.border-b]:pb-0">
          <TabsList aria-label="Invoice" variant="ghost" className="min-w-full">
            <TabsTrigger id="customer">Customer</TabsTrigger>
            <TabsTrigger id="products">Products</TabsTrigger>
            <TabsTrigger id="advanced">Advanced</TabsTrigger>
          </TabsList>
        </CardHeader>
        <CardContent>
          <TabsContent id="customer">Who the invoice is for.</TabsContent>
          <TabsContent id="products">The items being sold.</TabsContent>
          <TabsContent id="advanced">Taxes and notes.</TabsContent>
        </CardContent>
      </Card>
    </Tabs>
  ),
  play: async ({ canvas }) => {
    const list = canvas.getByRole("tablist");
    const header = list.closest("[data-slot=card-header]") as HTMLElement;
    const width = (element: Element) => element.getBoundingClientRect().width;
    // the tabs share the header's width
    await expect(width(list)).toBeGreaterThan(width(header) - 2);
    const tabs = canvas.getAllByRole("tab");
    await expect(Math.abs(width(tabs[0] as Element) - width(tabs[2] as Element))).toBeLessThan(2);
  },
};

export const Interactive: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const password = canvas.getByRole("tab", { name: "Password" });
    await userEvent.click(password);
    expect(password).toHaveAttribute("aria-selected", "true");
    expect(canvas.getByRole("tabpanel")).toHaveTextContent("Change your password here.");
  },
};

const orderSchema = z
  .object({
    recipientName: z.string().min(3, "Informe o nome do cliente."),
    recipientDocument: z
      .string()
      .regex(/^\d{11}(\d{3})?$/, "Informe o CPF ou o CNPJ, só os dígitos."),
    deliverElsewhere: z.boolean(),
    deliveryAddress: z.string(),
    productDescription: z.string().min(1, "Descreva o produto."),
    productQuantity: z.string().regex(/^[1-9]\d*$/, "Informe a quantidade."),
    notes: z.string(),
  })
  .refine((values) => !values.deliverElsewhere || values.deliveryAddress.trim() !== "", {
    path: ["deliveryAddress"],
    message: "Informe o endereço de entrega.",
  });

type OrderValues = z.infer<typeof orderSchema>;

/** The tab of each validated field, in the order errors are reported. */
const FIELD_TAB = {
  recipientName: "recipient",
  recipientDocument: "recipient",
  productDescription: "products",
  productQuantity: "products",
  deliveryAddress: "delivery",
} as const;

type ValidatedField = keyof typeof FIELD_TAB;

const createOrder = fn(async (_values: OrderValues) => {});
const saveDraft = fn((_values: OrderValues) => {});

function OrderForm() {
  const form = useForm<OrderValues>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      recipientName: "",
      recipientDocument: "",
      deliverElsewhere: false,
      deliveryAddress: "",
      productDescription: "",
      productQuantity: "",
      notes: "",
    },
    // The first error may sit in another tab: it is focused after switching.
    shouldFocusError: false,
  });
  const [tab, setTab] = React.useState<Key>("recipient");
  const deliverElsewhere = form.watch("deliverElsewhere");
  const { errors } = form.formState;

  const tabs = [
    { id: "recipient", label: "Cliente" },
    { id: "products", label: "Produtos" },
    ...(deliverElsewhere ? [{ id: "delivery", label: "Local de entrega" }] : []),
    { id: "notes", label: "Informações adicionais" },
  ];
  const index = tabs.findIndex((item) => item.id === tab);
  const errorCount = (id: string) =>
    (Object.keys(FIELD_TAB) as ValidatedField[]).filter(
      (name) => FIELD_TAB[name] === id && errors[name],
    ).length;

  const showFirstError = (invalid: FieldErrors<OrderValues>) => {
    const first = (Object.keys(FIELD_TAB) as ValidatedField[]).find((name) => invalid[name]);
    if (!first) return;
    // Panels stay mounted but inert while hidden: select the tab, then focus.
    flushSync(() => setTab(FIELD_TAB[first]));
    form.setFocus(first);
  };

  return (
    <form
      onSubmit={form.handleSubmit(createOrder, showFirstError)}
      className="flex w-[36rem] flex-col gap-4"
      noValidate
    >
      <Tabs selectedKey={tab} onSelectionChange={setTab}>
        <TabsList aria-label="Pedido">
          {tabs.map((item) => {
            const count = errorCount(item.id);
            return (
              <TabsTrigger key={item.id} id={item.id}>
                {item.label}
                {count > 0 && (
                  <>
                    <Badge variant="ghost" tone="destructive" aria-hidden="true">
                      {count}
                    </Badge>
                    <span className="sr-only">, {count === 1 ? "1 erro" : `${count} erros`}</span>
                  </>
                )}
              </TabsTrigger>
            );
          })}
        </TabsList>

        {/* Mounted while hidden, so values and errors survive tab changes. */}
        <TabsContent id="recipient" shouldForceMount className="pt-2 data-inert:hidden">
          <FieldGroup>
            <Controller
              control={form.control}
              name="recipientName"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="order-recipient-name">Nome ou razão social</FieldLabel>
                  <Input id="order-recipient-name" aria-invalid={fieldState.invalid} {...field} />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="recipientDocument"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="order-recipient-document">CPF ou CNPJ</FieldLabel>
                  <Input
                    id="order-recipient-document"
                    inputMode="numeric"
                    aria-invalid={fieldState.invalid}
                    {...field}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="deliverElsewhere"
              render={({ field }) => (
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="order-deliver-elsewhere"
                    inputRef={field.ref}
                    isSelected={field.value}
                    onChange={field.onChange}
                  />
                  <Label htmlFor="order-deliver-elsewhere" className="font-normal">
                    Entregar em outro endereço
                  </Label>
                </div>
              )}
            />
          </FieldGroup>
        </TabsContent>

        <TabsContent id="products" shouldForceMount className="pt-2 data-inert:hidden">
          <FieldGroup>
            <Controller
              control={form.control}
              name="productDescription"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="order-product-description">Produto</FieldLabel>
                  <Input
                    id="order-product-description"
                    aria-invalid={fieldState.invalid}
                    {...field}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="productQuantity"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="order-product-quantity">Quantidade</FieldLabel>
                  <Input
                    id="order-product-quantity"
                    inputMode="numeric"
                    aria-invalid={fieldState.invalid}
                    {...field}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
          </FieldGroup>
        </TabsContent>

        {deliverElsewhere && (
          <TabsContent id="delivery" shouldForceMount className="pt-2 data-inert:hidden">
            <Controller
              control={form.control}
              name="deliveryAddress"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="order-delivery-address">Endereço de entrega</FieldLabel>
                  <Input id="order-delivery-address" aria-invalid={fieldState.invalid} {...field} />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
          </TabsContent>
        )}

        <TabsContent id="notes" shouldForceMount className="pt-2 data-inert:hidden">
          <Controller
            control={form.control}
            name="notes"
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="order-notes">Informações complementares</FieldLabel>
                <Textarea id="order-notes" {...field} />
              </Field>
            )}
          />
        </TabsContent>
      </Tabs>

      <div className="flex flex-wrap items-center gap-2 border-t pt-4">
        {index > 0 && (
          <Button variant="ghost" onPress={() => setTab(tabs[index - 1]?.id ?? tab)}>
            Voltar
          </Button>
        )}
        <div className="ms-auto flex flex-wrap gap-2">
          <Button variant="outline" onPress={() => saveDraft(form.getValues())}>
            Salvar rascunho
          </Button>
          {index < tabs.length - 1 && (
            <Button variant="outline" onPress={() => setTab(tabs[index + 1]?.id ?? tab)}>
              Avançar
            </Button>
          )}
          <Button type="submit" isPending={form.formState.isSubmitting}>
            Registrar
          </Button>
        </div>
      </div>
    </form>
  );
}

/**
 * A long form split into tabs (creating an order).
 *
 * - **Free tabs**: "Avançar" only changes tabs and the draft saves at any time; validation runs
 *   on "Registrar".
 * - **Mounted panels**: `shouldForceMount` keeps them (hidden while inert), so values survive tab
 *   changes.
 * - **Errors**: each tab with problems shows a count (read as part of its name) and the first
 *   invalid field is focused, in its tab.
 *
 * "Local de entrega" only exists when delivery is elsewhere.
 */
export const FormTabs: Story = {
  render: () => <OrderForm />,
  play: async ({ canvas }) => {
    const tabsList = canvas.getByRole("tablist", { name: "Pedido" });
    await userEvent.type(canvas.getByLabelText("Nome ou razão social"), "Mercado Silva");

    // "Avançar" only changes tabs; values survive.
    await userEvent.click(canvas.getByRole("button", { name: "Avançar" }));
    await expect(canvas.getByRole("tab", { name: "Produtos" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Voltar" }));
    await expect(canvas.getByLabelText("Nome ou razão social")).toHaveValue("Mercado Silva");

    // A conditional tab.
    await expect(within(tabsList).queryByRole("tab", { name: /Local de entrega/ })).toBeNull();
    await userEvent.click(canvas.getByLabelText("Entregar em outro endereço"));
    await expect(within(tabsList).getByRole("tab", { name: "Local de entrega" })).toBeVisible();

    // Drafts save without validating.
    await userEvent.click(canvas.getByRole("button", { name: "Salvar rascunho" }));
    await expect(saveDraft).toHaveBeenCalledWith(
      expect.objectContaining({ recipientName: "Mercado Silva", deliverElsewhere: true }),
    );

    // Issuing validates: tabs with errors say so, the first invalid field gets focus.
    await userEvent.click(canvas.getByRole("tab", { name: "Informações adicionais" }));
    await userEvent.click(canvas.getByRole("button", { name: "Registrar" }));
    await expect(await canvas.findByRole("tab", { name: /^Cliente\W+1 erro$/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(canvas.getByRole("tab", { name: /^Produtos\W+2 erros$/ })).toBeVisible();
    await expect(canvas.getByRole("tab", { name: /^Local de entrega\W+1 erro$/ })).toBeVisible();
    await waitFor(() => expect(canvas.getByLabelText("CPF ou CNPJ")).toHaveFocus());
    await expect(createOrder).not.toHaveBeenCalled();

    await userEvent.type(canvas.getByLabelText("CPF ou CNPJ"), "12345678000190");
    await userEvent.click(canvas.getByRole("tab", { name: /Produtos/ }));
    await userEvent.type(canvas.getByLabelText("Produto"), "Arroz 5 kg");
    await userEvent.type(canvas.getByLabelText("Quantidade"), "10");
    await userEvent.click(canvas.getByRole("tab", { name: /Local de entrega/ }));
    await userEvent.type(canvas.getByLabelText("Endereço de entrega"), "Rua das Flores, 100");
    await userEvent.click(canvas.getByRole("button", { name: "Registrar" }));
    await waitFor(() => expect(createOrder).toHaveBeenCalled());
  },
};

/** The selection indicator slides straight to the new tab: sideways only, then over it. */
export const ShouldMoveSelectionIndicator: Story = {
  tags: ["!autodocs"],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const account = canvas.getByRole("tab", { name: "Account" });
    const password = canvas.getByRole("tab", { name: "Password" });
    const indicator = await waitFor(() => {
      const element = canvasElement.querySelector<HTMLElement>("[data-slot=tabs-indicator]");
      if (!element) throw new Error("no selection indicator");
      return element;
    });
    const rect = (element: Element) => element.getBoundingClientRect();
    await expect(rect(indicator).left).toBeCloseTo(rect(account).left, 0);
    const offset = rect(indicator).top - rect(account).top;

    await userEvent.click(password);
    // while it moves, it stays on the tabs' row
    for (let frame = 0; frame < 6; frame++) {
      await new Promise(requestAnimationFrame);
      await expect(rect(indicator).top - rect(password).top).toBeCloseTo(offset, 0);
    }
    await waitFor(() => expect(rect(indicator).left).toBeCloseTo(rect(password).left, 0));
    await expect(rect(indicator).width).toBeCloseTo(rect(password).width, 0);
    await expect(canvasElement.querySelectorAll("[data-slot=tabs-indicator]")).toHaveLength(1);
    await expect(canvas.getByRole("tabpanel")).toHaveTextContent("Change your password here.");
  },
};

/** One instance of the regression stories below, found by its test id. */
function Sample({
  variant,
  tone,
  withDisabled,
  ...props
}: React.ComponentProps<typeof Tabs> &
  Pick<React.ComponentProps<typeof TabsList>, "variant" | "tone"> & { withDisabled?: boolean }) {
  return (
    <Tabs defaultSelectedKey="account" {...props}>
      <TabsList aria-label="Settings" variant={variant} tone={tone}>
        <TabsTrigger id="account">Account</TabsTrigger>
        <TabsTrigger id="password">Password</TabsTrigger>
        {withDisabled && (
          <TabsTrigger id="other" isDisabled>
            Password
          </TabsTrigger>
        )}
      </TabsList>
    </Tabs>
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
  const [selected, idle, disabled] = within(root).getAllByRole("tab") as [
    HTMLElement,
    HTMLElement,
    HTMLElement,
  ];
  const indicator = () => root.querySelector("[data-slot=tabs-indicator]") as Element;
  return { list: within(root).getByRole("tablist"), selected, idle, disabled, indicator };
}

export const ShouldPaintTheTones: Story = {
  tags: ["!autodocs"],
  render: () => (
    <div className="flex flex-col gap-4">
      <Sample data-testid="soft" />
      <Sample data-testid="info" tone="info" />
      <Sample data-testid="solid" variant="solid" withDisabled />
      <div className="dark bg-background">
        <Sample data-testid="dark" />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const dimmed = "color-mix(in oklab, var(--foreground) 80%, transparent)";
    const soft = parts(canvasElement, "soft");
    await expect(bg(soft.list)).toBe(paint(soft.list, "var(--tone-soft)"));
    await expect(fg(soft.idle)).toBe(paint(soft.list, dimmed));
    await expect(fg(soft.selected)).toBe(paint(soft.list, "var(--neutral-text)"));

    // a tone on the soft strip only colors the current label
    const info = parts(canvasElement, "info");
    await expect(fg(info.idle)).toBe(paint(info.list, dimmed));
    await expect(fg(info.selected)).toBe(paint(info.list, "var(--info-text)"));

    const dark = parts(canvasElement, "dark");
    await expect(fg(dark.idle)).toBe(
      paint(dark.list, "color-mix(in oklab, var(--foreground) 90%, transparent)"),
    );
    await expect(fg(dark.selected)).toBe(paint(dark.list, "var(--neutral-text)"));

    const solid = parts(canvasElement, "solid");
    await expect(bg(solid.list)).toBe(paint(solid.list, "var(--primary)"));
    await expect(fg(solid.idle)).toBe(paint(solid.list, "var(--primary-foreground)"));
    await expect(fg(solid.selected)).toBe(paint(solid.list, "var(--primary-text)"));
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const hovered = paint(
      solid.list,
      "color-mix(in oklab, var(--tone), var(--tone-shade, var(--tone-foreground)) 12%)",
    );
    await user.hover(solid.idle);
    await waitFor(() => expect(bg(solid.idle)).toBe(hovered));
    for (const tab of [solid.selected, solid.disabled]) {
      await user.hover(tab);
      await expect(getComputedStyle(tab).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    }
  },
};

export const ShouldHighlightTheCurrentTabInPrimary: Story = {
  tags: ["!autodocs"],
  render: () => (
    <div className="flex flex-col gap-4">
      <Sample data-testid="primary" variant="ghost" tone="primary" />
      <Sample data-testid="neutral" variant="ghost" />
      <Sample data-testid="vertical" variant="ghost" tone="info" orientation="vertical" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const primary = parts(canvasElement, "primary");
    const themeColor = paint(primary.list, "var(--primary)");
    await waitFor(() => expect(bg(primary.indicator())).toBe(themeColor));
    await expect(fg(primary.selected)).toBe(paint(primary.list, "var(--primary-text)"));
    const neutral = parts(canvasElement, "neutral");
    await expect(bg(neutral.indicator())).toBe(paint(neutral.list, "var(--foreground)"));
    await expect(fg(neutral.selected)).toBe(paint(neutral.list, "var(--neutral-text)"));
    const vertical = parts(canvasElement, "vertical");
    await expect(bg(vertical.indicator())).toBe(paint(vertical.list, "var(--info)"));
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
      ["plain", "10px", "8px", "6px"],
      ["pill", "9999px", "9996px", "12px"],
      ["square", "0px", "0px", "6px"],
    ] as const;
    for (const [testId, strip, segment, padding] of cases) {
      const { list, selected, indicator } = parts(canvasElement, testId);
      await waitFor(() => expect(indicator()).not.toBeNull());
      await expect(radius(list)).toBe(strip);
      await expect(radius(indicator())).toBe(segment);
      await expect(radius(selected)).toBe(segment);
      await expect(getComputedStyle(selected).paddingLeft).toBe(padding);
    }
  },
};
