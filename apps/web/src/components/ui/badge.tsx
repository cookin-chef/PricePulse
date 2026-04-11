import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-green-500/20 text-green-400 border-green-500/30",
        buy: "border-transparent bg-green-500/20 text-green-400 border-green-500/30",
        outperform:
          "border-transparent bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
        overweight:
          "border-transparent bg-teal-500/20 text-teal-400 border-teal-500/30",
        neutral:
          "border-transparent bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
        secondary:
          "border-transparent bg-navy-700 text-muted-foreground",
        outline: "border-border text-muted-foreground",
        bucket1: "border-blue-500/30 bg-blue-500/10 text-blue-400",
        bucket2: "border-violet-500/30 bg-violet-500/10 text-violet-400",
        bucket3: "border-orange-500/30 bg-orange-500/10 text-orange-400",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
