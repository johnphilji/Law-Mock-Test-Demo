"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, BarChart3, CalendarClock, CheckCircle2, Clock, FileCheck2, Loader2, Lock, MessageSquareWarning, RotateCcw, ShieldCheck } from "lucide-react";

interface Billing {
  plan: { pricePaise: number; durationDays: number; publishedTests: number };
  emailVerified: boolean;
  active: { startedAt: string | null; expiresAt: string; daysLeft: number } | null;
  payments: { id: string; amountPaise: number; status: string; createdAt: string; razorpayPaymentId: string | null }[];
}

interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}
interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (r: { error?: { description?: string } }) => void) => void;
}
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const inr = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 0 })}`;

function loadRazorpay(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>('script[src*="checkout.razorpay.com"]');
    const script = existing ?? document.createElement("script");
    script.addEventListener("load", () => resolve(true));
    script.addEventListener("error", () => resolve(false));
    if (!existing) {
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      document.body.appendChild(script);
    }
    setTimeout(() => resolve(Boolean(window.Razorpay)), 10000);
  });
}

const FEATURES = [
  { icon: FileCheck2, text: "Every published full mock, sectional and topic test" },
  { icon: Clock, text: "Real exam interface with a server-timed countdown" },
  { icon: BarChart3, text: "Instant scorecard with subject-wise analysis" },
  { icon: RotateCcw, text: "Question-by-question review with explanations" },
  { icon: MessageSquareWarning, text: "Report a question you think is wrong" },
];

export default function PlanAndBillingPage() {
  const [billing, setBilling] = useState<Billing | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [stage, setStage] = useState<"idle" | "creating" | "paying" | "verifying">("idle");
  const [error, setError] = useState<string | null>(null);
  const [justPaid, setJustPaid] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/student/billing");
      if (!res.ok) throw new Error("Could not load your plan details");
      setBilling(await res.json());
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Could not load your plan details");
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
    void loadRazorpay();
  }, [load]);

  async function pay() {
    setError(null);
    setStage("creating");
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Couldn't start the payment. Please try again.");

      const ready = await loadRazorpay();
      if (!ready || !window.Razorpay) {
        throw new Error("The payment window couldn't load. Check your connection or disable ad-blockers, then try again.");
      }

      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency || "INR",
        name: "Panther Law Prep",
        description: `Mock test access — ${billing?.plan.durationDays ?? 30} days`,
        order_id: data.orderId,
        prefill: { name: data.student?.name || "", email: data.student?.email || "" },
        theme: { color: "#243b53" },
        modal: { ondismiss: () => setStage("idle") },
        handler: async (r: RazorpayResponse) => {
          setStage("verifying");
          try {
            const v = await fetch("/api/payment/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpayOrderId: r.razorpay_order_id,
                razorpayPaymentId: r.razorpay_payment_id,
                razorpaySignature: r.razorpay_signature,
              }),
            });
            const vd = await v.json().catch(() => ({}));
            if (!v.ok) throw new Error(vd.error || "We couldn't confirm the payment.");
            setJustPaid(true);
            await load();
          } catch (e) {
            setError(
              `${e instanceof Error ? e.message : "We couldn't confirm the payment."} If money was debited, your access will activate automatically within a few minutes — or contact support with payment ID ${r.razorpay_payment_id}.`,
            );
          } finally {
            setStage("idle");
          }
        },
      });
      rzp.on("payment.failed", (f) => {
        setError(f.error?.description || "The payment failed. No money was taken — please try another method.");
        setStage("idle");
      });
      setStage("paying");
      rzp.open();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't start the payment.");
      setStage("idle");
    }
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-danger-200 bg-danger-50 p-6 text-sm text-danger-700">
        <AlertCircle className="mb-2 h-5 w-5" />
        {loadError}.{" "}
        <button onClick={() => { setLoadError(null); void load(); }} className="font-semibold underline">
          Try again
        </button>
      </div>
    );
  }

  if (!billing) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="h-8 w-64 animate-pulse rounded bg-slate-200" />
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="h-96 animate-pulse rounded-2xl bg-slate-200 lg:col-span-3" />
          <div className="h-96 animate-pulse rounded-2xl bg-slate-200 lg:col-span-2" />
        </div>
      </div>
    );
  }

  const { plan, active } = billing;
  const daysLeft = active ? Math.max(0, active.daysLeft) : 0;
  const busy = stage !== "idle";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Plan &amp; billing</h1>
        <p className="mt-1 text-sm text-slate-500">One simple plan. Every mock test on the platform, for {plan.durationDays} days.</p>
      </div>

      {justPaid && (
        <div className="flex items-start gap-3 rounded-xl border border-success-200 bg-success-50 p-4 text-sm text-success-800">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success-600" />
          <div className="flex-1">
            <p className="font-semibold">Payment confirmed — your access is active.</p>
            <p className="mt-0.5 text-success-700">A receipt has been recorded below. You can start any test right away.</p>
          </div>
          <Link href="/tests" className="shrink-0 rounded-lg bg-success-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-success-700">
            Browse tests
          </Link>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-5">
        {/* Plan card */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card lg:col-span-3">
          <div className="hero-navy px-6 py-6 text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent-400">Full access pass</p>
            <div className="mt-2 flex items-end gap-2">
              <span className="text-4xl font-bold tracking-tight">{inr(plan.pricePaise)}</span>
              <span className="pb-1 text-sm text-brand-200">for {plan.durationDays} days</span>
            </div>
            <p className="mt-1 text-sm text-brand-200">
              {plan.publishedTests} test{plan.publishedTests === 1 ? "" : "s"} available now · new tests added during your access are included
            </p>
          </div>
          <ul className="space-y-3 px-6 py-5">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-slate-700">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-brand-50 text-brand-700">
                  <Icon className="h-4 w-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
          <div className="border-t border-slate-100 bg-slate-50 px-6 py-3 text-xs text-slate-500">
            One-time payment — no auto-renewal. Buying again while active adds {plan.durationDays} days to your current end date.
          </div>
        </section>

        {/* Status + pay */}
        <aside className="space-y-4 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200/80 bg-white shadow-card p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Your access</h2>
            {active ? (
              <div className="mt-3 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-success-500" />
                  <span className="text-sm font-semibold text-success-700">Active</span>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <CalendarClock className="h-4 w-4" /> Valid until
                  </div>
                  <p className="mt-1 text-lg font-semibold text-slate-900">{fmtDate(active.expiresAt)}</p>
                  <p className="text-xs text-slate-500">
                    {daysLeft} day{daysLeft === 1 ? "" : "s"} left
                  </p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full rounded-full bg-success-500" style={{ width: `${Math.min(100, (daysLeft / plan.durationDays) * 100)}%` }} />
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-600">You don&apos;t have an active plan. Buy the pass to unlock every test.</p>
            )}

            {!billing.emailVerified ? (
              <div className="mt-4 rounded-xl border border-warning-200 bg-warning-50 p-3 text-xs text-warning-800">
                Verify your email address before paying, so we can send your receipt.{" "}
                <Link href="/account" className="font-semibold underline">
                  Verify now
                </Link>
              </div>
            ) : (
              <>
                {error && (
                  <div className="mt-4 flex items-start gap-2 rounded-xl border border-danger-200 bg-danger-50 p-3 text-xs text-danger-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
                <button
                  onClick={pay}
                  disabled={busy || plan.publishedTests === 0}
                  className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-800 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-900 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {busy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {stage === "verifying" ? "Confirming payment…" : stage === "paying" ? "Complete payment in the window…" : "Starting secure checkout…"}
                    </>
                  ) : (
                    <>
                      {active ? `Extend by ${plan.durationDays} days` : "Buy access"} · {inr(plan.pricePaise)}
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
                {plan.publishedTests === 0 && <p className="mt-2 text-center text-xs text-slate-500">Tests are being prepared — check back soon.</p>}
              </>
            )}
            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
              <Lock className="h-3 w-3" /> Payments processed securely by Razorpay · UPI, cards, netbanking
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white shadow-card p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Payment history</h2>
            {billing.payments.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No payments yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100">
                {billing.payments.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800">{fmtDate(p.createdAt)}</p>
                      <p className="truncate font-mono text-[11px] text-slate-400">{p.razorpayPaymentId ?? "—"}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold tabular-nums text-slate-900">{inr(p.amountPaise)}</p>
                      <p
                        className={`text-[11px] font-medium ${
                          p.status === "CAPTURED" ? "text-success-700" : p.status === "REFUNDED" ? "text-warning-700" : "text-danger-600"
                        }`}
                      >
                        {p.status === "CAPTURED" ? "Paid" : p.status === "REFUNDED" ? "Refunded" : "Failed"}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <p className="flex items-start gap-2 px-1 text-xs text-slate-500">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            Questions about a payment? Email support@pantherlawprep.com with your payment ID.
          </p>
        </aside>
      </div>
    </div>
  );
}
