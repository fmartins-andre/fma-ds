"use client";

import { cn } from "cn";
import { XIcon } from "lucide-react";
import * as React from "react";
import {
  Dialog as DialogPrimitive,
  type DialogProps as DialogPrimitiveProps,
  DialogTrigger as DialogTriggerPrimitive,
  type DialogTriggerProps as DialogTriggerPrimitiveProps,
  Heading,
  ModalOverlay as ModalOverlayPrimitive,
  type ModalOverlayProps as ModalOverlayPrimitiveProps,
  Modal as ModalPrimitive,
} from "react-aria-components";
import { Button } from "@/core/button/button";
import { type DictionaryNamespace, useFmaMessages } from "@/lib/i18n/i18n";
import { type Tone, toneVariants } from "@/lib/tone";
import { type SpotlightProps, spotlightAttr } from "@/styles/spotlight/spotlight-props";

type DialogConfig = {
  labels: {
    close: string;
  };
};

declare global {
  interface FmaNamespaces {
    dialog: DialogConfig;
  }
}

export const dialogEn: DictionaryNamespace<DialogConfig> = {
  labels: {
    close: "Close",
  },
};

/** Lets a spotlight `DialogHeader` show the close button, so it can take the header's tone. */
const DialogCloseContext = React.createContext(false);

function DialogTrigger({ ...props }: DialogTriggerPrimitiveProps) {
  return <DialogTriggerPrimitive data-slot="dialog-trigger" {...props} />;
}

function DialogClose({
  className,
  variant = "outline",
  size = "default",
  ...props
}: React.ComponentProps<typeof Button>) {
  return (
    <Button
      slot="close"
      data-slot="dialog-close"
      variant={variant}
      size={size}
      className={cn(className)}
      {...props}
    />
  );
}

function DialogOverlay({
  className,
  children,
  ...props
}: Omit<ModalOverlayPrimitiveProps, "className" | "children"> & {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <ModalOverlayPrimitive
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 bg-black/10 duration-100 data-entering:animate-in data-entering:fade-in-0 data-exiting:animate-out data-exiting:fade-out-0 supports-backdrop-filter:backdrop-blur-xs",
        className,
      )}
      {...props}
    >
      {children}
    </ModalOverlayPrimitive>
  );
}

function Dialog({
  className,
  children,
  showCloseButton = true,
  isDismissable = true,
  ...props
}: Omit<ModalOverlayPrimitiveProps, "className" | "children"> &
  Pick<React.ComponentProps<typeof ModalPrimitive>, "isDismissable"> & {
    className?: string;
    /** Content, or a function of `{ close }` to close the dialog from an action. */
    children: DialogPrimitiveProps["children"];
    showCloseButton?: boolean;
  }) {
  const { labels } = useFmaMessages("dialog", dialogEn);
  return (
    <DialogOverlay isDismissable={isDismissable} {...props}>
      <ModalPrimitive
        data-slot="dialog-content"
        className={cn(
          "fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 duration-100 outline-none data-entering:animate-in data-entering:fade-in-0 data-entering:zoom-in-95 data-exiting:animate-out data-exiting:fade-out-0 data-exiting:zoom-out-95 sm:max-w-sm",
          className,
        )}
      >
        <DialogPrimitive
          data-slot="dialog"
          className="[display:inherit] [gap:inherit] outline-none has-[[data-slot=dialog-header][data-spotlight]:first-child]:[&>[data-slot=dialog-close]]:hidden"
        >
          {(renderProps) => (
            <DialogCloseContext value={showCloseButton}>
              {typeof children === "function" ? children(renderProps) : children}
              {showCloseButton && (
                <DialogClose variant="ghost" className="absolute top-2 right-2" size="icon-sm">
                  <XIcon />
                  <span className="sr-only">{labels.close}</span>
                </DialogClose>
              )}
            </DialogCloseContext>
          )}
        </DialogPrimitive>
      </ModalPrimitive>
    </DialogOverlay>
  );
}

/**
 * `spotlight` fills the header in `tone` (`primary` by default) when the theme asks for it, flush
 * with the dialog's top and sides when it is the first child; `spotlight="soft"` uses the tone's
 * light tint instead of its full color, and `spotlight="ghost"` keeps the dialog's background with
 * the gradient ending on that tint. Without a fill, nothing changes.
 */
function DialogHeader({
  className,
  spotlight = false,
  tone,
  ...props
}: React.ComponentProps<"div"> & SpotlightProps & { tone?: Tone }) {
  const { labels } = useFmaMessages("dialog", dialogEn);
  const showCloseButton = React.use(DialogCloseContext);
  return (
    <div
      data-slot="dialog-header"
      data-spotlight={spotlightAttr(spotlight)}
      className={cn(
        "group/dialog-header flex flex-col gap-2",
        spotlight && [
          "relative",
          toneVariants[tone ?? "primary"],
          "first:rounded-t-[calc(var(--radius-xl)*var(--spotlight-on,0))] first:-mx-[calc(var(--spacing)*4*var(--spotlight-on,0))] first:-mt-[calc(var(--spacing)*4*var(--spotlight-on,0))] first:p-[calc(var(--spacing)*4*var(--spotlight-on,0))] [&_[data-slot=dialog-description]]:text-[color-mix(in_oklab,currentColor_calc(var(--spotlight-on,0)*80%),var(--muted-foreground))]",
          // Room for the close button, which sits on the header's corner with or without fill (after first:p-, which cn would let win).
          showCloseButton && "first:pr-[calc(var(--spacing)*(8+4*var(--spotlight-on,0)))]",
        ],
        className,
      )}
      {...props}
    >
      {props.children}
      {spotlight && showCloseButton && (
        // Inside the header, the close button reads its tone; the dialog hides its own copy
        // when a spotlight header comes first, and this one is hidden when it doesn't.
        <DialogClose
          variant="ghost"
          size="icon-sm"
          className="absolute right-[calc(var(--spacing)*(2-4*(1-var(--spotlight-on,0))))] top-[calc(var(--spacing)*(2-4*(1-var(--spotlight-on,0))))] hidden text-[color:color-mix(in_oklab,var(--spotlight-tone-foreground)_calc(var(--spotlight-on,0)*100%),var(--tone-text))] hover:text-(color:--tone-text) aria-expanded:text-(color:--tone-text) group-first/dialog-header:inline-flex"
        >
          <XIcon />
          <span className="sr-only">{labels.close}</span>
        </DialogClose>
      )}
    </div>
  );
}

function DialogFooter({
  className,
  showCloseButton = false,
  sticky = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean;
  /**
   * Keeps it at the bottom while a long dialog scrolls, on an opaque surface. It
   * sticks past the dialog's padding, so it stays flush with the dialog's edge.
   */
  sticky?: boolean;
}) {
  const { labels } = useFmaMessages("dialog", dialogEn);
  return (
    <div
      data-slot="dialog-footer"
      data-sticky={sticky || undefined}
      className={cn(
        "-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end",
        sticky && "sticky -bottom-4 z-10 bg-[color-mix(in_oklab,var(--muted)_50%,var(--popover))]",
        className,
      )}
      {...props}
    >
      {children}
      {showCloseButton && <DialogClose variant="outline">{labels.close}</DialogClose>}
    </div>
  );
}

function DialogTitle({ className, ...props }: Omit<React.ComponentProps<typeof Heading>, "slot">) {
  return (
    <Heading
      slot="title"
      data-slot="dialog-title"
      className={cn("font-heading text-base leading-none font-medium", className)}
      {...props}
    />
  );
}

function DialogDescription({ className, ...props }: Omit<React.ComponentProps<"div">, "slot">) {
  return (
    <div
      data-slot="dialog-description"
      className={cn(
        "text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  type DialogPrimitiveProps,
  DialogTitle,
  DialogTrigger,
  type DialogTriggerPrimitiveProps,
};
