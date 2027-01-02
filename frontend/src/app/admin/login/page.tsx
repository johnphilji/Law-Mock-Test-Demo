"use client";

import { useState, type FormEvent, Suspense } from "react";
import { BrandMark, Wordmark } from "@/components/ui/brand";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, PasswordInput, Checkbox } from "@/components/ui/input";
import { Alert } from "@/components/ui/components";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberDevice, setRememberDevice] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!email.trim()) errors.email = "Admin email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email address";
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
        setError(data.error || "Invalid administrator credentials.");
        setLoading(false);
        return;
      }

      if (data.user?.role !== "ADMIN") {
        await fetch("/api/auth/logout", { method: "POST" });
        setError("Access denied: You do not possess administrator privileges.");
        setLoading(false);
        return;
      }

      const callbackUrl = searchParams.get("callbackUrl");
      if (callbackUrl && !callbackUrl.startsWith("/api") && !callbackUrl.startsWith("//")) {
        router.push(callbackUrl);
      } else {
        router.push("/admin");
      }
      router.refresh();
    } catch {
      setError("Network error connecting to administrative authentication.");
      setLoading(false);
    }
  };

  return (
    <div className="app-shell app-canvas relative isolate min-h-screen overflow-hidden flex items-center justify-center p-6">
      <div aria-hidden className="radar-rings-light absolute left-1/2 top-1/2 -z-10 h-[980px] w-[980px] -translate-x-1/2 -translate-y-1/2" />
      <div className="w-full max-w-[400px]">
        <div className="text-center mb-8">
          <div className="flex items-center gap-2.5 justify-center mb-3">
            <BrandMark size={36} />
          </div>
          <h1 className="text-2xl leading-none"><Wordmark /></h1>
          <p className="mt-2 inline-flex items-center gap-2 rounded-full border border-accent-200 bg-white/80 px-3 py-1 font-display text-[12px] font-medium text-accent-800">
            <span className="h-1.5 w-1.5 rounded-full bg-accent-500 shadow-[0_0_8px_#09c682]" />
            Administration Portal
          </p>
        </div>

        <div className="rounded-[28px] border border-stone-200 bg-white p-6 shadow-[0_30px_60px_-34px_rgb(6_127_85/0.45)] sm:p-8">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-brand-950">Admin sign in</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Access restricted to authorized administrators.
            </p>
          </div>

          {error && (
            <Alert variant="error" className="mb-5">
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              id="admin-email"
              label="Admin Email"
              type="email"
              placeholder="admin@educhase.com"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setFieldErrors((f) => ({ ...f, email: "" })); }}
              error={fieldErrors.email}
              required
              autoComplete="username"
              autoFocus
            />

            <PasswordInput
              id="admin-password"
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
                id="admin-remember"
                label="Remember this device"
                checked={rememberDevice}
                onChange={(e) => setRememberDevice(e.target.checked)}
              />
              <a
                href="/forgot-password"
                className="text-sm text-brand-700 hover:text-brand-800 font-medium transition-colors"
              >
                Forgot password?
              </a>
            </div>

            <Button type="submit" className="w-full" size="lg" loading={loading}>
              Sign In
            </Button>
          </form>

          <div className="mt-5 pt-4 border-t border-border">
            <p className="text-xs text-muted-foreground text-center">
              All login attempts are logged for security purposes.
            </p>
          </div>
        </div>

        <p className="text-xs text-stone-500 text-center mt-6">
          Not an administrator?{" "}
          <a href="/login" className="font-medium text-accent-800 hover:text-accent-700 transition-colors">
            Student sign in
          </a>
        </p>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-stone-50 text-stone-500 text-sm">Loading admin portal...</div>}>
      <AdminLoginForm />
    </Suspense>
  );
}

