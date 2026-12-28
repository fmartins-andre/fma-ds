import type { Meta, StoryObj } from "@storybook/react-vite";
import { BuildingIcon, CalendarClockIcon, HashIcon, MapPinIcon } from "lucide-react";
import { expect } from "storybook/test";
import { Badge } from "@/core/badge/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/card/card";
import { toneVariants } from "@/lib/tone";
import { colorVar, contrastRatio, resolveColor } from "../../../.storybook/color-helpers";
import { withSpotlightTheme } from "../../../.storybook/spotlight-theme";
import {
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
} from "./description-list";
import meta from "./meta.json";

const componentMeta = {
  title: "ds/DescriptionList",
  component: DescriptionList,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    docs: { description: { component: meta.description } },
  },
  argTypes: {
    layout: { control: "radio", options: ["inline", "stacked"] },
    divided: { control: "boolean" },
  },
} satisfies Meta<typeof DescriptionList>;

export default componentMeta;
type Story = StoryObj<typeof componentMeta>;

/** Inline: a summary with values at the end of each row. */
export const Default: Story = {
  render: (args) => (
    <DescriptionList {...args} className="w-72">
      <DescriptionItem>
        <DescriptionTerm>Valor mensal</DescriptionTerm>
        <DescriptionDetails>R$ 189,90</DescriptionDetails>
      </DescriptionItem>
      <DescriptionItem>
        <DescriptionTerm>Valor anual</DescriptionTerm>
        <DescriptionDetails>R$ 2.278,80</DescriptionDetails>
      </DescriptionItem>
      <DescriptionItem>
        <DescriptionTerm>Validade</DescriptionTerm>
        <DescriptionDetails>
          <Badge variant="soft">12 meses</Badge>
        </DescriptionDetails>
      </DescriptionItem>
    </DescriptionList>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("term")).toHaveLength(3);
    await expect(canvas.getAllByRole("definition")[0]).toHaveTextContent("R$ 189,90");
  },
};

/** `divided` adds rules between rows, for longer summaries. */
export const Divided: Story = {
  render: () => (
    <DescriptionList divided className="w-72">
      <DescriptionItem>
        <DescriptionTerm>Subtotal</DescriptionTerm>
        <DescriptionDetails>R$ 179,00</DescriptionDetails>
      </DescriptionItem>
      <DescriptionItem>
        <DescriptionTerm>Cashback aplicado</DescriptionTerm>
        <DescriptionDetails className="text-success-text">− R$ 30,00</DescriptionDetails>
      </DescriptionItem>
      <DescriptionItem>
        <DescriptionTerm className="font-medium text-foreground">Total</DescriptionTerm>
        <DescriptionDetails className="text-base font-semibold">R$ 149,00</DescriptionDetails>
      </DescriptionItem>
    </DescriptionList>
  ),
};

/** Stacked, two columns, with icons: the details of a record. */
export const Stacked: Story = {
  render: () => (
    <Card className="w-96">
      <CardHeader>
        <CardTitle>Contrato de serviço</CardTitle>
      </CardHeader>
      <CardContent>
        <DescriptionList layout="stacked" className="sm:grid-cols-2">
          <DescriptionItem>
            <DescriptionTerm>
              <CalendarClockIcon />
              Vencimento
            </DescriptionTerm>
            <DescriptionDetails>14/03/2027</DescriptionDetails>
          </DescriptionItem>
          <DescriptionItem>
            <DescriptionTerm>
              <HashIcon />
              Número de série
            </DescriptionTerm>
            <DescriptionDetails className="truncate">4F3A9C0B21E87D65</DescriptionDetails>
          </DescriptionItem>
          <DescriptionItem>
            <DescriptionTerm>
              <BuildingIcon />
              CNPJ
            </DescriptionTerm>
            <DescriptionDetails>12.345.678/0001-99</DescriptionDetails>
          </DescriptionItem>
          <DescriptionItem>
            <DescriptionTerm>
              <MapPinIcon />
              Cidade
            </DescriptionTerm>
            <DescriptionDetails>Porto Alegre – RS</DescriptionDetails>
          </DescriptionItem>
        </DescriptionList>
      </CardContent>
    </Card>
  ),
  play: async ({ canvas }) => {
    const terms = canvas.getAllByRole("term");
    const details = canvas.getAllByRole("definition");
    await expect(terms).toHaveLength(4);
    await expect(details[0]).toHaveTextContent("14/03/2027");
  },
};

function Facts({ label }: { label: string }) {
  return (
    <DescriptionList aria-label={label}>
      <DescriptionItem>
        <DescriptionTerm>Due</DescriptionTerm>
        <DescriptionDetails>Jan 10</DescriptionDetails>
      </DescriptionItem>
    </DescriptionList>
  );
}

/**
 * On a solid spotlight the terms and values read in the band's ink; a surface with its own
 * background inside the band keeps the usual colors.
 */
export const ShouldReadTermsInSpotlightInk: Story = {
  tags: ["!autodocs"],
  decorators: [withSpotlightTheme],
  render: () => (
    <div data-spotlight data-testid="band" className={`${toneVariants.primary} grid gap-3 p-4`}>
      <Facts label="On the band" />
      <div className="bg-card p-2">
        <Facts label="On a card" />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const band = canvasElement.querySelector<HTMLElement>("[data-testid=band]");
    const [onBand, onCard] = Array.from(canvasElement.querySelectorAll("dt"));
    if (!band || !onBand || !onCard) throw new Error();
    const color = (el: Element) => resolveColor(getComputedStyle(el).color);
    await expect(color(onBand)).not.toBe(resolveColor(colorVar(onBand, "--muted-foreground")));
    await expect(
      contrastRatio(getComputedStyle(onBand).color, colorVar(band, "--spotlight-tone")),
    ).toBeGreaterThanOrEqual(4.5);
    await expect(color(onCard)).toBe(resolveColor(colorVar(onCard, "--muted-foreground")));
    const [valueOnBand, valueOnCard] = Array.from(canvasElement.querySelectorAll("dd"));
    if (!valueOnBand || !valueOnCard) throw new Error();
    await expect(
      contrastRatio(getComputedStyle(valueOnBand).color, colorVar(band, "--spotlight-tone")),
    ).toBeGreaterThanOrEqual(4.5);
    await expect(color(valueOnCard)).toBe(resolveColor(colorVar(valueOnCard, "--foreground")));
  },
};
