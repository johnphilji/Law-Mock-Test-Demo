import Link from "next/link";
import Image from "next/image";
import { cn } from "@/utils/cn";

/** Width / height of the owl-and-book mark artwork. */
const MARK_RATIO = 384 / 251;

type Tone = "navy" | "gold" | "color" | "white";

/**
 * Educhase brand mark: the owl, cap and open book from the logo.
 * `size` is the mark's height in pixels.
 * Light backgrounds use the full-colour artwork (`tone="color"`, alias "navy");
 * dark backgrounds use the white-and-teal version (`tone="white"`, alias "gold").
 */
export function BrandMark({ size = 32, tone = "color", className }: { size?: number; tone?: Tone; className?: string }) {
  const onDark = tone === "white" || tone === "gold";
  const width = Math.round(size * MARK_RATIO);
  return (
    <Image
      src={onDark ? "/brand/educhase-mark-light.png" : "/brand/educhase-mark.png"}
      alt=""
      aria-hidden
      width={width}
      height={size}
      priority
      className={cn("shrink-0 select-none object-contain", className)}
      style={{ width, height: size }}
    />
  );
}

/** "Educhase" wordmark in the logo's two colours. */
export function Wordmark({ dark = false, className }: { dark?: boolean; className?: string }) {
  return (
    <span className={cn("font-display font-extrabold italic tracking-tight", className)}>
      <span className={dark ? "text-white" : "text-brand-900"}>Edu</span>
      <span className={dark ? "text-accent-300" : "text-accent-500"}>chase</span>
    </span>
  );
}

/** Mark plus wordmark, optionally linked. */
export function BrandLogo({
  href,
  size = 32,
  tone,
  subtitle,
  dark = false,
  className,
}: {
  href?: string;
  size?: number;
  tone?: Tone;
  subtitle?: string;
  dark?: boolean;
  className?: string;
}) {
  const inner = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark size={size} tone={tone ?? (dark ? "white" : "color")} />
      <span className="flex flex-col leading-none">
        <Wordmark dark={dark} className={size >= 36 ? "text-xl" : "text-lg"} />
        {subtitle && (
          <span className={cn("mt-1 text-[10px] font-semibold uppercase tracking-[0.16em]", dark ? "text-brand-200" : "text-muted-foreground")}>
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
  return href ? (
    <Link href={href} className="inline-flex" aria-label="Educhase home">
      {inner}
    </Link>
  ) : (
    inner
  );
}
