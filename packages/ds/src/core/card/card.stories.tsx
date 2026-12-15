import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";
import { TONES } from "@/lib/tone";
import { isTransparentImage, resolveColor } from "../../../.storybook/color-helpers";
import { withSpotlightTheme } from "../../../.storybook/spotlight-theme";
import { Button } from "../button/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./card";
import meta from "./meta.json";

const componentMeta = {
  title: "ds/Card",
  component: Card,
  tags: ["autodocs"],
  parameters: {
    // meta.json (packages/ds/src/core/card/meta.json) is the single source of
    // truth for this description — it also feeds registry.json.
    docs: { description: { component: meta.description } },
  },
  argTypes: {
    size: { control: "select", options: ["default", "sm"] },
  },
  args: {
    size: "default",
  },
} satisfies Meta<typeof Card>;

export default componentMeta;
type Story = StoryObj<typeof componentMeta>;

export const Default: Story = {
  parameters: {
    docs: {
      description: { story: "Header, content, and footer slots — the common composition." },
    },
  },
  render: (args) => (
    <Card {...args} className="w-80">
      <CardHeader>
        <CardTitle>Project alpha</CardTitle>
        <CardDescription>Last updated 2 hours ago</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Card content goes here.</p>
      </CardContent>
      <CardFooter>
        <Button size="sm">Open</Button>
      </CardFooter>
    </Card>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText("Project alpha")).toBeVisible();
    expect(canvas.getByRole("button", { name: "Open" })).toBeVisible();
  },
};

export const WithAction: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "CardAction places a control (e.g. a dismiss button) in the header's top-right corner.",
      },
    },
  },
  render: (args) => (
    <Card {...args} className="w-80">
      <CardHeader>
        <CardTitle>Notifications</CardTitle>
        <CardDescription>You have 3 unread messages</CardDescription>
        <CardAction>
          <Button variant="ghost" size="icon-sm" aria-label="Dismiss">
            ×
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Uses the CardAction slot.</p>
      </CardContent>
    </Card>
  ),
};

export const Compact: Story = {
  args: { size: "sm" },
  parameters: {
    docs: { description: { story: 'size="sm" tightens the spacing scale for denser layouts.' } },
  },
  render: (args) => (
    <Card {...args} className="w-72">
      <CardHeader>
        <CardTitle>Compact card</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">size=&quot;sm&quot; tightens the spacing scale.</p>
      </CardContent>
    </Card>
  ),
};

/**
 * `bleed` drops the content's side padding, so a list or a table spans the card's edges;
 * `bleed="end"` also closes the card with it, without the card's bottom padding.
 */
export const Bleed: Story = {
  render: (args) => (
    <Card {...args} className="w-80">
      <CardHeader>
        <CardTitle>Recent invoices</CardTitle>
      </CardHeader>
      <CardContent bleed="end">
        <ul className="divide-y border-t">
          <li className="flex justify-between px-4 py-2">
            <span>October</span>
            <span className="tabular-nums">$249.90</span>
          </li>
          <li className="flex justify-between px-4 py-2">
            <span>September</span>
            <span className="tabular-nums">$249.90</span>
          </li>
        </ul>
      </CardContent>
    </Card>
  ),
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector<HTMLElement>("[data-slot=card]");
    const list = canvasElement.querySelector<HTMLElement>("ul");
    if (!card || !list) throw new Error();
    const cardBox = card.getBoundingClientRect();
    const listBox = list.getBoundingClientRect();
    await expect(Math.round(listBox.left)).toBe(Math.round(cardBox.left));
    await expect(Math.round(listBox.right)).toBe(Math.round(cardBox.right));
    await expect(Math.round(listBox.bottom)).toBe(Math.round(cardBox.bottom));
  },
};

/** A short scrolling page around the card, standing in for the app's. */
const withScrollingPage: Decorator = (Story) => (
  <div data-testid="page" className="h-80 w-96 overflow-y-auto">
    <Story />
  </div>
);

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August"];

/**
 * `sticky` keeps the header at the top while a long card scrolls, on an opaque surface
 * with a bottom border. It stops below `--sticky-edge`, which an `AppShell` page sets
 * to the bottom of its sticky bars (0 without it). The card clips its corners without
 * becoming a scroll container, so the header sticks to the page.
 */
export const StickyHeader: Story = {
  decorators: [withScrollingPage],
  render: (args) => (
    <Card {...args}>
      <CardHeader sticky>
        <CardTitle>Invoices</CardTitle>
        <CardDescription>Every charge of the plan.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-4">
          {MONTHS.map((month) => (
            <li key={month}>{month}: $249.90</li>
          ))}
        </ul>
      </CardContent>
    </Card>
  ),
  play: async ({ canvas, canvasElement }) => {
    const page = canvas.getByTestId("page");
    const card = canvasElement.querySelector<HTMLElement>("[data-slot=card]");
    const header = canvasElement.querySelector<HTMLElement>("[data-slot=card-header]");
    if (!card || !header) throw new Error();
    await expect(getComputedStyle(card).overflow).toBe("clip");
    page.scrollTop = 120;
    await waitFor(() =>
      expect(Math.round(header.getBoundingClientRect().top)).toBe(
        Math.round(page.getBoundingClientRect().top),
      ),
    );
  },
};

/** A sticky footer sticks while the card keeps clipping its corners. */
export const ShouldStickTheFooterAndKeepClipping: Story = {
  tags: ["!autodocs"],
  decorators: [withScrollingPage],
  render: (args) => (
    <Card {...args}>
      <CardContent className="h-[480px]">Long content</CardContent>
      <CardFooter sticky>
        <Button>Save</Button>
      </CardFooter>
    </Card>
  ),
  play: async ({ canvas, canvasElement }) => {
    const page = canvas.getByTestId("page");
    const card = canvasElement.querySelector<HTMLElement>("[data-slot=card]");
    const footer = canvasElement.querySelector<HTMLElement>("[data-slot=card-footer]");
    if (!card || !footer) throw new Error();
    await expect(getComputedStyle(card).overflow).toBe("clip");
    await expect(Math.round(footer.getBoundingClientRect().bottom)).toBe(
      Math.round(page.getBoundingClientRect().bottom),
    );
  },
};

/**
 * A card stretched by its grid row keeps the footer at the bottom: no blank strip
 * under it next to a taller neighbor.
 */
export const ShouldKeepTheFooterAtTheBottom: Story = {
  tags: ["!autodocs"],
  render: (args) => (
    <div className="grid w-160 grid-cols-2 gap-4">
      <Card {...args}>
        <CardHeader>
          <CardTitle>Balance</CardTitle>
        </CardHeader>
        <CardContent>$341.22</CardContent>
        <CardFooter>
          <Button>Use now</Button>
        </CardFooter>
      </Card>
      <Card {...args}>
        <CardHeader>
          <CardTitle>Summary</CardTitle>
        </CardHeader>
        <CardContent className="h-64">Taller content</CardContent>
      </Card>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector<HTMLElement>("[data-slot=card]");
    const footer = canvasElement.querySelector<HTMLElement>("[data-slot=card-footer]");
    if (!card || !footer) throw new Error();
    await expect(Math.round(footer.getBoundingClientRect().bottom)).toBe(
      Math.round(card.getBoundingClientRect().bottom),
    );
  },
};

export const ShouldTouchTheFooterAfterBleedEndContent: Story = {
  tags: ["!autodocs"],
  render: (args) => (
    <div className="flex w-96 flex-col gap-4">
      <Card {...args}>
        <CardContent bleed="end" className="h-24 border-b">
          Table
        </CardContent>
        <CardFooter>Pagination</CardFooter>
      </Card>
      <Card {...args}>
        {/* a provider wrapping body and footer, out of the layout */}
        <div className="contents">
          <CardContent bleed="end" className="h-24 border-b">
            Table
          </CardContent>
          <CardFooter>Pagination</CardFooter>
        </div>
      </Card>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const contents = canvasElement.querySelectorAll<HTMLElement>("[data-slot=card-content]");
    const footers = canvasElement.querySelectorAll<HTMLElement>("[data-slot=card-footer]");
    await expect(contents).toHaveLength(2);
    for (const [i, content] of contents.entries()) {
      await expect(Math.round(footers[i].getBoundingClientRect().top)).toBe(
        Math.round(content.getBoundingClientRect().bottom),
      );
    }
  },
};

/**
 * `spotlight` fills the header in a tone when the theme asks for it (`spotlight.fill`), flush
 * with the card's top and sides; `tone` picks the color (`primary` by default).
 */
export const Spotlight: Story = {
  decorators: [withSpotlightTheme],
  render: (args) => (
    <div className="flex gap-4">
      <Card {...args} className="w-72">
        <CardHeader spotlight>
          <CardTitle>Project alpha</CardTitle>
          <CardDescription>Last updated 2 hours ago</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Card content goes here.</p>
        </CardContent>
      </Card>
      <Card {...args} className="w-72">
        <CardHeader spotlight tone="success">
          <CardTitle>Deploy finished</CardTitle>
          <CardDescription>All checks passed</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Card content goes here.</p>
        </CardContent>
      </Card>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector<HTMLElement>("[data-slot=card]");
    const header = canvasElement.querySelector<HTMLElement>("[data-slot=card-header]");
    if (!card || !header) throw new Error();
    await expect(header).toHaveAttribute("data-spotlight");
    await expect(Number.parseFloat(getComputedStyle(header).marginTop)).toBeLessThan(0);
    await expect(getComputedStyle(header).backgroundImage).not.toBe("none");
    await expect(Math.round(header.getBoundingClientRect().top)).toBe(
      Math.round(card.getBoundingClientRect().top),
    );
  },
};

/**
 * `spotlight="soft"` fills the header with the tone's light tint and its in-tone text, for a
 * surface that should still read as a normal card. The theme's gradient and texture apply on top.
 */
export const Soft: Story = {
  decorators: [withSpotlightTheme],
  render: (args) => (
    <div className="flex gap-4">
      <Card {...args} className="w-72">
        <CardHeader spotlight="soft" tone="info">
          <CardTitle>New release</CardTitle>
          <CardDescription>Version 2.4 is out</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Card content goes here.</p>
        </CardContent>
      </Card>
      <Card {...args} className="w-72">
        <CardHeader spotlight="soft" tone="success">
          <CardTitle>Deploy finished</CardTitle>
          <CardDescription>All checks passed</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Card content goes here.</p>
        </CardContent>
      </Card>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const header = canvasElement.querySelector<HTMLElement>("[data-slot=card-header]");
    if (!header) throw new Error();
    await expect(header).toHaveAttribute("data-spotlight", "soft");
    await expect(isTransparentImage(getComputedStyle(header).backgroundImage)).toBe(false);
  },
};

/**
 * `spotlight="ghost"` keeps the card's own background: the theme's gradient ends on the tone's
 * soft tint, and the text and texture take the tone's in-tone color.
 */
export const Ghost: Story = {
  decorators: [withSpotlightTheme],
  render: (args) => (
    <div className="flex gap-4">
      <Card {...args} className="w-72">
        <CardHeader spotlight="ghost" tone="info">
          <CardTitle>New release</CardTitle>
          <CardDescription>Version 2.4 is out</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Card content goes here.</p>
        </CardContent>
      </Card>
      <Card {...args} className="w-72">
        <CardHeader spotlight="ghost" tone="success">
          <CardTitle>Deploy finished</CardTitle>
          <CardDescription>All checks passed</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Card content goes here.</p>
        </CardContent>
      </Card>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const header = canvasElement.querySelector<HTMLElement>("[data-slot=card-header]");
    if (!header) throw new Error();
    await expect(header).toHaveAttribute("data-spotlight", "ghost");
    const probe = document.createElement("span");
    probe.style.color = "var(--tone-text)";
    header.append(probe);
    const toneText = getComputedStyle(probe).color;
    probe.style.color = "var(--tone-soft)";
    const toneSoft = getComputedStyle(probe).color;
    probe.remove();
    const style = getComputedStyle(header);
    await expect(resolveColor(style.color)).toBe(resolveColor(toneText));
    // Gradient from, mid, to, then the flat layer twice: only the far end paints, the soft tint.
    const stops = style.backgroundImage.match(/(oklab|oklch|rgba?|color)\([^)]*\)/g) ?? [];
    await expect(stops).toHaveLength(5);
    for (const i of [0, 1, 3, 4]) await expect(isTransparentImage(stops[i] ?? "")).toBe(true);
    await expect(resolveColor(stops[2] ?? "")).toBe(resolveColor(toneSoft));
  },
};

/**
 * Every tone in every variant, plus a bare `data-spotlight="soft"` with no tone class (it falls
 * back to the solid look), for checking the theme by eye in light and dark.
 */
export const SpotlightMatrix: Story = {
  tags: ["!autodocs"],
  decorators: [withSpotlightTheme],
  render: (args) => (
    <div className="grid gap-4">
      {(["solid", "soft", "ghost"] as const).map((variant) => (
        <div key={variant} className="grid grid-cols-4 gap-4">
          {TONES.map((tone) => (
            <Card key={tone} {...args}>
              <CardHeader spotlight={variant} tone={tone}>
                <CardTitle>{tone}</CardTitle>
                <CardDescription>{variant}</CardDescription>
              </CardHeader>
              <CardContent>Content</CardContent>
            </Card>
          ))}
        </div>
      ))}
      <div className="grid grid-cols-2 gap-4">
        <div data-spotlight className="rounded-lg p-4" data-testid="bare-solid">
          Bare solid
        </div>
        <div data-spotlight="soft" className="rounded-lg p-4" data-testid="bare-soft">
          Bare soft, no tone class
        </div>
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const style = (id: string) => getComputedStyle(canvas.getByTestId(id));
    // Without a tone class, soft paints exactly like solid: never an empty surface.
    await expect(isTransparentImage(style("bare-soft").backgroundImage)).toBe(false);
    await expect(resolveColor(style("bare-soft").color)).toBe(
      resolveColor(style("bare-solid").color),
    );
    await expect(style("bare-soft").backgroundImage).toBe(style("bare-solid").backgroundImage);
  },
};

/** Without a spotlight fill in the theme, `spotlight` changes nothing about the header. */
export const ShouldNotChangeWithoutFill: Story = {
  tags: ["!autodocs"],
  render: (args) => (
    <div className="flex gap-4">
      {([false, true, "soft"] as const).map((spotlight) => (
        <Card key={String(spotlight)} {...args} className="w-60">
          <CardHeader spotlight={spotlight} tone="info">
            <CardTitle>Title</CardTitle>
          </CardHeader>
          <CardContent>Content</CardContent>
        </Card>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [a, b, c] = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-slot=card-header]"),
    ].map((header) => {
      const s = getComputedStyle(header);
      expect(isTransparentImage(s.backgroundImage)).toBe(true);
      return [
        s.margin,
        s.padding,
        s.borderRadius,
        s.borderWidth,
        resolveColor(s.borderColor),
        s.backgroundColor,
        resolveColor(s.color),
      ];
    });
    await expect(b).toEqual(a);
    await expect(c).toEqual(a);
  },
};

/** A plain Card inside a spotlight surface keeps its own text color. */
export const ShouldNotInheritSpotlightColor: Story = {
  tags: ["!autodocs"],
  decorators: [withSpotlightTheme],
  render: (args) => (
    <div data-spotlight className="p-4">
      <Card {...args} data-testid="plain">
        <CardContent>Plain card</CardContent>
      </Card>
    </div>
  ),
  play: async ({ canvas }) => {
    const probe = document.createElement("div");
    probe.style.color = "var(--card-foreground)";
    document.body.append(probe);
    await expect(resolveColor(getComputedStyle(canvas.getByTestId("plain")).color)).toBe(
      resolveColor(getComputedStyle(probe).color),
    );
    probe.remove();
  },
};
