"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, FileUp, Info } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/components";
import { Button } from "@/components/ui/button";

interface ExamOption {
  id: string;
  name: string;
  isActive: boolean;
}

export default function NewTestPage() {
  const router = useRouter();
  const [exams, setExams] = useState<ExamOption[]>([]);
  const [form, setForm] = useState({
    title: "",
    examId: "",
    type: "MOCK",
    durationMinutes: 210,
    negativeMarking: 0,
    instructions: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/exams")
      .then((r) => (r.ok ? r.json() : { exams: [] }))
      .then((d) => {
        const list: ExamOption[] = (d.exams ?? []).filter((e: ExamOption) => e.isActive);
        setExams(list);
        // /admin/tests/new?examId=… preselects the exam (linked from the exam page)
        const wanted = new URLSearchParams(window.location.search).get("examId");
        const initial = list.find((e) => e.id === wanted) ?? list[0];
        if (initial) setForm((f) => ({ ...f, examId: f.examId || initial.id }));
      })
      .catch(() => {});
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError("Give the test a title.");
      return;
    }
    if (!form.examId) {
      setError("Create an exam first (Exams → Create Exam), then come back.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/tests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, totalMarks: 0, status: "DRAFT" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not create the test");
      if (form.instructions.trim()) {
        await fetch(`/api/admin/tests/${data.test.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ instructions: form.instructions }),
        });
      }
      router.push(`/admin/tests/${data.test.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the test");
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-16">
      <Breadcrumbs items={[{ label: "Admin", href: "/admin" }, { label: "Mock Tests", href: "/admin/tests" }, { label: "Create Test" }]} />

      <div className="flex items-start justify-between gap-4">
        <div>
          <Link href="/admin/tests" className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Mock Tests
          </Link>
          <h1 className="mt-1 text-[1.75rem] font-semibold leading-tight text-brand-950">Create a mock test</h1>
          <p className="text-sm text-muted-foreground">Set up the paper, then add questions in the next step.</p>
        </div>
        <Link href="/admin/tests/import">
          <Button variant="outline">
            <FileUp className="h-4 w-4" /> Import from document
          </Button>
        </Link>
      </div>

      <ol className="flex items-center gap-3 text-xs font-medium">
        <li className="flex items-center gap-2 text-brand-800">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-800 text-white">1</span> Paper details
        </li>
        <li className="h-px w-10 bg-border-strong" />
        <li className="flex items-center gap-2 text-muted-foreground">
          <span className="flex h-6 w-6 items-center justify-center rounded-full border border-border-strong">2</span> Add questions
        </li>
        <li className="h-px w-10 bg-border-strong" />
        <li className="flex items-center gap-2 text-muted-foreground">
          <span className="flex h-6 w-6 items-center justify-center rounded-full border border-border-strong">3</span> Publish
        </li>
      </ol>

      <form onSubmit={submit} className="space-y-5 rounded-xl border border-border bg-white p-6 shadow-sm">
        {error && <div className="rounded-lg border border-danger-200 bg-danger-50 p-3 text-sm text-danger-700">{error}</div>}

        <label className="block">
          <span className="mb-1 block text-sm font-medium text-foreground">
            Test title <span className="text-danger-500">*</span>
          </span>
          <input autoFocus className="input" placeholder="e.g. AIBE XXI Full Mock Test 1" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </label>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-foreground">Exam</span>
            <select className="input" value={form.examId} onChange={(e) => setForm({ ...form, examId: e.target.value })}>
              {exams.length === 0 && <option value="">No active exams — create one first</option>}
              {exams.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-foreground">Test type</span>
            <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="MOCK">Full-length mock</option>
              <option value="SECTIONAL">Sectional test</option>
              <option value="TOPIC">Topic drill</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-foreground">Duration (minutes)</span>
            <input type="number" min={1} max={600} className="input" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-foreground">Negative marks per wrong answer</span>
            <input type="number" min={0} step={0.25} className="input" value={form.negativeMarking} onChange={(e) => setForm({ ...form, negativeMarking: Number(e.target.value) })} />
            <span className="mt-1 block text-xs text-muted-foreground">AIBE has no negative marking (0). CLAT uses 0.25.</span>
          </label>
        </div>

        <label className="block">
          <span className="mb-1 block text-sm font-medium text-foreground">Paper instructions (optional)</span>
          <textarea rows={4} className="input h-auto py-2" placeholder="Shown to candidates on the instructions screen, e.g. 'Bare Acts without notes are permitted.'" value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} />
        </label>

        <div className="flex items-start gap-2 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          The test is saved as a draft. Students only see it after you add questions and publish it. Access is included in the student plan — there is no per-test price.
        </div>

        <div className="flex justify-end gap-2 border-t border-border pt-5">
          <Button type="button" variant="outline" onClick={() => router.push("/admin/tests")} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving} disabled={saving}>
            Continue to questions <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}
