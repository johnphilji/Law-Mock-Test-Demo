"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand";

type State = { status: "working" } | { status: "done"; email: string } | { status: "error"; message: string };

/**
 * Landing page for the link in a verification email. Supabase puts the proof in
 * the URL fragment (#access_token=...) or the query (?token_hash=...&type=...).
 */
export default function VerifyEmailCallbackPage() {
  const [state, setState] = useState<State>({ status: "working" });

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const query = new URLSearchParams(window.location.search);
    const failure = hash.get("error_description") || query.get("error_description");
    const accessToken = hash.get("access_token") || undefined;
    const tokenHash = query.get("token_hash") || undefined;
    const type = query.get("type") || hash.get("type") || undefined;

    // Strip the token from the address bar and history.
    window.history.replaceState(null, "", window.location.pathname);

    const run = async () => {
      if (failure) {
        setState({ status: "error", message: failure.replace(/\+/g, " ") });
        return;
      }
      if (!accessToken && !tokenHash) {
        setState({ status: "error", message: "This link is missing its verification details. Please request a new email." });
        return;
      }
      try {
        const res = await fetch("/api/auth/otp/verify-email-link", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accessToken, tokenHash, type }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) setState({ status: "error", message: data.error || "Verification failed." });
        else setState({ status: "done", email: data.email });
      } catch {
        setState({ status: "error", message: "Network error. Please check your connection and try again." });
      }
    };
    void Promise.resolve().then(run);
  }, []);

  return (
    <div className="app-shell app-canvas flex min-h-screen flex-col items-center justify-center p-6">
      <div className="mb-8">
        <BrandLogo href="/" size={36} />
      </div>
      <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-card">
        {state.status === "working" && (
          <>
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-brand-600" />
            <h1 className="mt-4 text-xl font-bold text-slate-900">Verifying your email…</h1>
            <p className="mt-1.5 text-sm text-slate-500">This only takes a moment.</p>
          </>
        )}
        {state.status === "done" && (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success-50 text-success-600">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-slate-900">Email verified</h1>
            <p className="mt-1.5 text-sm text-slate-500">
              <span className="font-semibold text-slate-700">{state.email}</span> is now confirmed.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Link href="/dashboard" className="rounded-lg bg-brand-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-900">
                Go to dashboard
              </Link>
              <Link href="/checkout" className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                View plans
              </Link>
            </div>
          </>
        )}
        {state.status === "error" && (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-danger-50 text-danger-600">
              <AlertCircle className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-slate-900">We couldn&apos;t verify your email</h1>
            <p className="mt-1.5 text-sm text-slate-500">{state.message}</p>
            <Link href="/account" className="mt-6 inline-block rounded-lg bg-brand-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-900">
              Send a new email
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
