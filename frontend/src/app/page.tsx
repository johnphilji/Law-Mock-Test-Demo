"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  Check,
  ChevronDown,
  Clock,
  Flag,
  LayoutGrid,
  Layers,
  ListChecks,
  Menu,
  RotateCcw,
  ShieldCheck,
  Target,
  Timer,
  X,
} from "lucide-react";
import { BrandLogo, BrandMark, Wordmark } from "@/components/ui/brand";

const NAV = [
  { href: "#tests", label: "Test series" },
  { href: "#exam", label: "Exam experience" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
];

const FAQS = [
  {
    q: "What happens after the 30 days end?",
    a: "Your account and past scores stay saved; only the tests lock. Pay ₹49 again whenever you like to unlock another 30 days. Nothing renews or charges you automatically.",
  },
  {
    q: "Is Educhase affiliated with the Bar Council of India?",
    a: "No. Educhase is an independent mock-test platform built to the AIBE pattern. It isn't run or endorsed by the Bar Council of India.",
  },
  {
    q: "Can I retake a test as many times as I want?",
    a: "Yes. Every mock, sectional and topic test can be attempted as often as you like within your 30-day window, and each attempt is scored and saved.",
  },
  {
    q: "Does the test screen work like the real exam?",
    a: "Yes. You get a countdown timer, a numbered question palette with the standard Answered / Not answered / Marked for review colours, section switching, and auto-submit when time runs out.",
  },
  {
    q: "Do you offer refunds?",
    a: "Because ₹49 unlocks the full library straight away, payments aren't refundable. The price is kept low so you can try it without much risk.",
  },
  {
    q: "Will more tests be added during my 30 days?",
    a: "Yes. New mock, sectional and topic tests are added over time, and anything published while your access is active is included at no extra cost.",
  },
];

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [counts, setCounts] = useState<{ MOCK: number; SECTIONAL: number; TOPIC: number } | null>(null);

  // Live catalogue counts, so the page never advertises tests that don't exist.
  useEffect(() => {
    fetch("/api/tests")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { tests?: { type: string }[] } | null) => {
        const c = { MOCK: 0, SECTIONAL: 0, TOPIC: 0 };
        for (const t of d?.tests ?? []) if (t.type in c) c[t.type as keyof typeof c] += 1;
        setCounts(c);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const count = (n: number | undefined) => (n === undefined ? "–" : n === 0 ? "Soon" : String(n));

  return (
    <div className="min-h-screen bg-white text-foreground">
      {/* ------------------------------------------------------------------ NAV */}
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
          scrolled || menuOpen ? "border-b border-border/70 bg-white/85 shadow-[0_6px_24px_-18px_rgb(49_1_72/0.5)] backdrop-blur-xl" : "bg-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
          <BrandLogo href="/" size={34} dark={!scrolled && !menuOpen} />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV.map((n) => (
              <a
                key={n.href}
                href={n.href}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  scrolled ? "text-brand-800 hover:bg-brand-50 hover:text-brand-900" : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                {n.label}
              </a>
            ))}
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            <Link
              href="/login"
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                scrolled ? "text-brand-900 hover:bg-brand-50" : "text-white hover:bg-white/10"
              }`}
            >
              Log in
            </Link>
            <Link href="/register" className="btn-teal rounded-lg px-4 py-2 text-sm font-semibold">
              Start practising
            </Link>
          </div>
          <button
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-lg md:hidden ${
              scrolled || menuOpen ? "text-brand-900 hover:bg-brand-50" : "text-white hover:bg-white/10"
            }`}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {menuOpen && (
          <div className="border-t border-border bg-white px-5 pb-5 pt-2 md:hidden">
            {NAV.map((n) => (
              <a
                key={n.href}
                href={n.href}
                onClick={() => setMenuOpen(false)}
                className="block rounded-lg px-3 py-3 text-[15px] font-medium text-brand-900 hover:bg-brand-50"
              >
                {n.label}
              </a>
            ))}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link href="/login" className="rounded-lg border border-border-strong px-4 py-2.5 text-center text-sm font-semibold text-brand-900">
                Log in
              </Link>
              <Link href="/register" className="btn-teal rounded-lg px-4 py-2.5 text-center text-sm font-semibold">
                Sign up
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* ----------------------------------------------------------------- HERO */}
      <section className="hero-navy overflow-hidden pt-16 text-white">
        <div aria-hidden className="pointer-events-none absolute -right-40 top-10 h-[520px] w-[520px] rounded-full bg-accent-400/20 blur-[120px]" />
        <div aria-hidden className="pointer-events-none absolute -left-32 bottom-0 h-[420px] w-[420px] rounded-full bg-brand-500/40 blur-[110px]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pb-28 lg:pt-20">
          <div className="animate-in-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-1.5 text-xs font-semibold tracking-wide text-accent-200 backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-300 shadow-[0_0_10px_2px_rgb(90_219_207/0.7)]" />
              AIBE mock tests · built to the real exam pattern
            </span>
            <h1 className="mt-6 font-display text-[2.6rem] font-extrabold leading-[1.05] tracking-tight sm:text-6xl lg:text-[4.1rem]">
              Practise like it&apos;s <span className="text-gradient-brand">exam day.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-brand-100/85">
              Full-length mocks, subject-wise sectionals and quick topic drills across all 19 AIBE subjects, on a test screen that looks and
              behaves like the one you&apos;ll sit in the exam hall.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/checkout" className="btn-teal inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-[15px] font-bold">
                Get 30-day access for ₹49 <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#tests"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-6 py-3.5 text-[15px] font-semibold text-white backdrop-blur transition hover:bg-white/[0.12]"
              >
                See what&apos;s inside
              </a>
            </div>
            <ul className="mt-9 grid max-w-xl grid-cols-2 gap-x-6 gap-y-3 text-sm text-brand-100/90 sm:grid-cols-3">
              {["One payment, no auto-renew", "Unlimited retakes", "Instant scores & review"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-400/20 text-accent-300">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <ExamPreview />
        </div>

        {/* Live library counts */}
        <div className="relative border-t border-white/10 bg-black/15 backdrop-blur-sm">
          <div className="mx-auto grid max-w-7xl grid-cols-2 divide-white/10 px-5 sm:px-8 md:grid-cols-4 md:divide-x">
            {[
              { k: "Full mock tests", v: count(counts?.MOCK) },
              { k: "Sectional tests", v: count(counts?.SECTIONAL) },
              { k: "Topic drills", v: count(counts?.TOPIC) },
              { k: "Days of access", v: "30" },
            ].map((s) => (
              <div key={s.k} className="px-2 py-6 text-center md:px-6">
                <div className="font-display text-3xl font-extrabold tracking-tight text-white">{s.v}</div>
                <div className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-brand-200/80">{s.k}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- TESTS */}
      <section id="tests" className="scroll-mt-20 bg-white py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <SectionHead
            kicker="The test series"
            title="Three ways to practise. One exam pattern."
            text="Every question follows the AIBE's multiple-choice format, so the paper itself stops being a surprise on exam day."
          />
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: BookOpenCheck,
                tag: "100 questions · 3½ hours",
                title: "Full mock tests",
                text: "Complete simulations across all 19 subjects. Sit them in one go, timer running, exactly like the real paper.",
              },
              {
                icon: Layers,
                tag: "Subject by subject",
                title: "Sectional tests",
                text: "Constitutional Law, BNSS / CrPC, BNS / IPC, Evidence and more, for focused revision blocks on your weak areas.",
              },
              {
                icon: Target,
                tag: "10–20 minute sets",
                title: "Topic drills",
                text: "Short sets on high-frequency topics such as bail, dying declarations and writ jurisdiction, for last-mile practice.",
              },
            ].map((f, i) => (
              <div
                key={f.title}
                className="lift group relative overflow-hidden rounded-2xl border border-border bg-white p-7 shadow-card"
              >
                <div aria-hidden className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-accent-100/60 transition-transform duration-500 group-hover:scale-150" />
                <div className="relative">
                  <div className="flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-900 text-accent-300 shadow-lg shadow-brand-900/20">
                      <f.icon className="h-6 w-6" />
                    </span>
                    <span className="font-display text-sm font-bold text-brand-200">0{i + 1}</span>
                  </div>
                  <div className="mt-6 text-xs font-bold uppercase tracking-[0.12em] text-accent-600">{f.tag}</div>
                  <h3 className="mt-2 font-display text-xl font-bold text-brand-900">{f.title}</h3>
                  <p className="mt-2.5 leading-relaxed text-muted-foreground">{f.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------- EXAM EXPERIENCE */}
      <section id="exam" className="scroll-mt-20 bg-dots relative bg-[#faf8fc] py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-2">
          <div>
            <SectionHead
              align="left"
              kicker="The exam experience"
              title="No surprises on the day."
              text="The test screen is modelled on computer-based exams, so the timer, the palette and the buttons all feel familiar before you ever walk in."
            />
            <div className="mt-10 grid gap-5 sm:grid-cols-2">
              {[
                { icon: Timer, title: "Real countdown", text: "Auto-submits when time is up, just like the exam." },
                { icon: LayoutGrid, title: "Question palette", text: "Jump to any question; colours show where you stand." },
                { icon: Flag, title: "Mark for review", text: "Flag tricky questions and come back before you submit." },
                { icon: BarChart3, title: "Instant analysis", text: "Score, accuracy and time spent, with every answer explained." },
              ].map((f) => (
                <div key={f.title} className="flex gap-4 rounded-xl bg-white p-4 shadow-card ring-1 ring-border/70">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-50 text-accent-600 ring-1 ring-accent-200/70">
                    <f.icon className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="font-semibold text-brand-900">{f.title}</div>
                    <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <ResultPreview />
        </div>
      </section>

      {/* ----------------------------------------------------------- HOW IT WORKS */}
      <section className="bg-white py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <SectionHead kicker="How it works" title="Start in under two minutes." />
          <ol className="relative mt-14 grid gap-8 md:grid-cols-3">
            <div aria-hidden className="gold-rule absolute left-[16%] right-[16%] top-7 hidden h-px md:block" />
            {[
              { icon: ShieldCheck, title: "Create your account", text: "Sign up with your name and email in a few seconds." },
              { icon: ListChecks, title: "Unlock for ₹49", text: "One flat payment opens every test in the library for 30 days." },
              { icon: RotateCcw, title: "Practise and improve", text: "Attempt, review and retake as often as you like until day 30." },
            ].map((s, i) => (
              <li key={s.title} className="relative text-center">
                <span className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-brand-900 shadow-[0_10px_30px_-12px_rgb(49_1_72/0.45)] ring-1 ring-border">
                  <s.icon className="h-6 w-6" />
                  <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-accent-500 text-[11px] font-bold text-white ring-4 ring-white">
                    {i + 1}
                  </span>
                </span>
                <h3 className="mt-5 font-display text-lg font-bold text-brand-900">{s.title}</h3>
                <p className="mx-auto mt-2 max-w-xs leading-relaxed text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* --------------------------------------------------------------- PRICING */}
      <section id="pricing" className="scroll-mt-20 bg-[#faf8fc] py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <SectionHead kicker="Pricing" title="One price. No renewal surprises." text="Less than the cost of a single guidebook, for a month of unlimited practice." />
          <div className="mx-auto mt-14 max-w-lg">
            <div className="relative rounded-[28px] bg-gradient-to-br from-accent-300 via-brand-400 to-brand-800 p-px shadow-[0_30px_80px_-30px_rgb(49_1_72/0.55)]">
              <div className="hero-navy rounded-[27px] p-8 text-white sm:p-10">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-[0.16em] text-accent-300">Full access pass</div>
                    <div className="mt-3 flex items-end gap-2">
                      <span className="font-display text-6xl font-extrabold tracking-tight">₹49</span>
                      <span className="pb-2 text-brand-200">/ 30 days</span>
                    </div>
                  </div>
                  <BrandMark size={44} tone="white" className="opacity-90" />
                </div>
                <ul className="mt-8 space-y-3.5">
                  {[
                    "Every full mock test, unlimited attempts",
                    "All sectional tests and topic drills",
                    "Instant scoring with answer review",
                    "New tests added during your access, free",
                    "Ends automatically: no card saved, no auto-debit",
                  ].map((t) => (
                    <li key={t} className="flex gap-3 text-[15px] text-brand-50">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-400 text-brand-950">
                        <Check className="h-3 w-3" strokeWidth={3.5} />
                      </span>
                      {t}
                    </li>
                  ))}
                </ul>
                <Link href="/checkout" className="btn-teal mt-9 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-[15px] font-bold">
                  Get access for ₹49 <ArrowRight className="h-4 w-4" />
                </Link>
                <p className="mt-4 text-center text-xs text-brand-200/80">Secure payment by Razorpay · UPI, cards and net banking</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------- FAQ */}
      <section id="faq" className="scroll-mt-20 bg-white py-24">
        <div className="mx-auto max-w-3xl px-5 sm:px-8">
          <SectionHead kicker="Questions" title="Good to know before you start" />
          <div className="mt-12 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-white shadow-card">
            {FAQS.map((f) => (
              <details key={f.q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 px-6 py-5 text-left font-semibold text-brand-900 transition-colors hover:bg-brand-50/60 [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown className="h-5 w-5 shrink-0 text-brand-400 transition-transform duration-200 group-open:rotate-180 group-open:text-accent-500" />
                </summary>
                <p className="px-6 pb-6 leading-relaxed text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 text-center text-sm text-muted-foreground">
            Still have a question?{" "}
            <a href="mailto:support@educhase.com" className="font-semibold text-accent-600 hover:underline">
              support@educhase.com
            </a>
          </p>
        </div>
      </section>

      {/* ------------------------------------------------------------ FINAL CTA */}
      <section className="bg-white px-5 pb-24 sm:px-8">
        <div className="hero-navy mx-auto max-w-7xl overflow-hidden rounded-[32px] px-8 py-16 text-center text-white sm:px-16">
          <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-64 w-[640px] -translate-x-1/2 rounded-full bg-accent-400/25 blur-[100px]" />
          <BrandMark size={64} tone="white" className="relative mx-auto" />
          <h2 className="relative mt-6 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
            Your next attempt starts <span className="text-gradient-brand">today.</span>
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-lg text-brand-100/85">Create a free account, look around, and unlock every test when you&apos;re ready.</p>
          <div className="relative mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/register" className="btn-teal inline-flex items-center justify-center gap-2 rounded-xl px-7 py-3.5 font-bold">
              Create free account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/login" className="inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/[0.06] px-7 py-3.5 font-semibold hover:bg-white/[0.12]">
              I already have an account
            </Link>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- FOOTER */}
      <footer className="border-t border-border bg-[#faf8fc]">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Image src="/brand/educhase-logo.png" alt="Educhase" width={180} height={116} className="h-auto w-[150px]" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Exam-pattern mock tests for the All India Bar Examination. Prepare. Analyze. Achieve.
            </p>
          </div>
          <FooterCol
            title="Practise"
            links={[
              { href: "#tests", label: "Test series" },
              { href: "#exam", label: "Exam experience" },
              { href: "#pricing", label: "Pricing" },
            ]}
          />
          <FooterCol
            title="Account"
            links={[
              { href: "/register", label: "Sign up" },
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
        <div className="border-t border-border">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 py-6 text-xs text-muted-foreground sm:flex-row sm:px-8">
            <span>
              © {new Date().getFullYear()} <Wordmark className="not-italic" />. Independent; not affiliated with the Bar Council of India.
            </span>
            <Link href="/admin/login" className="hover:text-brand-900">
              Staff sign-in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function SectionHead({ kicker, title, text, align = "center" }: { kicker: string; title: string; text?: string; align?: "center" | "left" }) {
  return (
    <div className={align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-xl"}>
      <div className={`inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-accent-600`}>
        <span className="h-px w-6 bg-accent-500" />
        {kicker}
      </div>
      <h2 className="mt-4 text-balance font-display text-3xl font-extrabold tracking-tight text-brand-900 sm:text-[2.6rem] sm:leading-[1.1]">{title}</h2>
      {text && <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{text}</p>}
    </div>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <div className="text-xs font-bold uppercase tracking-[0.14em] text-brand-900">{title}</div>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map((l) => (
          <li key={l.label}>
            <a href={l.href} className="text-muted-foreground transition-colors hover:text-accent-600">
              {l.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Decorative replica of the exam screen, shown in the hero. */
function ExamPreview() {
  const palette: ("a" | "n" | "m" | "v" | "c")[] = [
    "a", "a", "n", "a", "m", "a", "a", "v", "a", "n",
    "a", "m", "a", "a", "c", "v", "v", "v", "v", "v",
  ];
  const cls = {
    a: "bg-success-500 text-white",
    n: "bg-danger-500 text-white",
    m: "bg-status-marked text-white rounded-full",
    v: "bg-white text-brand-800 ring-1 ring-border-strong",
    c: "bg-white text-brand-900 ring-2 ring-accent-500",
  };
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-[560px] lg:mx-0">
      <div className="float-slow rounded-2xl bg-white p-1.5 text-foreground shadow-[0_40px_90px_-30px_rgb(0_0_0/0.65)] ring-1 ring-white/20">
        <div className="flex items-center justify-between rounded-t-xl bg-brand-900 px-4 py-2.5 text-white">
          <div className="flex items-center gap-2">
            <BrandMark size={18} tone="white" />
            <span className="text-xs font-semibold">AIBE Full Mock · Test 03</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-md bg-white/10 px-2 py-1 font-mono text-xs font-bold text-accent-200">
            <Clock className="h-3.5 w-3.5" /> 02:47:15
          </div>
        </div>
        <div className="grid grid-cols-[1fr_150px] gap-0 sm:grid-cols-[1fr_170px]">
          <div className="border-r border-border p-4 sm:p-5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
              <span className="rounded bg-brand-50 px-2 py-0.5 text-brand-700">Constitutional Law</span>
              <span>Question 15 of 100</span>
            </div>
            <p className="mt-3 text-[13px] font-medium leading-relaxed text-brand-950">
              Which Article of the Constitution of India empowers the Supreme Court to issue writs for the enforcement of Fundamental Rights?
            </p>
            <div className="mt-3.5 space-y-2">
              {["Article 226", "Article 32", "Article 136", "Article 142"].map((o, i) => (
                <div
                  key={o}
                  className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-[12.5px] ${
                    i === 1 ? "border-accent-500 bg-accent-50 font-semibold text-brand-900" : "border-border text-brand-800"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                      i === 1 ? "bg-accent-500 text-white" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {"ABCD"[i]}
                  </span>
                  {o}
                </div>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <span className="rounded-md border border-border px-2.5 py-1.5 text-[11px] font-semibold text-status-marked">Mark for review</span>
              <span className="ml-auto rounded-md bg-brand-900 px-3 py-1.5 text-[11px] font-semibold text-white">Save &amp; next</span>
            </div>
          </div>
          <div className="bg-muted/60 p-3 sm:p-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Question palette</div>
            <div className="mt-2.5 grid grid-cols-5 gap-1.5">
              {palette.map((p, i) => (
                <span key={i} className={`flex aspect-square items-center justify-center rounded-md text-[10px] font-bold ${cls[p]}`}>
                  {i + 1}
                </span>
              ))}
            </div>
            <div className="mt-3 space-y-1 text-[9.5px] text-muted-foreground">
              <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-success-500" />Answered</div>
              <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-danger-500" />Not answered</div>
              <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-status-marked" />Marked</div>
            </div>
          </div>
        </div>
      </div>
      <div className="absolute -bottom-9 -left-6 hidden rounded-xl bg-white px-4 py-3 text-foreground shadow-xl ring-1 ring-border sm:flex sm:items-center sm:gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-success-50 text-success-600">
          <Check className="h-5 w-5" strokeWidth={3} />
        </span>
        <div>
          <div className="text-[11px] font-medium text-muted-foreground">Auto-saved</div>
          <div className="text-sm font-bold text-brand-900">14 answered · 2 marked</div>
        </div>
      </div>
    </div>
  );
}

/** Decorative replica of the result screen. */
function ResultPreview() {
  const subjects = [
    { s: "Constitutional Law", v: 88 },
    { s: "BNS / IPC", v: 76 },
    { s: "BNSS / CrPC", v: 64 },
    { s: "Evidence", v: 82 },
    { s: "Contract", v: 58 },
  ];
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-[520px]">
      <div className="rounded-3xl bg-white p-6 shadow-[0_30px_70px_-30px_rgb(49_1_72/0.45)] ring-1 ring-border sm:p-8">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">Your result</div>
            <div className="mt-1 font-display text-lg font-bold text-brand-900">AIBE Full Mock · Test 03</div>
          </div>
          <span className="rounded-full bg-success-50 px-3 py-1 text-xs font-bold text-success-700 ring-1 ring-success-200">Passed</span>
        </div>
        <div className="mt-6 flex items-center gap-6">
          <div className="relative h-28 w-28 shrink-0">
            <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
              <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--color-brand-50)" strokeWidth="3.5" />
              <circle cx="18" cy="18" r="15.5" fill="none" stroke="url(#g)" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="72.0 97.4" />
              <defs>
                <linearGradient id="g" x1="0" x2="1">
                  <stop offset="0" stopColor="#22c3b6" />
                  <stop offset="1" stopColor="#66338f" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-2xl font-extrabold text-brand-900">74</span>
              <span className="text-[10px] font-semibold text-muted-foreground">of 100</span>
            </div>
          </div>
          <div className="grid flex-1 grid-cols-2 gap-3">
            {[
              { k: "Accuracy", v: "82%" },
              { k: "Attempted", v: "90" },
              { k: "Time used", v: "2h 51m" },
              { k: "Pass mark", v: "45" },
            ].map((m) => (
              <div key={m.k} className="rounded-xl bg-muted/70 px-3 py-2.5">
                <div className="text-[11px] font-medium text-muted-foreground">{m.k}</div>
                <div className="font-display text-base font-bold text-brand-900">{m.v}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-7 space-y-3">
          {subjects.map((x) => (
            <div key={x.s}>
              <div className="flex justify-between text-xs">
                <span className="font-medium text-brand-800">{x.s}</span>
                <span className="font-semibold text-brand-900">{x.v}%</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-brand-50">
                <div className="h-full rounded-full bg-gradient-to-r from-accent-400 to-brand-500" style={{ width: `${x.v}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="absolute -right-3 -top-5 rounded-xl bg-brand-900 px-4 py-2.5 text-white shadow-xl">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-accent-300">Best subject</div>
        <div className="text-sm font-bold">Constitutional Law</div>
      </div>
    </div>
  );
}
