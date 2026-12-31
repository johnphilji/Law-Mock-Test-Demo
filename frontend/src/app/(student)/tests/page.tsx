"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Clock, FileText, Lock, PlayCircle, Search, Sparkles, Target } from "lucide-react";
import { LOWEST_PLAN_PRICE_PAISE } from "@/lib/constants";

interface TestItem {
  id: string;
  title: string;
  description: string | null;
  examName: string;
  type: "MOCK" | "SECTIONAL" | "TOPIC" | string;
  durationMinutes: number;
  totalQuestions: number;
  totalMarks: number;
  isPurchased: boolean;
  isFree?: boolean;
  attempted: boolean;
  inProgress: boolean;
}

interface Catalog {
  hasActiveSubscription: boolean;
  signedIn?: boolean;
  planExpiresAt: string | null;
  tests: TestItem[];
}

const TYPES = [
  { id: "ALL", label: "All tests" },
  { id: "MOCK", label: "Full mocks" },
  { id: "SECTIONAL", label: "Sectional" },
  { id: "TOPIC", label: "Topic drills" },
];
const typeLabel: Record<string, string> = { MOCK: "Full mock", SECTIONAL: "Sectional", TOPIC: "Topic drill" };
const typeIcon: Record<string, typeof FileText> = { MOCK: FileText, SECTIONAL: BookOpen, TOPIC: Target };

function formatDuration(min: number) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export default function StudentTestsCatalog() {
  const [data, setData] = useState<Catalog | null>(null);
  const [failed, setFailed] = useState(false);
  const [filterType, setFilterType] = useState("ALL");
  const [exam, setExam] = useState("ALL");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/tests")
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((d: Catalog) => setData(d))
      .catch(() => setFailed(true));
  }, []);

  const exams = useMemo(() => [...new Set((data?.tests ?? []).map((t) => t.examName))].sort(), [data]);
  const tests = useMemo(
    () =>
      (data?.tests ?? []).filter((t) => {
        if (filterType !== "ALL" && t.type !== filterType) return false;
        if (exam !== "ALL" && t.examName !== exam) return false;
        if (search && !`${t.title} ${t.examName}`.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
      }),
    [data, filterType, exam, search],
  );

  const unlocked = Boolean(data?.hasActiveSubscription);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">Mock tests</h1>
          <p className="mt-1 text-sm text-stone-500">Full-length papers, sectional tests and topic drills, timed and marked like the real exam.</p>
        </div>
      </div>

      {/* Plan banner */}
      {data &&
        (unlocked ? (
          <div className="flex flex-col gap-2 rounded-xl border border-success-200 bg-success-50 px-4 py-3 text-sm text-success-800 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-start gap-2 sm:items-center">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success-600 sm:mt-0" />
              <span>
              All tests are unlocked
              {data.planExpiresAt && (
                <span className="text-success-700">
                  {" "}
                  · access until {new Date(data.planExpiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </span>
              )}
              </span>
            </span>
            <Link href="/checkout" className="pl-6 text-xs font-semibold text-success-700 sm:pl-0 hover:underline">
              Manage plan
            </Link>
          </div>
        ) : (
          <div className="hero-navy overflow-hidden flex flex-col gap-3 rounded-xl px-5 py-4 text-white sm:flex-row sm:items-center sm:justify-between shadow-[0_14px_30px_-20px_rgb(33_27_18/0.7)]">
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-accent-400" />
              <div>
                <p className="font-semibold">Unlock every test from ₹{LOWEST_PLAN_PRICE_PAISE / 100}</p>
                <p className="text-sm text-brand-200">30 or 90 days of access to all {data.tests.length} published tests and any added during that time.
                  {data.signedIn && data.tests.some((t) => t.isFree) ? " One mock is free with your account: it's first in the list." : ""}</p>
              </div>
            </div>
            <Link
              href="/checkout"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg btn-teal px-4 py-2 text-sm font-semibold text-brand-950"
            >
              Get access <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ))}

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-stone-200/80 bg-white shadow-card p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 overflow-x-auto">
          {TYPES.map((t) => (
            <button
              key={t.id}
              onClick={() => setFilterType(t.id)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filterType === t.id ? "bg-brand-800 text-white" : "text-stone-600 hover:bg-stone-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          {exams.length > 1 && (
            <select
              value={exam}
              onChange={(e) => setExam(e.target.value)}
              className="h-9 rounded-md border border-stone-300 bg-white px-2 text-sm text-stone-700 focus:outline-none focus:border-brand-950 focus:shadow-[0_0_0_1px_var(--color-brand-950)] hover:border-stone-400"
            >
              <option value="ALL">All exams</option>
              {exams.map((e) => (
                <option key={e}>{e}</option>
              ))}
            </select>
          )}
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tests"
              className="h-9 w-full rounded-md border border-stone-300 pl-9 pr-3 text-sm focus:outline-none focus:border-brand-950 focus:shadow-[0_0_0_1px_var(--color-brand-950)] hover:border-stone-400"
            />
          </div>
        </div>
      </div>

      {/* Grid */}
      {!data && !failed ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-60 animate-pulse rounded-2xl bg-stone-200/70" />
          ))}
        </div>
      ) : failed ? (
        <div className="rounded-2xl border border-danger-200 bg-danger-50 p-8 text-center text-sm text-danger-700">
          We couldn&apos;t load the tests. Please refresh the page.
        </div>
      ) : tests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-14 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
            <BookOpen className="h-7 w-7" />
          </div>
          <h3 className="text-base font-semibold text-stone-900">{data!.tests.length ? "No tests match your filters" : "Tests are on the way"}</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-stone-500">
            {data!.tests.length ? "Try a different filter or search term." : "New mock tests are being prepared. They'll appear here as soon as they're published."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {tests.map((t) => {
            const Icon = typeIcon[t.type] ?? FileText;
            return (
              <article key={t.id} className="lift group flex flex-col rounded-2xl border border-stone-200/80 bg-white shadow-card transition hover:border-brand-300 hover:shadow-md">
                <div className="flex-1 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-brand-50 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-brand-700">
                      <Icon className="h-3.5 w-3.5" />
                      {typeLabel[t.type] ?? t.type}
                    </span>
                    {t.isFree && !t.inProgress && !t.attempted && !unlocked ? (
                      <span className="rounded-md bg-accent-100 px-2 py-1 text-[11px] font-semibold text-accent-900">Free</span>
                    ) : t.inProgress ? (
                      <span className="rounded-md bg-warning-50 px-2 py-1 text-[11px] font-semibold text-warning-700">In progress</span>
                    ) : t.attempted ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-success-50 px-2 py-1 text-[11px] font-semibold text-success-700">
                        <CheckCircle2 className="h-3 w-3" /> Attempted
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mt-3 text-base font-semibold leading-snug text-stone-900">{t.title}</h3>
                  <p className="mt-0.5 text-xs font-medium text-stone-500">{t.examName}</p>
                  {t.description && <p className="mt-2 line-clamp-2 text-sm text-stone-600">{t.description}</p>}

                  <dl className="mt-4 grid grid-cols-3 divide-x divide-stone-100 rounded-xl border border-stone-100 bg-stone-50 text-center">
                    <div className="px-2 py-2.5">
                      <dt className="text-[10px] font-medium uppercase tracking-wide text-stone-400">Questions</dt>
                      <dd className="text-sm font-semibold tabular-nums text-stone-800">{t.totalQuestions}</dd>
                    </div>
                    <div className="px-2 py-2.5">
                      <dt className="text-[10px] font-medium uppercase tracking-wide text-stone-400">Marks</dt>
                      <dd className="text-sm font-semibold tabular-nums text-stone-800">{t.totalMarks}</dd>
                    </div>
                    <div className="px-2 py-2.5">
                      <dt className="text-[10px] font-medium uppercase tracking-wide text-stone-400">Time</dt>
                      <dd className="flex items-center justify-center gap-1 text-sm font-semibold text-stone-800">
                        <Clock className="h-3 w-3 text-stone-400" />
                        {formatDuration(t.durationMinutes)}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-stone-100 px-5 py-3.5">
                  {t.isPurchased ? (
                    <>
                      <span className="text-xs text-stone-500">{t.attempted ? "You can take it again" : t.isFree && !unlocked ? "Free with your account" : "Included in your plan"}</span>
                      <Link
                        href={`/test/${t.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-brand-800 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-900"
                      >
                        <PlayCircle className="h-4 w-4" />
                        {t.inProgress ? "Resume" : t.attempted ? "Retake" : "Start test"}
                      </Link>
                    </>
                  ) : (
                    <>
                      <span className="inline-flex items-center gap-1.5 text-xs text-stone-500">
                        <Lock className="h-3.5 w-3.5" /> Needs a plan
                      </span>
                      <Link
                        href="/checkout"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 px-3 py-2 text-xs font-semibold text-brand-800 transition hover:bg-brand-50"
                      >
                        Unlock <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
