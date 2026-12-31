"use client";

import { useState, useEffect, useRef } from "react";
import { MailCheck, Smartphone, AlertCircle, CheckCircle2, RefreshCw, X } from "lucide-react";

interface OtpVerificationDialogProps {
  type: "email" | "phone";
  target: string;
  isOpen: boolean;
  onSuccess: () => void;
  onClose?: () => void;
  title?: string;
  description?: string;
  initialDevOtp?: string | null;
}

/**
 * Code-entry dialog for email / phone verification.
 * A single field (not one box per digit) so paste and SMS/email autofill work,
 * and so 6–10 digit codes from Supabase are accepted.
 */
export function OtpVerificationDialog({
  type,
  target,
  isOpen,
  onSuccess,
  onClose,
  title,
  description,
  initialDevOtp,
}: OtpVerificationDialogProps) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(60);
  const [devOtpCode, setDevOtpCode] = useState<string | null>(initialDevOtp || null);
  const [linkMode, setLinkMode] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen || cooldown <= 0) return;
    const interval = setInterval(() => setCooldown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(interval);
  }, [isOpen, cooldown]);

  // Supabase-delivered emails may carry a link instead of (or as well as) a code.
  useEffect(() => {
    if (!isOpen || type !== "email") return;
    let cancelled = false;
    fetch("/api/auth/capabilities")
      .then((r) => (r.ok ? r.json() : null))
      .then((c) => {
        if (!cancelled && c?.email === "supabase") setLinkMode(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen, type]);

  if (!isOpen) return null;

  const minLen = 6;
  const maxLen = linkMode ? 10 : 6;
  const valid = code.length >= minLen && code.length <= maxLen;

  const handleVerify = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!valid) {
      setError(linkMode ? "Enter the full code from your email." : "Enter all 6 digits of your code.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const endpoint = type === "email" ? "/api/auth/otp/verify-email" : "/api/auth/otp/verify-phone";
      const payload = type === "email" ? { email: target, code } : { phone: target, code };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Verification failed. Check the code and try again.");
        return;
      }
      setStatusMessage("Verified successfully.");
      setTimeout(onSuccess, 600);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setResending(true);
    setError(null);
    setStatusMessage(null);
    try {
      const endpoint = type === "email" ? "/api/auth/otp/send-email" : "/api/auth/otp/send-phone";
      const payload = type === "email" ? { email: target } : { phone: target };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Couldn't resend the code.");
        if (typeof data.cooldownRemaining === "number") setCooldown(data.cooldownRemaining);
        return;
      }
      setCooldown(60);
      setCode("");
      setStatusMessage(type === "email" ? "A new email is on its way." : "A new code has been sent.");
      if (data.devOtp) setDevOtpCode(data.devOtp);
      inputRef.current?.focus();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setResending(false);
    }
  };

  const Icon = type === "email" ? MailCheck : Smartphone;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-brand-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="otp-title"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-stone-200/80 bg-white p-6 text-center shadow-2xl sm:p-7">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-600"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100">
          <Icon className="h-6 w-6" />
        </div>

        <h3 id="otp-title" className="text-lg font-bold text-stone-900">
          {title || (type === "email" ? "Verify your email" : "Verify your mobile number")}
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-stone-500">
          {description || (
            <>
              {linkMode
                ? "We've emailed "
                : `Enter the 6-digit code we sent to `}
              <span className="font-semibold text-stone-700">{target}</span>
              {linkMode ? ". Click the link in that email, or enter the code if it contains one." : "."}
            </>
          )}
        </p>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-danger-200 bg-danger-50 p-2.5 text-left text-xs text-danger-700">
            <AlertCircle className="mt-px h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {statusMessage && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-success-200 bg-success-50 p-2.5 text-left text-xs text-success-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}
        {devOtpCode && (
          <div className="mt-4 flex items-center justify-between rounded-lg border border-accent-200 bg-accent-50 p-2.5 text-left text-xs">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-accent-800">Development mode</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-stone-900">Code: {devOtpCode}</p>
            </div>
            <button
              type="button"
              onClick={() => setCode(devOtpCode.slice(0, maxLen))}
              className="rounded-md bg-brand-800 px-2.5 py-1 text-xs font-semibold text-white hover:bg-brand-900"
            >
              Fill code
            </button>
          </div>
        )}

        <form onSubmit={handleVerify} className="mt-5 space-y-4">
          <input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            aria-label="Verification code"
            placeholder={maxLen === 6 ? "••••••" : "Enter code"}
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, "").slice(0, maxLen));
              setError(null);
            }}
            disabled={loading}
            className="h-14 w-full rounded-md border border-stone-300 bg-stone-50 text-center font-mono text-2xl font-bold tracking-[0.5em] text-stone-900 outline-none transition placeholder:tracking-[0.3em] placeholder:text-stone-300 focus:bg-white focus:border-brand-950 focus:shadow-[0_0_0_1px_var(--color-brand-950)] hover:border-stone-400"
          />

          <div className="flex items-center justify-between px-1 text-xs text-stone-500">
            <span>{type === "email" ? "Didn't get the email? Check spam." : "Didn't get the SMS?"}</span>
            {cooldown > 0 ? (
              <span className="font-medium tabular-nums text-stone-400">Resend in {cooldown}s</span>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                disabled={resending}
                className="flex items-center gap-1 font-semibold text-brand-700 hover:text-brand-900"
              >
                {resending && <RefreshCw className="h-3 w-3 animate-spin" />}
                Resend
              </button>
            )}
          </div>

          <div className="flex gap-2 pt-1">
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="flex-1 rounded-lg border border-stone-200 px-4 py-2.5 text-sm font-medium text-stone-600 transition hover:bg-stone-50"
              >
                Later
              </button>
            )}
            <button
              type="submit"
              disabled={loading || !valid}
              className="flex-1 rounded-lg bg-brand-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-brand-800 hover:to-brand-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Verifying…" : "Verify"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
