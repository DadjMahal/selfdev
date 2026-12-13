"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/useT";

/**
 * Кнопка на шарі ліда: висоту задає `--ui-control-h` (44 px на дотику, 38 px із мишею),
 * тому розміри змінюють лише відступи й кегль, а не висоту.
 */
const buttonVariants = cva("ms-btn disabled:pointer-events-none", {
  variants: {
    variant: {
      primary: "ms-btn--primary",
      secondary: "ms-btn--outline",
      ghost: "ms-btn--ghost",
      danger: "bg-danger text-on-accent hover:opacity-90",
    },
    size: {
      sm: "px-3 text-xs",
      md: "",
      lg: "px-6 text-base",
      icon: "ms-btn--icon",
    },
  },
  defaultVariants: { variant: "primary", size: "md" },
});

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, asChild = false, loading = false, disabled, children, ...props },
  ref,
) {
  const t = useT();
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled ?? loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 aria-hidden="true" className="size-4 animate-spin" strokeWidth={1.5} />
          <span>{t.common.loading}</span>
        </>
      ) : (
        children
      )}
    </Comp>
  );
});
