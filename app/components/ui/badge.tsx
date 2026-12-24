import { cva, type VariantProps } from "class-variance-authority";
import React from "react";

import { cn } from "~/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground border-transparent",
        secondary: "bg-muted text-foreground border-transparent",
        info: "bg-teal/25 text-accent-light border-transparent",
      },
      // every badge is a pill now; kept as a no-op so `pill` call sites
      // still read sensibly
      pill: {
        true: "",
        false: "",
      },
    },
    defaultVariants: {
      variant: "default",
      pill: false,
    },
  },
);

export interface BadgeProps
  extends
    React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, pill, ...props }: BadgeProps) {
  return (
    <div
      className={cn(badgeVariants({ variant, pill }), className)}
      {...props}
    />
  );
}

export { Badge };
