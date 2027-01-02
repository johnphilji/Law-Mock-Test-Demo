"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, Check, ChevronDown, Clock, Flag, LayoutGrid, Menu, Timer, X } from "lucide-react";
import { BrandLogo, BrandMark, Wordmark } from "@/components/ui/brand";
import { PLANS } from "@/lib/constants";
import { AmbientGlow, Ripples } from "@/components/ui/motion";

const rupees = (paise: number) => `₹${paise / 100}`;
const [SHORT_PLAN, LONG_PLAN] = PLANS;
const FROM_PRICE = rupees(Math.min(...PLANS.map((p) => p.pricePaise)));

const NAV = [
  { href: "#library", label: "Test series" },
  { href: "#syllabus", label: "Syllabus" },
  { href: "#exam", label: "Exam screen" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
];

/** The 19 subjects of the AIBE syllabus. */
const SUBJECTS = [
  "Constitutional Law",
  "Criminal Law (BNS / IPC)",
  "Criminal Procedure (BNSS / CrPC)",
  "Code of Civil Procedure",
  "Law of Evidence (BSA)",
  "Alternative Dispute Resolution",
  "Family Law",
  "Public Interest Litigation",
  "Administrative Law",
  "Professional Ethics",
  "Company Law",
  "Environmental Law",
  "Cyber Law",
  "Labour & Industrial Laws",
  "Law of Torts, MV Act & Consumer Protection",
  "Law relating to Taxation",
  "Contract, Specific Relief, Property & NI Act",
  "Land Acquisition",
  "Intellectual Property Laws",
];

const FAQS = [
  {
    q: "What happens when my access ends?",
    a: `Your account and past scores stay saved; only the tests lock. Buy again whenever you like: ${rupees(SHORT_PLAN.pricePaise)} for ${SHORT_PLAN.durationDays} days or ${rupees(LONG_PLAN.pricePaise)} for ${LONG_PLAN.durationDays} days. Nothing renews or charges you automatically.`,
  },
  {
    q: "Is Educhase affiliated with the Bar Council of India?",
    a: "No. Educhase is an independent mock-test platform built to the AIBE pattern. It isn't run or endorsed by the Bar Council of India.",
  },
  {
    q: "Can I retake a test?",
    a: "Yes. Every mock, sectional and topic test can be attempted as often as you like while your access is active, and each attempt is scored and saved.",
  },
  {
    q: "Does the test screen work like the real exam?",
    a: "Yes. You get a countdown timer, a numbered question palette with the standard Answered / Not answered / Marked for review symbols, subject switching, and automatic submission when time runs out.",
  },
  {
    q: "Do you offer refunds?",
    a: `Because a plan unlocks the full library straight away, payments aren't refundable. Plans start at ${FROM_PRICE} so you can try it without much risk.`,
  },
  {
    q: "Will more tests be added during my access?",
    a: "Yes. New tests are added over time, and anything published while your access is active is included at no extra cost.",
  },
];

type Counts = { MOCK: number; SECTIONAL: number; TOPIC: number };

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [counts, setCounts] = useState<Counts | null>(null);

  // Live catalogue counts, so the page never advertises tests that don't exist.
  useEffect(() => {
    fetch("/api/tests")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { tests?: { type: string }[] } | null) => {
        if (!d?.tests) return; // leave the counts blank rather than claim "coming soon"
        const c: Counts = { MOCK: 0, SECTIONAL: 0, TOPIC: 0 };
        for (const t of d?.tests ?? []) if (t.type in c) c[t.type as keyof Counts] += 1;
        setCounts(c);
      })
      .catch(() => {});
  }, []);

  const available = (n: number | undefined) =>
    n === undefined ? "\u00a0" : n === 0 ? "Coming soon" : `${n} test${n === 1 ? "" : "s"} available`;

  return (
    <div className="app-shell relative isolate min-h-screen overflow-x-clip bg-[#f6f8f7] text-[#0f1915] antialiased">
      {/* Emerald glows drifting slowly behind the whole page. */}
      <AmbientGlow />
      {/* ------------------------------------------------------------------ NAV */}
      <header className="sticky top-0 z-50 px-3 pt-3 sm:px-5">
        <div className="mx-auto max-w-6xl rounded-[28px] border border-stone-200/80 bg-white/80 shadow-[0_8px_30px_-18px_rgb(7_20_14/0.35)] backdrop-blur-xl">
          <div className="flex h-[60px] items-center justify-between gap-6 pl-5 pr-2.5">
            <BrandLogo href="/" size={30} />
            <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
              {NAV.map((n) => (
                <a
                  key={n.href}
                  href={n.href}
                  className="rounded-full px-3.5 py-2 font-display text-[14px] font-medium tracking-[-0.01em] text-stone-600 transition-colors hover:bg-accent-50 hover:text-accent-800"
                >
                  {n.label}
                </a>
              ))}
            </nav>
            <div className="hidden items-center gap-2 lg:flex">
              <Link href="/login" className="rounded-full px-4 py-2 font-display text-[14px] font-semibold text-brand-950 transition-colors hover:bg-stone-100">
                Log in
              </Link>
              <Link href="/register" className="btn-brand px-5 py-2.5 font-display text-[14px] font-semibold">
                Create account
              </Link>
            </div>
            <button
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-brand-950 hover:bg-stone-100 lg:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
          {menuOpen && (
            <div className="border-t border-stone-200/80 px-5 pb-5 pt-2 lg:hidden">
              {NAV.map((n) => (
                <a
                  key={n.href}
                  href={n.href}
                  onClick={() => setMenuOpen(false)}
                  className="block border-b border-stone-100 py-3.5 font-display text-[15px] font-medium text-brand-950"
                >
                  {n.label}
                </a>
              ))}
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Link href="/login" className="rounded-full border border-stone-300 px-4 py-2.5 text-center font-display text-sm font-semibold text-brand-950">
                  Log in
                </Link>
                <Link href="/register" className="btn-brand px-4 py-2.5 text-center font-display text-sm font-semibold">
                  Create account
                </Link>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* ----------------------------------------------------------------- HERO */}
      <section className="relative isolate -mt-[76px] overflow-hidden pt-[76px]">
        {/* Layered textures: glow, light bands, dot grid, radar rings with a sweeping arc, grain. */}
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(900px_520px_at_18%_18%,rgb(9_198_130/0.1),transparent_70%)]" />
        <div aria-hidden className="texture-grain absolute inset-0 -z-10" />
        <div aria-hidden className="texture-beams absolute inset-0 -z-10" />
        <div aria-hidden className="texture-dots absolute inset-0 -z-10 hidden sm:block" />
        <div aria-hidden className="absolute -left-52 -top-36 -z-10 h-[820px] w-[820px] sm:-left-32">
          <div className="radar-rings-light absolute inset-0 opacity-50" />
          <Ripples count={5} duration={12} className="inset-0" />
          <div className="absolute inset-[30%] rounded-full border border-accent-500/25 bg-[radial-gradient(circle,rgb(9_198_130/0.12),transparent_65%)]" />
          <div className="radar-sweep absolute inset-[30%]" />
          <div className="radar-orbit absolute inset-[18%]">
            <span className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-500 shadow-[0_0_12px_#09c682]" />
          </div>
        </div>
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:py-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-accent-200 bg-white/80 px-3.5 py-1.5 font-display text-[12.5px] font-medium tracking-[-0.005em] text-accent-800 shadow-[0_0_18px_rgb(9_198_130/0.15)]">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-500 shadow-[0_0_8px_#09c682]" />
              All India Bar Examination
            </p>
            <h1 className="mt-6 font-display text-[2.75rem] font-bold leading-[1.02] tracking-[-0.04em] text-brand-950 sm:text-[3.7rem] lg:text-[4.2rem]">
              Practise <span className="text-gradient-ink">the AIBE</span> the way you&apos;ll sit it.
            </h1>
            <p className="mt-6 max-w-[34rem] text-[17px] leading-[1.7] text-[#4f5b56]">
              Full-length mock tests, subject-wise papers and topic drills across the whole syllabus, on a timed test screen modelled on the
              real computer-based exam.
            </p>
            <div className="mt-9 flex flex-col gap-4 sm:flex-row sm:items-center">
              <Link href="/checkout" className="btn-brand inline-flex items-center justify-center gap-2 px-7 py-3.5 font-display text-[15px] font-semibold">
                Get access · from {FROM_PRICE}
              </Link>
              <a
                href="#library"
                className="group inline-flex items-center justify-center gap-1.5 rounded-full border border-stone-300 bg-white/70 px-6 py-3.5 font-display text-[15px] font-semibold text-brand-950 transition-colors hover:border-accent-500 hover:text-accent-800"
              >
                See the test series
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </a>
            </div>
            <dl className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-stone-200 bg-stone-200 shadow-card sm:grid-cols-4">
              {[
                ["100", "questions per mock"],
                ["3h 30m", "timed, like the exam"],
                ["19", "subjects covered"],
                [FROM_PRICE, `for ${SHORT_PLAN.durationDays} days`],
              ].map(([v, k]) => (
                <div key={k} className="bg-white/90 px-5 py-4">
                  <dt className="sr-only">{k}</dt>
                  <dd className="whitespace-nowrap font-display text-[1.35rem] font-bold tracking-[-0.03em] text-brand-950 sm:text-2xl">{v}</dd>
                  <dd className="mt-0.5 text-[13px] leading-snug text-[#5b6863]">{k}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative">
            <div aria-hidden className="absolute -inset-10 -z-10 rounded-[48px] bg-[radial-gradient(closest-side,rgb(9_198_130/0.22),transparent)] blur-2xl" />
            <Ripples count={3} duration={10} core={false} className="-right-24 -top-24 -z-10 hidden h-[420px] w-[420px] lg:block" />
            <div className="float-slow">
              <ExamPreview />
            </div>
            {/* Floating chips, like the tags on the reference cards. */}
            <span aria-hidden className="absolute -top-12 right-6 hidden items-center gap-1.5 rounded-full border border-accent-200 bg-white/90 px-3 py-1.5 font-display text-[12px] font-semibold text-accent-800 shadow-[0_8px_24px_-10px_rgb(6_127_85/0.45)] backdrop-blur lg:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-500 shadow-[0_0_8px_#09c682]" /> BNS · BNSS · BSA
            </span>
            <span aria-hidden className="absolute -bottom-4 right-8 hidden items-center gap-1.5 rounded-full bg-brand-950 px-3.5 py-1.5 font-display text-[12px] font-semibold text-white shadow-[0_0_24px_rgb(9_198_130/0.35)] ring-1 ring-accent-500/40 sm:inline-flex">
              <Clock className="h-3.5 w-3.5 text-accent-300" /> Auto-submits at 00:00
            </span>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------- LIBRARY */}
      <section id="library" className="scroll-mt-20 py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <SectionHead
            label="The test series"
            title="Three formats, one exam pattern."
            text="Every question follows the AIBE's multiple-choice format, so the paper itself is familiar long before exam day."
          />
          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {[
              {
                n: "01",
                title: "Full mock tests",
                text: "Complete papers across all 19 subjects. Sit them in one go with the timer running, exactly like the real exam.",
                count: available(counts?.MOCK),
              },
              {
                n: "02",
                title: "Sectional tests",
                text: "One subject at a time, from Constitutional Law to Evidence, for focused revision of your weak areas.",
                count: available(counts?.SECTIONAL),
              },
              {
                n: "03",
                title: "Topic drills",
                text: "Short sets on frequently tested topics such as bail, dying declarations and writ jurisdiction.",
                count: available(counts?.TOPIC),
              },
            ].map((f) => (
              <div
                key={f.n}
                className="lift relative isolate overflow-hidden rounded-[28px] border border-stone-200 bg-white p-7 shadow-card sm:p-8"
              >
                <div aria-hidden className="radar-rings-light absolute -right-24 -top-24 -z-10 h-64 w-64" />
                <span aria-hidden className="absolute right-8 top-8 h-2.5 w-2.5 rounded-full bg-accent-500 shadow-[0_0_12px_#09c682]" />
                <span className="inline-flex rounded-full border border-accent-200 bg-accent-50 px-3 py-1 font-display text-[12px] font-semibold text-accent-800">{f.n}</span>
                <h3 className="mt-6 font-display text-[1.6rem] font-bold tracking-[-0.03em] text-brand-950">{f.title}</h3>
                <p className="mt-3 leading-[1.7] text-[#4f5b56]">{f.text}</p>
                <p className="mt-6 text-[13px] font-semibold text-accent-800">{f.count}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- SYLLABUS */}
      <section id="syllabus" className="scroll-mt-24 py-6 sm:py-10">
        <div className="mx-auto grid max-w-6xl gap-12 rounded-[32px] border border-stone-200 bg-white px-6 py-12 shadow-card sm:px-10 sm:py-16 lg:grid-cols-[0.8fr_1.6fr]">
          <div>
            <SectionHead
              label="Syllabus"
              title="Every subject on the AIBE paper."
              text="Questions are spread across the full syllabus, with the new criminal laws (BNS, BNSS and BSA) covered alongside the older codes."
            />
          </div>
          <ol className="grid gap-x-10 sm:grid-cols-2">
            {SUBJECTS.map((s, i) => (
              <li key={s} className="flex items-baseline gap-4 border-b border-stone-100 py-3.5">
                <span className="w-6 shrink-0 font-display text-sm font-semibold tabular-nums text-accent-600">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-[15px] text-brand-950">{s}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ------------------------------------------------------------ EXAM SCREEN */}
      <section id="exam" className="scroll-mt-24 px-3 py-14 sm:px-5 sm:py-20">
        <div className="hero-navy mx-auto grid max-w-6xl items-center gap-14 rounded-[36px] px-6 py-14 text-white sm:px-12 sm:py-20 lg:grid-cols-2">
          <div aria-hidden className="radar-rings absolute -left-48 -top-48 -z-10 h-[640px] w-[640px] opacity-60" />
          <Ripples tone="dark" count={4} duration={12} className="-left-48 -top-48 -z-10 h-[640px] w-[640px]" />
          <div aria-hidden className="ambient-blob is-dark drift-b absolute -bottom-40 -right-24 -z-10 h-[520px] w-[520px]" />
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-accent-400/30 bg-accent-500/10 px-3 py-1 font-display text-[12.5px] font-medium text-accent-200">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-400 shadow-[0_0_8px_#09c682]" />
              The exam screen
            </p>
            <h2 className="mt-4 font-display text-4xl font-bold leading-[1.08] tracking-[-0.035em] sm:text-[2.9rem]">
              Nothing on exam day should be <span className="text-gradient-brand">new.</span>
            </h2>
            <p className="mt-5 max-w-lg text-[17px] leading-[1.7] text-brand-100/80">
              The timer, the question palette and the buttons follow the conventions of computer-based exams, so you can spend your attention
              on the law.
            </p>
            <dl className="mt-12 grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {[
                { icon: Timer, title: "A real countdown", text: "Submits automatically when time is up." },
                { icon: LayoutGrid, title: "Question palette", text: "Jump to any question and see where you stand." },
                { icon: Flag, title: "Mark for review", text: "Flag questions and return before you submit." },
                { icon: BarChart3, title: "Detailed results", text: "Score, accuracy and every answer explained." },
              ].map((f) => (
                <div key={f.title} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-sm">
                  <dt className="flex items-center gap-2.5 font-semibold">
                    <f.icon className="h-[18px] w-[18px] text-accent-300" />
                    {f.title}
                  </dt>
                  <dd className="mt-1.5 text-[15px] leading-relaxed text-brand-100/75">{f.text}</dd>
                </div>
              ))}
            </dl>
          </div>
          <ResultPreview />
        </div>
      </section>

      {/* --------------------------------------------------------------- PRICING */}
      <section id="pricing" className="scroll-mt-20 py-20 sm:py-28">
        <div className="mx-auto grid max-w-6xl items-start gap-12 px-5 sm:px-8 lg:grid-cols-2">
          <div>
            <SectionHead
              label="Pricing"
              title={`Two simple plans, from ${FROM_PRICE}.`}
              text="Pay once and the entire library opens for the period you choose. When it ends, it simply ends: no card is stored and nothing renews."
            />
            <ul className="mt-9 space-y-3 text-[15px] text-[#4f5b56]">
              {["One full mock test free when you create an account", "Secure payment by Razorpay: UPI, cards and net banking", "Instant access once payment is confirmed", "Buy again any time to add more days"].map((t) => (
                <li key={t} className="flex gap-3">
                  <Check className="mt-0.5 h-[18px] w-[18px] shrink-0 text-accent-600" strokeWidth={2.5} />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative isolate overflow-hidden rounded-[32px] border border-stone-200 bg-white p-8 shadow-[0_30px_60px_-34px_rgb(6_127_85/0.45)] sm:p-10">
            <div aria-hidden className="radar-rings-light absolute -right-32 -top-32 -z-10 h-80 w-80" />
            <div className="flex items-center justify-between gap-4">
              <div className="font-display text-[15px] font-semibold tracking-[-0.01em] text-brand-950">Full access</div>
              <span className="rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-semibold text-stone-700">One-time</span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {PLANS.map((p) => (
                <div
                  key={p.id}
                  className={`relative rounded-2xl px-5 py-5 ${
                    p.id === LONG_PLAN.id
                      ? "hero-navy text-white shadow-[0_0_30px_rgb(9_198_130/0.25)]"
                      : "border border-stone-200 bg-stone-50"
                  }`}
                >
                  {p.id === LONG_PLAN.id && (
                    <span className="absolute right-3 top-3 rounded-full bg-accent-500/20 px-2 py-0.5 text-[11px] font-semibold text-accent-200 ring-1 ring-inset ring-accent-400/40">
                      Best value
                    </span>
                  )}
                  <div className={`text-[13px] ${p.id === LONG_PLAN.id ? "text-brand-100/80" : "text-[#5b6863]"}`}>{p.durationDays} days</div>
                  <div className={`mt-2 font-display text-[2.6rem] font-bold leading-none tracking-[-0.04em] ${p.id === LONG_PLAN.id ? "text-white" : "text-brand-950"}`}>
                    {rupees(p.pricePaise)}
                  </div>
                </div>
              ))}
            </div>
            <div className="border-b border-[#e6ecea] pb-7" />
            <ul className="mt-7 space-y-3.5">
              {[
                "Every full mock test, with unlimited attempts",
                "All sectional tests and topic drills",
                "Instant scoring and question-by-question review",
                "New tests added during your access",
              ].map((t) => (
                <li key={t} className="flex gap-3 text-[15px] text-brand-950">
                  <Check className="mt-0.5 h-[18px] w-[18px] shrink-0 text-accent-600" strokeWidth={2.5} />
                  {t}
                </li>
              ))}
            </ul>
            <Link href="/checkout" className="btn-brand mt-9 flex w-full items-center justify-center gap-2 py-3.5 font-display text-[15px] font-semibold">
              Get access <ArrowRight className="h-4 w-4" />
            </Link>
            <p className="mt-4 text-center text-[13px] text-[#5b6863]">
              New here?{" "}
              <Link href="/register" className="font-semibold text-brand-800 underline-offset-2 hover:underline">
                Create a free account and take one mock free
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------- FAQ */}
      <section id="faq" className="scroll-mt-24 py-20 sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.6fr]">
          <div>
            <SectionHead label="FAQ" title="Questions, answered." />
            <p className="mt-5 text-[15px] leading-relaxed text-[#4f5b56]">
              Something else? Write to{" "}
              <a href="mailto:support@educhase.com" className="font-semibold text-brand-800 underline underline-offset-2">
                support@educhase.com
              </a>
              .
            </p>
          </div>
          <div className="space-y-3">
            {FAQS.map((f) => (
              <details
                key={f.q}
                className="group rounded-2xl border border-stone-200 bg-white px-6 shadow-card transition-colors open:border-accent-300 open:shadow-[0_0_24px_rgb(9_198_130/0.12)]"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-left font-display text-[16.5px] font-semibold tracking-[-0.015em] text-brand-950 [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-stone-200 bg-stone-50 transition-colors group-open:border-accent-300 group-open:bg-accent-50">
                    <ChevronDown className="h-4 w-4 text-stone-500 transition-transform duration-200 group-open:rotate-180 group-open:text-accent-700" />
                  </span>
                </summary>
                <p className="max-w-2xl pb-6 text-[15px] leading-[1.75] text-[#4f5b56]">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------- CTA */}
      <section className="px-3 pb-6 sm:px-5">
        <div className="hero-navy mx-auto flex max-w-6xl flex-col items-start gap-6 rounded-[40px] px-7 py-9 text-white shadow-[0_0_60px_-10px_rgb(9_198_130/0.45)] sm:flex-row sm:items-center sm:justify-between sm:rounded-full sm:px-12">
          <p className="max-w-xl font-display text-[19px] font-medium leading-snug tracking-[-0.015em]">
            Create a free account and take one full mock free. Plans from {FROM_PRICE} when you&apos;re ready.
          </p>
          <Link
            href="/register"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3 font-display text-[15px] font-semibold text-brand-950 shadow-[0_0_24px_rgb(255_255_255/0.35)] transition hover:bg-accent-50"
          >
            Create free account <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* ---------------------------------------------------------------- FOOTER */}
      <footer className="relative isolate overflow-hidden text-stone-600">
        <div aria-hidden className="radar-rings-light absolute bottom-[-420px] left-1/2 -z-10 h-[900px] w-[900px] -translate-x-1/2 opacity-50" />
        <Ripples count={5} duration={15} core={false} className="bottom-[-420px] left-1/2 -z-10 h-[900px] w-[900px] -translate-x-1/2" />
        <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-14 pt-16 sm:px-8 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <BrandLogo href="/" size={34} />
            <p className="mt-5 max-w-xs text-sm leading-relaxed">Mock tests for the All India Bar Examination. Prepare. Analyze. Achieve.</p>
          </div>
          <FooterCol
            title="Practise"
            links={[
              { href: "#library", label: "Test series" },
              { href: "#syllabus", label: "Syllabus" },
              { href: "#pricing", label: "Pricing" },
            ]}
          />
          <FooterCol
            title="Account"
            links={[
              { href: "/register", label: "Create account" },
              { href: "/login", label: "Log in" },
              { href: "/dashboard", label: "Dashboard" },
            ]}
          />
          <FooterCol
            title="Help"
            links={[
              { href: "mailto:support@educhase.com", label: "Contact support" },
              { href: "/privacy", label: "Privacy policy" },
              { href: "/terms", label: "Terms of service" },
            ]}
          />
        </div>
        <div className="border-t border-stone-200">
          <div className="mx-auto max-w-6xl px-5 py-6 text-xs text-stone-500 sm:px-8">
            © {new Date().getFullYear()} <Wordmark className="not-italic" />. An independent platform, not affiliated with the Bar Council of India.
          </div>
        </div>
      </footer>
    </div>
  );
}

function SectionHead({ label, title, text }: { label: string; title: string; text?: string }) {
  return (
    <div className="max-w-2xl">
      <p className="inline-flex items-center gap-2 rounded-full border border-accent-200 bg-accent-50 px-3 py-1 font-display text-[12.5px] font-medium text-accent-800">
        <span className="h-1.5 w-1.5 rounded-full bg-accent-500" />
        {label}
      </p>
      <h2 className="mt-5 text-balance font-display text-4xl font-bold leading-[1.08] tracking-[-0.035em] text-brand-950 sm:text-[2.9rem]">{title}</h2>
      {text && <p className="mt-5 text-[17px] leading-[1.7] text-[#4f5b56]">{text}</p>}
    </div>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <div className="font-display text-[13px] font-semibold text-brand-950">{title}</div>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map((l) => (
          <li key={l.label}>
            <a href={l.href} className="transition-colors hover:text-accent-700">
              {l.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Static replica of the exam screen, shown in the hero. */
function ExamPreview() {
  const palette: ("a" | "n" | "m" | "v" | "c")[] = ["a", "a", "n", "a", "m", "a", "a", "v", "a", "n", "a", "m", "a", "a", "c", "v", "v", "v", "v", "v"];
  const cls = {
    a: "bg-success-500 text-white",
    n: "bg-danger-500 text-white",
    m: "bg-status-marked text-white rounded-full",
    v: "bg-white text-[#4f5b56] ring-1 ring-[#ccd5d1]",
    c: "bg-white text-brand-950 ring-2 ring-brand-800",
  };
  return (
    <div aria-hidden className="mx-auto w-full max-w-[580px] lg:mx-0">
      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-[0_0_0_6px_rgb(255_255_255/0.6),0_40px_80px_-40px_rgb(6_127_85/0.55)]">
        <div className="flex items-center justify-between bg-brand-950 px-4 py-2.5 text-white">
          <div className="flex items-center gap-2">
            <BrandMark size={16} tone="white" />
            <span className="text-xs font-semibold">AIBE Full Mock · Paper 3</span>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-white">
            <Clock className="h-3.5 w-3.5 text-accent-300" /> 02:47:15
          </div>
        </div>
        <div className="grid grid-cols-[1fr_140px] sm:grid-cols-[1fr_168px]">
          <div className="border-r border-[#e6ecea] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#5b6863]">
              <span className="font-semibold text-brand-800">Constitutional Law</span>
              <span>Question 15 of 100</span>
            </div>
            <p className="mt-3 text-[13px] font-medium leading-relaxed text-brand-950">
              Which Article of the Constitution of India empowers the Supreme Court to issue writs for the enforcement of Fundamental Rights?
            </p>
            <div className="mt-3.5 space-y-2">
              {["Article 226", "Article 32", "Article 136", "Article 142"].map((o, i) => (
                <div
                  key={o}
                  className={`flex items-center gap-2.5 rounded border px-3 py-2 text-[12.5px] ${
                    i === 1 ? "border-brand-800 bg-brand-50 font-semibold text-brand-950" : "border-[#e1e7e4] text-[#4f5b56]"
                  }`}
                >
                  <span className={`flex h-4 w-4 items-center justify-center rounded-full border ${i === 1 ? "border-brand-800" : "border-[#c5cfca]"}`}>
                    {i === 1 && <span className="h-2 w-2 rounded-full bg-brand-800" />}
                  </span>
                  {o}
                </div>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <span className="rounded border border-[#e1e7e4] px-2.5 py-1.5 text-[11px] font-semibold text-[#4f5b56]">Mark for review</span>
              <span className="ml-auto rounded bg-brand-900 px-3 py-1.5 text-[11px] font-semibold text-white">Save &amp; next</span>
            </div>
          </div>
          <div className="bg-[#f7f9f8] p-3 sm:p-4">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5b6863]">Questions</div>
            <div className="mt-2.5 grid grid-cols-5 gap-1.5">
              {palette.map((p, i) => (
                <span key={i} className={`flex aspect-square items-center justify-center rounded-sm text-[10px] font-bold ${cls[p]}`}>
                  {i + 1}
                </span>
              ))}
            </div>
            <div className="mt-3 space-y-1 text-[9.5px] text-[#5b6863]">
              <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-success-500" />Answered</div>
              <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-danger-500" />Not answered</div>
              <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-status-marked" />Marked for review</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Static replica of the result screen. */
function ResultPreview() {
  const subjects = [
    { s: "Constitutional Law", v: 88 },
    { s: "Criminal Law (BNS)", v: 76 },
    { s: "Criminal Procedure (BNSS)", v: 64 },
    { s: "Law of Evidence (BSA)", v: 82 },
    { s: "Law of Contract", v: 58 },
  ];
  return (
    <div aria-hidden className="mx-auto w-full max-w-[500px] rounded-3xl bg-white p-7 text-brand-950 shadow-[0_0_40px_rgb(9_198_130/0.25)] sm:p-8">
      <div className="flex items-start justify-between gap-4 border-b border-[#e6ecea] pb-6">
        <div>
          <div className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#5b6863]">Result</div>
          <div className="mt-1 font-display text-xl font-semibold">AIBE Full Mock · Paper 3</div>
        </div>
        <span className="rounded-full bg-success-50 px-2.5 py-1 text-xs font-semibold text-success-700">Pass</span>
      </div>
      <div className="grid grid-cols-3 gap-4 py-6">
        {[
          ["74", "of 100"],
          ["82%", "accuracy"],
          ["2h 51m", "time used"],
        ].map(([v, k]) => (
          <div key={k}>
            <div className="whitespace-nowrap font-display text-[1.45rem] font-semibold leading-none sm:text-[1.9rem]">{v}</div>
            <div className="mt-1.5 text-xs text-[#5b6863]">{k}</div>
          </div>
        ))}
      </div>
      <div className="space-y-3.5 border-t border-[#e6ecea] pt-6">
        {subjects.map((x) => (
          <div key={x.s}>
            <div className="flex justify-between text-[13px]">
              <span className="text-[#4f5b56]">{x.s}</span>
              <span className="font-semibold tabular-nums">{x.v}%</span>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-[#ebf0ed]">
              <div className="h-full rounded-full bg-accent-500" style={{ width: `${x.v}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
