import Link from "next/link";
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
    <aside className="hidden bg-[#1f1912] text-white lg:flex lg:w-[480px] lg:flex-col lg:justify-between lg:p-12 xl:w-[540px]">
      <div>
        <BrandLogo href="/" size={34} dark />
        <h1 className="mt-20 font-display text-[2.6rem] font-semibold leading-[1.1] tracking-[-0.015em]">{copy.title}</h1>
        <p className="mt-5 max-w-sm text-[16px] leading-[1.7] text-brand-100/80">{copy.text}</p>

        <dl className="mt-14 max-w-sm">
          {POINTS.map(([t, d]) => (
            <div key={t} className="border-t border-white/15 py-4">
              <dt className="font-semibold">{t}</dt>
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
    </aside>
  );
}
