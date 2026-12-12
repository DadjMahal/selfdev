import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Поверхня з шару ліда (`apps/web/src/styles/ms-ui.css`).
 * Варіанти відповідають `ms-card--*` із прототипу: hero — намір дня, ai — помічник,
 * quiet — тихий блок із числами.
 */
export type CardVariant = "default" | "hero" | "ai" | "quiet";

const cardVariant: Record<CardVariant, string> = {
  default: "ms-card",
  hero: "ms-card ms-card--hero",
  ai: "ms-card ms-card--ai",
  quiet: "ms-card ms-card--quiet",
};

export function Card({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { variant?: CardVariant }) {
  return <div className={cn(cardVariant[variant], className)} {...props} />;
}

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("ms-card-head", className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("ms-h2", className)} {...props} />;
}

export function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("ms-small", className)} {...props} />;
}

export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("ms-stack ms-stack--tight", className)} {...props} />;
}

export function CardFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("ms-inline", className)} {...props} />;
}
