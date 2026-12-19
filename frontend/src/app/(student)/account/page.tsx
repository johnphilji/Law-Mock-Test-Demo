"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Mail,
  Phone,
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  Pencil,
  Check,
  X,
  Loader2,
  Link2,
} from "lucide-react";
import { OtpVerificationDialog } from "@/components/auth/OtpVerificationDialog";
import { OAuthButtons } from "@/components/auth/OAuthButtons";
import { Alert, Skeleton, ConfirmDialog } from "@/components/ui/components";
import { Button } from "@/components/ui/button";

interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  hasPassword: boolean;
  linkedAccounts: Array<{ id: string; provider: string }>;
  createdAt: string;
}

interface Caps {
  email: "code" | "supabase" | "dev" | "off";
  sms: boolean;
}

type Notice = { kind: "success" | "error"; text: string } | null;

function StatusPill({ ok, okText, offText }: { ok: boolean; okText: string; offText: string }) {
  return ok ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2.5 py-0.5 text-[11px] font-semibold text-success-700 ring-1 ring-inset ring-success-200">
      <ShieldCheck className="h-3.5 w-3.5" /> {okText}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-warning-50 px-2.5 py-0.5 text-[11px] font-semibold text-warning-800 ring-1 ring-inset ring-warning-200">
      <ShieldAlert className="h-3.5 w-3.5" /> {offText}
    </span>
  );
}

export default function AccountSettingsPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [caps, setCaps] = useState<Caps | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  // Name editing
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  // Email verification
  const [emailOtpOpen, setEmailOtpOpen] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailDevOtp, setEmailDevOtp] = useState<string | null>(null);

  // Phone verification
  const [phoneInput, setPhoneInput] = useState("");
  const [editingPhone, setEditingPhone] = useState(false);
  const [phoneOtpOpen, setPhoneOtpOpen] = useState(false);
  const [sendingPhone, setSendingPhone] = useState(false);
  const [phoneDevOtp, setPhoneDevOtp] = useState<string | null>(null);

  // Disconnect confirmation
  const [unlinkTarget, setUnlinkTarget] = useState<string | null>(null);
  const [unlinking, setUnlinking] = useState(false);

  const load = useCallback(async () => {
    try {
      const [meRes, capsRes] = await Promise.all([fetch("/api/auth/me"), fetch("/api/auth/capabilities")]);
      if (!meRes.ok) throw new Error();
      const me = await meRes.json();
      setProfile(me.user);
      if (me.user?.phone) setPhoneInput(me.user.phone);
      if (capsRes.ok) setCaps(await capsRes.json());
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  // Messages passed back from the Google / Microsoft linking redirect.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const linked = q.get("linked");
    const err = q.get("error");
    if (!linked && !err) return;
    window.history.replaceState(null, "", window.location.pathname);
    void Promise.resolve().then(() =>
      setNotice(
        err
          ? { kind: "error", text: err }
          : { kind: "success", text: `${linked === "microsoft" ? "Microsoft" : "Google"} account connected.` }
      )
    );
  }, []);

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = nameDraft.replace(/\s+/g, " ").trim();
    if (name.length < 2) {
      setNameError("Please enter your full name.");
      return;
    }
    setSavingName(true);
    setNameError(null);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNameError(data.error || "Couldn't save your name.");
        return;
      }
      setProfile((p) => (p ? { ...p, name: data.user.name } : p));
      window.dispatchEvent(new CustomEvent("profile-updated", { detail: { name: data.user.name } }));
      setEditingName(false);
      setNotice({ kind: "success", text: "Your name has been updated." });
    } catch {
      setNameError("Network error. Please try again.");
    } finally {
      setSavingName(false);
    }
  };

  const sendEmailCode = async () => {
    if (!profile || sendingEmail) return;
    setSendingEmail(true);
    setNotice(null);
    try {
      const res = await fetch("/api/auth/otp/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: profile.email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ kind: "error", text: data.error || "Couldn't send the verification email." });
        return;
      }
      setEmailDevOtp(data.devOtp ?? null);
      setEmailOtpOpen(true);
    } catch {
      setNotice({ kind: "error", text: "Network error. Please try again." });
    } finally {
      setSendingEmail(false);
    }
  };

  const sendPhoneCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneInput.trim() || sendingPhone) return;
    setSendingPhone(true);
    setNotice(null);
    try {
      const res = await fetch("/api/auth/otp/send-phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phoneInput.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ kind: "error", text: data.error || "Couldn't send the SMS code." });
        return;
      }
      if (data.phone) setPhoneInput(data.phone);
      setPhoneDevOtp(data.devOtp ?? null);
      setPhoneOtpOpen(true);
    } catch {
      setNotice({ kind: "error", text: "Network error. Please try again." });
    } finally {
      setSendingPhone(false);
    }
  };

  const confirmUnlink = async () => {
    if (!unlinkTarget) return;
    setUnlinking(true);
    try {
      const res = await fetch("/api/auth/oauth/unlink", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: unlinkTarget }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setNotice({ kind: "error", text: data.error || "Couldn't disconnect that account." });
      else {
        setNotice({ kind: "success", text: `${unlinkTarget === "microsoft" ? "Microsoft" : "Google"} account disconnected.` });
        await load();
      }
    } catch {
      setNotice({ kind: "error", text: "Network error. Please try again." });
    } finally {
      setUnlinking(false);
      setUnlinkTarget(null);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-56 w-full rounded-2xl" />
      </div>
    );
  }

  if (loadError || !profile) {
    return (
      <div className="mx-auto max-w-xl">
        <Alert variant="error" title="We couldn't load your account">
          Please refresh the page. If this keeps happening, <Link href="/login" className="font-semibold underline">sign in again</Link>.
        </Alert>
      </div>
    );
  }

  const linkedProviders = profile.linkedAccounts.map((a) => (a.provider === "azure-ad" ? "microsoft" : a.provider.toLowerCase()));
  const initials = profile.name
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const emailUnavailable = caps?.email === "off";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Account settings</h1>
        <p className="mt-1 text-sm text-slate-500">Your profile, contact details and the accounts you sign in with.</p>
      </div>

      {notice && (
        <Alert variant={notice.kind === "success" ? "success" : "error"} dismissible onDismiss={() => setNotice(null)}>
          {notice.text}
        </Alert>
      )}

      {/* Profile */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card">
        <div className="hero-navy px-6 py-6 text-white sm:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-accent-300 to-accent-500 text-xl font-bold text-brand-900 shadow-lg ring-4 ring-white/10">
              {initials || "?"}
            </div>
            <div className="min-w-0 flex-1">
              {editingName ? (
                <form onSubmit={saveName} className="space-y-2">
                  <label htmlFor="name" className="text-xs font-medium text-brand-200">
                    Full name (shown on your dashboard and scorecards)
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      id="name"
                      autoFocus
                      value={nameDraft}
                      maxLength={80}
                      onChange={(e) => {
                        setNameDraft(e.target.value);
                        setNameError(null);
                      }}
                      className="h-10 w-full rounded-lg border border-white/20 bg-white/10 px-3 text-sm font-semibold text-white outline-none placeholder:text-brand-300 focus:border-accent-300 focus:ring-4 focus:ring-accent-400/20 sm:max-w-sm"
                      placeholder="Your full name"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={savingName}
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-accent-400 px-4 text-sm font-semibold text-brand-900 transition hover:bg-accent-300 disabled:opacity-60"
                      >
                        {savingName ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Save
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingName(false);
                          setNameError(null);
                        }}
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-white/10 px-3 text-sm font-medium text-white ring-1 ring-inset ring-white/15 hover:bg-white/15"
                      >
                        <X className="h-4 w-4" /> Cancel
                      </button>
                    </div>
                  </div>
                  {nameError && <p className="text-xs font-medium text-danger-200">{nameError}</p>}
                </form>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-2xl font-bold tracking-tight">{profile.name}</h2>
                    <button
                      onClick={() => {
                        setNameDraft(profile.name);
                        setEditingName(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-xs font-medium text-white ring-1 ring-inset ring-white/15 transition hover:bg-white/15"
                    >
                      <Pencil className="h-3 w-3" /> Edit name
                    </button>
                  </div>
                  <p className="mt-1 text-sm text-brand-200">
                    {profile.role === "ADMIN" ? "Administrator" : "Student"} · Member since{" "}
                    {new Date(profile.createdAt).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Contact details */}
        <div id="verification" className="grid gap-4 p-6 sm:p-8 md:grid-cols-2">
          {/* Email */}
          <div className="flex flex-col rounded-xl border border-slate-200/80 bg-slate-50/50 p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-brand-700">
                  <Mail className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Email</p>
                  <p className="truncate text-sm font-semibold text-slate-900" title={profile.email}>
                    {profile.email}
                  </p>
                </div>
              </div>
              <StatusPill ok={profile.isEmailVerified} okText="Verified" offText="Not verified" />
            </div>
            <div className="mt-4 flex-1">
              {profile.isEmailVerified ? (
                <p className="text-xs leading-relaxed text-slate-500">
                  Confirmed. Receipts and password-reset codes are sent here.
                </p>
              ) : emailUnavailable ? (
                <p className="text-xs leading-relaxed text-slate-600">
                  Email verification isn&apos;t switched on yet. Please contact support to verify your account.
                </p>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs leading-relaxed text-slate-600">
                    Verify your email before buying a plan, so we can send your receipt and help you recover your account.
                  </p>
                  <Button onClick={sendEmailCode} loading={sendingEmail} className="w-full">
                    Send verification email
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Mobile */}
          <div className="flex flex-col rounded-xl border border-slate-200/80 bg-slate-50/50 p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-brand-700">
                  <Phone className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Mobile</p>
                  <p className="truncate text-sm font-semibold text-slate-900">{profile.phone || "Not added"}</p>
                </div>
              </div>
              {profile.phone && <StatusPill ok={profile.isPhoneVerified} okText="Verified" offText="Not verified" />}
            </div>
            <div className="mt-4 flex-1">
              {!caps?.sms ? (
                <p className="text-xs leading-relaxed text-slate-500">
                  Mobile verification will be available soon. Your email is all you need for now.
                </p>
              ) : profile.isPhoneVerified && !editingPhone ? (
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-500">You can sign in with this number.</p>
                  <button onClick={() => setEditingPhone(true)} className="text-xs font-semibold text-brand-700 hover:text-brand-900">
                    Change
                  </button>
                </div>
              ) : (
                <form onSubmit={sendPhoneCode} className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="tel"
                      inputMode="tel"
                      placeholder="10-digit mobile number"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      className="input"
                      required
                    />
                    <Button type="submit" loading={sendingPhone} disabled={!phoneInput.trim()} className="h-10 shrink-0">
                      Send code
                    </Button>
                  </div>
                  {editingPhone && (
                    <button type="button" onClick={() => setEditingPhone(false)} className="text-xs text-slate-500 hover:text-slate-700">
                      Cancel
                    </button>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Sign-in methods */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card sm:p-8">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100">
            <Link2 className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-base font-bold text-slate-900">Sign-in methods</h3>
            <p className="text-sm text-slate-500">Connect Google or Microsoft to sign in with one click.</p>
          </div>
        </div>
        <div className="mt-5">
          <OAuthButtons isLinking linkedProviders={linkedProviders} onUnlink={(p) => setUnlinkTarget(p)} disabled={unlinking} />
        </div>

        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg border border-slate-200 bg-white text-brand-700">
              <KeyRound className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900">Password</p>
              <p className="text-xs text-slate-500">
                {profile.hasPassword ? "Set. You can sign in with your email and password." : "Not set. You sign in with Google or Microsoft."}
              </p>
            </div>
          </div>
          <Link
            href={`/forgot-password?email=${encodeURIComponent(profile.email)}`}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-border-strong bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-brand-300 hover:bg-brand-50/60"
          >
            {profile.hasPassword ? "Change password" : "Set a password"}
          </Link>
        </div>
      </section>

      {emailOtpOpen && (
        <OtpVerificationDialog
          type="email"
          target={profile.email}
          isOpen
          initialDevOtp={emailDevOtp}
          onSuccess={() => {
            setEmailOtpOpen(false);
            setNotice({ kind: "success", text: "Your email address is verified." });
            void load();
          }}
          onClose={() => setEmailOtpOpen(false)}
        />
      )}

      {phoneOtpOpen && (
        <OtpVerificationDialog
          type="phone"
          target={phoneInput.trim()}
          isOpen
          initialDevOtp={phoneDevOtp}
          onSuccess={() => {
            setPhoneOtpOpen(false);
            setEditingPhone(false);
            setNotice({ kind: "success", text: "Your mobile number is verified." });
            void load();
          }}
          onClose={() => setPhoneOtpOpen(false)}
        />
      )}

      <ConfirmDialog
        open={Boolean(unlinkTarget)}
        onClose={() => setUnlinkTarget(null)}
        onConfirm={confirmUnlink}
        loading={unlinking}
        title={`Disconnect ${unlinkTarget === "microsoft" ? "Microsoft" : "Google"}?`}
        description="You won't be able to sign in with it any more until you connect it again."
        confirmLabel="Disconnect"
      />
    </div>
  );
}
