"use client";

import { useState, type FormEvent, Suspense } from "react";
import { BrandMark, Wordmark } from "@/components/ui/brand";
import { AuthShowcase } from "@/components/auth/AuthShowcase";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, PasswordInput, Checkbox } from "@/components/ui/input";
import { Alert } from "@/components/ui/components";
import { OAuthButtons, useOAuthCaps } from "@/components/auth/OAuthButtons";
import { ArrowLeft } from "lucide-react";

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
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Invalid email or password. Please try again.");
        setLoading(false);
        return;
      }

      const callbackUrl = searchParams.get("callbackUrl");
      if (callbackUrl && !callbackUrl.startsWith("/api") && !callbackUrl.startsWith("//")) {
        router.push(callbackUrl);
      } else if (data.user?.role === "ADMIN") {
        router.push("/admin");
      } else {
        router.push("/dashboard");
      }
      router.refresh();
    } catch {
      setError("Unable to connect to the authentication service. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="app-shell min-h-screen flex">
      <AuthShowcase variant="login" />

      {/* Right panel — Login form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 app-canvas">
        <div className="w-full max-w-[400px]">
          {/* Back to Home Navigation */}
          <div className="mb-4 flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-900 transition group"
            >
              <ArrowLeft className="w-4 h-4 text-brand-400 group-hover:-translate-x-0.5 transition-transform" />
              <span>Back to Home</span>
            </Link>
          </div>

          {/* Mobile branding */}
          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <BrandMark size={32} tone="navy" />
            <Wordmark className="text-xl" />
          </div>

          <div className="rounded-2xl border border-border bg-white p-6 shadow-[0_24px_64px_-32px_rgb(33_27_18/0.4)] sm:p-9">
            <div className="mb-6">
              <h2 className="font-display text-2xl font-bold tracking-tight text-brand-900">Sign in to your account</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Enter your credentials to access your dashboard.
              </p>
            </div>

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

