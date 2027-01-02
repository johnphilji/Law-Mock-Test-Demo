"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/utils/cn";

/**
 * Soft emerald glows that drift slowly behind the whole page. Fixed to the
 * viewport, so put it inside an element with `isolation: isolate`.
 */
export function AmbientGlow({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("ambient -z-10", className)}>
      <div className="ambient-blob drift-a" style={{ left: "-12vw", top: "-14vh", width: "58vw", height: "58vw" }} />
      <div className="ambient-blob is-mint drift-b" style={{ right: "-14vw", top: "12vh", width: "52vw", height: "52vw" }} />
      <div className="ambient-blob is-deep drift-c" style={{ left: "22vw", bottom: "-30vh", width: "64vw", height: "64vw" }} />
    </div>
  );
}

/**
 * Concentric rings rippling outward like water. Size and position it with
 * `className` / `style`; it fills that box.
 */
export function Ripples({
  count = 6,
  duration = 12,
  tone = "light",
  core = true,
  className,
  style,
}: {
  count?: number;
  duration?: number;
  tone?: "light" | "dark";
  core?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  // Pause the rings while they are off screen, so only visible ripples cost anything.
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => setVisible(entries.some((e) => e.isIntersecting)), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      aria-hidden
      className={cn("ripple-field", tone === "dark" && "is-dark", !visible && "is-paused", className)}
      style={style}
    >
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="ripple-ring"
          style={
            {
              animationDuration: `${duration}s`,
              animationDelay: `${(-duration * i) / count}s`,
              "--ripple-still": `${(i + 1) / count}`,
            } as CSSProperties
          }
        />
      ))}
      {core && <span className="ripple-core" />}
    </div>
  );
}
