import type { Meta, StoryObj } from "@storybook/react-vite";
import { BanIcon, CheckIcon, PencilIcon } from "lucide-react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { Badge } from "@/core/badge/badge";
import { Button } from "@/core/button/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/card/card";
import {
  DescriptionDetails,
  DescriptionItem,
  DescriptionTerm,
} from "@/core/description-list/description-list";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/core/dialog/dialog";
import { Tooltip, TooltipTrigger } from "@/core/tooltip/tooltip";
import { withSpotlightTheme } from "../../../.storybook/spotlight-theme";
import meta from "./meta.json";
import {
  RecordHeader,
  RecordHeaderActions,
  RecordHeaderFacts,
  RecordHeaderFigure,
  RecordHeaderIdentity,
} from "./record-header";

const componentMeta = {
  title: "ds/RecordHeader",
  component: RecordHeader,
  tags: ["autodocs"],
  parameters: {
    docs: { description: { component: meta.description } },
  },
} satisfies Meta<typeof RecordHeader>;

export default componentMeta;
type Story = StoryObj<typeof componentMeta>;

function Facts() {
  return (
    <RecordHeaderFacts aria-label="Details">
      <DescriptionItem>
        <DescriptionTerm>Due</DescriptionTerm>
        <DescriptionDetails>Jan 10</DescriptionDetails>
      </DescriptionItem>
      <DescriptionItem>
        <DescriptionTerm>Payment</DescriptionTerm>
        <DescriptionDetails>Card</DescriptionDetails>
      </DescriptionItem>
      <DescriptionItem>
        <DescriptionTerm>Recurrence</DescriptionTerm>
        <DescriptionDetails>Monthly</DescriptionDetails>
      </DescriptionItem>
    </RecordHeaderFacts>
  );
}

function Actions() {
  return (
    <RecordHeaderActions>
      <TooltipTrigger>
        <Button variant="ghost" size="icon" aria-label="Edit">
          <PencilIcon />
        </Button>
        <Tooltip>Edit</Tooltip>
      </TooltipTrigger>
      <TooltipTrigger>
        <Button variant="ghost" size="icon" tone="success" aria-label="Mark as paid">
          <CheckIcon />
        </Button>
        <Tooltip>Mark as paid</Tooltip>
      </TooltipTrigger>
      <TooltipTrigger>
        <Button variant="ghost" size="icon" tone="destructive" aria-label="Cancel invoice">
          <BanIcon />
        </Button>
        <Tooltip>Cancel invoice</Tooltip>
      </TooltipTrigger>
    </RecordHeaderActions>
  );
}

function InvoiceDialog() {
  return (
    <DialogTrigger>
      <Button variant="outline">Open invoice</Button>
      <Dialog className="sm:max-w-2xl">
        <DialogHeader spotlight>
          <RecordHeader>
            <RecordHeaderIdentity>
              <DialogDescription>Invoice · ID c1</DialogDescription>
              <DialogTitle className="truncate text-lg">Ana Souza</DialogTitle>
            </RecordHeaderIdentity>
            <RecordHeaderFigure>
              $150.00
              <Badge variant="soft" tone="warning">
                Overdue
              </Badge>
            </RecordHeaderFigure>
            <Facts />
            <Actions />
          </RecordHeader>
        </DialogHeader>
      </Dialog>
    </DialogTrigger>
  );
}

const overlaps = (a: Element, b: Element) => {
  const r = a.getBoundingClientRect();
  const s = b.getBoundingClientRect();
  return r.left < s.right && s.left < r.right && r.top < s.bottom && s.top < r.bottom;
};

/**
 * The origin case: the detail of a record in a modal. Title and description come from the
 * dialog, so the modal is labelled by the record's name; the actions sit beside the close button.
 */
export const InDialog: Story = {
  decorators: [withSpotlightTheme],
  render: () => <InvoiceDialog />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Open invoice" }));
    const dialog = await within(document.body).findByRole("dialog", { name: "Ana Souza" });
    const close = within(dialog).getByRole("button", { name: "Close" });
    for (const name of ["Edit", "Mark as paid", "Cancel invoice"]) {
      await expect(overlaps(close, within(dialog).getByRole("button", { name }))).toBe(false);
    }
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(within(document.body).queryByRole("dialog")).toBeNull());
  },
};

/** At the top of a card, with the card's title. */
export const InCard: Story = {
  decorators: [withSpotlightTheme],
  render: () => (
    <Card className="w-full max-w-2xl">
      <CardHeader spotlight>
        <RecordHeader>
          <RecordHeaderIdentity>
            <span className="text-sm opacity-80">Order · #1042</span>
            <CardTitle className="text-lg">Bruno Lima</CardTitle>
          </RecordHeaderIdentity>
          <RecordHeaderFigure>
            $1,280.00
            <Badge variant="soft" tone="success">
              Paid
            </Badge>
          </RecordHeaderFigure>
          <Facts />
          <Actions />
        </RecordHeader>
      </CardHeader>
      <CardContent>Order items…</CardContent>
    </Card>
  ),
};

/** Without a key figure, the status sits beside the name. */
export const WithoutFigure: Story = {
  decorators: [withSpotlightTheme],
  render: () => (
    <Card className="w-full max-w-2xl">
      <CardHeader spotlight tone="info">
        <RecordHeader>
          <RecordHeaderIdentity>
            <span className="text-sm opacity-80">Ticket · #88</span>
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg">Login fails on mobile</CardTitle>
              <Badge variant="soft" tone="warning">
                Open
              </Badge>
            </div>
          </RecordHeaderIdentity>
          <Facts />
          <Actions />
        </RecordHeader>
      </CardHeader>
    </Card>
  ),
};

/** On a soft spotlight and in another tone. */
export const Spotlights: Story = {
  decorators: [withSpotlightTheme],
  render: () => (
    <div className="grid w-full max-w-2xl gap-4">
      {(
        [
          ["soft", "info"],
          [true, "destructive"],
        ] as const
      ).map(([spotlight, tone]) => (
        <Card key={tone}>
          <CardHeader spotlight={spotlight} tone={tone}>
            <RecordHeader>
              <RecordHeaderIdentity>
                <span className="text-sm opacity-80">Invoice · ID c1</span>
                <CardTitle className="text-lg">Ana Souza</CardTitle>
              </RecordHeaderIdentity>
              <RecordHeaderFigure>$150.00</RecordHeaderFigure>
              <Facts />
              <Actions />
            </RecordHeader>
          </CardHeader>
        </Card>
      ))}
    </div>
  ),
};

/** Without a spotlight fill the close button keeps its room beside the actions. */
export const ShouldClearCloseButtonWithoutFill: Story = {
  tags: ["!autodocs"],
  render: () => <InvoiceDialog />,
  play: InDialog.play,
};

/** The layout follows the block's own width: stacked when narrow, two columns when wide. */
export const ShouldStackInNarrowContainer: Story = {
  tags: ["!autodocs"],
  render: () => (
    <div className="grid gap-8">
      {["w-80", "w-[48rem]"].map((width) => (
        <div key={width} className={width} data-testid={width}>
          <RecordHeader>
            <RecordHeaderIdentity>
              <span>Invoice · ID c1</span>
              <span>Ana Souza</span>
            </RecordHeaderIdentity>
            <Actions />
          </RecordHeader>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [width, stacked] of [
      ["w-80", true],
      ["w-[48rem]", false],
    ] as const) {
      const box = within(canvas.getByTestId(width));
      const identity = box.getByText("Ana Souza").getBoundingClientRect();
      const action = box.getByRole("button", { name: "Edit" }).getBoundingClientRect();
      await expect(action.top >= identity.bottom).toBe(stacked);
    }
  },
};

/** Without a key figure the facts take the whole second row, under the identity. */
export const ShouldSpanFactsWithoutFigure: Story = {
  tags: ["!autodocs"],
  render: () => (
    <div className="w-[48rem]">
      <RecordHeader>
        <RecordHeaderIdentity>
          <span>Ticket · #88</span>
          <span>Login fails on mobile</span>
        </RecordHeaderIdentity>
        <Facts />
        <Actions />
      </RecordHeader>
    </div>
  ),
  play: async ({ canvas }) => {
    const identity = canvas.getByText("Login fails on mobile").getBoundingClientRect();
    const firstFact = canvas.getByText("Due").getBoundingClientRect();
    await expect(Math.abs(firstFact.left - identity.left)).toBeLessThan(2);
  },
};
