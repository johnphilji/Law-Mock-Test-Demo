"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, Check, ChevronDown, Clock, Flag, LayoutGrid, Menu, Timer, X } from "lucide-react";
import { BrandLogo, BrandMark, Wordmark } from "@/components/ui/brand";
import { PLANS } from "@/lib/constants";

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
    <div className="min-h-screen bg-white text-[#1f1a14] antialiased">
      {/* ------------------------------------------------------------------ NAV */}
      <header className="sticky top-0 z-50 border-b border-[#ebe7e1] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
          <BrandLogo href="/" size={32} />
          <nav className="hidden items-center gap-7 lg:flex" aria-label="Main">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="text-[14px] font-medium text-[#4a3d57] transition-colors hover:text-brand-900">
                {n.label}
              </a>
            ))}
          </nav>
          <div className="hidden items-center gap-5 lg:flex">
            <Link href="/login" className="text-[14px] font-semibold text-brand-900 hover:text-brand-700">
              Log in
            </Link>
            <Link href="/register" className="btn-brand rounded-md px-4 py-2.5 text-[14px] font-semibold">
              Create account
            </Link>
          </div>
          <button
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-brand-900 hover:bg-brand-50 lg:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {menuOpen && (
          <div className="border-t border-[#ebe7e1] bg-white px-5 pb-5 pt-2 lg:hidden">
            {NAV.map((n) => (
              <a
                key={n.href}
                href={n.href}
                onClick={() => setMenuOpen(false)}
                className="block border-b border-[#f1eee9] py-3.5 text-[15px] font-medium text-brand-900"
              >
                {n.label}
              </a>
            ))}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link href="/login" className="rounded-md border border-[#d9d3cb] px-4 py-2.5 text-center text-sm font-semibold text-brand-900">
                Log in
              </Link>
              <Link href="/register" className="btn-brand rounded-md px-4 py-2.5 text-center text-sm font-semibold">
                Create account
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* ----------------------------------------------------------------- HERO */}
      <section className="bg-paper border-b border-[#ebe7e1]">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:py-24">
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-accent-600">All India Bar Examination</p>
            <h1 className="mt-5 font-display text-[2.7rem] font-semibold leading-[1.06] tracking-[-0.02em] text-brand-950 sm:text-[3.6rem] lg:text-[4rem]">
              Practise the AIBE the way you&apos;ll sit it.
            </h1>
            <p className="mt-6 max-w-[34rem] text-[17px] leading-[1.7] text-[#4a3d57]">
              Full-length mock tests, subject-wise papers and topic drills across the whole syllabus, on a timed test screen modelled on the
              real computer-based exam.
            </p>
            <div className="mt-9 flex flex-col gap-4 sm:flex-row sm:items-center">
              <Link href="/checkout" className="btn-brand inline-flex items-center justify-center gap-2 rounded-md px-6 py-3.5 text-[15px] font-semibold">
                Get access · from {FROM_PRICE}
              </Link>
              <a href="#library" className="group inline-flex items-center justify-center gap-1.5 px-2 py-3 text-[15px] font-semibold text-brand-900">
                See the test series
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </a>
            </div>
            <dl className="mt-12 grid grid-cols-2 border-t border-[#e2ddd5] sm:grid-cols-4">
              {[
                ["100", "questions per mock"],
                ["3h 30m", "timed, like the exam"],
                ["19", "subjects covered"],
                [FROM_PRICE, `for ${SHORT_PLAN.durationDays} days`],
              ].map(([v, k], i) => (
                <div key={k} className={`pt-5 ${i % 2 ? "pl-5" : ""} ${i > 0 ? "sm:border-l sm:border-[#e2ddd5] sm:pl-5" : ""}`}>
                  <dt className="sr-only">{k}</dt>
                  <dd className="font-display text-2xl font-semibold text-brand-950">{v}</dd>
                  <dd className="mt-1 text-[13px] text-[#6b6255]">{k}</dd>
                </div>
              ))}
            </dl>
          </div>
          <ExamPreview />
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
          <div className="mt-14 grid border-t border-[#e2ddd5] md:grid-cols-3">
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
            ].map((f, i) => (
              <div key={f.n} className={`py-9 md:px-9 ${i === 0 ? "md:pl-0" : "md:border-l md:border-[#e2ddd5]"} ${i < 2 ? "border-b border-[#e2ddd5] md:border-b-0" : ""}`}>
                <div className="font-display text-[15px] font-semibold text-accent-600">{f.n}</div>
                <h3 className="mt-3 font-display text-[1.6rem] font-semibold text-brand-950">{f.title}</h3>
                <p className="mt-3 leading-[1.7] text-[#5a5145]">{f.text}</p>
                <p className="mt-6 text-[13px] font-semibold text-brand-700">{f.count}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- SYLLABUS */}
      <section id="syllabus" className="bg-paper scroll-mt-20 border-y border-[#ebe7e1] py-20 sm:py-28">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.6fr]">
          <div>
            <SectionHead
              label="Syllabus"
              title="Every subject on the AIBE paper."
              text="Questions are spread across the full syllabus, with the new criminal laws (BNS, BNSS and BSA) covered alongside the older codes."
            />
          </div>
          <ol className="grid gap-x-10 sm:grid-cols-2">
            {SUBJECTS.map((s, i) => (
              <li key={s} className="flex items-baseline gap-4 border-b border-[#e2ddd5] py-3.5">
                <span className="w-6 shrink-0 font-display text-sm font-semibold tabular-nums text-accent-600">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-[15px] text-brand-950">{s}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ------------------------------------------------------------ EXAM SCREEN */}
      <section id="exam" className="scroll-mt-20 bg-[#1f1912] py-20 text-white sm:py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-16 px-5 sm:px-8 lg:grid-cols-2">
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-accent-300">The exam screen</p>
            <h2 className="mt-4 font-display text-4xl font-semibold leading-[1.12] tracking-[-0.015em] sm:text-[2.9rem]">
              Nothing on exam day should be new.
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
                <div key={f.title} className="border-t border-white/15 pt-5">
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
            <ul className="mt-9 space-y-3 text-[15px] text-[#4a3d57]">
              {["One full mock test free when you create an account", "Secure payment by Razorpay: UPI, cards and net banking", "Instant access once payment is confirmed", "Buy again any time to add more days"].map((t) => (
                <li key={t} className="flex gap-3">
                  <Check className="mt-0.5 h-[18px] w-[18px] shrink-0 text-accent-600" strokeWidth={2.5} />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-[#e2ddd5] bg-white p-8 shadow-[0_1px_0_#e2ddd5,0_24px_48px_-32px_rgb(42_1_64/0.35)] sm:p-10">
            <div className="flex items-center justify-between gap-4">
              <div className="text-[13px] font-semibold uppercase tracking-[0.14em] text-accent-600">Full access</div>
              <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800">One-time</span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-[#e2ddd5] bg-[#e2ddd5]">
              {PLANS.map((p) => (
                <div key={p.id} className="relative bg-white px-5 py-5">
                  {p.id === LONG_PLAN.id && (
                    <span className="absolute right-3 top-3 rounded bg-accent-100 px-1.5 py-0.5 text-[11px] font-semibold text-accent-900">Best value</span>
                  )}
                  <div className="text-[13px] text-[#6b6255]">{p.durationDays} days</div>
                  <div className="mt-2 font-display text-[2.6rem] font-semibold leading-none text-brand-950">{rupees(p.pricePaise)}</div>
                </div>
              ))}
            </div>
            <div className="border-b border-[#ebe7e1] pb-7" />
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
            <Link href="/checkout" className="btn-brand mt-9 flex w-full items-center justify-center gap-2 rounded-md py-3.5 text-[15px] font-semibold">
              Get access <ArrowRight className="h-4 w-4" />
            </Link>
            <p className="mt-4 text-center text-[13px] text-[#6b6255]">
              New here?{" "}
              <Link href="/register" className="font-semibold text-brand-800 underline-offset-2 hover:underline">
                Create a free account and take one mock free
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------- FAQ */}
      <section id="faq" className="bg-paper scroll-mt-20 border-t border-[#ebe7e1] py-20 sm:py-28">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.6fr]">
          <div>
            <SectionHead label="FAQ" title="Questions, answered." />
            <p className="mt-5 text-[15px] leading-relaxed text-[#5a5145]">
              Something else? Write to{" "}
              <a href="mailto:support@educhase.com" className="font-semibold text-brand-800 underline underline-offset-2">
                support@educhase.com
              </a>
              .
            </p>
          </div>
          <div className="border-t border-[#e2ddd5]">
            {FAQS.map((f) => (
              <details key={f.q} className="group border-b border-[#e2ddd5]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-left text-[17px] font-semibold text-brand-950 [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown className="h-5 w-5 shrink-0 text-[#8c8273] transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <p className="max-w-2xl pb-6 text-[15px] leading-[1.75] text-[#5a5145]">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- FOOTER */}
      <footer className="bg-[#15110b] text-brand-100/80">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <BrandLogo href="/" size={34} dark />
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
        <div className="border-t border-white/10">
          <div className="mx-auto max-w-6xl px-5 py-6 text-xs text-brand-200/70 sm:px-8">
            © {new Date().getFullYear()} <Wordmark dark className="not-italic" />. An independent platform, not affiliated with the Bar Council of India.
          </div>
        </div>
      </footer>
    </div>
  );
}

function SectionHead({ label, title, text }: { label: string; title: string; text?: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-accent-600">{label}</p>
      <h2 className="mt-4 text-balance font-display text-4xl font-semibold leading-[1.12] tracking-[-0.015em] text-brand-950 sm:text-[2.9rem]">{title}</h2>
      {text && <p className="mt-5 text-[17px] leading-[1.7] text-[#5a5145]">{text}</p>}
    </div>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <div className="text-[13px] font-semibold text-white">{title}</div>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map((l) => (
          <li key={l.label}>
            <a href={l.href} className="transition-colors hover:text-white">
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
    v: "bg-white text-[#4a3d57] ring-1 ring-[#d9d3cb]",
    c: "bg-white text-brand-950 ring-2 ring-brand-800",
  };
  return (
    <div aria-hidden className="mx-auto w-full max-w-[580px] lg:mx-0">
      <div className="overflow-hidden rounded-lg border border-[#d9d3cb] bg-white shadow-[0_30px_60px_-30px_rgb(42_1_64/0.4)]">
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
          <div className="border-r border-[#ebe7e1] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#6b6255]">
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
                    i === 1 ? "border-brand-800 bg-brand-50 font-semibold text-brand-950" : "border-[#e2ddd5] text-[#4a3d57]"
                  }`}
                >
                  <span className={`flex h-4 w-4 items-center justify-center rounded-full border ${i === 1 ? "border-brand-800" : "border-[#c9c2b8]"}`}>
                    {i === 1 && <span className="h-2 w-2 rounded-full bg-brand-800" />}
                  </span>
                  {o}
                </div>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <span className="rounded border border-[#e2ddd5] px-2.5 py-1.5 text-[11px] font-semibold text-[#4a3d57]">Mark for review</span>
              <span className="ml-auto rounded bg-brand-900 px-3 py-1.5 text-[11px] font-semibold text-white">Save &amp; next</span>
            </div>
          </div>
          <div className="bg-[#faf9f7] p-3 sm:p-4">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6b6255]">Questions</div>
            <div className="mt-2.5 grid grid-cols-5 gap-1.5">
              {palette.map((p, i) => (
                <span key={i} className={`flex aspect-square items-center justify-center rounded-sm text-[10px] font-bold ${cls[p]}`}>
                  {i + 1}
                </span>
              ))}
            </div>
            <div className="mt-3 space-y-1 text-[9.5px] text-[#6b6255]">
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
    <div aria-hidden className="mx-auto w-full max-w-[500px] rounded-lg bg-white p-7 text-brand-950 shadow-[0_40px_80px_-40px_rgb(0_0_0/0.6)] sm:p-8">
      <div className="flex items-start justify-between gap-4 border-b border-[#ebe7e1] pb-6">
        <div>
          <div className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#6b6255]">Result</div>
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
            <div className="mt-1.5 text-xs text-[#6b6255]">{k}</div>
          </div>
        ))}
      </div>
      <div className="space-y-3.5 border-t border-[#ebe7e1] pt-6">
        {subjects.map((x) => (
          <div key={x.s}>
            <div className="flex justify-between text-[13px]">
              <span className="text-[#4a3d57]">{x.s}</span>
              <span className="font-semibold tabular-nums">{x.v}%</span>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-[#efece7]">
              <div className="h-full rounded-full bg-accent-500" style={{ width: `${x.v}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
