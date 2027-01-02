import { cn } from "@/utils/cn";
import { Ripples } from "@/components/ui/motion";

/**
 * Decorative background textures (light bands, dot grid, radar rings with a
 * sweeping arc and an orbiting dot, grain), matching the home page hero.
 * Place inside a positioned container with `isolation: isolate` (e.g. `relative isolate`
 * or `.hero-navy`); everything sits at z-index -10 and ignores pointer events.
 */
export function Textures({
  tone = "light",
  rings = "left",
  ringSize = 820,
  dots = true,
  className,
}: {
  tone?: "light" | "dark";
  rings?: "left" | "right" | "center" | "none";
  ringSize?: number;
  dots?: boolean;
  className?: string;
}) {
  const dark = tone === "dark";
  const ringPos =
    rings === "left"
      ? "left-0 top-0 -translate-x-[38%] -translate-y-[32%]"
      : rings === "right"
        ? "right-0 top-0 translate-x-[38%] -translate-y-[32%]"
        : "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2";
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)}>
      {!dark && (
        <div className="absolute inset-0 bg-[radial-gradient(900px_520px_at_18%_18%,rgb(9_198_130/0.14),transparent_70%),radial-gradient(760px_460px_at_88%_70%,rgb(9_198_130/0.08),transparent_70%)]" />
      )}
      {dark && <div className="ambient-blob is-dark drift-b absolute -bottom-1/2 -right-1/4 aspect-square w-[70%]" />}
      <div className={cn("absolute inset-0", dark ? "texture-grain-dark" : "texture-grain")} />
      <div className={cn("absolute inset-0", dark ? "texture-beams-dark" : "texture-beams")} />
      {dots && <div className={cn("absolute inset-0 hidden sm:block", dark ? "texture-dots-dark" : "texture-dots")} />}
      {rings !== "none" && (
        <div className={cn("absolute", ringPos)} style={{ width: ringSize, height: ringSize }}>
          <div className={cn("absolute inset-0 opacity-50", dark ? "radar-rings" : "radar-rings-light")} />
          <Ripples tone={dark ? "dark" : "light"} count={5} duration={12} className="inset-0" />
          <div
            className={cn(
              "absolute inset-[30%] rounded-full border bg-[radial-gradient(circle,rgb(9_198_130/0.12),transparent_65%)]",
              dark ? "border-accent-400/30" : "border-accent-500/25",
            )}
          />
          <div className="radar-sweep absolute inset-[30%]" />
          <div className="radar-orbit absolute inset-[18%]">
            <span className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-500 shadow-[0_0_12px_#09c682]" />
          </div>
        </div>
      )}
    </div>
  );
}
