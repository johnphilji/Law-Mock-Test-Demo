import Link from "next/link";
import { Scale } from "lucide-react";
import { cn } from "@/utils/cn";

/**
 * Panther Law Prep brand mark: a scales-of-justice glyph on a tile.
 * `tone="gold"` is the gold tile used on dark (navy) backgrounds,
 * `tone="navy"` the navy tile used on light backgrounds.
 */
export function BrandMark({ size = 32, tone = "navy", className }: { size?: number; tone?: "navy" | "gold"; className?: string }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-md",
        tone === "gold" ? "bg-accent-500 text-brand-900" : "bg-brand-800 text-accent-400",
        className,
      )}
    >
      <Scale style={{ width: size * 0.58, height: size * 0.58 }} strokeWidth={2.1} />
    </span>
  );
}

/** Mark plus wordmark, optionally linked. */
export function BrandLogo({
  href,
  size = 32,
  tone = "navy",
  subtitle,
  dark = false,
  className,
}: {
  href?: string;
  size?: number;
  tone?: "navy" | "gold";
  subtitle?: string;
  dark?: boolean;
  className?: string;
}) {
  const inner = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark size={size} tone={tone} />
      <span className="flex flex-col leading-none">
        <span className={cn("font-semibold tracking-tight", size >= 36 ? "text-lg" : "text-base", dark ? "text-white" : "text-brand-900")}>
          Panther Law Prep
        </span>
        {subtitle && (
          <span className={cn("mt-1 text-[10px] font-medium uppercase tracking-[0.14em]", dark ? "text-brand-300" : "text-muted-foreground")}>
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
  return href ? (
    <Link href={href} className="inline-flex">
      {inner}
    </Link>
  ) : (
    inner
  );
}
