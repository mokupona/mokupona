import { CheckIcon } from "lucide-react";
import React from "react";

import { cn } from "~/lib/utils";

export type CheckboxProps = React.ComponentProps<"input">;

const Checkbox = ({ className, ref, ...props }: CheckboxProps) => (
  <span className="relative inline-flex size-5 shrink-0">
    <input
      type="checkbox"
      ref={ref}
      className={cn(
        "peer checked:bg-primary checked:border-primary border-input bg-card hover:border-foreground/70 focus-visible:outline-ring size-5 shrink-0 cursor-pointer appearance-none rounded-sm border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
    <CheckIcon className="text-primary-foreground pointer-events-none absolute inset-0 m-auto hidden size-4 peer-checked:block" />
  </span>
);

Checkbox.displayName = "Checkbox";

export { Checkbox };
