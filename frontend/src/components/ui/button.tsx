/**
 * Reusable Button component.
 *
 * Uses class-variance-authority for variant management.
 * All buttons in the application should use this component.
 */
"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/utils/cn";

const buttonVariants = cva(
  // Base styles
  [
    "inline-flex items-center justify-center gap-2",
    "font-display font-medium tracking-[-0.01em] whitespace-nowrap select-none",
    "transition-[background-color,border-color,color,box-shadow,transform] duration-150 active:translate-y-px",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600",
    "disabled:pointer-events-none disabled:opacity-50",
    "cursor-pointer",
  ].join(" "),
  {
    variants: {
      variant: {
        primary:
          "bg-accent-700 text-white shadow-[0_0_20px_rgb(9_198_130/0.28)] hover:bg-accent-600 hover:shadow-[0_0_26px_rgb(9_198_130/0.42)] active:bg-accent-800",
        secondary: "bg-accent-50 text-accent-800 ring-1 ring-inset ring-accent-200 hover:bg-accent-100 active:bg-accent-200",
        outline: "border border-stone-300 bg-white text-brand-950 hover:border-accent-500 hover:text-accent-800 active:bg-accent-50",
        ghost: "bg-transparent text-foreground hover:bg-muted active:bg-brand-50",
        danger: "bg-danger-600 text-white shadow-[0_1px_2px_rgb(138_4_26/0.25)] hover:bg-danger-700 active:bg-danger-800",
        "danger-outline": "border border-danger-300 bg-white text-danger-600 hover:bg-danger-50 active:bg-danger-100",
        link: "text-brand-700 underline-offset-4 hover:underline p-0 h-auto",
      },
      size: {
        sm: "h-8 px-3.5 text-xs rounded-full",
        md: "h-9 px-4.5 text-sm rounded-full",
        lg: "h-11 px-6 text-[15px] rounded-full",
        xl: "h-12 px-7 text-base rounded-full",
        icon: "h-9 w-9 rounded-full",
        "icon-sm": "h-8 w-8 rounded-full",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading, disabled, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <svg
            className="h-4 w-4 animate-spin"
            viewBox="0 0 24 24"
            fill="none"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
        )}
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
