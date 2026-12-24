import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion";
import { ChevronDownIcon } from "lucide-react";
import React from "react";

import { cn } from "~/lib/utils";

const Accordion = AccordionPrimitive.Root;

const AccordionItem = ({
  className,
  ref,
  ...props
}: AccordionPrimitive.Item.Props) => (
  <AccordionPrimitive.Item
    ref={ref}
    className={cn("border-b", className)}
    {...props}
  />
);

AccordionItem.displayName = "AccordionItem";

const AccordionTrigger = ({
  className,
  children,
  ref,
  ...props
}: AccordionPrimitive.Trigger.Props) => (
  <AccordionPrimitive.Header className="flex">
    <AccordionPrimitive.Trigger
      ref={ref}
      className={cn(
        "group font-heading flex flex-1 items-center justify-between py-5 text-left text-xl font-semibold transition-colors",
        className,
      )}
      {...props}
    >
      {children}
      <ChevronDownIcon className="text-primary size-5 shrink-0 transition-transform duration-500 group-data-panel-open:rotate-180" />
    </AccordionPrimitive.Trigger>
  </AccordionPrimitive.Header>
);

AccordionTrigger.displayName = "AccordionTrigger";

const AccordionContent = ({
  className,
  children,
  ref,
  ...props
}: AccordionPrimitive.Panel.Props) => (
  <AccordionPrimitive.Panel
    ref={ref}
    className="ease-standard h-[var(--accordion-panel-height)] overflow-hidden transition-[height] duration-600 data-ending-style:h-0 data-starting-style:h-0"
    {...props}
  >
    <div className={cn("pb-4", className)}>{children}</div>
  </AccordionPrimitive.Panel>
);

AccordionContent.displayName = "AccordionContent";

export { Accordion, AccordionContent, AccordionItem, AccordionTrigger };
