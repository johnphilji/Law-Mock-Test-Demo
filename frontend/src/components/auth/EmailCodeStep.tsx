"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/components";
import { fieldBase } from "@/components/ui/input";

const RESEND_SECONDS = 60;

export interface ResendResult {
  error?: string;
  cooldownRemaining?: number;
  devOtp?: string;
}

interface EmailCodeStepProps {
  email: string;
  title: string;
  /** Shown under the title, before the email address. */
  lead?: string;
  submitLabel: string;
  /** Resolves to an error message, or null when the code was accepted. */
  onSubmit: (code: string) => Promise<string | null>;
  onResend: () => Promise<ResendResult>;
  onBack: () => void;
  backLabel: string;
  initialDevOtp?: string | null;
  initialCooldown?: number;
}

/**
 * The "enter the code we emailed you" step, shown in place of a form.
 * One field (not six boxes) so paste and one-time-code autofill work.
 */
export function EmailCodeStep({
  email,
  title,
  lead = "We've sent a 6-digit code to",
  submitLabel,
  onSubmit,
  onResend,
  onBack,
  backLabel,
  initialDevOtp,
  initialCooldown = RESEND_SECONDS,
}: EmailCodeStepProps) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(initialCooldown);
  const [devOtp, setDevOtp] = useState<string | null>(initialDevOtp ?? null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (code.length !== 6) {
      setError("Enter all 6 digits of the code.");
      return;
    }
    setLoading(true);
    setError(null);
    setNotice(null);
    const message = await onSubmit(code);
    if (message) {
      setError(message);
      setLoading(false);
    }
    // On success the parent moves on; keep the button busy until it does.
  };

  const resend = async () => {
    setResending(true);
    setError(null);
    setNotice(null);
    const result = await onResend();
    setResending(false);
    if (result.devOtp) setDevOtp(result.devOtp);
    if (result.cooldownRemaining) setCooldown(result.cooldownRemaining);
    if (result.error && !result.cooldownRemaining) {
      setError(result.error);
      return;
    }
    if (!result.error) {
      setCooldown(RESEND_SECONDS);
      setCode("");
      setNotice("A new code is on its way. Codes expire after 10 minutes.");
      inputRef.current?.focus();
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        className="group mb-6 inline-flex items-center gap-1.5 text-sm text-stone-600 transition-colors hover:text-brand-950"
      >
        <ArrowLeft className="h-3.5 w-3.5 text-stone-400 transition-transform group-hover:-translate-x-0.5" />
        {backLabel}
      </button>

      <div className="mb-6">
        <span className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-md border border-stone-200 bg-stone-50">
          <MailCheck className="h-5 w-5 text-brand-950" />
        </span>
        <h2 className="font-display text-[28px] font-semibold leading-tight tracking-tight text-brand-950">{title}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          {lead} <span className="font-medium text-stone-900">{email}</span>. Enter it below to continue.
        </p>
      </div>

      {error && (
        <Alert variant="error" className="mb-5">
          {error}
        </Alert>
      )}
      {notice && !error && (
        <Alert variant="success" className="mb-5">
          {notice}
        </Alert>
      )}
      {devOtp && (
        <p className="mb-4 rounded-md border border-dashed border-stone-300 bg-stone-50 px-3 py-2 text-xs text-stone-600">
          Development mode, no email sent. Your code is <span className="font-mono font-semibold text-stone-900">{devOtp}</span>
        </p>
      )}

      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="email-code" className="mb-1.5 block text-sm font-medium text-stone-800">
            Verification code
          </label>
          <input
            ref={inputRef}
            id="email-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={6}
            placeholder="6-digit code"
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
              setError(null);
            }}
            className={`${fieldBase} h-12 px-3.5 font-mono text-lg tracking-[0.4em] placeholder:font-sans placeholder:text-[15px] placeholder:tracking-normal ${
              error
                ? "border-danger-500 focus:border-danger-600 focus:shadow-[0_0_0_1px_var(--color-danger-600)]"
                : "border-stone-300 focus:border-brand-950 focus:shadow-[0_0_0_1px_var(--color-brand-950)]"
            }`}
          />
        </div>

        <Button type="submit" className="w-full" size="lg" loading={loading} disabled={code.length !== 6}>
          {submitLabel}
        </Button>
      </form>

      <p className="mt-5 text-sm text-muted-foreground">
        Didn&apos;t get it? Check your spam folder, or{" "}
        {cooldown > 0 ? (
          <span className="text-stone-500">resend in {cooldown}s</span>
        ) : (
          <button
            type="button"
            onClick={resend}
            disabled={resending}
            className="font-medium text-brand-700 underline-offset-2 hover:text-brand-800 hover:underline disabled:opacity-60"
          >
            {resending ? "Sending…" : "send a new code"}
          </button>
        )}
        .
      </p>
    </div>
  );
}
