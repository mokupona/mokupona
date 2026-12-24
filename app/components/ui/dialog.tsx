"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { XIcon } from "lucide-react";
import React from "react";

import { useText } from "~/features/site-text/site-text-context";
import { cn } from "~/lib/utils";

const Dialog = DialogPrimitive.Root;

const DialogTrigger = DialogPrimitive.Trigger;

const DialogClose = DialogPrimitive.Close;

const DialogOverlay = ({
  className,
  ref,
  ...props
}: DialogPrimitive.Backdrop.Props) => (
  <DialogPrimitive.Backdrop
    ref={ref}
    className={cn(
      "bg-ink-strong/60 fixed inset-0 z-50 transition-opacity duration-400 data-ending-style:opacity-0 data-starting-style:opacity-0",
      className,
    )}
    {...props}
  />
);
DialogOverlay.displayName = "DialogOverlay";

const DialogContent = ({
  className,
  overlayClassName,
  showClose = true,
  children,
  ref,
  ...props
}: DialogPrimitive.Popup.Props & {
  overlayClassName?: string;
  showClose?: boolean;
}) => (
  <DialogPrimitive.Portal>
    <DialogOverlay className={overlayClassName} />
    <DialogPrimitive.Popup
      ref={ref}
      className={cn(
        "bg-card ease-standard fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col gap-5 rounded-lg p-6 shadow-lg outline-hidden transition-[opacity,scale] duration-400 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 md:p-8",
        className,
      )}
      {...props}
    >
      {children}
      {showClose ? (
        <DialogPrimitive.Close className="text-muted-foreground hover:text-foreground focus-visible:ring-ring absolute top-4 right-4 rounded-sm p-1.5 transition-colors focus-visible:ring-2 focus-visible:outline-hidden">
          <XIcon className="size-5" />
          <CloseLabel />
        </DialogPrimitive.Close>
      ) : null}
    </DialogPrimitive.Popup>
  </DialogPrimitive.Portal>
);
DialogContent.displayName = "DialogContent";

function CloseLabel() {
  const t = useText();
  return <span className="sr-only">{t("site.a11y.closeDialog")}</span>;
}

const DialogTitle = ({
  className,
  ref,
  ...props
}: DialogPrimitive.Title.Props) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn("text-2xl tracking-tight", className)}
    {...props}
  />
);
DialogTitle.displayName = "DialogTitle";

const DialogDescription = ({
  className,
  ref,
  ...props
}: DialogPrimitive.Description.Props) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-muted-foreground text-sm", className)}
    {...props}
  />
);
DialogDescription.displayName = "DialogDescription";

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
};
