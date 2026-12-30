"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge, Breadcrumbs, Card, EmptyState, Skeleton, useToast } from "@/components/ui/components";
import { formatDate } from "@/utils/formatters";
import { AlertCircle, BookOpen, FileText, Layers, Plus, Save } from "lucide-react";

interface ExamDetail {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  subjects: { id: string; name: string; isActive: boolean; questionCount: number; topicCount: number }[];
  tests: {
    id: string;
    title: string;
    type: string;
    status: string;
    durationMinutes: number;
    totalMarks: number;
    questionCount: number;
    attemptCount: number;
    createdAt: string;
  }[];
}

const typeLabel: Record<string, string> = { MOCK: "Full mock", SECTIONAL: "Sectional", TOPIC: "Topic drill" };

export default function ExamDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const [exam, setExam] = useState<ExamDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", description: "" });
  const [saving, setSaving] = useState(false);
  const [subjectName, setSubjectName] = useState("");
  const [addingSubject, setAddingSubject] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/exams/${id}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not load exam");
      setExam(json.exam);
      setForm({ name: json.exam.name, description: json.exam.description ?? "" });
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load exam");
    }
  }, [id]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function update(body: Record<string, unknown>, success: string) {
    const res = await fetch("/api/admin/exams", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...body }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || "Update failed");
    toast("success", success);
    await load();
  }

  async function saveDetails(e: FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      toast("error", "Exam name is required");
      return;
    }
    setSaving(true);
    try {
      await update({ name: form.name, description: form.description }, "Exam details saved");
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Update failed");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive() {
    if (!exam) return;
    setSaving(true);
    try {
      await update({ isActive: !exam.isActive }, exam.isActive ? "Exam archived" : "Exam activated");
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Update failed");
    } finally {
      setSaving(false);
    }
  }

  async function addSubject(e: FormEvent) {
    e.preventDefault();
    const name = subjectName.trim();
    if (!name) return;
    setAddingSubject(true);
    try {
      const res = await fetch("/api/admin/subjects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, slug: name.toLowerCase(), examId: id, displayOrder: exam?.subjects.length ?? 0 }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not add subject — it may already exist");
      setSubjectName("");
      toast("success", `Added ${name}`);
      await load();
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Could not add subject");
    } finally {
      setAddingSubject(false);
    }
  }

  const crumbs = [
    { label: "Admin", href: "/admin" },
    { label: "Exams", href: "/admin/exams" },
    { label: exam?.name ?? "Exam" },
  ];

  if (error) {
    return (
      <div className="space-y-5">
        <Breadcrumbs items={crumbs} />
        <Card>
          <EmptyState title="Exam not available" description={error} icon={<AlertCircle className="h-8 w-8" />} />
        </Card>
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="space-y-5">
        <Breadcrumbs items={crumbs} />
        <Skeleton className="h-20 w-full" />
        <div className="grid gap-5 lg:grid-cols-3">
          <Skeleton className="h-80 lg:col-span-2" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  const totalQuestions = exam.subjects.reduce((s, x) => s + x.questionCount, 0);
  const published = exam.tests.filter((t) => t.status === "PUBLISHED").length;

  return (
    <div className="mx-auto max-w-7xl space-y-5 pb-12">
      <Breadcrumbs items={crumbs} />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[1.75rem] font-semibold leading-tight text-brand-950">{exam.name}</h1>
            <Badge variant={exam.isActive ? "active" : "archived"}>{exam.isActive ? "Active" : "Archived"}</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            <span className="font-mono">/{exam.slug}</span> · {exam.subjects.length} subject{exam.subjects.length === 1 ? "" : "s"} · {totalQuestions} questions ·{" "}
            {exam.tests.length} test{exam.tests.length === 1 ? "" : "s"} ({published} published) · created {formatDate(exam.createdAt)}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Link
            href={`/admin/tests/new?examId=${exam.id}`}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-brand-800 px-4 text-sm font-medium text-white hover:bg-brand-900"
          >
            <Plus className="h-4 w-4" /> New test
          </Link>
          <Button variant={exam.isActive ? "danger-outline" : "outline"} onClick={toggleActive} disabled={saving}>
            {exam.isActive ? "Archive exam" : "Activate exam"}
          </Button>
        </div>
      </div>

      {!exam.isActive && (
        <div className="flex items-start gap-2 rounded-lg border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          This exam is archived. It can&apos;t be picked for new tests, and its tests are hidden from the student catalogue filters.
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Tests */}
        <Card padding="none" className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h2 className="font-semibold text-foreground">Mock tests</h2>
              <p className="text-xs text-muted-foreground">Every test built for this exam.</p>
            </div>
          </div>
          {exam.tests.length === 0 ? (
            <EmptyState
              title="No tests yet"
              description="Create the first mock test for this exam."
              icon={<FileText className="h-8 w-8" />}
              action={
                <Link href={`/admin/tests/new?examId=${exam.id}`} className="text-sm font-medium text-brand-700 hover:underline">
                  Create a test
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Test</th>
                    <th className="px-3 py-2.5 font-medium">Status</th>
                    <th className="px-3 py-2.5 text-right font-medium">Qs</th>
                    <th className="px-3 py-2.5 text-right font-medium">Marks</th>
                    <th className="px-3 py-2.5 text-right font-medium">Min</th>
                    <th className="px-5 py-2.5 text-right font-medium">Attempts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {exam.tests.map((t) => (
                    <tr key={t.id} className="hover:bg-muted/30">
                      <td className="px-5 py-3">
                        <Link href={`/admin/tests/${t.id}`} className="font-medium text-foreground hover:text-brand-700 hover:underline">
                          {t.title}
                        </Link>
                        <p className="text-xs text-muted-foreground">{typeLabel[t.type] ?? t.type}</p>
                      </td>
                      <td className="px-3 py-3">
                        <Badge variant={t.status.toLowerCase()}>{t.status.toLowerCase()}</Badge>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">{t.questionCount}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{t.totalMarks}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{t.durationMinutes}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{t.attemptCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-5">
          {/* Details */}
          <Card>
            <h2 className="font-semibold text-foreground">Exam details</h2>
            <form onSubmit={saveDetails} className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-foreground">Name</span>
                <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-foreground">Description</span>
                <textarea
                  rows={3}
                  className="input h-auto py-2"
                  placeholder="e.g. All India Bar Examination conducted by the Bar Council of India"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </label>
              <Button type="submit" className="w-full" loading={saving} disabled={saving}>
                <Save className="h-4 w-4" /> Save details
              </Button>
            </form>
          </Card>

          {/* Subjects */}
          <Card padding="none">
            <div className="border-b border-border px-5 py-4">
              <h2 className="font-semibold text-foreground">Subjects</h2>
              <p className="text-xs text-muted-foreground">Sections of the paper. Questions are filed under these.</p>
            </div>
            {exam.subjects.length === 0 ? (
              <p className="px-5 py-6 text-center text-sm text-muted-foreground">No subjects yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {exam.subjects.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <BookOpen className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="truncate font-medium text-foreground">{s.name}</span>
                      {!s.isActive && <Badge variant="inactive">inactive</Badge>}
                    </span>
                    <Link
                      href={`/admin/questions?subjectId=${s.id}`}
                      className="shrink-0 text-xs tabular-nums text-muted-foreground hover:text-brand-700 hover:underline"
                    >
                      {s.questionCount} questions
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <form onSubmit={addSubject} className="flex gap-2 border-t border-border p-4">
              <input
                className="input"
                placeholder="Add a subject, e.g. Law of Torts"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
              />
              <Button type="submit" variant="outline" disabled={!subjectName.trim() || addingSubject} loading={addingSubject}>
                <Layers className="h-4 w-4" /> Add
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
