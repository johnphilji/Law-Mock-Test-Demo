"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge, Breadcrumbs, Card, ConfirmDialog, EmptyState, Skeleton, Tabs, useToast, type TabItem } from "@/components/ui/components";
import { formatCurrency, formatDate, formatDateTime, formatRelative, formatTimeTaken } from "@/utils/formatters";
import { AlertCircle, CheckCircle2, Clock, CreditCard, FileText, Mail, Phone, ShieldCheck, UserCheck, UserX, XCircle } from "lucide-react";

interface Profile {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    role: string;
    isActive: boolean;
    isEmailVerified: boolean;
    isPhoneVerified: boolean;
    createdAt: string;
    lastLoginAt: string | null;
    providers: string[];
  };
  stats: {
    attempts: number;
    submitted: number;
    averagePercentage: number | null;
    bestPercentage: number | null;
    totalPaidPaise: number;
    supportTickets: number;
    activePlanExpiresAt: string | null;
  };
  attempts: {
    id: string;
    testId: string;
    testTitle: string;
    examName: string;
    status: string;
    startedAt: string;
    submittedAt: string | null;
    score: number | null;
    totalMarks: number | null;
    percentage: number | null;
    correctCount: number | null;
    incorrectCount: number | null;
    timeTakenSeconds: number | null;
  }[];
  payments: {
    id: string;
    orderId: string;
    paymentId: string | null;
    amountPaise: number;
    status: string;
    failureReason: string | null;
    createdAt: string;
  }[];
  subscriptions: { id: string; status: string; startedAt: string | null; expiresAt: string | null; createdAt: string }[];
}

const attemptBadge: Record<string, { label: string; variant: string }> = {
  IN_PROGRESS: { label: "In progress", variant: "pending" },
  SUBMITTED: { label: "Submitted", variant: "success" },
  AUTO_SUBMITTED: { label: "Auto-submitted", variant: "info" },
  EXPIRED: { label: "Expired", variant: "expired" },
  ABANDONED: { label: "Abandoned", variant: "inactive" },
};

const paymentBadge: Record<string, string> = {
  CAPTURED: "success",
  AUTHORIZED: "info",
  CREATED: "pending",
  FAILED: "danger",
  CANCELLED: "inactive",
  REFUNDED: "warning",
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export default function StudentProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const [data, setData] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState("attempts");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/users/${id}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not load student");
      setData(json);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load student");
    }
  }, [id]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function patch(body: Record<string, unknown>, success: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: id, ...body }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Update failed");
      toast("success", success);
      await load();
    } catch (e) {
      toast("error", e instanceof Error ? e.message : "Update failed");
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  }

  const crumbs = [
    { label: "Admin", href: "/admin" },
    { label: "Students", href: "/admin/users" },
    { label: data?.user.name ?? "Student" },
  ];

  if (error) {
    return (
      <div className="space-y-5">
        <Breadcrumbs items={crumbs} />
        <Card>
          <EmptyState title="Student not available" description={error} icon={<AlertCircle className="h-8 w-8" />} />
        </Card>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-5">
        <Breadcrumbs items={crumbs} />
        <Skeleton className="h-36 w-full" />
        <div className="grid gap-4 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const { user, stats } = data;
  const tabs: TabItem[] = [
    { id: "attempts", label: "Test attempts", count: data.attempts.length },
    { id: "payments", label: "Payments", count: data.payments.length },
    { id: "plans", label: "Plans", count: data.subscriptions.length },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-5 pb-12">
      <Breadcrumbs items={crumbs} />

      {/* Header */}
      <Card padding="none">
        <div className="flex flex-col gap-5 p-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-800 text-lg font-semibold text-white">
              {initials(user.name) || "?"}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-foreground">{user.name}</h1>
                <Badge variant={user.isActive ? "active" : "inactive"}>{user.isActive ? "Active" : "Deactivated"}</Badge>
                {user.role === "ADMIN" && <Badge variant="info">Admin</Badge>}
                {stats.activePlanExpiresAt ? (
                  <Badge variant="success">Plan active until {formatDate(stats.activePlanExpiresAt)}</Badge>
                ) : (
                  <Badge variant="outline">No active plan</Badge>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" /> {user.email}
                  {user.isEmailVerified ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-success-600" aria-label="Verified" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 text-warning-600" aria-label="Not verified" />
                  )}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" /> {user.phone ?? "No phone"}
                  {user.phone &&
                    (user.isPhoneVerified ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-success-600" aria-label="Verified" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 text-warning-600" aria-label="Not verified" />
                    ))}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {user.providers.length ? `Signs in with ${user.providers.join(", ")}` : "Email & password"}
                </span>
              </div>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {!user.isEmailVerified && (
              <Button variant="outline" size="sm" disabled={busy} onClick={() => patch({ isEmailVerified: true }, "Email marked as verified")}>
                <CheckCircle2 className="h-4 w-4" /> Mark email verified
              </Button>
            )}
            {user.isActive ? (
              <Button variant="danger-outline" size="sm" disabled={busy} onClick={() => setConfirm(true)}>
                <UserX className="h-4 w-4" /> Deactivate
              </Button>
            ) : (
              <Button size="sm" disabled={busy} onClick={() => patch({ isActive: true }, "Account reactivated")}>
                <UserCheck className="h-4 w-4" /> Reactivate
              </Button>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 border-t border-border text-sm sm:grid-cols-3">
          <div className="px-6 py-3">
            <p className="text-xs text-muted-foreground">Joined</p>
            <p className="font-medium text-foreground">{formatDate(user.createdAt)}</p>
          </div>
          <div className="border-l border-border px-6 py-3">
            <p className="text-xs text-muted-foreground">Last sign-in</p>
            <p className="font-medium text-foreground">{user.lastLoginAt ? formatRelative(user.lastLoginAt) : "Never"}</p>
          </div>
          <div className="col-span-2 border-t border-border px-6 py-3 sm:col-span-1 sm:border-l sm:border-t-0">
            <p className="text-xs text-muted-foreground">Support tickets</p>
            <p className="font-medium text-foreground">
              {stats.supportTickets}{" "}
              {stats.supportTickets > 0 && (
                <Link href="/admin/support" className="text-xs font-normal text-brand-700 hover:underline">
                  View
                </Link>
              )}
            </p>
          </div>
        </div>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile icon={<FileText className="h-4 w-4" />} label="Tests completed" value={`${stats.submitted}`} hint={`${stats.attempts} started`} />
        <StatTile
          icon={<CheckCircle2 className="h-4 w-4" />}
          label="Average score"
          value={stats.averagePercentage === null ? "—" : `${stats.averagePercentage.toFixed(1)}%`}
          hint="Across completed tests"
        />
        <StatTile
          icon={<ShieldCheck className="h-4 w-4" />}
          label="Best score"
          value={stats.bestPercentage === null ? "—" : `${stats.bestPercentage.toFixed(1)}%`}
          hint="Highest percentage"
        />
        <StatTile icon={<CreditCard className="h-4 w-4" />} label="Total paid" value={formatCurrency(stats.totalPaidPaise)} hint={`${data.payments.length} payment record${data.payments.length === 1 ? "" : "s"}`} />
      </div>

      {/* Tabs */}
      <Card padding="none">
        <div className="px-4 pt-2">
          <Tabs items={tabs} active={tab} onChange={setTab} />
        </div>

        {tab === "attempts" &&
          (data.attempts.length === 0 ? (
            <EmptyState title="No attempts yet" description="This student hasn't started any mock tests." icon={<FileText className="h-8 w-8" />} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Test</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-4 py-2.5 text-right font-medium">Score</th>
                    <th className="px-4 py-2.5 text-right font-medium">Correct / wrong</th>
                    <th className="px-4 py-2.5 text-right font-medium">Time</th>
                    <th className="px-4 py-2.5 font-medium">Started</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.attempts.map((a) => {
                    const b = attemptBadge[a.status] ?? { label: a.status, variant: "default" };
                    return (
                      <tr key={a.id} className="hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <Link href={`/admin/tests/${a.testId}`} className="font-medium text-foreground hover:text-brand-700 hover:underline">
                            {a.testTitle}
                          </Link>
                          <p className="text-xs text-muted-foreground">{a.examName}</p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={b.variant}>{b.label}</Badge>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {a.score === null ? (
                            "—"
                          ) : (
                            <>
                              <span className="font-semibold text-foreground">{a.score}</span>
                              <span className="text-muted-foreground"> / {a.totalMarks ?? "—"}</span>
                              {a.percentage !== null && <p className="text-xs text-muted-foreground">{a.percentage.toFixed(1)}%</p>}
                            </>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                          {a.correctCount === null ? "—" : (
                            <>
                              <span className="text-success-700">{a.correctCount}</span> / <span className="text-danger-600">{a.incorrectCount ?? 0}</span>
                            </>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                          {a.timeTakenSeconds === null ? "—" : formatTimeTaken(a.timeTakenSeconds)}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{formatDateTime(a.startedAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}

        {tab === "payments" &&
          (data.payments.length === 0 ? (
            <EmptyState title="No payments" description="This student hasn't made any payments." icon={<CreditCard className="h-8 w-8" />} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Date</th>
                    <th className="px-4 py-2.5 font-medium">Razorpay order</th>
                    <th className="px-4 py-2.5 font-medium">Payment ID</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-4 py-2.5 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.payments.map((p) => (
                    <tr key={p.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3 text-muted-foreground">{formatDateTime(p.createdAt)}</td>
                      <td className="px-4 py-3 font-mono text-xs">{p.orderId}</td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{p.paymentId ?? "—"}</td>
                      <td className="px-4 py-3">
                        <Badge variant={paymentBadge[p.status] ?? "default"}>{p.status.toLowerCase()}</Badge>
                        {p.failureReason && <p className="mt-0.5 text-xs text-danger-600">{p.failureReason}</p>}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatCurrency(p.amountPaise)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}

        {tab === "plans" &&
          (data.subscriptions.length === 0 ? (
            <EmptyState title="No plans" description="This student has never had a plan." icon={<Clock className="h-8 w-8" />} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-4 py-2.5 font-medium">Started</th>
                    <th className="px-4 py-2.5 font-medium">Expires</th>
                    <th className="px-4 py-2.5 font-medium">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.subscriptions.map((s) => {
                    const live = s.status === "ACTIVE" && s.expiresAt && new Date(s.expiresAt) > new Date();
                    return (
                      <tr key={s.id} className="hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <Badge variant={live ? "active" : s.status === "PENDING" ? "pending" : "inactive"}>
                            {live ? "Active" : s.status === "ACTIVE" ? "Lapsed" : s.status.toLowerCase()}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{s.startedAt ? formatDate(s.startedAt) : "—"}</td>
                        <td className="px-4 py-3 text-muted-foreground">{s.expiresAt ? formatDate(s.expiresAt) : "—"}</td>
                        <td className="px-4 py-3 text-muted-foreground">{formatDate(s.createdAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}
      </Card>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={() => patch({ isActive: false }, "Account deactivated")}
        title="Deactivate this account?"
        description={`${user.name} will be signed out and won't be able to sign in until you reactivate the account. Their data is kept.`}
        confirmLabel="Deactivate"
        variant="danger"
        loading={busy}
      />
    </div>
  );
}

function StatTile({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint: string }) {
  return (
    <Card>
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-50 text-brand-700">{icon}</span>
        {label}
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">{value}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
    </Card>
  );
}
