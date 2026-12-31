"use client";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  FileQuestion,
  Loader2,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { Breadcrumbs, Badge, Modal, ConfirmDialog, useToast } from "@/components/ui/components";
import { Button } from "@/components/ui/button";

interface BuilderQuestion {
  questionId: string;
  order: number;
  marks: number;
  negativeMarks: number;
  subjectName: string;
  version: number;
  latestVersion: number;
  text: string;
  difficulty: string;
  optionCount: number;
  hasCorrect: boolean;
}

interface BuilderTest {
  id: string;
  title: string;
  description: string | null;
  instructions: string | null;
  type: "MOCK" | "SECTIONAL" | "TOPIC";
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  examId: string;
  examName: string;
  durationMinutes: number;
  totalMarks: number;
  negativeMarking: number;
  attemptCount: number;
  questions: BuilderQuestion[];
}

interface BankQuestion {
  id: string;
  subjectName: string;
  version: { questionText: string; difficulty: string; options: unknown[] } | null;
}

const statusVariant = { DRAFT: "draft", PUBLISHED: "published", ARCHIVED: "archived" } as const;
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

export default function TestBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { toast } = useToast();

  const [test, setTest] = useState<BuilderTest | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [exams, setExams] = useState<{ id: string; name: string }[]>([]);
  const [settings, setSettings] = useState({
    title: "",
    examId: "",
    type: "MOCK",
    durationMinutes: 120,
    negativeMarking: 0,
    description: "",
    instructions: "",
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const [bulk, setBulk] = useState({ marks: "1", negativeMarks: "0" });
  const [pickerOpen, setPickerOpen] = useState(false);
  const [free, setFree] = useState<{ isFree: boolean; source: "chosen" | "automatic" | "none" } | null>(null);

  const loadFree = useCallback(async () => {
    const res = await fetch(`/api/admin/tests/${id}/free`);
    if (res.ok) setFree(await res.json());
  }, [id]);

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/tests/${id}`);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setLoadError(json.error || "Could not load this test.");
      return;
    }
    const t: BuilderTest = json.test;
    setTest(t);
    setSettings({
      title: t.title,
      examId: t.examId,
      type: t.type,
      durationMinutes: t.durationMinutes,
      negativeMarking: t.negativeMarking,
      description: t.description ?? "",
      instructions: t.instructions ?? "",
    });
    setBulk((b) => ({ ...b, negativeMarks: String(t.negativeMarking) }));
    void loadFree();
  }, [id, loadFree]);

  useEffect(() => {
    load();
    fetch("/api/admin/exams")
      .then((r) => (r.ok ? r.json() : { exams: [] }))
      .then((d) => setExams(d.exams ?? []))
      .catch(() => {});
  }, [load]);

  const sections = useMemo(() => {
    const out: { name: string; count: number; marks: number }[] = [];
    for (const q of test?.questions ?? []) {
      const s = out.find((x) => x.name === q.subjectName);
      if (s) {
        s.count++;
        s.marks += q.marks;
      } else out.push({ name: q.subjectName, count: 1, marks: q.marks });
    }
    return out;
  }, [test]);

  const issues = (test?.questions ?? []).filter((q) => q.optionCount < 2 || !q.hasCorrect).length;

  const call = async (url: string, init: RequestInit, success?: string) => {
    setBusy(true);
    try {
      const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...init });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (Array.isArray(json.problems)) setProblems(json.problems);
        toast("error", json.error || "Something went wrong");
        return false;
      }
      if (success) toast("success", success);
      await load();
      return true;
    } finally {
      setBusy(false);
    }
  };

  const saveSettings = async () => {
    setSavingSettings(true);
    await call(
      `/api/admin/tests/${id}`,
      { method: "PATCH", body: JSON.stringify(settings) },
      "Test settings saved"
    );
    setSavingSettings(false);
  };

  const setStatus = async (status: BuilderTest["status"]) => {
    setProblems([]);
    const label = status === "PUBLISHED" ? "Test published — students can now see it" : status === "DRAFT" ? "Moved back to draft" : "Test archived";
    await call(`/api/admin/tests/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }, label);
  };

  const move = async (index: number, dir: -1 | 1) => {
    if (!test) return;
    const ids = test.questions.map((q) => q.questionId);
    const j = index + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[index], ids[j]] = [ids[j]!, ids[index]!];
    // Optimistic reorder for a snappy feel.
    setTest({ ...test, questions: ids.map((qid, i) => ({ ...test.questions.find((q) => q.questionId === qid)!, order: i + 1 })) });
    await call(`/api/admin/tests/${id}/questions`, { method: "PUT", body: JSON.stringify({ order: ids }) });
  };

  const updateMarks = async (q: BuilderQuestion, field: "marks" | "negativeMarks", value: string) => {
    const n = Number(value);
    if (!(n >= 0) || n === q[field]) return;
    await call(`/api/admin/tests/${id}/questions`, {
      method: "PUT",
      body: JSON.stringify({ updates: [{ questionId: q.questionId, [field]: n }] }),
    });
  };

  const applyToAll = async () => {
    await call(
      `/api/admin/tests/${id}/questions`,
      { method: "PUT", body: JSON.stringify({ applyToAll: { marks: Number(bulk.marks), negativeMarks: Number(bulk.negativeMarks) } }) },
      "Marks applied to all questions"
    );
  };

  const [pendingRemove, setPendingRemove] = useState<BuilderQuestion | null>(null);
  const [removing, setRemoving] = useState(false);
  const remove = (q: BuilderQuestion) => setPendingRemove(q);
  const confirmRemove = async () => {
    if (!pendingRemove) return;
    setRemoving(true);
    await call(`/api/admin/tests/${id}/questions?questionId=${pendingRemove.questionId}`, { method: "DELETE" }, "Question removed");
    setRemoving(false);
    setPendingRemove(null);
  };

  if (loadError) {
    return (
      <div className="space-y-5">
        <Breadcrumbs items={[{ label: "Admin", href: "/admin" }, { label: "Mock Tests", href: "/admin/tests" }, { label: "Not found" }]} />
        <div className="rounded-xl border border-border bg-white p-12 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-danger-500" />
          <p className="mt-3 font-semibold text-foreground">{loadError}</p>
          <Link href="/admin/tests" className="mt-4 inline-block text-sm font-medium text-brand-700 hover:underline">
            Back to Mock Tests
          </Link>
        </div>
      </div>
    );
  }

  if (!test) {
    return (
      <div className="flex items-center justify-center py-24 text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading test…
      </div>
    );
  }

  const existingIds = new Set(test.questions.map((q) => q.questionId));

  return (
    <div className="space-y-6 pb-16">
      <Breadcrumbs items={[{ label: "Admin", href: "/admin" }, { label: "Mock Tests", href: "/admin/tests" }, { label: test.title }]} />

      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-[1.75rem] font-semibold leading-tight text-brand-950">{test.title}</h1>
            <Badge variant={statusVariant[test.status]}>{test.status}</Badge>
            <Badge variant="outline">{test.type}</Badge>
            {free?.isFree && test.status === "PUBLISHED" && (
              <Badge variant="success">{free.source === "automatic" ? "Free for students (automatic)" : "Free for students"}</Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {test.examName} · {test.questions.length} questions · {fmt(test.totalMarks)} marks · {test.durationMinutes} min ·{" "}
            {test.attemptCount} attempt{test.attemptCount === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/test/${test.id}`} target="_blank">
            <Button variant="outline" size="md">
              <ExternalLink className="h-4 w-4" /> Preview as candidate
            </Button>
          </Link>
          {test.status !== "PUBLISHED" ? (
            <Button onClick={() => setStatus("PUBLISHED")} disabled={busy}>
              <Upload className="h-4 w-4" /> Publish
            </Button>
          ) : (
            <Button variant="outline" onClick={() => setStatus("DRAFT")} disabled={busy}>
              Unpublish
            </Button>
          )}
          {test.status === "PUBLISHED" && free && (
            <Button
              variant="outline"
              disabled={busy}
              title="One test can be taken free by any signed-in student, without a plan."
              onClick={async () => {
                const makeFree = !free.isFree;
                const ok = await call(
                  `/api/admin/tests/${id}/free`,
                  { method: "PUT", body: JSON.stringify({ free: makeFree }) },
                  makeFree ? "This is now the free test" : "Free access removed",
                );
                if (ok) void loadFree();
              }}
            >
              {free.isFree ? "Remove free access" : "Make this the free test"}
            </Button>
          )}
          {test.status !== "ARCHIVED" && (
            <Button variant="danger-outline" onClick={() => setStatus("ARCHIVED")} disabled={busy}>
              Archive
            </Button>
          )}
        </div>
      </div>

      {problems.length > 0 && (
        <div className="rounded-lg border border-danger-200 bg-danger-50 p-4 text-sm text-danger-800">
          <p className="font-semibold">Fix these before publishing:</p>
          <ul className="mt-1 list-disc pl-5">
            {problems.slice(0, 8).map((p) => (
              <li key={p}>{p}</li>
            ))}
            {problems.length > 8 && <li>…and {problems.length - 8} more</li>}
          </ul>
        </div>
      )}
      {test.attemptCount > 0 && (
        <div className="rounded-lg border border-warning-200 bg-warning-50 p-3 text-sm text-warning-800">
          Candidates have already attempted this test. Their results stay as they were — changes here apply to new attempts only.
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* Questions */}
        <section className="rounded-xl border border-border bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-foreground">Questions</h2>
              <p className="text-xs text-muted-foreground">
                Edits to a question apply to new attempts; past attempts keep what they were answered on. {issues > 0 && <span className="text-danger-600">{issues} need attention.</span>}
              </p>
            </div>
            <Button onClick={() => setPickerOpen(true)}>
              <Plus className="h-4 w-4" /> Add from Question Bank
            </Button>
          </div>

          {test.questions.length > 0 && (
            <div className="flex flex-wrap items-end gap-3 border-b border-border bg-muted/50 px-4 py-3 text-xs">
              <span className="pb-2 font-medium text-muted-foreground">Set for all questions:</span>
              <label className="flex flex-col gap-1">
                <span className="text-muted-foreground">Marks</span>
                <input type="number" min={0} step={0.25} value={bulk.marks} onChange={(e) => setBulk({ ...bulk, marks: e.target.value })} className="h-8 w-20 rounded border border-border bg-white px-2" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-muted-foreground">Negative</span>
                <input type="number" min={0} step={0.25} value={bulk.negativeMarks} onChange={(e) => setBulk({ ...bulk, negativeMarks: e.target.value })} className="h-8 w-20 rounded border border-border bg-white px-2" />
              </label>
              <Button size="sm" variant="outline" onClick={applyToAll} disabled={busy}>
                Apply to all
              </Button>
            </div>
          )}

          {test.questions.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <FileQuestion className="mx-auto h-10 w-10 text-brand-300" />
              <p className="mt-3 font-medium text-foreground">No questions yet</p>
              <p className="mt-1 text-sm text-muted-foreground">Pick questions from your question bank, or import a whole paper from a document.</p>
              <div className="mt-5 flex justify-center gap-2">
                <Button onClick={() => setPickerOpen(true)}>
                  <Plus className="h-4 w-4" /> Add questions
                </Button>
                <Link href="/admin/questions/new">
                  <Button variant="outline">Write a new question</Button>
                </Link>
              </div>
            </div>
          ) : (
            <ol className="divide-y divide-border">
              {test.questions.map((q, i) => {
                const broken = q.optionCount < 2 || !q.hasCorrect;
                return (
                  <li key={q.questionId} className={`flex gap-3 px-4 py-3 ${broken ? "bg-danger-50/40" : "hover:bg-muted/40"}`}>
                    <div className="flex w-8 shrink-0 flex-col items-center pt-0.5">
                      <span className="text-sm font-semibold text-foreground">{q.order}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link href={`/admin/questions/${q.questionId}`} className="line-clamp-2 text-sm text-foreground hover:text-brand-700">
                        {q.text || <em className="text-muted-foreground">Empty question</em>}
                      </Link>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                        <Badge variant="outline">{q.subjectName}</Badge>
                        <Badge variant="outline">{q.difficulty}</Badge>
                        <span className="text-muted-foreground">v{q.version}</span>
                        {q.latestVersion > q.version && (
                          <span className="text-warning-700">· newer v{q.latestVersion} in bank</span>
                        )}
                        {q.optionCount < 2 && <span className="font-medium text-danger-600">· needs at least 2 options</span>}
                        {q.optionCount >= 2 && !q.hasCorrect && <span className="font-medium text-danger-600">· no correct answer set</span>}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-start gap-2 text-xs">
                      <label className="flex flex-col items-center gap-0.5">
                        <span className="text-xs text-muted-foreground">+Marks</span>
                        <input
                          type="number"
                          min={0}
                          step={0.25}
                          defaultValue={q.marks}
                          key={`m${q.questionId}${q.marks}`}
                          onBlur={(e) => updateMarks(q, "marks", e.target.value)}
                          className="h-7 w-14 rounded border border-border px-1.5 text-center"
                        />
                      </label>
                      <label className="flex flex-col items-center gap-0.5">
                        <span className="text-xs text-muted-foreground">−Neg</span>
                        <input
                          type="number"
                          min={0}
                          step={0.25}
                          defaultValue={q.negativeMarks}
                          key={`n${q.questionId}${q.negativeMarks}`}
                          onBlur={(e) => updateMarks(q, "negativeMarks", e.target.value)}
                          className="h-7 w-14 rounded border border-border px-1.5 text-center"
                        />
                      </label>
                      <div className="flex items-center gap-0.5 pt-3.5">
                        <button title="Move up" disabled={busy || i === 0} onClick={() => move(i, -1)} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30">
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button title="Move down" disabled={busy || i === test.questions.length - 1} onClick={() => move(i, 1)} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30">
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button title="Remove from test" disabled={busy} onClick={() => remove(q)} className="rounded p-1 text-muted-foreground hover:bg-danger-50 hover:text-danger-600">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        {/* Right column */}
        <div className="space-y-6">
          <section className="rounded-xl border border-border bg-white p-4 shadow-sm">
            <h2 className="font-semibold text-foreground">Paper summary</h2>
            <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-muted p-2.5">
                <dt className="text-xs text-muted-foreground">Questions</dt>
                <dd className="text-lg font-bold text-foreground">{test.questions.length}</dd>
              </div>
              <div className="rounded-lg bg-muted p-2.5">
                <dt className="text-xs text-muted-foreground">Marks</dt>
                <dd className="text-lg font-bold text-foreground">{fmt(test.totalMarks)}</dd>
              </div>
              <div className="rounded-lg bg-muted p-2.5">
                <dt className="text-xs text-muted-foreground">Minutes</dt>
                <dd className="text-lg font-bold text-foreground">{test.durationMinutes}</dd>
              </div>
            </dl>
            {sections.length > 0 && (
              <table className="mt-4 w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted-foreground">
                    <th className="pb-1 font-medium">Section</th>
                    <th className="pb-1 text-right font-medium">Qs</th>
                    <th className="pb-1 text-right font-medium">Marks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sections.map((s) => (
                    <tr key={s.name}>
                      <td className="py-1.5 text-foreground">{s.name}</td>
                      <td className="py-1.5 text-right">{s.count}</td>
                      <td className="py-1.5 text-right">{fmt(s.marks)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {test.questions.length > 0 && issues === 0 && (
              <p className="mt-3 flex items-center gap-1.5 text-xs text-success-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> All questions are ready to publish
              </p>
            )}
          </section>

          <section className="space-y-3 rounded-xl border border-border bg-white p-4 shadow-sm">
            <h2 className="font-semibold text-foreground">Settings</h2>
            <Field label="Title">
              <input value={settings.title} onChange={(e) => setSettings({ ...settings, title: e.target.value })} className="input" />
            </Field>
            <Field label="Exam">
              <select value={settings.examId} onChange={(e) => setSettings({ ...settings, examId: e.target.value })} className="input">
                {exams.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
                {!exams.some((e) => e.id === settings.examId) && <option value={settings.examId}>{test.examName}</option>}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Type">
                <select value={settings.type} onChange={(e) => setSettings({ ...settings, type: e.target.value })} className="input">
                  <option value="MOCK">Full mock</option>
                  <option value="SECTIONAL">Sectional</option>
                  <option value="TOPIC">Topic drill</option>
                </select>
              </Field>
              <Field label="Duration (min)">
                <input type="number" min={1} max={600} value={settings.durationMinutes} onChange={(e) => setSettings({ ...settings, durationMinutes: Number(e.target.value) })} className="input" />
              </Field>
            </div>
            <Field label="Default negative marks" hint="Used for questions you add from now on.">
              <input type="number" min={0} step={0.25} value={settings.negativeMarking} onChange={(e) => setSettings({ ...settings, negativeMarking: Number(e.target.value) })} className="input" />
            </Field>
            <Field label="Short description">
              <input value={settings.description} onChange={(e) => setSettings({ ...settings, description: e.target.value })} className="input" placeholder="Shown on the test card" />
            </Field>
            <Field label="Paper instructions" hint="Shown to candidates on the instructions screen before they start.">
              <textarea rows={4} value={settings.instructions} onChange={(e) => setSettings({ ...settings, instructions: e.target.value })} className="input h-auto py-2" />
            </Field>
            <Button className="w-full" onClick={saveSettings} loading={savingSettings} disabled={savingSettings}>
              <Save className="h-4 w-4" /> Save settings
            </Button>
          </section>
        </div>
      </div>

      <QuestionPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        existingIds={existingIds}
        onAdd={async (ids) => {
          const ok = await call(
            `/api/admin/tests/${id}/questions`,
            { method: "POST", body: JSON.stringify({ questionIds: ids, marks: Number(bulk.marks) || 1, negativeMarks: settings.negativeMarking }) },
            `${ids.length} question${ids.length === 1 ? "" : "s"} added`
          );
          if (ok) setPickerOpen(false);
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingRemove)}
        onClose={() => setPendingRemove(null)}
        onConfirm={confirmRemove}
        loading={removing}
        title={pendingRemove ? `Remove Q${pendingRemove.order} from this test?` : "Remove question?"}
        description="It stays in the question bank and can be added back at any time."
        confirmLabel="Remove"
      />
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-foreground">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

function QuestionPicker({
  open,
  onClose,
  existingIds,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  existingIds: Set<string>;
  onAdd: (ids: string[]) => Promise<void>;
}) {
  const [search, setSearch] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [subjects, setSubjects] = useState<{ id: string; name: string; examName?: string }[]>([]);
  const [rows, setRows] = useState<BankQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSelected([]);
    fetch("/api/admin/subjects")
      .then((r) => (r.ok ? r.json() : { subjects: [] }))
      .then((d) => setSubjects(d.subjects ?? []))
      .catch(() => {});
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(async () => {
      setLoading(true);
      const qs = new URLSearchParams({ status: "active", limit: "100" });
      if (search.trim()) qs.set("search", search.trim());
      if (subjectId) qs.set("subjectId", subjectId);
      const res = await fetch(`/api/admin/questions?${qs}`);
      const d = await res.json().catch(() => ({ questions: [] }));
      setRows(d.questions ?? []);
      setLoading(false);
    }, 250);
    return () => clearTimeout(t);
  }, [open, search, subjectId]);

  const available = rows.filter((r) => !existingIds.has(r.id));
  const toggle = (qid: string) => setSelected((s) => (s.includes(qid) ? s.filter((x) => x !== qid) : [...s, qid]));
  const allSelected = available.length > 0 && available.every((r) => selected.includes(r.id));

  return (
    <Modal open={open} onClose={onClose} title="Add questions from the bank" description="Only active questions are listed. Questions already in this test are hidden." size="xl">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search question text…" className="input pl-8" />
        </div>
        <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="input sm:w-64">
          <option value="">All subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
              {s.examName ? ` — ${s.examName}` : ""}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={() => setSelected(allSelected ? [] : available.map((r) => r.id))}
            className="h-4 w-4 accent-brand-700"
          />
          Select all shown ({available.length})
        </label>
        <span>{selected.length} selected</span>
      </div>

      <div className="mt-2 max-h-[50vh] overflow-y-auto rounded-lg border border-border">
        {loading ? (
          <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Searching…
          </div>
        ) : available.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            No matching questions.{" "}
            <Link href="/admin/questions/new" className="font-medium text-brand-700 hover:underline">
              Write a new one
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {available.map((q) => (
              <li key={q.id}>
                <label className="flex cursor-pointer gap-3 px-3 py-2.5 hover:bg-muted/50">
                  <input type="checkbox" checked={selected.includes(q.id)} onChange={() => toggle(q.id)} className="mt-0.5 h-4 w-4 shrink-0 accent-brand-700" />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-sm text-foreground">{q.version?.questionText}</span>
                    <span className="mt-1 flex gap-1.5 text-[11px] text-muted-foreground">
                      <span>{q.subjectName}</span>·<span>{q.version?.difficulty}</span>·<span>{q.version?.options.length ?? 0} options</span>
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          disabled={selected.length === 0 || adding}
          loading={adding}
          onClick={async () => {
            setAdding(true);
            await onAdd(selected);
            setAdding(false);
          }}
        >
          Add {selected.length || ""} question{selected.length === 1 ? "" : "s"}
        </Button>
      </div>
    </Modal>
  );
}
