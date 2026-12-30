import Link from "next/link";
import { BarChart3, BookOpenCheck, Check, Clock, Flag } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand";

const COPY = {
  login: {
    title: (
      <>
        Welcome back.
        <br />
        <span className="text-gradient-brand">Pick up where you left off.</span>
      </>
    ),
    text: "Your attempts, scores and in-progress tests are saved. Sign in to resume your next mock.",
  },
  register: {
    title: (
      <>
        Start practising
        <br />
        <span className="text-gradient-brand">like it&apos;s exam day.</span>
      </>
    ),
    text: "Create a free account in seconds, explore the test library and unlock every test for 30 days when you're ready.",
  },
};

const POINTS = [
  { icon: BookOpenCheck, title: "Built to the AIBE pattern", text: "100-question mocks across all 19 subjects" },
  { icon: Clock, title: "Real exam screen", text: "Timer, question palette and auto-submit" },
  { icon: Flag, title: "Mark for review", text: "Flag questions and revisit before you submit" },
  { icon: BarChart3, title: "Instant analysis", text: "Scores, accuracy and every answer explained" },
];

/** Branded left-hand panel shared by the sign-in and sign-up pages (desktop only). */
export function AuthShowcase({ variant }: { variant: "login" | "register" }) {
  const copy = COPY[variant];
  return (
    <aside className="hero-navy relative hidden overflow-hidden text-white lg:flex lg:w-[500px] lg:flex-col lg:justify-between lg:p-11 xl:w-[560px]">
      <div aria-hidden className="pointer-events-none absolute -right-32 top-1/3 h-96 w-96 rounded-full bg-accent-400/20 blur-[110px]" />
      <div className="relative">
        <BrandLogo href="/" size={38} dark />

        <h1 className="mt-16 font-display text-[2.4rem] font-extrabold leading-[1.1] tracking-tight">{copy.title}</h1>
        <p className="mt-5 max-w-md text-[15px] leading-relaxed text-brand-100/85">{copy.text}</p>

        <ul className="mt-10 grid gap-3">
          {POINTS.map((p) => (
            <li key={p.title} className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 backdrop-blur-sm">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-400/15 text-accent-300 ring-1 ring-accent-300/25">
                <p.icon className="h-5 w-5" />
              </span>
              <div>
                <div className="text-sm font-semibold">{p.title}</div>
                <div className="text-xs text-brand-200/85">{p.text}</div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative mt-10 flex items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-brand-200/80">
        <span className="inline-flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-400 text-brand-950">
            <Check className="h-3 w-3" strokeWidth={3.5} />
          </span>
          ₹49 for 30 days · no auto-renew
        </span>
        <Link href="/privacy" className="hover:text-white">
          Privacy
        </Link>
      </div>
    </aside>
  );
}
