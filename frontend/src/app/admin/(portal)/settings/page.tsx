"use client";

import { useCallback, useEffect, useState } from "react";
import { Breadcrumbs, Card, Skeleton } from "@/components/ui/components";
import { Button } from "@/components/ui/button";
import { AlertTriangle, CheckCircle2, CircleDashed, RefreshCw } from "lucide-react";

interface Integration {
  id: string;
  group: string;
  name: string;
  ok: boolean;
  detail: string;
  vars: string[];
  optional?: boolean;
}

interface SettingsData {
  environment: string;
  appUrl: string | null;
  plans: { id: string; pricePaise: number; durationDays: number }[];
  integrations: Integration[];
}

export default function SettingsPage() {
  const [data, setData] = useState<SettingsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings");
      if (!res.ok) throw new Error("Couldn't load settings");
      setData(await res.json());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const groups = data ? [...new Set(data.integrations.map((i) => i.group))] : [];
  const required = data?.integrations.filter((i) => !i.optional) ?? [];
  const ready = required.filter((i) => i.ok).length;

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-12">
      <Breadcrumbs items={[{ label: "Admin", href: "/admin" }, { label: "Settings" }]} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[1.75rem] font-semibold leading-tight text-brand-950">Settings &amp; integrations</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            What this server is connected to. Values are set as environment variables on your host and are never shown here.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Re-check
        </Button>
      </div>

      {error && <div className="rounded-lg border border-danger-200 bg-danger-50 p-4 text-sm text-danger-700">{error}</div>}

      {!data ? (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <p className="text-xs font-medium text-muted-foreground">Readiness</p>
              <p className="mt-1.5 text-2xl font-semibold tabular-nums text-foreground">
                {ready} / {required.length}
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                <div className={`h-full rounded-full ${ready === required.length ? "bg-success-500" : "bg-warning-500"}`} style={{ width: `${(ready / Math.max(1, required.length)) * 100}%` }} />
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">Required integrations configured</p>
            </Card>
            <Card>
              <p className="text-xs font-medium text-muted-foreground">Environment</p>
              <p className="mt-1.5 text-2xl font-semibold capitalize text-foreground">{data.environment}</p>
              <p className="mt-1 truncate text-xs text-muted-foreground">{data.appUrl ?? "Public URL not set"}</p>
            </Card>
            <Card>
              <p className="text-xs font-medium text-muted-foreground">Student plans</p>
              <p className="mt-1.5 text-2xl font-semibold tabular-nums text-foreground">
                {data.plans.map((p) => `₹${p.pricePaise / 100}`).join(" / ")}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {data.plans.map((p) => `${p.durationDays} days`).join(" or ")} of access to every published test
              </p>
            </Card>
          </div>

          {groups.map((g) => (
            <Card key={g} padding="none">
              <div className="border-b border-border px-5 py-3">
                <h2 className="text-sm font-semibold text-foreground">{g}</h2>
              </div>
              <ul className="divide-y divide-border">
                {data.integrations
                  .filter((i) => i.group === g)
                  .map((i) => (
                    <li key={i.id} className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-start gap-3">
                        {i.ok ? (
                          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success-600" aria-label="Configured" />
                        ) : i.optional ? (
                          <CircleDashed className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-label="Optional" />
                        ) : (
                          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning-600" aria-label="Missing" />
                        )}
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {i.name}
                            {i.optional && <span className="ml-2 text-xs font-normal text-muted-foreground">optional</span>}
                          </p>
                          <p className="text-xs text-muted-foreground">{i.detail}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1 sm:justify-end">
                        {i.vars.map((v) => (
                          <code key={v} className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                            {v}
                          </code>
                        ))}
                      </div>
                    </li>
                  ))}
              </ul>
            </Card>
          ))}
        </>
      )}
    </div>
  );
}
