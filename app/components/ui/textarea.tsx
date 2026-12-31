import React from "react";

import { cn } from "~/lib/utils";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  ref?: React.Ref<HTMLTextAreaElement>;
}

const Textarea = ({ className, ref, ...props }: TextareaProps) => {
  return (
    <textarea
      className={cn(
        "placeholder:text-muted-foreground border-input bg-card text-foreground hover:border-foreground/70 aria-invalid:border-destructive focus-visible:border-ring focus-visible:inset-ring-ring flex min-h-24 w-full rounded-md border px-3.5 py-3 transition-colors focus-visible:inset-ring-1 focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
};

Textarea.displayName = "Textarea";

export { Textarea };
