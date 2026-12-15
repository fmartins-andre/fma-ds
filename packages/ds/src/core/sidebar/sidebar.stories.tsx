import type { Meta, StoryObj } from "@storybook/react-vite";
import { HomeIcon, SettingsIcon } from "lucide-react";
import { RouterProvider } from "react-aria-components";
import { expect, fn, userEvent, within } from "storybook/test";
import { isTransparentImage, resolveColor } from "../../../.storybook/color-helpers";
import { withSpotlightTheme } from "../../../.storybook/spotlight-theme";
import meta from "./meta.json";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "./sidebar";

// Composed as one example rather than one story per sub-part — this is a
// compound component (provider + many slot pieces), not a single primitive.
const componentMeta = {
  title: "ds/Sidebar",
  component: SidebarProvider,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
    docs: { description: { component: meta.description } },
  },
} satisfies Meta<typeof SidebarProvider>;

export default componentMeta;
type Story = StoryObj<typeof componentMeta>;

export const Default: Story = {
  parameters: {
    docs: {
      description: {
        story: "A full provider + sidebar + inset composition, with a trigger to collapse it.",
      },
    },
  },
  render: () => (
    <SidebarProvider className="h-96">
      <Sidebar>
        <SidebarHeader>fma-ds</SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Navigation</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton isActive>
                    <HomeIcon />
                    <span>Home</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton>
                    <SettingsIcon />
                    <span>Settings</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>v0.1.0</SidebarFooter>
      </Sidebar>
      <SidebarInset className="p-4">
        <SidebarTrigger />
        <p className="mt-4 text-sm text-muted-foreground">Page content goes here.</p>
      </SidebarInset>
    </SidebarProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole("button", { name: /toggle sidebar/i });
    await userEvent.click(trigger);
    expect(trigger).toBeVisible();
  },
};

const navigate = fn();

/** `isInactive` keeps an item visible and focusable, but it goes nowhere. */
export const InactiveItem: Story = {
  // The router only lets the play function assert on navigation; an app has its own.
  decorators: [
    (Story) => (
      <RouterProvider navigate={navigate}>
        <Story />
      </RouterProvider>
    ),
  ],
  render: () => (
    <SidebarProvider className="h-96">
      <Sidebar>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Navigation</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton href="/home">
                    <HomeIcon />
                    <span>Home</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton href="/billing" isInactive>
                    <SettingsIcon />
                    <span>Billing</span>
                  </SidebarMenuButton>
                  <SidebarMenuSub>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton href="/plans" isInactive>
                        <span>Plans</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  </SidebarMenuSub>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset className="p-4">
        <p className="text-sm text-muted-foreground">Page content goes here.</p>
      </SidebarInset>
    </SidebarProvider>
  ),
  play: async ({ canvasElement }) => {
    navigate.mockClear();
    const canvas = within(canvasElement);
    const billing = canvas.getByRole("button", { name: "Billing" });
    const plans = canvas.getByRole("button", { name: "Plans" });
    for (const item of [billing, plans]) {
      await expect(item).toHaveAttribute("aria-disabled", "true");
      await expect(item).not.toHaveAttribute("href");
      await expect(getComputedStyle(item).pointerEvents).not.toBe("none");
      await userEvent.click(item);
    }

    canvas.getByRole("link", { name: "Home" }).focus();
    await userEvent.tab();
    await expect(billing).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    await userEvent.tab();
    await expect(plans).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(navigate).not.toHaveBeenCalled();
  },
};

/**
 * Wide content (a table) scrolls inside the inset instead of widening the page. The table is
 * wider than the room beside the sidebar but narrower than the whole provider: that's when the
 * inset's `min-width: auto` pushed the page sideways.
 */
export const ShouldKeepWideContentInsideTheInset: Story = {
  tags: ["!autodocs"],
  render: () => (
    <SidebarProvider className="h-64 w-[720px] min-h-0" data-testid="provider">
      <Sidebar collapsible="none">
        <SidebarContent />
      </Sidebar>
      <SidebarInset className="p-4">
        <div className="flex flex-col">
          <div className="overflow-x-auto" data-testid="scroller">
            <table className="table-fixed" style={{ width: 600 }}>
              <colgroup>
                <col style={{ width: 300 }} />
                <col style={{ width: 300 }} />
              </colgroup>
              <tbody>
                <tr>
                  <td>Wide column</td>
                  <td>Another wide column</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  ),
  play: async ({ canvas }) => {
    const provider = canvas.getByTestId("provider");
    const scroller = canvas.getByTestId("scroller");
    await expect(provider.scrollWidth).toBe(provider.clientWidth);
    await expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth);
  },
};

/**
 * `spotlight` fills the panel when the theme asks for it (`spotlight.fill`): in the sidebar's own
 * colors by default, or in a `tone`, fading the texture toward the top.
 */
export const Spotlight: Story = {
  decorators: [withSpotlightTheme],
  render: () => (
    <div className="flex h-96 gap-4">
      {([undefined, "brand"] as const).map((tone) => (
        <SidebarProvider
          key={tone ?? "default"}
          className="relative h-96 min-h-0 w-64 overflow-hidden"
        >
          <Sidebar spotlight tone={tone} className="absolute">
            <SidebarHeader>fma-ds</SidebarHeader>
            <SidebarContent>
              <SidebarGroup>
                <SidebarGroupLabel>Navigation</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    <SidebarMenuItem>
                      <SidebarMenuButton isActive>
                        <HomeIcon />
                        <span>Home</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            </SidebarContent>
          </Sidebar>
        </SidebarProvider>
      ))}
    </div>
  ),
  play: async () => {
    const inner = document.querySelectorAll<HTMLElement>("[data-slot=sidebar-inner]");
    await expect(inner).toHaveLength(2);
    for (const el of inner) {
      await expect(el).toHaveAttribute("data-spotlight");
      await expect(isTransparentImage(getComputedStyle(el).backgroundImage)).toBe(false);
    }
    // Without a tone the fill is the sidebar's own color; with one, it is the tone's.
    await expect(resolveColor(getComputedStyle(inner[0]).color)).toBe(
      resolveColor(
        getComputedStyle(document.documentElement).getPropertyValue("--sidebar-foreground"),
      ),
    );
    await expect(resolveColor(getComputedStyle(inner[1]).color)).not.toBe(
      resolveColor(getComputedStyle(inner[0]).color),
    );
  },
};

// @ts-expect-error `spotlight="soft"` needs a `tone`: the sidebar's own colors have no soft tint.
const softWithoutTone = () => <Sidebar spotlight="soft" />;
void softWithoutTone;

/**
 * `spotlight="soft"` with a `tone` fills the panel with the tone's light tint, mixed over the
 * sidebar's background; its gradient still ends toward black or white.
 */
export const Soft: Story = {
  decorators: [withSpotlightTheme],
  render: () => (
    <SidebarProvider className="relative h-96 min-h-0 w-64 overflow-hidden">
      <Sidebar spotlight="soft" tone="primary" className="absolute">
        <SidebarHeader>fma-ds</SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Navigation</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton isActive>
                    <HomeIcon />
                    <span>Home</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  ),
  play: async () => {
    const inner = document.querySelector<HTMLElement>("[data-slot=sidebar-inner]");
    if (!inner) throw new Error();
    await expect(inner).toHaveAttribute("data-spotlight", "soft");
    await expect(isTransparentImage(getComputedStyle(inner).backgroundImage)).toBe(false);
  },
};

/** Without a spotlight fill in the theme, `spotlight` changes nothing about the panel. */
export const ShouldNotChangeWithoutFill: Story = {
  tags: ["!autodocs"],
  render: () => (
    <div className="flex gap-4">
      {[false, true].map((spotlight) => (
        <SidebarProvider key={String(spotlight)} className="relative h-64 min-h-0 w-64">
          <Sidebar spotlight={spotlight} variant="floating" className="absolute">
            <SidebarContent />
          </Sidebar>
        </SidebarProvider>
      ))}
    </div>
  ),
  play: async () => {
    const [without, withSpotlight] = [
      ...document.querySelectorAll<HTMLElement>("[data-slot=sidebar-inner]"),
    ].map((el) => {
      const s = getComputedStyle(el);
      return {
        values: [s.borderRadius, s.borderWidth, s.backgroundColor, resolveColor(s.color)],
        image: s.backgroundImage,
      };
    });
    await expect(withSpotlight.values).toEqual(without.values);
    await expect(isTransparentImage(withSpotlight.image)).toBe(true);
  },
};

/** The Rail sits where it always did, with or without `spotlight` (floating/inset have padding). */
export const ShouldKeepRailPositionWithSpotlight: Story = {
  tags: ["!autodocs"],
  render: () => (
    <div className="flex gap-4">
      {(["floating", "inset"] as const).flatMap((variant) =>
        [false, true].map((spotlight) => (
          <SidebarProvider
            key={`${variant}-${spotlight}`}
            className="relative h-64 min-h-0 w-64"
            data-testid={`${variant}-${spotlight}`}
          >
            <Sidebar spotlight={spotlight} variant={variant} className="absolute">
              <SidebarContent />
              <SidebarRail />
            </Sidebar>
          </SidebarProvider>
        )),
      )}
    </div>
  ),
  play: async ({ canvas }) => {
    const rail = (id: string) => {
      const el = canvas.getByTestId(id).querySelector("[data-slot=sidebar-rail]");
      if (!el) throw new Error();
      const r = el.getBoundingClientRect();
      const host = canvas.getByTestId(id).getBoundingClientRect();
      return [r.left - host.left, r.top - host.top, r.width, r.height];
    };
    for (const variant of ["floating", "inset"]) {
      await expect(rail(`${variant}-true`)).toEqual(rail(`${variant}-false`));
    }
  },
};
