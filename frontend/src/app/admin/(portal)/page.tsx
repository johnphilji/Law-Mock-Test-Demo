"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Users, 
  FileText, 
  CheckCircle2, 
  CreditCard, 
  TrendingUp, 
  AlertCircle, 
  PlayCircle, 
  Plus, 
  ArrowUpRight, 
  Clock, 
  Layers, 
  ShieldCheck, 
  RefreshCw,
  Award,
  ChevronRight
} from "lucide-react";
import { formatCurrency, formatRelative } from "@/utils/formatters";
import { Badge } from "@/components/ui/components";

interface DashboardData {
  daily: { date: string; revenuePaise: number; attempts: number }[];
  stats: {
    totalStudents: number;
    activeStudents: number;
    publishedExams: number;
    publishedMockTests: number;
    draftMockTests: number;
    totalAttempts: number;
    completedAttempts: number;
    activeSubscriptions: number;
    todayRevenuePaise: number;
    totalRevenuePaise: number;
    refundedRevenuePaise: number;
  };
  recentPayments: Array<{
    id: string;
    orderId: string;
    userName: string;
    userEmail: string;
    amountPaise: number;
    status: string;
    createdAt: string;
  }>;
  recentStudents: Array<{
    id: string;
    name: string;
    email: string;
    isEmailVerified: boolean;
    isActive: boolean;
    createdAt: string;
  }>;
  recentAttempts: Array<{
    id: string;
    userName: string;
    userEmail: string;
    testTitle: string;
    status: string;
    score: number | null;
    totalMarks: number | null;
    percentage: number | null;
    submittedAt: string | null;
    createdAt: string;
  }>;
  recentTests: Array<{
    id: string;
    title: string;
    examName: string;
    type: string;
    totalQuestions: number;
    attemptCount: number;
    durationMinutes: number;
    status: string;
  }>;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = () => {
    setLoading(true);
    setError(null);
    fetch("/api/admin/dashboard")
      .then(async (res) => {
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || `Failed to load dashboard metrics (${res.status})`);
        }
        return res.json();
      })
      .then((json) => {
        setData(json);
      })
      .catch((err) => {
        setError(err.message || "Failed to load dashboard");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    void Promise.resolve().then(fetchDashboard);
  }, []);

  const now = new Date();
  const dateFormatted = now.toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const stats = data?.stats;
  const netRevenuePaise = stats ? Math.max(0, stats.totalRevenuePaise - stats.refundedRevenuePaise) : 0;
  const completionRate = stats && stats.totalAttempts > 0 
    ? Math.round((stats.completedAttempts / stats.totalAttempts) * 100)
    : 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans">
      {/* Header banner */}
      <div className="hero-navy overflow-hidden rounded-2xl px-5 py-6 sm:px-7 sm:py-7 text-white shadow-[0_20px_40px_-24px_rgb(16_42_67/0.7)] animate-in-up">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-accent-300 bg-accent-400/10 px-2 py-0.5 rounded-full ring-1 ring-inset ring-accent-400/30 uppercase tracking-[0.14em]">
                Control Centre
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-brand-200">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success-400 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-success-400" />
                </span>
                Live data
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mt-2">Platform Overview</h1>
            <p className="text-xs text-brand-200 mt-1">{dateFormatted}</p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={fetchDashboard}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 ring-1 ring-inset ring-white/15 text-xs font-medium text-white hover:bg-white/15 transition disabled:opacity-50"
              title="Refresh"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>

            <Link
              href="/admin/tests/new"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-b from-accent-400 to-accent-500 hover:from-accent-300 hover:to-accent-400 text-brand-900 text-xs font-bold shadow-[0_6px_16px_-6px_rgb(240_180_41/0.7)] transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Mock Test</span>
            </Link>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-500" />
          <div className="flex-1">
            <p className="font-semibold">Unable to fetch database metrics</p>
            <p className="text-xs mt-0.5">{error}</p>
          </div>
          <button
            onClick={fetchDashboard}
            className="text-xs font-semibold underline hover:no-underline text-red-800"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {/* Total Students */}
        <div className="lift bg-white p-4 rounded-xl border border-border/80 shadow-card space-y-1.5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium uppercase tracking-wider">Students</span>
            <span className="grid place-items-center w-8 h-8 rounded-lg ring-1 ring-inset bg-brand-50 text-brand-700 ring-brand-100"><Users className="w-4 h-4" /></span>
          </div>
          <p className="text-2xl font-bold tracking-tight text-foreground">
            {loading ? <span className="inline-block w-12 h-6 bg-slate-100 animate-pulse rounded" /> : stats?.totalStudents ?? 0}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {stats ? `${stats.activeStudents} active accounts` : "—"}
          </p>
        </div>

        {/* Published Tests */}
        <div className="lift bg-white p-4 rounded-xl border border-border/80 shadow-card space-y-1.5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium uppercase tracking-wider">Mock Tests</span>
            <span className="grid place-items-center w-8 h-8 rounded-lg ring-1 ring-inset bg-accent-50 text-accent-700 ring-accent-100"><Layers className="w-4 h-4" /></span>
          </div>
          <p className="text-2xl font-bold tracking-tight text-foreground">
            {loading ? <span className="inline-block w-12 h-6 bg-slate-100 animate-pulse rounded" /> : stats?.publishedMockTests ?? 0}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {stats ? `${stats.draftMockTests} draft${stats.draftMockTests === 1 ? "" : "s"} in progress` : "—"}
          </p>
        </div>

        {/* Total Exam Attempts */}
        <div className="lift bg-white p-4 rounded-xl border border-border/80 shadow-card space-y-1.5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium uppercase tracking-wider">Total Attempts</span>
            <span className="grid place-items-center w-8 h-8 rounded-lg ring-1 ring-inset bg-success-50 text-success-700 ring-success-100"><PlayCircle className="w-4 h-4" /></span>
          </div>
          <p className="text-2xl font-bold tracking-tight text-foreground">
            {loading ? <span className="inline-block w-12 h-6 bg-slate-100 animate-pulse rounded" /> : stats?.totalAttempts ?? 0}
          </p>
          <p className="text-[11px] text-emerald-700 font-medium">
            {stats ? `${stats.completedAttempts} completed (${completionRate}%)` : "—"}
          </p>
        </div>

        {/* Active Subscriptions */}
        <div className="lift bg-white p-4 rounded-xl border border-border/80 shadow-card space-y-1.5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium uppercase tracking-wider">Active Plans</span>
            <span className="grid place-items-center w-8 h-8 rounded-lg ring-1 ring-inset bg-brand-50 text-brand-700 ring-brand-100"><ShieldCheck className="w-4 h-4" /></span>
          </div>
          <p className="text-2xl font-bold tracking-tight text-foreground">
            {loading ? <span className="inline-block w-12 h-6 bg-slate-100 animate-pulse rounded" /> : stats?.activeSubscriptions ?? 0}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Verified student entitlements
          </p>
        </div>

        {/* Net Revenue */}
        <div className="lift bg-white p-4 rounded-xl border border-border/80 shadow-card space-y-1.5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium uppercase tracking-wider">Captured Revenue</span>
            <span className="grid place-items-center w-8 h-8 rounded-lg ring-1 ring-inset bg-accent-50 text-accent-700 ring-accent-100"><CreditCard className="w-4 h-4" /></span>
          </div>
          <p className="text-2xl font-bold tracking-tight text-slate-900">
            {loading ? <span className="inline-block w-16 h-6 bg-slate-100 animate-pulse rounded" /> : formatCurrency(netRevenuePaise)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {stats && stats.refundedRevenuePaise > 0 
              ? `Gross: ${formatCurrency(stats.totalRevenuePaise)} (-${formatCurrency(stats.refundedRevenuePaise)})`
              : "Reconciled transactions"}
          </p>
        </div>

        {/* Today's Revenue */}
        <div className="lift bg-white p-4 rounded-xl border border-border/80 shadow-card space-y-1.5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-medium uppercase tracking-wider">Today&apos;s Revenue</span>
            <span className="grid place-items-center w-8 h-8 rounded-lg ring-1 ring-inset bg-success-50 text-success-700 ring-success-100"><TrendingUp className="w-4 h-4" /></span>
          </div>
          <p className="text-2xl font-bold tracking-tight text-slate-900">
            {loading ? <span className="inline-block w-14 h-6 bg-slate-100 animate-pulse rounded" /> : formatCurrency(stats?.todayRevenuePaise ?? 0)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Since midnight IST
          </p>
        </div>
      </div>

      {/* 14-day trends: two single-series charts (never one dual-axis chart) */}
      {data?.daily && (
        <div className="grid gap-5 lg:grid-cols-2">
          <TrendChart
            title="Revenue"
            subtitle="Captured payments per day, last 14 days"
            points={data.daily.map((d) => ({ date: d.date, value: d.revenuePaise / 100 }))}
            format={(v) => `₹${v.toLocaleString("en-IN")}`}
          />
          <TrendChart
            title="Completed attempts"
            subtitle="Tests submitted per day, last 14 days"
            points={data.daily.map((d) => ({ date: d.date, value: d.attempts }))}
            format={(v) => `${v}`}
          />
        </div>
      )}

      {/* Main Two-Column Activity Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Attempts and Results */}
        <div className="bg-white rounded-xl border border-border/80 shadow-card overflow-hidden flex flex-col">
          <div className="p-4 sm:p-5 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="grid place-items-center w-7 h-7 rounded-md ring-1 ring-inset bg-accent-50 text-accent-700 ring-accent-100"><Award className="w-4 h-4" /></span>
              <h2 className="text-sm font-bold text-foreground">Recent Candidate Attempts</h2>
            </div>
            <Link
              href="/admin/results"
              className="text-xs font-semibold text-brand-700 hover:text-brand-800 flex items-center gap-0.5"
            >
              All Results <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex-1 divide-y divide-border/60">
            {loading ? (
              <div className="p-8 text-center text-xs text-muted-foreground space-y-2">
                <div className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p>Loading candidate attempts from PostgreSQL...</p>
              </div>
            ) : data?.recentAttempts && data.recentAttempts.length > 0 ? (
              data.recentAttempts.map((attempt) => (
                <div key={attempt.id} className="p-3.5 sm:px-5 flex items-center justify-between gap-3 hover:bg-slate-50/60 transition">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-foreground truncate">{attempt.userName}</p>
                    <p className="text-[11px] text-muted-foreground truncate">{attempt.testTitle}</p>
                  </div>

                  <div className="text-right shrink-0">
                    {attempt.score !== null ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-foreground tabular-nums">
                          {attempt.score.toFixed(1)} <span className="text-[10px] text-muted-foreground font-normal">pts</span>
                        </span>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          (attempt.percentage || 0) >= 40 ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-red-50 text-red-700 border border-red-200"
                        }`}>
                          {attempt.percentage ?? 0}%
                        </span>
                      </div>
                    ) : (
                      <Badge variant="outline">{attempt.status}</Badge>
                    )}
                    <span className="text-[10px] text-muted-foreground block mt-0.5">
                      {formatRelative(attempt.submittedAt || attempt.createdAt)}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center">
                <p className="text-xs text-muted-foreground">No candidate examination attempts recorded yet.</p>
                <p className="text-[11px] text-slate-400 mt-1">When students launch CBT tests, live attempt records appear here.</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent Payment Transactions */}
        <div className="bg-white rounded-xl border border-border/80 shadow-card overflow-hidden flex flex-col">
          <div className="p-4 sm:p-5 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="grid place-items-center w-7 h-7 rounded-md ring-1 ring-inset bg-brand-50 text-brand-700 ring-brand-100"><CreditCard className="w-4 h-4" /></span>
              <h2 className="text-sm font-bold text-foreground">Recent Transactions</h2>
            </div>
            <Link
              href="/admin/payments"
              className="text-xs font-semibold text-brand-700 hover:text-brand-800 flex items-center gap-0.5"
            >
              All Payments <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex-1 divide-y divide-border/60">
            {loading ? (
              <div className="p-8 text-center text-xs text-muted-foreground space-y-2">
                <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p>Loading payments from PostgreSQL...</p>
              </div>
            ) : data?.recentPayments && data.recentPayments.length > 0 ? (
              data.recentPayments.map((p) => (
                <div key={p.id} className="p-3.5 sm:px-5 flex items-center justify-between gap-3 hover:bg-slate-50/60 transition">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-foreground truncate">{p.userName}</p>
                    <p className="text-[11px] text-muted-foreground font-mono truncate">{p.orderId}</p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-xs font-bold text-foreground tabular-nums block">
                      {formatCurrency(p.amountPaise)}
                    </span>
                    <div className="flex items-center justify-end gap-1.5 mt-0.5">
                      <Badge variant={p.status.toLowerCase()}>{p.status}</Badge>
                      <span className="text-[10px] text-muted-foreground">
                        {formatRelative(p.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center">
                <p className="text-xs text-muted-foreground">No payments recorded in database yet.</p>
                <p className="text-[11px] text-slate-400 mt-1">Verified enrollments and gateway receipts will appear here.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Grid: Recent Students & Published Tests */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Student Registrations */}
        <div className="bg-white rounded-xl border border-border/80 shadow-card overflow-hidden flex flex-col">
          <div className="p-4 sm:p-5 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="grid place-items-center w-7 h-7 rounded-md ring-1 ring-inset bg-accent-50 text-accent-700 ring-accent-100"><Users className="w-4 h-4" /></span>
              <h2 className="text-sm font-bold text-foreground">Recent Registrations</h2>
            </div>
            <Link
              href="/admin/users"
              className="text-xs font-semibold text-brand-700 hover:text-brand-800 flex items-center gap-0.5"
            >
              All Students <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex-1 divide-y divide-border/60">
            {loading ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                Loading registered students...
              </div>
            ) : data?.recentStudents && data.recentStudents.length > 0 ? (
              data.recentStudents.map((s) => (
                <div key={s.id} className="p-3.5 sm:px-5 flex items-center justify-between gap-3 hover:bg-slate-50/60 transition">
                  <div className="min-w-0 flex-1">
                    <Link href={`/admin/users/${s.id}`} className="text-xs font-bold text-foreground hover:text-brand-700 hover:underline truncate block">{s.name}</Link>
                    <p className="text-[11px] text-muted-foreground truncate">{s.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={s.isEmailVerified ? "success" : "warning"}>
                      {s.isEmailVerified ? "Verified" : "Unverified"}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground">
                      {formatRelative(s.createdAt)}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-xs text-muted-foreground">
                No students registered yet.
              </div>
            )}
          </div>
        </div>

        {/* Published Tests Status */}
        <div className="bg-white rounded-xl border border-border/80 shadow-card overflow-hidden flex flex-col">
          <div className="p-4 sm:p-5 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="grid place-items-center w-7 h-7 rounded-md ring-1 ring-inset bg-success-50 text-success-700 ring-success-100"><FileText className="w-4 h-4" /></span>
              <h2 className="text-sm font-bold text-foreground">Mock Test Catalogue</h2>
            </div>
            <Link
              href="/admin/tests"
              className="text-xs font-semibold text-brand-700 hover:text-brand-800 flex items-center gap-0.5"
            >
              All Tests <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex-1 divide-y divide-border/60">
            {loading ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                Loading tests from database...
              </div>
            ) : data?.recentTests && data.recentTests.length > 0 ? (
              data.recentTests.map((t) => (
                <div key={t.id} className="p-3.5 sm:px-5 flex items-center justify-between gap-3 hover:bg-slate-50/60 transition">
                  <div className="min-w-0 flex-1">
                    <Link href={`/admin/tests/${t.id}`} className="text-xs font-bold text-foreground hover:text-brand-700 hover:underline transition truncate block">
                      {t.title}
                    </Link>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {t.examName} • {t.totalQuestions} Questions • {t.durationMinutes} mins
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant={t.status.toLowerCase()}>{t.status}</Badge>
                    <span className="text-[11px] text-slate-500 font-semibold tabular-nums">
                      {t.attemptCount} attempt{t.attemptCount !== 1 ? "s" : ""}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center">
                <p className="text-xs text-muted-foreground">No mock tests published yet.</p>
                <div className="mt-3 flex justify-center gap-2">
                  <Link
                    href="/admin/tests/import"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border text-xs font-semibold hover:bg-slate-50 transition"
                  >
                    Import PDF/DOCX
                  </Link>
                  <Link
                    href="/admin/tests/new"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-700 text-white text-xs font-semibold hover:bg-brand-800 transition"
                  >
                    <Plus className="w-3.5 h-3.5" /> Create Test
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Single-series daily bar chart: one hue, 4px rounded tops on a shared baseline,
// 2px gaps, recessive gridlines, per-bar hover tooltip and a screen-reader table.
function TrendChart({
  title,
  subtitle,
  points,
  format,
}: {
  title: string;
  subtitle: string;
  points: { date: string; value: number }[];
  format: (v: number) => string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const total = points.reduce((s, p) => s + p.value, 0);
  const rawMax = Math.max(0, ...points.map((p) => p.value));
  // Round the axis top to a friendly number so the two gridlines read cleanly.
  const step = rawMax <= 4 ? 1 : Math.pow(10, Math.floor(Math.log10(rawMax)));
  const max = Math.max(step, Math.ceil(rawMax / step) * step);
  const label = (d: string) => new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  const active = hover === null ? null : points[hover];

  return (
    <div className="rounded-xl border border-border bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <div className="text-right">
          <p className="text-xl font-semibold tabular-nums text-foreground">{format(active ? active.value : total)}</p>
          <p className="text-[11px] text-muted-foreground">{active ? label(active.date) : "14-day total"}</p>
        </div>
      </div>

      <div className="relative mt-4 h-40 pl-10">
        {[1, 0.5, 0].map((f) => (
          <div key={f} className="absolute left-10 right-0 flex items-center" style={{ bottom: `${f * 100}%` }}>
            {Number.isInteger(max * f) && (
              <span className="absolute -left-10 w-8 -translate-y-1/2 text-right text-[10px] tabular-nums text-muted-foreground">
                {format(max * f)}
              </span>
            )}
            <div className={`h-px w-full ${f === 0 ? "bg-border-strong" : "bg-border"}`} />
          </div>
        ))}
        <div className="absolute inset-0 left-10 flex items-end gap-[2px]" onMouseLeave={() => setHover(null)}>
          {points.map((p, i) => (
            <div
              key={p.date}
              className="group relative flex h-full flex-1 cursor-default items-end"
              onMouseEnter={() => setHover(i)}
              aria-hidden
            >
              <div
                className={`w-full rounded-t-[4px] transition-colors ${hover === i ? "bg-brand-800" : "bg-brand-600"}`}
                style={{ height: p.value ? `${(p.value / max) * 100}%` : "0%", minHeight: p.value ? 3 : 0 }}
              />
              {hover === i && (
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 whitespace-nowrap rounded-md bg-brand-900 px-2 py-1 text-[11px] text-white shadow">
                  <span className="font-semibold tabular-nums">{format(p.value)}</span> · {label(p.date)}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1.5 flex justify-between pl-10 text-[10px] text-muted-foreground">
        <span>{label(points[0]?.date ?? "")}</span>
        <span>{label(points[Math.floor(points.length / 2)]?.date ?? "")}</span>
        <span>Today</span>
      </div>

      <table className="sr-only">
        <caption>{title} by day</caption>
        <tbody>
          {points.map((p) => (
            <tr key={p.date}>
              <th scope="row">{label(p.date)}</th>
              <td>{format(p.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
