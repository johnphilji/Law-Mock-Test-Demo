"use client";

import React, { useEffect, useState } from "react";

export function GoogleIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
      />
    </svg>
  );
}

export function MicrosoftIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 23 23">
      <rect x="1" y="1" width="10" height="10" fill="#f25022" />
      <rect x="12" y="1" width="10" height="10" fill="#7fba00" />
      <rect x="1" y="12" width="10" height="10" fill="#00a4ef" />
      <rect x="12" y="12" width="10" height="10" fill="#ffb900" />
    </svg>
  );
}

type Caps = { google: boolean; microsoft: boolean; sms?: boolean };

/** Which OAuth providers are configured on this deployment (cached per page load). */
let capsPromise: Promise<Caps> | null = null;
function loadCaps(): Promise<Caps> {
  if (!capsPromise) {
    capsPromise = fetch("/api/auth/capabilities")
      .then((r) => (r.ok ? r.json() : { google: false, microsoft: false, sms: false }))
      .catch(() => ({ google: false, microsoft: false, sms: false }));
  }
  return capsPromise;
}

export function useOAuthCaps(): Caps | null {
  const [caps, setCaps] = useState<Caps | null>(null);
  useEffect(() => {
    let alive = true;
    loadCaps().then((c) => alive && setCaps({ google: Boolean(c.google), microsoft: Boolean(c.microsoft), sms: Boolean(c.sms) }));
    return () => {
      alive = false;
    };
  }, []);
  return caps;
}

const PROVIDERS = [
  { id: "google", label: "Google", Icon: GoogleIcon, linkedText: "Connected: sign in with one click" },
  { id: "microsoft", label: "Microsoft", Icon: MicrosoftIcon, linkedText: "Connected: sign in with one click" },
] as const;

export function OAuthButtons({
  isLinking = false,
  linkedProviders = [],
  onUnlink,
  disabled = false,
}: {
  isLinking?: boolean;
  linkedProviders?: string[];
  onUnlink?: (provider: string) => void;
  disabled?: boolean;
}) {
  const caps = useOAuthCaps();

  // Full-page navigation: the server route sets PKCE/state cookies and redirects to the provider.
  const go = (id: string) => {
    window.location.href = `/api/auth/oauth/${id}`;
  };

  if (isLinking) {
    return (
      <div className="space-y-3">
        {PROVIDERS.map(({ id, label, Icon, linkedText }) => {
          const linked = linkedProviders.includes(id);
          const available = caps ? caps[id] : false;
          return (
            <div key={id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-4">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-lg border border-slate-200 bg-slate-50">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{label}</p>
                  <p className="text-xs text-slate-500">
                    {linked ? linkedText : available ? "Not connected" : caps ? "Not available yet" : "Checking…"}
                  </p>
                </div>
              </div>
              {linked ? (
                <button
                  type="button"
                  onClick={() => onUnlink?.(id)}
                  disabled={disabled}
                  className="rounded-lg border border-danger-200 bg-white px-3 py-1.5 text-xs font-semibold text-danger-700 transition hover:bg-danger-50 disabled:opacity-50"
                >
                  Disconnect
                </button>
              ) : available ? (
                <button
                  type="button"
                  onClick={() => go(id)}
                  className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 transition hover:bg-brand-100"
                >
                  Connect
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
    );
  }

  // Sign-in / sign-up: show only providers that are switched on, nothing at all otherwise.
  if (!caps) return <div className="h-[74px]" aria-hidden />;
  const enabled = PROVIDERS.filter((p) => caps[p.id]);
  if (enabled.length === 0) return null;

  return (
    <div className="space-y-3">
      <div className="relative my-4">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-slate-200" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-white px-2 font-medium tracking-wider text-slate-400">Or continue with</span>
        </div>
      </div>
      <div className={enabled.length > 1 ? "grid grid-cols-2 gap-3" : "grid gap-3"}>
        {enabled.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => go(id)}
            disabled={disabled}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
