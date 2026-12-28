import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { Alert, AlertDescription, AlertTitle } from "@/core/alert/alert";
import { SURFACES, TONES, toneVariants, VARIANTS } from "@/lib/tone";
import { colorVar, resolveColor } from "../../../.storybook/color-helpers";
import { withSpotlightTheme } from "../../../.storybook/spotlight-theme";
import { Button, LinkButton } from "./button";
import meta from "./meta.json";

const componentMeta = {
  title: "ds/Button",
  component: Button,
  tags: ["autodocs"],
  parameters: {
    // meta.json (packages/ds/src/core/button/meta.json) is the single source
    // of truth for this description — it also feeds registry.json. Don't
    // duplicate the prose here.
    docs: { description: { component: meta.description } },
  },
  argTypes: {
    variant: { control: "select", options: VARIANTS },
    tone: { control: "select", options: TONES },
    size: {
      control: "select",
      options: ["default", "xs", "sm", "lg", "icon", "icon-xs", "icon-sm", "icon-lg"],
    },
    surface: { control: "select", options: SURFACES },
    isDisabled: { control: "boolean" },
  },
  args: {
    children: "Button",
    variant: "solid",
    size: "default",
    onPress: fn(),
  },
} satisfies Meta<typeof Button>;

export default componentMeta;
type Story = StoryObj<typeof componentMeta>;

export const Default: Story = {};

export const Variants: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The four variants in their default tone: solid is primary, the quieter ones are neutral.",
      },
    },
  },
  render: (args) => (
    <div className="flex flex-wrap gap-2">
      <Button {...args} variant="solid">
        Solid
      </Button>
      <Button {...args} variant="soft">
        Soft
      </Button>
      <Button {...args} variant="outline">
        Outline
      </Button>
      <Button {...args} variant="ghost">
        Ghost
      </Button>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole("button", { name: "Solid" })).toHaveAttribute("data-tone", "primary");
    for (const name of ["Soft", "Outline", "Ghost"]) {
      expect(canvas.getByRole("button", { name })).toHaveAttribute("data-tone", "neutral");
    }
  },
};

export const Tones: Story = {
  parameters: {
    docs: {
      description: {
        story: "tone picks the color of any variant: the seven tones in solid and soft.",
      },
    },
  },
  render: (args) => (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <Button {...args} tone="brand">
          Brand
        </Button>
        <Button {...args} tone="primary">
          Primary
        </Button>
        <Button {...args} tone="neutral">
          Neutral
        </Button>
        <Button {...args} tone="success">
          Success
        </Button>
        <Button {...args} tone="warning">
          Warning
        </Button>
        <Button {...args} tone="info">
          Info
        </Button>
        <Button {...args} tone="destructive">
          Destructive
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button {...args} variant="soft" tone="brand">
          Brand
        </Button>
        <Button {...args} variant="soft" tone="primary">
          Primary
        </Button>
        <Button {...args} variant="soft" tone="neutral">
          Neutral
        </Button>
        <Button {...args} variant="soft" tone="success">
          Success
        </Button>
        <Button {...args} variant="soft" tone="warning">
          Warning
        </Button>
        <Button {...args} variant="soft" tone="info">
          Info
        </Button>
        <Button {...args} variant="soft" tone="destructive">
          Destructive
        </Button>
      </div>
    </div>
  ),
};

export const OnSurface: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "surface tells the button it sits on its own tone: solid over the tone's full color (it inverts), soft over the tone's soft. Only for the same tone as the surface.",
      },
    },
  },
  render: () => (
    <div className="flex flex-col gap-3">
      <Alert variant="solid" tone="brand">
        <AlertTitle>Your first order</AlertTitle>
        <AlertDescription>
          <p>Set up the store in two minutes.</p>
          <div className="mt-2 flex gap-2">
            <Button tone="brand" surface="solid" size="sm">
              Get started
            </Button>
            <Button variant="ghost" tone="brand" surface="solid" size="sm">
              Later
            </Button>
          </div>
        </AlertDescription>
      </Alert>
      <Alert variant="soft" tone="warning">
        <AlertTitle>Certificate expires in 5 days</AlertTitle>
        <AlertDescription>
          <p>Renew it to keep issuing invoices.</p>
          <div className="mt-2 flex gap-2">
            <Button variant="soft" tone="warning" surface="soft" size="sm">
              Remind me
            </Button>
            <Button variant="outline" tone="warning" surface="soft" size="sm">
              Renew
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Get started" })).toHaveAttribute(
      "data-surface",
      "solid",
    );
    await expect(canvas.getByRole("button", { name: "Renew" })).toHaveAttribute(
      "data-surface",
      "soft",
    );
  },
};

export const Sizes: Story = {
  parameters: {
    docs: { description: { story: "The size scale, from xs up to lg." } },
  },
  render: (args) => (
    <div className="flex flex-wrap items-center gap-2">
      {(["xs", "sm", "default", "lg"] as const).map((size) => (
        <Button {...args} key={size} size={size}>
          {size}
        </Button>
      ))}
    </div>
  ),
};

export const Disabled: Story = {
  args: { isDisabled: true },
  parameters: {
    docs: {
      description: {
        story: "isDisabled blocks pointer and keyboard interaction — verified here, not disabled.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button");
    // pointer-events: none (disabled:pointer-events-none) is real CSS here —
    // bypass Testing Library's clickability check, same as clicking would if
    // a user's mouse could somehow still land on it.
    await userEvent.click(button, { pointerEventsCheck: 0 });
    expect(args.onPress).not.toHaveBeenCalled();
  },
};

export const Interactive: Story = {
  parameters: {
    docs: { description: { story: "Verifies onPress actually fires on click." } },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button");
    await userEvent.click(button);
    expect(args.onPress).toHaveBeenCalledOnce();
  },
};

export const AsLink: Story = {
  parameters: {
    docs: {
      description: {
        story: "LinkButton — the same variants, rendered as a real <a> for link-as-button cases.",
      },
    },
  },
  render: () => (
    <LinkButton href="https://example.com" variant="outline">
      Visit site
    </LinkButton>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const link = canvas.getByRole("link", { name: "Visit site" });
    expect(link).toHaveAttribute("href", "https://example.com");
  },
};

function GhostOnSpotlight() {
  return (
    <div data-spotlight data-testid="band" className={`${toneVariants.primary} grid gap-3 p-4`}>
      <Button variant="ghost">On the band</Button>
      <div className="bg-card p-2">
        <Button variant="ghost">On a card</Button>
      </div>
      <div data-spotlight="soft" className={`${toneVariants.info} p-2`}>
        <Button variant="ghost">On a soft band</Button>
      </div>
    </div>
  );
}

const restColor = (button: HTMLElement) => resolveColor(getComputedStyle(button).color);
const toneText = (button: HTMLElement) => resolveColor(colorVar(button, "--tone-text"));

/**
 * On a solid spotlight a ghost rests in the band's ink; a surface with its own background or a
 * soft spotlight inside it switches the ink off.
 */
export const ShouldResetInkOnNestedSurfaces: Story = {
  tags: ["!autodocs"],
  decorators: [withSpotlightTheme],
  render: () => <GhostOnSpotlight />,
  play: async ({ canvas }) => {
    const band = canvas.getByTestId("band");
    const onBand = canvas.getByRole("button", { name: "On the band" });
    await expect(restColor(onBand)).toBe(resolveColor(getComputedStyle(band).color));
    await expect(restColor(onBand)).not.toBe(toneText(onBand));
    for (const name of ["On a card", "On a soft band"]) {
      const button = canvas.getByRole("button", { name });
      await expect(restColor(button)).toBe(toneText(button));
    }
  },
};

/** Without a spotlight fill in the theme, a ghost on a spotlight looks as anywhere else. */
export const ShouldKeepGhostWithoutFill: Story = {
  tags: ["!autodocs"],
  render: () => <GhostOnSpotlight />,
  play: async ({ canvas }) => {
    const onBand = canvas.getByRole("button", { name: "On the band" });
    await expect(restColor(onBand)).toBe(toneText(onBand));
  },
};

/** A ghost with a color of its own in `className` keeps it when pressed open (and on hover). */
export const ShouldKeepClassNameColorWhenOpen: Story = {
  tags: ["!autodocs"],
  render: () => (
    <Button variant="ghost" className="text-muted-foreground">
      Muted
    </Button>
  ),
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Muted" });
    // `userEvent.hover` doesn't reach CSS `:hover`; `aria-expanded` gets the same recipe.
    button.style.transition = "none";
    button.setAttribute("aria-expanded", "true");
    await expect(restColor(button)).toBe(resolveColor(colorVar(button, "--muted-foreground")));
  },
};
