import type { Meta, StoryObj } from "@storybook/react-vite";
import { Bold, Italic } from "lucide-react";
import { expect, fn, userEvent, within } from "storybook/test";
import { brandSurface } from "@/lib/brand";
import { SURFACES, TONES } from "@/lib/tone";
import meta from "./meta.json";
import { Toggle } from "./toggle";

const componentMeta = {
  title: "ds/Toggle",
  component: Toggle,
  tags: ["autodocs"],
  parameters: {
    docs: { description: { component: meta.description } },
  },
  argTypes: {
    variant: { control: "select", options: ["default", "outline"] },
    size: { control: "select", options: ["default", "sm", "lg"] },
    tone: { control: "select", options: TONES },
    surface: { control: "select", options: SURFACES },
    isDisabled: { control: "boolean" },
  },
  args: {
    "aria-label": "Toggle bold",
    children: <Bold />,
    onChange: fn(),
  },
} satisfies Meta<typeof Toggle>;

export default componentMeta;
type Story = StoryObj<typeof componentMeta>;

export const Default: Story = {};

export const Outline: Story = {
  args: { variant: "outline", "aria-label": "Toggle italic", children: <Italic /> },
};

export const WithText: Story = {
  render: (args) => (
    <Toggle {...args}>
      <Italic />
      Italic
    </Toggle>
  ),
  args: { "aria-label": undefined },
};

export const Disabled: Story = {
  args: { isDisabled: true },
};

export const Interactive: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole("button");
    await userEvent.click(toggle);
    expect(args.onChange).toHaveBeenCalledWith(true);
  },
};

export const OnSurface: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "On its tone's full color, tone + surface=\"solid\" keep the text, hover and pressed state in the surface's own colors.",
      },
    },
  },
  render: (args) => (
    <div data-testid="surface" className={`${brandSurface} flex gap-1 rounded-lg p-3`}>
      <Toggle {...args} tone="brand" surface="solid" aria-label="Toggle bold">
        <Bold />
      </Toggle>
      <Toggle tone="brand" surface="solid" aria-label="Toggle italic" defaultSelected>
        <Italic />
      </Toggle>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const text = getComputedStyle(canvas.getByTestId("surface")).color;
    const bold = canvas.getByRole("button", { name: "Toggle bold" });
    await userEvent.hover(bold);
    await expect(getComputedStyle(bold).color).toBe(text);
    const italic = canvas.getByRole("button", { name: "Toggle italic" });
    await expect(getComputedStyle(italic).color).toBe(text);
    await expect(italic).toHaveAttribute("data-surface", "solid");
  },
};
