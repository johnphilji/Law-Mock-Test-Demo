import Link from "next/link";
import { Textures } from "@/components/ui/textures";
import { BrandLogo } from "@/components/ui/brand";
import { LOWEST_PLAN_PRICE_PAISE } from "@/lib/constants";

const COPY = {
  login: {
    title: "Welcome back.",
    text: "Your attempts, scores and any test in progress are saved. Sign in to carry on where you left off.",
  },
  register: {
    title: "Start preparing for the AIBE.",
    text: "Create a free account, look through the test series, and unlock every test for 30 or 90 days when you're ready.",
  },
};

const POINTS = [
  ["Full mock tests", "100 questions across all 19 subjects"],
  ["A real exam screen", "Timer, question palette and auto-submit"],
  ["Detailed results", "Scores, accuracy and every answer explained"],
];

/** Branded left-hand panel shared by the sign-in and sign-up pages (desktop only). */
export function AuthShowcase({ variant }: { variant: "login" | "register" }) {
  const copy = COPY[variant];
  return (
    <aside className="hidden p-3 lg:flex lg:w-[500px] xl:w-[560px]">
      <div className="hero-navy flex w-full flex-col justify-between rounded-[32px] p-12 text-white">
      <Textures tone="dark" rings="left" ringSize={700} className="rounded-[32px]" />
      <div>
        <BrandLogo href="/" size={34} dark />
        <h1 className="mt-20 font-display text-[2.6rem] font-bold leading-[1.05] tracking-[-0.04em]">{copy.title}</h1>
        <p className="mt-5 max-w-sm text-[16px] leading-[1.7] text-brand-100/80">{copy.text}</p>

        <dl className="mt-12 max-w-sm space-y-2.5">
          {POINTS.map(([t, d]) => (
            <div key={t} className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5 backdrop-blur-sm">
              <dt className="flex items-center gap-2 font-display font-semibold tracking-[-0.01em]">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-400 shadow-[0_0_8px_#09c682]" />
                {t}
              </dt>
              <dd className="mt-0.5 text-sm text-brand-100/70">{d}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex items-center justify-between gap-4 text-xs text-brand-100/60">
        <span>From ₹{LOWEST_PLAN_PRICE_PAISE / 100} · no auto-renewal</span>
        <span className="flex gap-4">
          <Link href="/privacy" className="hover:text-white">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-white">
            Terms
          </Link>
        </span>
      </div>
      </div>
    </aside>
  );
}
