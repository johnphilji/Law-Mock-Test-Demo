"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, Award, CheckCircle2, ChevronRight, Clock, Loader2, MinusCircle, Printer, RotateCcw, Target, Trophy, XCircle } from "lucide-react";

interface ResultQuestion {
  questionId: string;
  order: number;
  subject: string;
  questionText: string;
  explanation: string;
  marks: number;
  negativeMarks: number;
  awarded: number;
  options: { key: string; text: string; isCorrect?: boolean }[];
  selectedOptionKey: string | null;
  correctOptionKey: string;
  isCorrect: boolean;
  isUnanswered: boolean;
}

interface SubjectRow {
  subject: string;
  total: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  marks: number;
  maxMarks: number;
}

interface AttemptResult {
  attemptId: string;
  testId: string;
  testTitle: string;
  examName: string;
  status: string;
  score: number;
  totalMarks: number;
  percentage: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  timeTakenSeconds: number;
  durationMinutes: number;
  submittedAt: string;
  rank: number;
  totalCandidates: number;
  subjects: SubjectRow[];
  questions: ResultQuestion[];
}

interface PastAttempt {
  id: string;
  testId: string;
  testTitle: string;
  examName: string;
  score: number;
  totalMarks: number;
  percentage: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  timeTakenSeconds: number;
  submittedAt: string;
}

const fmtDate = (d: string, time = false) =>
  new Date(d).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(time ? { hour: "numeric", minute: "2-digit" } : {}),
  });

function fmtTime(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h ? `${h}h ${m}m` : `${m}m ${s.toString().padStart(2, "0")}s`;
}

function tone(p: number) {
  if (p >= 70) return { text: "text-success-700", bg: "bg-success-50", bar: "bg-success-500" };
  if (p >= 40) return { text: "text-warning-700", bg: "bg-warning-50", bar: "bg-warning-500" };
  return { text: "text-danger-700", bg: "bg-danger-50", bar: "bg-danger-500" };
}

const num = (n: number) => (Number.isInteger(n) ? `${n}` : n.toFixed(2));

function ResultsContent() {
  const attemptId = useSearchParams().get("attemptId");
  return attemptId ? <Scorecard key={attemptId} attemptId={attemptId} /> : <AttemptList />;
}

function AttemptList() {
  const [attempts, setAttempts] = useState<PastAttempt[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch("/api/attempts")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setAttempts(d.attempts ?? []))
      .catch(() => setFailed(true));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Results</h1>
        <p className="mt-1 text-sm text-slate-500">Scorecards, subject-wise analysis and full solutions for every test you&apos;ve submitted.</p>
      </div>

      {failed ? (
        <div className="rounded-2xl border border-danger-200 bg-danger-50 p-8 text-center text-sm text-danger-700">We couldn&apos;t load your results. Please refresh.</div>
      ) : !attempts ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-slate-200/70" />
          ))}
        </div>
      ) : attempts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
            <Target className="h-7 w-7" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">No results yet</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">Submit your first mock test and your scorecard will appear here.</p>
          <Link href="/tests" className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-brand-800 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-900">
            Browse tests <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card">
          <div className="hidden grid-cols-12 gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500 md:grid">
            <span className="col-span-5">Test</span>
            <span className="col-span-2 text-right">Score</span>
            <span className="col-span-2 text-right">Correct / wrong / skipped</span>
            <span className="col-span-2 text-right">Time</span>
            <span className="col-span-1" />
          </div>
          <ul className="divide-y divide-slate-100">
            {attempts.map((a) => {
              const t = tone(a.percentage);
              return (
                <li key={a.id}>
                  <Link href={`/results?attemptId=${a.id}`} className="grid grid-cols-12 items-center gap-4 px-5 py-4 transition hover:bg-slate-50">
                    <div className="col-span-12 flex min-w-0 items-center gap-4 md:col-span-5">
                      <span className={`flex h-11 w-14 shrink-0 items-center justify-center rounded-lg text-sm font-bold tabular-nums ${t.bg} ${t.text}`}>
                        {Math.round(a.percentage)}%
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{a.testTitle}</p>
                        <p className="text-xs text-slate-500">
                          {a.examName} · {fmtDate(a.submittedAt)}
                        </p>
                        <p className="mt-0.5 text-xs tabular-nums text-slate-500 md:hidden">
                          {num(a.score)} / {num(a.totalMarks)} marks · {a.correctCount} correct · {a.incorrectCount} wrong · {fmtTime(a.timeTakenSeconds)}
                        </p>
                      </div>
                    </div>
                    <span className="hidden text-sm tabular-nums text-slate-900 md:col-span-2 md:block md:text-right">
                      <span className="font-semibold">{num(a.score)}</span>
                      <span className="text-slate-400"> / {num(a.totalMarks)}</span>
                    </span>
                    <span className="hidden text-sm tabular-nums md:col-span-2 md:block md:text-right">
                      <span className="text-success-700">{a.correctCount}</span>
                      <span className="text-slate-300"> / </span>
                      <span className="text-danger-600">{a.incorrectCount}</span>
                      <span className="text-slate-300"> / </span>
                      <span className="text-slate-500">{a.unansweredCount}</span>
                    </span>
                    <span className="hidden whitespace-nowrap text-right text-sm tabular-nums text-slate-500 md:col-span-2 md:block">{fmtTime(a.timeTakenSeconds)}</span>
                    <ChevronRight className="col-span-1 hidden h-4 w-4 justify-self-end text-slate-300 md:block" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

type Filter = "all" | "correct" | "incorrect" | "unanswered";

function Scorecard({ attemptId }: { attemptId: string }) {
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"analysis" | "solutions">("analysis");
  const [filter, setFilter] = useState<Filter>("all");
  const [subject, setSubject] = useState("ALL");

  useEffect(() => {
    fetch(`/api/attempts/${attemptId}/result`)
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || "We couldn't load this scorecard.");
        return d;
      })
      .then(setResult)
      .catch((e: Error) => setError(e.message));
  }, [attemptId]);

  const shown = useMemo(
    () =>
      (result?.questions ?? []).filter((q) => {
        if (subject !== "ALL" && q.subject !== subject) return false;
        if (filter === "correct") return q.isCorrect;
        if (filter === "incorrect") return !q.isCorrect && !q.isUnanswered;
        if (filter === "unanswered") return q.isUnanswered;
        return true;
      }),
    [result, filter, subject],
  );

  if (error) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200/80 bg-white shadow-card p-10 text-center">
        <AlertCircle className="mx-auto mb-3 h-8 w-8 text-warning-600" />
        <h2 className="text-base font-semibold text-slate-900">Scorecard unavailable</h2>
        <p className="mt-1 text-sm text-slate-500">{error}</p>
        <Link href="/results" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
          <ArrowLeft className="h-4 w-4" /> All results
        </Link>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-500">
        <Loader2 className="mb-3 h-7 w-7 animate-spin text-brand-700" />
        <p className="text-sm">Loading your scorecard…</p>
      </div>
    );
  }

  const attempted = result.correctCount + result.incorrectCount;
  const accuracy = attempted ? Math.round((result.correctCount / attempted) * 100) : 0;
  const t = tone(result.percentage);
  const negativeTotal = result.questions.filter((q) => !q.isCorrect && !q.isUnanswered).reduce((s, q) => s + q.negativeMarks, 0);
  const subjectsSorted = [...result.subjects].sort((a, b) => b.marks / (b.maxMarks || 1) - a.marks / (a.maxMarks || 1));
  const strongest = result.subjects.length > 1 ? subjectsSorted[0] : null;
  const weakest = result.subjects.length > 1 ? subjectsSorted[subjectsSorted.length - 1] : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link href="/results" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800">
            <ArrowLeft className="h-3.5 w-3.5" /> All results
          </Link>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{result.testTitle}</h1>
          <p className="text-sm text-slate-500">
            {result.examName} · submitted {fmtDate(result.submittedAt, true)}
            {result.status === "AUTO_SUBMITTED" && " · auto-submitted when time ran out"}
          </p>
        </div>
        <div className="flex gap-2 print:hidden">
          <Link
            href={`/test/${result.testId}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Retake
          </Link>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" /> Print
          </button>
        </div>
      </div>

      {/* Headline */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card">
        <div className="grid md:grid-cols-[280px_1fr]">
          <div className="hero-navy flex flex-col items-center justify-center px-6 py-8 text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent-400">Your score</p>
            <p className="mt-2 text-5xl font-bold tabular-nums tracking-tight">{num(result.score)}</p>
            <p className="mt-1 text-sm text-brand-200">out of {num(result.totalMarks)} marks</p>
            <div className="mt-5 w-full max-w-[200px]">
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-accent-400" style={{ width: `${Math.max(0, Math.min(100, result.percentage))}%` }} />
              </div>
              <p className="mt-1.5 text-center text-xs text-brand-200">{result.percentage}%</p>
            </div>
          </div>
          <dl className="grid grid-cols-2 content-center gap-y-1 py-2 lg:grid-cols-4">
            <Metric icon={Trophy} label="Rank" value={`${result.rank}`} hint={`of ${result.totalCandidates} candidate${result.totalCandidates === 1 ? "" : "s"}`} />
            <Metric icon={Target} label="Accuracy" value={`${accuracy}%`} hint={`${result.correctCount} of ${attempted} attempted`} />
            <Metric icon={Clock} label="Time taken" value={fmtTime(result.timeTakenSeconds)} hint={`of ${result.durationMinutes} min allowed`} />
            <Metric icon={MinusCircle} label="Negative marks" value={negativeTotal ? `−${num(negativeTotal)}` : "0"} hint={`${result.incorrectCount} wrong answer${result.incorrectCount === 1 ? "" : "s"}`} />
          </dl>
        </div>
        <div className="grid grid-cols-3 border-t border-slate-100 text-center text-sm">
          <div className="px-4 py-3">
            <span className="inline-flex items-center gap-1.5 font-semibold text-success-700">
              <CheckCircle2 className="h-4 w-4" /> {result.correctCount} correct
            </span>
          </div>
          <div className="border-l border-slate-100 px-4 py-3">
            <span className="inline-flex items-center gap-1.5 font-semibold text-danger-600">
              <XCircle className="h-4 w-4" /> {result.incorrectCount} wrong
            </span>
          </div>
          <div className="border-l border-slate-100 px-4 py-3">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500">
              <MinusCircle className="h-4 w-4" /> {result.unansweredCount} skipped
            </span>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex gap-6 border-b border-slate-200 print:hidden">
        {(
          [
            ["analysis", "Subject analysis"],
            ["solutions", `Solutions (${result.questions.length})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`-mb-px border-b-2 pb-3 text-sm font-semibold transition ${
              tab === id ? "border-brand-800 text-brand-900" : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "analysis" ? (
        <div className="space-y-4">
          {(strongest || weakest) && (
            <div className="grid gap-4 sm:grid-cols-2">
              {strongest && (
                <div className="flex items-center gap-3 rounded-xl border border-success-200 bg-success-50 p-4">
                  <Award className="h-5 w-5 text-success-600" />
                  <p className="text-sm text-success-800">
                    Strongest: <span className="font-semibold">{strongest.subject}</span>
                  </p>
                </div>
              )}
              {weakest && weakest.subject !== strongest?.subject && (
                <div className="flex items-center gap-3 rounded-xl border border-warning-200 bg-warning-50 p-4">
                  <Target className="h-5 w-5 text-warning-600" />
                  <p className="text-sm text-warning-800">
                    Focus next on: <span className="font-semibold">{weakest.subject}</span>
                  </p>
                </div>
              )}
            </div>
          )}
          <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-card">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-2.5 font-semibold">Subject</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Questions</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Correct</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Wrong</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Skipped</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Marks</th>
                  <th className="w-48 px-5 py-2.5 font-semibold">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.subjects.map((s) => {
                  const pct = s.maxMarks ? Math.max(0, (s.marks / s.maxMarks) * 100) : 0;
                  const st = tone(pct);
                  return (
                    <tr key={s.subject}>
                      <td className="px-5 py-3 font-medium text-slate-900">{s.subject}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-slate-600">{s.total}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-success-700">{s.correct}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-danger-600">{s.incorrect}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-slate-500">{s.unanswered}</td>
                      <td className="px-3 py-3 text-right tabular-nums font-semibold text-slate-900">
                        {num(s.marks)} <span className="font-normal text-slate-400">/ {num(s.maxMarks)}</span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div className={`h-full rounded-full ${st.bar}`} style={{ width: `${pct}%` }} />
                          </div>
                          <span className={`w-10 text-right text-xs font-semibold tabular-nums ${st.text}`}>{Math.round(pct)}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className={`text-xs ${t.text}`}>
            {result.percentage >= 70
              ? "Excellent work — you're scoring in a strong range. Keep practising full-length papers to stay consistent."
              : result.percentage >= 40
                ? "A solid base. Review the wrong answers below and revisit your weakest subject before the next mock."
                : "Use the solutions below to understand each mistake, then try a sectional test in your weakest subject."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
            <div className="flex gap-1 overflow-x-auto">
              {(
                [
                  ["all", `All (${result.questions.length})`],
                  ["correct", `Correct (${result.correctCount})`],
                  ["incorrect", `Wrong (${result.incorrectCount})`],
                  ["unanswered", `Skipped (${result.unansweredCount})`],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setFilter(id)}
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    filter === id ? "bg-brand-800 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {result.subjects.length > 1 && (
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none"
              >
                <option value="ALL">All subjects</option>
                {result.subjects.map((s) => (
                  <option key={s.subject}>{s.subject}</option>
                ))}
              </select>
            )}
          </div>

          {shown.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No questions match this filter.</p>}

          {shown.map((q) => (
            <article key={q.questionId} className="rounded-2xl border border-slate-200/80 bg-white shadow-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-brand-900 px-2 py-0.5 text-xs font-semibold text-white">Q{q.order}</span>
                  <span className="text-xs text-slate-500">{q.subject}</span>
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold">
                  {q.isUnanswered ? (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">Skipped · 0</span>
                  ) : q.isCorrect ? (
                    <span className="rounded-md bg-success-50 px-2 py-0.5 text-success-700">Correct · +{num(q.marks)}</span>
                  ) : (
                    <span className="rounded-md bg-danger-50 px-2 py-0.5 text-danger-700">Wrong · {q.negativeMarks ? `−${num(q.negativeMarks)}` : "0"}</span>
                  )}
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-slate-900">{q.questionText}</p>
              <div className="mt-4 space-y-2">
                {q.options.map((o) => {
                  const mine = q.selectedOptionKey === o.key;
                  const right = q.correctOptionKey === o.key;
                  const cls = right
                    ? "border-success-300 bg-success-50 text-success-900"
                    : mine
                      ? "border-danger-300 bg-danger-50 text-danger-900"
                      : "border-slate-200 text-slate-700";
                  return (
                    <div key={o.key} className={`flex items-start gap-3 rounded-lg border px-3 py-2.5 text-sm ${cls}`}>
                      <span
                        className={`mt-px flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                          right ? "border-success-500 bg-success-500 text-white" : mine ? "border-danger-500 bg-danger-500 text-white" : "border-slate-300 text-slate-500"
                        }`}
                      >
                        {o.key}
                      </span>
                      <span className="flex-1 pt-0.5">{o.text}</span>
                      {mine && <span className="shrink-0 pt-0.5 text-[11px] font-semibold uppercase tracking-wide opacity-70">Your answer</span>}
                      {right && !mine && <span className="shrink-0 pt-0.5 text-[11px] font-semibold uppercase tracking-wide opacity-70">Correct answer</span>}
                    </div>
                  );
                })}
              </div>
              {q.explanation && (
                <div className="mt-4 rounded-xl border border-brand-100 bg-brand-50 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-700">Explanation</p>
                  <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-700">{q.explanation}</p>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function Metric({ icon: Icon, label, value, hint }: { icon: typeof Clock; label: string; value: string; hint: string }) {
  return (
    <div className="px-6 py-4">
      <dt className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
        <Icon className="h-4 w-4 text-slate-400" /> {label}
      </dt>
      <dd className="mt-2 text-2xl font-semibold tabular-nums text-slate-900">{value}</dd>
      <p className="mt-0.5 text-xs text-slate-500">{hint}</p>
    </div>
  );
}

export default function StudentResultsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-20 text-slate-500">
          <Loader2 className="mr-2 h-6 w-6 animate-spin" /> Loading…
        </div>
      }
    >
      <ResultsContent />
    </Suspense>
  );
}
