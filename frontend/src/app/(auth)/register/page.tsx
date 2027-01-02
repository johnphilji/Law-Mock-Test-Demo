"use client";

import { useState, useMemo, Suspense, type FormEvent } from "react";
import { Textures } from "@/components/ui/textures";
import { BrandMark, Wordmark } from "@/components/ui/brand";
import { AuthShowcase } from "@/components/auth/AuthShowcase";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, PasswordInput, Checkbox } from "@/components/ui/input";
import { Alert } from "@/components/ui/components";
import { useOAuthCaps } from "@/components/auth/OAuthButtons";
import { PASSWORD_MIN_LENGTH } from "@/lib/constants";
import { isPlaceholderName } from "@/lib/names";
import { OAuthButtons } from "@/components/auth/OAuthButtons";
import { EmailCodeStep } from "@/components/auth/EmailCodeStep";
import { ArrowLeft } from "lucide-react";

function PasswordStrength({ password }: { password: string }) {
  const checks = useMemo(() => {
    return {
      length: password.length >= PASSWORD_MIN_LENGTH,
      uppercase: /[A-Z]/.test(password),
      number: /[0-9]/.test(password),
      special: /[^A-Za-z0-9]/.test(password),
    };
  }, [password]);

  const score = Object.values(checks).filter(Boolean).length;
  const labels = ["", "Weak", "Fair", "Good", "Strong"];
  const colors = ["", "bg-danger-400", "bg-warning-400", "bg-accent-400", "bg-success-500"];

  if (!password) return null;

  return (
    <div className="space-y-2">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-colors ${
              i <= score ? colors[score] : "bg-border"
            }`}
          />
        ))}
      </div>
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{labels[score]}</span>
      </div>
      <ul className="space-y-0.5 text-xs">
        <li className={checks.length ? "text-success-600" : "text-muted-foreground"}>
          {checks.length ? "✓" : "○"} At least {PASSWORD_MIN_LENGTH} characters
        </li>
        <li className={checks.uppercase ? "text-success-600" : "text-muted-foreground"}>
          {checks.uppercase ? "✓" : "○"} One uppercase letter
        </li>
        <li className={checks.number ? "text-success-600" : "text-muted-foreground"}>
          {checks.number ? "✓" : "○"} One number
        </li>
        <li className={checks.special ? "text-success-600" : "text-muted-foreground"}>
          {checks.special ? "✓" : "○"} One special character (recommended)
        </li>
      </ul>
    </div>
  );
}

function RegisterForm() {
  // The mobile field only appears once SMS verification is switched on.
  const smsOn = Boolean(useOAuthCaps()?.sms);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    agreeTerms: false,
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const updateField = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) errors.name = "Full name is required";
    else if (formData.name.trim().length < 2) errors.name = "Name must be at least 2 characters";
    else if (isPlaceholderName(formData.name)) errors.name = "Please enter your real name as you'd like it shown";

    if (!formData.email.trim()) errors.email = "Email address is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) errors.email = "Enter a valid email address";

    if (formData.phone && !/^[6-9]\d{9}$/.test(formData.phone)) {
      errors.phone = "Enter a valid 10-digit Indian mobile number";
    }

    if (!formData.password) errors.password = "Password is required";
    else if (formData.password.length < PASSWORD_MIN_LENGTH) {
      errors.password = `Password must be at least ${PASSWORD_MIN_LENGTH} characters`;
    } else if (!/[A-Z]/.test(formData.password) && !/[0-9]/.test(formData.password)) {
      errors.password = "Password must contain at least one uppercase letter or number";
    }

    if (!formData.confirmPassword) errors.confirmPassword = "Please confirm your password";
    else if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }

    if (!formData.agreeTerms) errors.agreeTerms = "You must agree to the terms";

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const searchParams = useSearchParams();
  // Step 2: the account is only created once the emailed code is entered.
  const [codeStep, setCodeStep] = useState<{ email: string; devOtp: string | null; cooldown?: number } | null>(null);

  // A message passed in the address bar (e.g. from Microsoft sign-in), until the form is used.
  const urlError = searchParams.get("error");
  const shownError = error ?? (loading || codeStep ? null : urlError);

  const details = () => ({
    name: formData.name.trim(),
    email: formData.email.trim(),
    phone: formData.phone.trim(),
    password: formData.password,
    confirmPassword: formData.confirmPassword,
  });

  const sendCode = async (): Promise<{ ok: boolean; data: Record<string, unknown> }> => {
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(details()),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, data };
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      const { ok, data } = await sendCode();
      setLoading(false);
      if (!ok && !data.cooldownRemaining) {
        if (data.fieldErrors) setFieldErrors((prev) => ({ ...prev, ...(data.fieldErrors as Record<string, string>) }));
        setError((data.error as string) || "Failed to create account. Please check your details.");
        return;
      }
      // A code sent a moment ago is still valid: go to the code step and wait out the cooldown.
      setCodeStep({
        email: (data.email as string) || formData.email.trim().toLowerCase(),
        devOtp: (data.devOtp as string) ?? null,
        cooldown: (data.cooldownRemaining as number) || undefined,
      });
    } catch {
      setError("Network error connecting to the registration service. Please try again.");
      setLoading(false);
    }
  };

  const confirmCode = async (code: string): Promise<string | null> => {
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...details(), code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 409) {
          setCodeStep(null);
          setError(data.error);
          return null;
        }
        return data.error || "That code is not correct.";
      }
      setSuccess(true);
      return null;
    } catch {
      return "Network error. Please try again.";
    }
  };

  const resendCode = async () => {
    try {
      const { ok, data } = await sendCode();
      return {
        error: ok ? undefined : (data.error as string) || "Couldn't send a new code.",
        cooldownRemaining: data.cooldownRemaining as number | undefined,
        devOtp: data.devOtp as string | undefined,
      };
    } catch {
      return { error: "Network error. Please try again." };
    }
  };

  if (success) {
    return (
      <div className="app-shell app-canvas relative isolate min-h-screen overflow-hidden flex items-center justify-center p-6">
        <Textures rings="center" ringSize={980} />
        <div className="w-full max-w-[420px] rounded-lg border border-stone-200 bg-white p-8 text-center">
          <div className="w-12 h-12 bg-success-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-success-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="font-display text-2xl font-semibold text-brand-950">Account created</h2>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            Welcome to Educhase, <strong>{formData.name.trim()}</strong>. Your email is verified and your account is ready.
          </p>
          <div className="pt-4 flex flex-col gap-2.5">
            <Link href="/dashboard">
              <Button variant="primary" className="w-full" size="lg">
                Enter Student Dashboard
              </Button>
            </Link>
            <Link href="/tests">
              <Button variant="outline" className="w-full" size="md">
                Browse Mock Test Series
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell min-h-screen flex">
      <AuthShowcase variant="register" />

      {/* Right panel — Registration form */}
      <div className="relative isolate flex-1 flex items-center justify-center overflow-hidden bg-[#f7f9f8] px-6 py-10 sm:px-10">
        <Textures rings="right" ringSize={760} dots={false} />
        <div className="w-full max-w-[440px]">
          {/* Back to Home Navigation (the code step has its own back link) */}
          <div className={`mb-4 flex items-center justify-between ${codeStep ? "hidden" : ""}`}>
            <Link
              href="/"
              className="group inline-flex items-center gap-1.5 text-sm text-stone-600 transition-colors hover:text-brand-950"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-stone-400 transition-transform group-hover:-translate-x-0.5" />
              <span>Back to Home</span>
            </Link>
          </div>

          {/* Mobile branding */}
          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <BrandMark size={32} tone="navy" />
            <Wordmark className="text-xl" />
          </div>

          {codeStep ? (
            <EmailCodeStep
              email={codeStep.email}
              title="Verify your email"
              submitLabel="Verify and create account"
              onSubmit={confirmCode}
              onResend={resendCode}
              onBack={() => setCodeStep(null)}
              backLabel="Change details"
              initialDevOtp={codeStep.devOtp}
              initialCooldown={codeStep.cooldown}
            />
          ) : (
          <div>
            <div className="mb-6">
              <h2 className="font-display text-[28px] font-semibold leading-tight tracking-tight text-brand-950">Create your account</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Fill in your details. We&apos;ll email you a code to verify your address.
              </p>
            </div>

            {shownError && (
              <Alert variant="error" className="mb-5">
                {shownError}
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Input
                id="reg-name"
                label="Full Name"
                type="text"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={(e) => updateField("name", e.target.value)}
                error={fieldErrors.name}
                required
                autoComplete="name"
                autoFocus
              />

              <Input
                id="reg-email"
                label="Email Address"
                type="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={(e) => updateField("email", e.target.value)}
                error={fieldErrors.email}
                required
                autoComplete="email"
              />

              {smsOn && (
              <Input
                  id="reg-phone"
                  label="Mobile Number"
                  type="tel"
                  placeholder="10-digit mobile number"
                  value={formData.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  error={fieldErrors.phone}
                  hint="Optional. You can verify it later and use it to sign in."
                  autoComplete="tel"
                />
              )}

              <PasswordInput
                id="reg-password"
                label="Password"
                placeholder="Create a strong password"
                value={formData.password}
                onChange={(e) => updateField("password", e.target.value)}
                error={fieldErrors.password}
                required
                autoComplete="new-password"
              />

              {formData.password && <PasswordStrength password={formData.password} />}

              <PasswordInput
                id="reg-confirm-password"
                label="Confirm Password"
                placeholder="Re-enter your password"
                value={formData.confirmPassword}
                onChange={(e) => updateField("confirmPassword", e.target.value)}
                error={fieldErrors.confirmPassword}
                required
                autoComplete="new-password"
              />

              <div className="pt-1">
                <Checkbox
                  id="reg-terms"
                  label={
                    <>
                      I agree to the{" "}
                      <Link href="/terms" target="_blank" className="font-semibold text-brand-700 hover:underline">
                        Terms of Service
                      </Link>{" "}
                      and{" "}
                      <Link href="/privacy" target="_blank" className="font-semibold text-brand-700 hover:underline">
                        Privacy Policy
                      </Link>
                    </>
                  }
                  checked={formData.agreeTerms}
                  onChange={(e) => updateField("agreeTerms", e.target.checked)}
                  error={fieldErrors.agreeTerms}
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                size="lg"
                loading={loading}
              >
                Continue
              </Button>
            </form>

            <OAuthButtons />

            <div className="mt-6 text-center">
              <p className="text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="text-brand-700 font-medium hover:text-brand-800 transition-colors"
                >
                  Sign In
                </Link>
              </p>
            </div>
          </div>
          )}
        </div>
      </div>

    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center p-6 bg-muted text-muted-foreground text-sm">Loading…</div>}>
      <RegisterForm />
    </Suspense>
  );
}
