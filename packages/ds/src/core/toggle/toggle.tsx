import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { type ToggleButtonProps, ToggleButton as TogglePrimitive } from "react-aria-components";
import { type Surface, type Tone, toneSurface, toneVariants } from "@/lib/tone";

const toggleVariants = cva(
  [
    toneVariants.neutral,
    "group/toggle inline-flex items-center justify-center gap-1 rounded-lg text-sm font-medium whitespace-nowrap transition-all outline-none hover:bg-(--tone-hover) hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 aria-pressed:bg-accent aria-pressed:text-accent-foreground data-[state=on]:bg-accent data-[state=on]:text-accent-foreground dark:aria-invalid:ring-destructive/40 data-selected:bg-accent data-selected:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ],
  {
    variants: {
      variant: {
        default: "bg-transparent",
        outline: "border border-input bg-transparent",
      },
      size: {
        default:
          "h-8 min-w-8 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        sm: "h-7 min-w-7 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-9 min-w-9 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

// On a surface of its tone, text, hover and pressed come from the tone variables (toneSurface
// reassigns them) instead of the page's --foreground and --accent.
const onSurface =
  "text-(color:--tone-text) hover:text-(color:--tone-text) aria-pressed:bg-(--tone-soft-hover) aria-pressed:text-(color:--tone-text) data-[state=on]:bg-(--tone-soft-hover) data-[state=on]:text-(color:--tone-text) data-selected:bg-(--tone-soft-hover) data-selected:text-(color:--tone-text)";

function Toggle({
  className,
  variant = "default",
  size = "default",
  tone = "neutral",
  surface = "page",
  ...props
}: ToggleButtonProps &
  VariantProps<typeof toggleVariants> & {
    /** The tone variables it reads; on a surface, the surface's own tone. */
    tone?: Tone;
    /** What it sits on: the page (default), or the full color or soft of its own tone. */
    surface?: Surface;
  }) {
  return (
    <TogglePrimitive
      data-slot="toggle"
      data-tone={tone}
      data-surface={surface}
      className={cn(
        toggleVariants({ variant, size }),
        toneVariants[tone],
        surface !== "page" && [toneSurface[surface], onSurface],
        className,
      )}
      {...props}
    />
  );
}

export { Toggle, toggleVariants };
