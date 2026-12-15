import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor } from "storybook/test";
import { Button } from "@/core/button/button";
import meta from "./meta.json";
import { Reveal } from "./reveal";

const componentMeta = {
  title: "ds/Reveal",
  component: Reveal,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    docs: { description: { component: meta.description } },
  },
  args: { isOpen: false },
} satisfies Meta<typeof Reveal>;

export default componentMeta;
type Story = StoryObj<typeof componentMeta>;

const regionOf = (canvasElement: HTMLElement) =>
  canvasElement.querySelector("[data-slot=reveal]") as HTMLElement;

// Open and settled: the opacity is the last thing to arrive.
const settled = (region: HTMLElement) =>
  waitFor(() => expect(getComputedStyle(region).opacity).toBe("1"));

/** Controlled by `isOpen`; closed, the content is out of the focus order and the accessibility tree. */
export const Default: Story = {
  render: function Example() {
    const [isOpen, setIsOpen] = useState(false);
    return (
      <div className="w-80">
        <Button variant="outline" onPress={() => setIsOpen((open) => !open)}>
          Toggle
        </Button>
        <Reveal isOpen={isOpen}>
          <div className="py-3">
            <Button size="sm">Archive</Button>
          </div>
        </Reveal>
      </div>
    );
  },
  play: async ({ canvas, canvasElement }) => {
    const region = regionOf(canvasElement);
    await expect(region).toHaveAttribute("inert");
    await expect(region).toHaveAttribute("aria-hidden", "true");
    await expect(canvas.queryByRole("button", { name: "Archive" })).toBeNull();

    const toggle = canvas.getByRole("button", { name: "Toggle" });
    await userEvent.click(toggle);
    await waitFor(() => expect(region).not.toHaveAttribute("inert"));
    await settled(region);
    await expect(canvas.getByRole("button", { name: "Archive" })).toBeVisible();
    await expect(getComputedStyle(region).transitionProperty).toContain("grid-template-rows");

    // Open, close and reopen before the first transition ends: it ends open.
    await userEvent.click(toggle);
    await userEvent.click(toggle);
    await waitFor(() => expect(region).not.toHaveAttribute("inert"));
    await settled(region);
  },
};

/** The content is the last one shown while it closes, even if it changes in the same render. */
export const KeepsContentWhileClosing: Story = {
  render: function Example() {
    const [count, setCount] = useState(0);
    return (
      <div className="w-80">
        <div className="flex gap-2">
          <Button variant="outline" onPress={() => setCount(3)}>
            Select 3
          </Button>
          <Button variant="outline" onPress={() => setCount(0)}>
            Clear
          </Button>
        </div>
        <Reveal isOpen={count > 0}>
          <p className="py-3 text-sm">{count} selected</p>
        </Reveal>
      </div>
    );
  },
  play: async ({ canvas, canvasElement }) => {
    const region = regionOf(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Select 3" }));
    await waitFor(() => expect(region).not.toHaveAttribute("inert"));
    await expect(region).toHaveTextContent("3 selected");

    await userEvent.click(canvas.getByRole("button", { name: "Clear" }));
    await waitFor(() => expect(region).toHaveAttribute("inert"));
    await expect(region).toHaveTextContent("3 selected");
  },
};

/**
 * A flex or grid parent puts its `gap` around a closed region too. The margin is in the
 * transition, so `-my-1.25 data-open:my-0` cancels the `gap-2.5` (2 × 5px) while closed.
 */
export const RemovesParentGap: Story = {
  render: function Example() {
    const [isOpen, setIsOpen] = useState(false);
    return (
      <div data-testid="parent" className="flex w-80 flex-col gap-2.5">
        <Button variant="outline" onPress={() => setIsOpen((open) => !open)}>
          Toggle
        </Button>
        <Reveal isOpen={isOpen} className="-my-1.25 data-open:my-0">
          <p className="rounded-lg bg-muted px-3 py-1.5 text-sm">A note that comes and goes.</p>
        </Reveal>
        <p data-testid="after" className="text-sm text-muted-foreground">
          Content below
        </p>
      </div>
    );
  },
  play: async ({ canvas, canvasElement }) => {
    const parent = canvas.getByTestId("parent");
    const toggle = canvas.getByRole("button", { name: "Toggle" });
    const gap = 10;
    const closed = toggle.offsetHeight + gap + canvas.getByTestId("after").offsetHeight;
    await expect(Math.abs(parent.getBoundingClientRect().height - closed)).toBeLessThan(1);

    await userEvent.click(toggle);
    await settled(regionOf(canvasElement));
    await expect(parent.getBoundingClientRect().height).toBeGreaterThan(closed + gap);
  },
};
