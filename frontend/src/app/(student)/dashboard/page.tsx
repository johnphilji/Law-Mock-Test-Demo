"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Award, BarChart3, CalendarClock, ChevronRight, Clock, FileCheck2, MailWarning, PlayCircle, Sparkles, Target, TrendingUp } from "lucide-react";

interface Dashboard {
  user: { name: string; email: string; isEmailVerified: boolean };
  plan: { active: boolean; expiresAt: string | null; daysLeft: number };
  stats: {
    testsCompleted: number;
    attemptsCompleted: number;
    publishedTests: number;
    averagePercentage: number | null;
    bestPercentage: number | null;
    percentile: number | null;
  };
  inProgress: { testId: string; title: string; examName: string; expiresAt: string } | null;
  recentResults: {
    attemptId: string;
    testId: string;
    title: string;
    examName: string;
    submittedAt: string;
    score: number;
    totalMarks: number;
    percentage: number;
    correct: number;
    incorrect: number;
  }[];
  myTests: {
    id: string;
    title: string;
    examName: string;
    type: string;
    durationMinutes: number;
    totalQuestions: number;
    totalMarks: number;
    status: "in_progress" | "completed" | "new";
  }[];
}

const typeLabel: Record<string, string> = { MOCK: "Full mock", SECTIONAL: "Sectional", TOPIC: "Topic drill" };
const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function scoreTone(p: number) {
  if (p >= 70) return "text-success-700 bg-success-50";
  if (p >= 40) return "text-warning-700 bg-warning-50";
  return "text-danger-700 bg-danger-50";
}

export default function StudentDashboard() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch("/api/student/dashboard")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setFailed(true));
  }, []);

  if (failed) {
    return (
      <div className="rounded-2xl border border-danger-200 bg-danger-50 p-8 text-center text-sm text-danger-700">
        We couldn&apos;t load your dashboard. Please refresh the page.
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <div className="h-40 animate-pulse rounded-2xl bg-slate-200/70" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-200/70" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-2xl bg-slate-200/70" />
      </div>
    );
  }

  const { user, plan, stats } = data;
  const nextNew = data.myTests.find((t) => t.status === "new");
  const firstName = user.name.split(" ")[0] || "there";
  const daysLeft = Math.max(0, plan.daysLeft);
  const trend = [...data.recentResults].reverse();

  return (
    <div className="space-y-6">
      {!user.isEmailVerified && (
        <div className="flex flex-col gap-3 rounded-xl border border-warning-200 bg-warning-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <MailWarning className="h-5 w-5 shrink-0 text-warning-600" />
            <p className="text-sm text-warning-800">
              <span className="font-semibold">Verify your email.</span> Confirm {user.email} to buy a plan and receive receipts.
            </p>
          </div>
          <Link href="/account" className="shrink-0 rounded-lg bg-warning-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-warning-600">
            Verify now
          </Link>
        </div>
      )}

      {/* Hero */}
      <section className="hero-navy relative overflow-hidden rounded-2xl px-6 py-7 text-white sm:px-8 shadow-[0_20px_40px_-24px_rgb(16_42_67/0.7)] animate-in-up">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-brand-700/40 blur-2xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-28 right-40 h-60 w-60 rounded-full bg-accent-500/10 blur-2xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <p className="text-sm text-brand-200">{greeting()},</p>
            <h1 className="mt-0.5 text-3xl font-bold tracking-tight">{firstName}</h1>
            <p className="mt-2 text-sm leading-relaxed text-brand-200">
              {data.inProgress
                ? "You have a test in progress. Pick up where you left off — the timer is still running."
                : stats.attemptsCompleted
                  ? "Keep the momentum going. Regular full-length practice is the surest way to improve your score."
                  : "Start with a full-length mock to see where you stand, then target your weak subjects."}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {data.inProgress ? (
                <Link
                  href={`/test/${data.inProgress.testId}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-accent-500 px-4 py-2.5 text-sm font-semibold text-brand-900 transition hover:bg-accent-400"
                >
                  <PlayCircle className="h-4 w-4" /> Resume {data.inProgress.title}
                </Link>
              ) : nextNew && plan.active ? (
                <Link
                  href={`/test/${nextNew.id}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-accent-500 px-4 py-2.5 text-sm font-semibold text-brand-900 transition hover:bg-accent-400"
                >
                  <PlayCircle className="h-4 w-4" /> Start {nextNew.title}
                </Link>
              ) : !plan.active ? (
                <Link
                  href="/checkout"
                  className="inline-flex items-center gap-2 rounded-lg bg-accent-500 px-4 py-2.5 text-sm font-semibold text-brand-900 transition hover:bg-accent-400"
                >
                  <Sparkles className="h-4 w-4" /> Unlock all tests · ₹49
                </Link>
              ) : null}
              <Link
                href="/tests"
                className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/10"
              >
                Browse all tests <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="w-full rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur lg:w-72">
            <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-brand-300">
              <CalendarClock className="h-4 w-4" /> Your plan
            </p>
            {plan.active && plan.expiresAt ? (
              <>
                <p className="mt-2 text-lg font-semibold">Active · {daysLeft} day{daysLeft === 1 ? "" : "s"} left</p>
                <p className="text-xs text-brand-300">Valid until {fmtDate(plan.expiresAt)}</p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-accent-400" style={{ width: `${Math.min(100, (daysLeft / 30) * 100)}%` }} />
                </div>
              </>
            ) : (
              <>
                <p className="mt-2 text-lg font-semibold">No active plan</p>
                <p className="text-xs text-brand-300">₹49 unlocks all {stats.publishedTests} tests for 30 days.</p>
                <Link href="/checkout" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-accent-400 hover:underline">
                  See plan <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={FileCheck2} label="Tests completed" value={`${stats.testsCompleted}`} hint={`of ${stats.publishedTests} available`} />
        <Stat icon={BarChart3} label="Average score" value={stats.averagePercentage === null ? "—" : `${stats.averagePercentage}%`} hint={`${stats.attemptsCompleted} attempt${stats.attemptsCompleted === 1 ? "" : "s"}`} />
        <Stat icon={Award} label="Best score" value={stats.bestPercentage === null ? "—" : `${stats.bestPercentage}%`} hint="Highest percentage" />
        <Stat
          icon={TrendingUp}
          label="Percentile"
          value={stats.percentile === null ? "—" : `${stats.percentile}`}
          hint={stats.percentile === null ? "Shown once enough candidates finish" : "Among all candidates"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Recent results */}
        <section className="rounded-2xl border border-slate-200/80 bg-white shadow-card lg:col-span-3">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Recent results</h2>
              <p className="text-xs text-slate-500">Your latest completed attempts</p>
            </div>
            <Link href="/results" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
              All results <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {data.recentResults.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Target className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-slate-900">No results yet</p>
              <p className="mt-1 text-xs text-slate-500">Finish your first test to see your score, accuracy and trend here.</p>
            </div>
          ) : (
            <>
              {trend.length > 1 && (
                <div className="border-b border-slate-100 px-5 py-4">
                  <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-slate-400">Score trend</p>
                  <div className="flex h-20 items-end gap-2">
                    {trend.map((r) => (
                      <div key={r.attemptId} className="group relative flex h-full flex-1 flex-col items-center justify-end" title={`${r.title}: ${r.percentage}%`}>
                        <span className="mb-1 text-[10px] font-semibold tabular-nums text-slate-500 opacity-0 transition group-hover:opacity-100">{r.percentage}%</span>
                        <div className="w-full max-w-10 rounded-t bg-brand-700 transition group-hover:bg-brand-800" style={{ height: `${Math.max(4, r.percentage)}%` }} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <ul className="divide-y divide-slate-100">
                {data.recentResults.map((r) => (
                  <li key={r.attemptId}>
                    <Link href={`/results?attemptId=${r.attemptId}`} className="flex items-center gap-4 px-5 py-3 transition hover:bg-slate-50">
                      <span className={`flex h-11 w-14 shrink-0 items-center justify-center rounded-lg text-sm font-bold tabular-nums ${scoreTone(r.percentage)}`}>
                        {Math.round(r.percentage)}%
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900">{r.title}</p>
                        <p className="text-xs text-slate-500">
                          {r.score} / {r.totalMarks} marks · {r.correct} correct · {r.incorrect} wrong · {fmtDate(r.submittedAt)}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        {/* Your mock tests */}
        <section className="rounded-2xl border border-slate-200/80 bg-white shadow-card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Your mock tests</h2>
              <p className="text-xs text-slate-500">
                {plan.active ? "All tests are unlocked with your plan" : "Get a plan to unlock every test"}
              </p>
            </div>
            <Link href="/tests" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
              View all <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {data.myTests.length === 0 ? (
            <p className="px-5 py-12 text-center text-sm text-slate-500">Tests are being prepared. Check back soon.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.myTests.map((t) => {
                const locked = !plan.active && t.status !== "in_progress";
                const label = locked ? "Unlock" : t.status === "in_progress" ? "Resume" : t.status === "completed" ? "Retake" : "Start";
                return (
                  <li key={t.id} className="flex items-center gap-3 px-5 py-3.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium text-slate-900">{t.title}</p>
                        {t.status === "completed" && (
                          <span className="shrink-0 rounded-full bg-success-50 px-2 py-0.5 text-[10px] font-semibold text-success-700 ring-1 ring-inset ring-success-200">
                            Attempted
                          </span>
                        )}
                        {t.status === "in_progress" && (
                          <span className="shrink-0 rounded-full bg-accent-50 px-2 py-0.5 text-[10px] font-semibold text-accent-800 ring-1 ring-inset ring-accent-200">
                            In progress
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                        <span>{typeLabel[t.type] ?? t.type}</span>·<span>{t.totalQuestions} Qs</span>·
                        <Clock className="h-3 w-3" />
                        <span>{t.durationMinutes} min</span>
                      </p>
                    </div>
                    <Link
                      href={locked ? "/checkout" : `/test/${t.id}`}
                      className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        locked
                          ? "border border-brand-200 text-brand-800 hover:bg-brand-50"
                          : t.status === "completed"
                            ? "border border-slate-200 text-slate-700 hover:bg-slate-50"
                            : "bg-brand-800 text-white hover:bg-brand-900"
                      }`}
                    >
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, hint }: { icon: typeof Award; label: string; value: string; hint: string }) {
  return (
    <div className="lift rounded-xl border border-slate-200/80 bg-white shadow-card p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-900">{value}</p>
      <p className="mt-0.5 text-xs text-slate-500">{hint}</p>
    </div>
  );
}
