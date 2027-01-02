"use client";

import { useState, type FormEvent, Suspense } from "react";
import { Textures } from "@/components/ui/textures";
import { BrandMark, Wordmark } from "@/components/ui/brand";
import { AuthShowcase } from "@/components/auth/AuthShowcase";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, PasswordInput, Checkbox } from "@/components/ui/input";
import { Alert } from "@/components/ui/components";
import { OAuthButtons, useOAuthCaps } from "@/components/auth/OAuthButtons";
import { ArrowLeft } from "lucide-react";
import { EmailCodeStep } from "@/components/auth/EmailCodeStep";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  // Mobile sign-in only makes sense once SMS verification is switched on.
  const phoneLogin = Boolean(useOAuthCaps()?.sms);
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const oauthError = searchParams.get("error");
  const displayError =
    error ||
    (oauthError === "oauth_failed"
      ? "Authentication with external provider was cancelled or encountered an error."
      : oauthError === "invalid_grant"
      ? "OAuth session expired. Please sign in again."
      : oauthError === "no_email"
      ? "Your OAuth account did not provide a verified email address."
      : oauthError === "access_denied"
      ? "Access was denied by the external provider."
      : oauthError);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  // Accounts that never verified their email get a code step after the password.
  const [codeStep, setCodeStep] = useState<{ email: string; devOtp: string | null; cooldown?: number } | null>(null);
  const verifyNotice = searchParams.get("verify") === "1";

  const callLogin = async (code?: string) => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim(), password, ...(code ? { code } : {}) }),
    });
    const data = await res.json().catch(() => ({}));
    return { res, data };
  };

  const goOn = (data: { user?: { role?: string } }) => {
    const callbackUrl = searchParams.get("callbackUrl");
    if (callbackUrl && callbackUrl.startsWith("/") && !callbackUrl.startsWith("/api") && !callbackUrl.startsWith("//")) {
      router.push(callbackUrl);
    } else if (data.user?.role === "ADMIN") {
      router.push("/admin");
    } else {
      router.push("/dashboard");
    }
    router.refresh();
  };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    const id = email.trim();
    const looksLikePhone = /^(\+?91)?[6-9]\d{9}$/.test(id.replace(/[\s-]/g, ""));
    if (!id) errors.email = "Email or mobile number is required";
    else if (!looksLikePhone && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id)) {
      errors.email = "Enter a valid email address or 10-digit mobile number";
    }
    if (!password) errors.password = "Password is required";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      const { res, data } = await callLogin();

      if (data.code === "EMAIL_VERIFICATION_REQUIRED") {
        setCodeStep({ email: data.email, devOtp: data.devOtp ?? null, cooldown: data.cooldownRemaining });
        setLoading(false);
        return;
      }

      if (!res.ok) {
        setError(data.error || "Invalid email or password. Please try again.");
        setLoading(false);
        return;
      }

      goOn(data);
    } catch {
      setError("Unable to connect to the authentication service. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="app-shell min-h-screen flex">
      <AuthShowcase variant="login" />

      {/* Right panel — Login form */}
      <div className="relative isolate flex-1 flex items-center justify-center overflow-hidden bg-[#f7f9f8] px-6 py-10 sm:px-10">
        <Textures rings="right" ringSize={760} dots={false} />
        <div className="w-full max-w-[380px]">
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
              lead="Your email isn't verified yet. We've sent a 6-digit code to"
              submitLabel="Verify and sign in"
              onSubmit={async (code) => {
                try {
                  const { res, data } = await callLogin(code);
                  if (!res.ok) return data.error || "That code is not correct.";
                  goOn(data);
                  return null;
                } catch {
                  return "Network error. Please try again.";
                }
              }}
              onResend={async () => {
                try {
                  const { data } = await callLogin();
                  if (data.code === "EMAIL_VERIFICATION_REQUIRED" && !data.cooldownRemaining) return { devOtp: data.devOtp };
                  return { error: data.error, cooldownRemaining: data.cooldownRemaining };
                } catch {
                  return { error: "Network error. Please try again." };
                }
              }}
              onBack={() => setCodeStep(null)}
              backLabel="Back to sign in"
              initialDevOtp={codeStep.devOtp}
              initialCooldown={codeStep.cooldown}
            />
          ) : (
          <div>
            <div className="mb-6">
              <h2 className="font-display text-[28px] font-semibold leading-tight tracking-tight text-brand-950">Sign in to your account</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Enter your credentials to access your dashboard.
              </p>
            </div>

            {verifyNotice && !displayError && (
              <Alert variant="info" className="mb-5">
                Please sign in again. We&apos;ll email you a code to verify your address.
              </Alert>
            )}

            {displayError && (
              <Alert variant="error" className="mb-5">
                {displayError}
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Input
                id="login-email"
                label={phoneLogin ? "Email or mobile number" : "Email address"}
                type={phoneLogin ? "text" : "email"}
                placeholder={phoneLogin ? "you@example.com or 98XXXXXXXX" : "you@example.com"}
                value={email}
                onChange={(e) => { setEmail(e.target.value); setFieldErrors((f) => ({ ...f, email: "" })); }}
                error={fieldErrors.email}
                required
                autoComplete="username"
                autoFocus
              />

              <PasswordInput
                id="login-password"
                label="Password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setFieldErrors((f) => ({ ...f, password: "" })); }}
                error={fieldErrors.password}
                required
                autoComplete="current-password"
              />

              <div className="flex items-center justify-between">
                <Checkbox
                  id="login-remember"
                  label="Remember me"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <Link
                  href="/forgot-password"
                  className="text-sm text-brand-700 hover:text-brand-800 font-medium transition-colors"
                >
                  Forgot password?
                </Link>
              </div>

              <Button
                type="submit"
                className="w-full"
                size="lg"
                loading={loading}
              >
                Sign In
              </Button>
            </form>

            <OAuthButtons />

            <div className="mt-6 text-center">
              <p className="text-sm text-muted-foreground">
                Don&apos;t have an account?{" "}
                <Link
                  href="/register"
                  className="text-brand-700 font-medium hover:text-brand-800 transition-colors"
                >
                  Create Account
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

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center p-6 bg-muted text-muted-foreground text-sm">Loading sign in...</div>}>
      <LoginForm />
    </Suspense>
  );
}

