"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Textures } from "@/components/ui/textures";
import { BrandMark, Wordmark } from "@/components/ui/brand";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, PasswordInput } from "@/components/ui/input";
import { Alert } from "@/components/ui/components";

type Step = "email" | "reset" | "done";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Prefill from ?email= (e.g. "Change password" in Account settings).
  useEffect(() => {
    const prefill = new URLSearchParams(window.location.search).get("email");
    if (prefill) void Promise.resolve().then(() => setEmail(prefill));
  }, []);

  const requestCode = async (e?: FormEvent) => {
    e?.preventDefault();
    setError(null);
    setInfo(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFieldErrors({ email: "Enter a valid email address" });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Couldn't send the code. Please try again.");
        return;
      }
      setInfo(data.message);
      setStep("reset");
    } catch {
      setError("Unable to reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const errs: Record<string, string> = {};
    if (!/^\d{6}$/.test(code.trim())) errs.code = "Enter the 6-digit code from the email";
    if (password.length < 8) errs.password = "Password must be at least 8 characters";
    if (password !== confirm) errs.confirm = "Passwords do not match";
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code: code.trim(), password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Couldn't reset your password. Please try again.");
        return;
      }
      setStep("done");
    } catch {
      setError("Unable to reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-shell app-canvas relative isolate min-h-screen overflow-hidden flex items-center justify-center p-6">
        <Textures rings="center" ringSize={980} />
      <div className="w-full max-w-[420px]">
        <div className="flex items-center gap-2.5 mb-8 justify-center">
          <BrandMark size={32} tone="navy" />
          <Wordmark className="text-xl" />
        </div>

        <div className="rounded-lg border border-stone-200 bg-white p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="font-display text-[28px] font-semibold leading-tight tracking-tight text-brand-950">
              {step === "done" ? "Password updated" : "Reset your password"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {step === "email" && "Enter the email address on your account and we'll send you a 6-digit code."}
              {step === "reset" && (
                <>
                  Enter the code sent to <span className="font-medium text-foreground">{email.trim()}</span> and choose a new password.
                </>
              )}
              {step === "done" && "You can now sign in with your new password."}
            </p>
          </div>

          {error && (
            <Alert variant="error" className="mb-5">
              {error}
            </Alert>
          )}
          {info && step === "reset" && !error && (
            <Alert variant="info" className="mb-5">
              {info}
            </Alert>
          )}

          {step === "email" && (
            <form onSubmit={requestCode} className="space-y-4" noValidate>
              <Input
                id="forgot-email"
                label="Email Address"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFieldErrors({});
                }}
                error={fieldErrors.email}
                required
                autoComplete="email"
                autoFocus
              />
              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? "Sending code…" : "Send reset code"}
              </Button>
            </form>
          )}

          {step === "reset" && (
            <form onSubmit={resetPassword} className="space-y-4" noValidate>
              <Input
                id="reset-code"
                label="6-digit code"
                inputMode="numeric"
                maxLength={6}
                placeholder="••••••"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.replace(/\D/g, ""));
                  setFieldErrors((f) => ({ ...f, code: "" }));
                }}
                error={fieldErrors.code}
                autoComplete="one-time-code"
                autoFocus
                className="tracking-[0.5em] text-center font-mono text-lg"
              />
              <PasswordInput
                id="reset-password"
                label="New password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setFieldErrors((f) => ({ ...f, password: "" }));
                }}
                error={fieldErrors.password}
                autoComplete="new-password"
              />
              <PasswordInput
                id="reset-confirm"
                label="Confirm new password"
                placeholder="Re-enter the new password"
                value={confirm}
                onChange={(e) => {
                  setConfirm(e.target.value);
                  setFieldErrors((f) => ({ ...f, confirm: "" }));
                }}
                error={fieldErrors.confirm}
                autoComplete="new-password"
              />
              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? "Updating…" : "Update password"}
              </Button>
              <div className="flex justify-between text-sm">
                <button
                  type="button"
                  className="text-brand-700 font-medium hover:text-brand-800"
                  onClick={() => {
                    setStep("email");
                    setCode("");
                    setError(null);
                  }}
                >
                  Use a different email
                </button>
                <button
                  type="button"
                  className="text-brand-700 font-medium hover:text-brand-800 disabled:opacity-50"
                  onClick={() => requestCode()}
                  disabled={loading}
                >
                  Resend code
                </button>
              </div>
            </form>
          )}

          {step === "done" && (
            <Button className="w-full" size="lg" onClick={() => router.push("/login")}>
              Go to Sign In
            </Button>
          )}

          {step !== "done" && (
            <div className="mt-6 text-center">
              <Link href="/login" className="text-sm text-brand-700 font-medium hover:text-brand-800 transition-colors">
                Back to Sign In
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
