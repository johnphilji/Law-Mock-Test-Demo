"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  Upload, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Trash2, 
  Edit3, 
  Save, 
  ArrowRight, 
  ArrowLeft,
  Check, 
  AlertTriangle,
  PlayCircle,
  HelpCircle,
  Clock,
  Award,
  Plus
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface ExtractedOption {
  key: string;
  text: string;
  isCorrect?: boolean;
}

interface ExtractedQuestion {
  sourceQuestionNumber: number;
  questionText: string;
  options: ExtractedOption[];
  correctOptionKey: string | null;
  explanation: string;
  subject: string;
  confidence: number;
  reviewRequired: boolean;
  warnings: string[];
}

interface ExamMetadata {
  title: string;
  examType: string;
  durationMinutes: number;
  totalQuestions: number;
  totalMarks: number;
  positiveMarks: number;
  negativeMarks: number;
  instructions: string[];
}

const OPTION_KEYS: readonly string[] = ["A", "B", "C", "D", "E", "F"];

/** Recomputes a question's problems from what is currently on screen. */
function validateQuestion(q: ExtractedQuestion): ExtractedQuestion {
  const warnings: string[] = [];
  const filled = q.options.filter((o) => o.text.trim().length > 0);
  if (q.questionText.trim().length < 5) warnings.push("Question text is missing or too short");
  if (filled.length < 2) warnings.push("Needs at least 2 options");
  const empty = q.options.filter((o) => o.text.trim().length === 0).map((o) => o.key);
  if (empty.length > 0) warnings.push(`Option ${empty.join(", ")} is empty`);
  if (!q.correctOptionKey || !q.options.some((o) => o.key === q.correctOptionKey)) warnings.push("Choose the correct answer");
  return { ...q, warnings, reviewRequired: warnings.length > 0 };
}

export default function ImportMockTestPage() {
  const router = useRouter();

  // Stage: "upload" -> "review" -> "completed"
  const [stage, setStage] = useState<"upload" | "review" | "completed">("upload");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form Metadata
  const [metadata, setMetadata] = useState<ExamMetadata>({
    title: "",
    examType: "AIBE",
    durationMinutes: 210,
    totalQuestions: 100,
    totalMarks: 100,
    positiveMarks: 1,
    negativeMarks: 0,
    instructions: ["Standard computer-based examination rules apply."],
  });

  // Extracted questions & filter
  const [questions, setQuestions] = useState<ExtractedQuestion[]>([]);
  const [filter, setFilter] = useState<"all" | "review">("all");
  const [reviewSnapshot, setReviewSnapshot] = useState<Set<number> | null>(null);
  const [createdTest, setCreatedTest] = useState<{ id: string; slug: string; title: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setError(null);
      // Auto-set title if empty
      if (!metadata.title) {
        const cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ");
        setMetadata((prev) => ({ ...prev, title: cleanName }));
      }
    }
  };

  const handleParse = async () => {
    if (!selectedFile) {
      setError("Please select a .docx or .pdf document first.");
      return;
    }

    setIsParsing(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      if (metadata.title) formData.append("title", metadata.title);

      const res = await fetch("/api/admin/tests/import/parse", {
        method: "POST",
        body: formData,
      });

      const raw = await res.text().catch(() => "");
      let json: any = {};
      try {
        json = JSON.parse(raw);
      } catch {
        throw new Error(
          res.status === 413
            ? "This file is too large to upload. Please keep documents under 4 MB."
            : res.status === 504
              ? "Reading the document took too long. Please try again."
              : `Server error (${res.status}): could not read the document. Please try again.`,
        );
      }
      if (!res.ok) {
        throw new Error(json.error || "Failed to extract test from document");
      }

      const { data } = json;
      setMetadata((prev) => ({
        ...prev,
        ...data.metadata,
        title: prev.title || data.metadata.title,
      }));
      setQuestions((data.questions as ExtractedQuestion[]).map(validateQuestion));
      setFilter("all");
      setReviewSnapshot(null);
      setStage("review");
    } catch (err: any) {
      setError(err.message || "Failed to parse document");
    } finally {
      setIsParsing(false);
    }
  };

  // Editing helpers. Every edit re-validates the question so the review flag,
  // the counts and the Publish button always reflect what is on screen.
  const updateQuestion = (qIdx: number, change: (q: ExtractedQuestion) => ExtractedQuestion) => {
    setQuestions((prev) => prev.map((q, idx) => (idx === qIdx ? validateQuestion(change(q)) : q)));
  };

  const handleUpdateQuestionText = (qIdx: number, questionText: string) => {
    updateQuestion(qIdx, (q) => ({ ...q, questionText }));
  };

  const handleSetCorrectOption = (qIdx: number, optKey: string) => {
    updateQuestion(qIdx, (q) => ({
      ...q,
      correctOptionKey: optKey,
      options: q.options.map((opt) => ({ ...opt, isCorrect: opt.key === optKey })),
    }));
  };

  const handleUpdateOptionText = (qIdx: number, optIdx: number, text: string) => {
    updateQuestion(qIdx, (q) => ({
      ...q,
      options: q.options.map((opt, oIdx) => (oIdx === optIdx ? { ...opt, text } : opt)),
    }));
  };

  const handleAddOption = (qIdx: number) => {
    updateQuestion(qIdx, (q) => {
      if (q.options.length >= OPTION_KEYS.length) return q;
      return { ...q, options: [...q.options, { key: OPTION_KEYS[q.options.length] ?? "F", text: "" }] };
    });
  };

  const handleRemoveOption = (qIdx: number, optIdx: number) => {
    updateQuestion(qIdx, (q) => {
      const removedKey = q.options[optIdx]?.key;
      // Re-letter the remaining options A, B, C… and keep the correct answer pointing at the same option.
      const kept = q.options.filter((_, i) => i !== optIdx);
      let correctOptionKey: string | null = null;
      const options = kept.map((opt, i) => {
        const key = OPTION_KEYS[i] ?? String.fromCharCode(65 + i);
        if (opt.key === q.correctOptionKey && removedKey !== q.correctOptionKey) correctOptionKey = key;
        return { ...opt, key, isCorrect: opt.key === q.correctOptionKey && removedKey !== q.correctOptionKey };
      });
      return { ...q, options, correctOptionKey };
    });
  };

  const handleUpdateExplanation = (qIdx: number, explanation: string) => {
    updateQuestion(qIdx, (q) => ({ ...q, explanation }));
  };

  const handleUpdateSubject = (qIdx: number, subject: string) => {
    updateQuestion(qIdx, (q) => ({ ...q, subject: subject || "General" }));
  };

  const handleDeleteQuestion = (qIdx: number) => {
    const q = questions[qIdx];
    if (!q) return;
    if (!window.confirm(`Remove question ${q.sourceQuestionNumber} from this test? This can't be undone without re-uploading.`)) return;
    setQuestions((prev) => prev.filter((_, idx) => idx !== qIdx));
  };

  const showFilter = (next: "all" | "review") => {
    // Freeze the review list when it is opened, so a question doesn't vanish
    // from view the moment its last problem is fixed.
    setReviewSnapshot(next === "review" ? new Set(questions.filter((q) => q.reviewRequired).map((q) => q.sourceQuestionNumber)) : null);
    setFilter(next);
  };

  const handleSaveToDatabase = async (publishNow: boolean) => {
    setIsSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/tests/import/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          metadata: {
            ...metadata,
            totalQuestions: questions.length,
            totalMarks: questions.length * (metadata.positiveMarks || 1),
          },
          questions,
          status: publishNow ? "PUBLISHED" : "DRAFT",
        }),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok || !json) {
        throw new Error(
          json?.error ||
            (res.status === 504
              ? "Saving took too long and was stopped by the server. Please try again."
              : "The server could not save this test. Please try again."),
        );
      }

      setCreatedTest({
        id: json.testId,
        slug: json.slug,
        title: json.title,
      });
      setStage("completed");
    } catch (err: any) {
      setError(err.message || "Save failed");
    } finally {
      setIsSaving(false);
    }
  };

  const reviewCount = questions.filter((q) => q.reviewRequired).length;
  const answeredCount = questions.filter((q) => q.correctOptionKey && q.options.some((o) => o.key === q.correctOptionKey)).length;
  const filteredQuestions = filter === "review"
    ? questions.filter((q) => (reviewSnapshot ? reviewSnapshot.has(q.sourceQuestionNumber) : q.reviewRequired))
    : questions;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/admin/tests" className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Tests
            </Link>
          </div>
          <h1 className="mt-1 text-[1.75rem] font-semibold leading-tight text-brand-950">Import Mock Test from Document</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Upload a .docx or .pdf mock test to automatically extract questions, options, answer keys, and explanations.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-danger-200 bg-danger-50 p-4 text-sm text-danger-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger-600" />
          <div>
            <p className="font-semibold">Something went wrong</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* STAGE 1: UPLOAD */}
      {stage === "upload" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Left 2 Cols: Drag & Drop */}
            <div className="md:col-span-2 space-y-4">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[260px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border-strong bg-white p-10 text-center transition hover:border-accent-500 hover:bg-accent-50/40"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".docx,.pdf"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <div className="w-16 h-16 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center mb-4">
                  <Upload className="w-8 h-8" />
                </div>
                <h3 className="text-base font-semibold text-foreground">
                  {selectedFile ? selectedFile.name : "Choose a document or drag it here"}
                </h3>
                <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                  Supports .docx (Word) and .pdf. Automatically extracts full questions, answer options, and matches final answer keys.
                </p>
                {selectedFile && (
                  <span className="mt-3 flex items-center gap-1 rounded-full bg-success-50 px-3 py-1 text-xs font-semibold text-success-700 ring-1 ring-inset ring-success-200">
                    <Check className="w-3.5 h-3.5" /> {(selectedFile.size / 1024).toFixed(1)} KB Ready to Process
                  </span>
                )}
              </div>
            </div>

            {/* Right 1 Col: Test Metadata Configuration */}
            <div className="space-y-4 rounded-xl border border-border bg-white p-6 shadow-card">
              <h3 className="text-sm font-bold text-foreground">Exam Metadata</h3>

              <div>
                <label className="text-xs font-semibold text-brand-950">Test Title</label>
                <input
                  type="text"
                  value={metadata.title}
                  onChange={(e) => setMetadata({ ...metadata, title: e.target.value })}
                  placeholder="e.g. AIBE Mock Test 1"
                  className="w-full mt-1 px-3 py-2 border border-stone-300 rounded-md text-sm focus:outline-none focus:border-brand-950 focus:shadow-[0_0_0_1px_var(--color-brand-950)] hover:border-stone-400"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-brand-950">Exam Category</label>
                <select
                  value={metadata.examType}
                  onChange={(e) => setMetadata({ ...metadata, examType: e.target.value })}
                  className="w-full mt-1 px-3 py-2 border border-border rounded-lg text-sm bg-white"
                >
                  <option value="AIBE">AIBE (All India Bar Examination)</option>
                  <option value="CLAT">CLAT (Common Law Admission Test)</option>
                  <option value="AILET">AILET (All India Law Entrance)</option>
                  <option value="JUDICIARY">Judiciary Services Examination</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-brand-950">Duration (Min)</label>
                  <input
                    type="number"
                    value={metadata.durationMinutes}
                    onChange={(e) => setMetadata({ ...metadata, durationMinutes: Number(e.target.value) })}
                    className="w-full mt-1 px-3 py-2 border border-border rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-brand-950">Negative Marks</label>
                  <input
                    type="number"
                    step="0.25"
                    value={metadata.negativeMarks}
                    onChange={(e) => setMetadata({ ...metadata, negativeMarks: Number(e.target.value) })}
                    className="w-full mt-1 px-3 py-2 border border-border rounded-lg text-sm"
                  />
                </div>
              </div>

              <Button
                onClick={handleParse}
                disabled={!selectedFile || isParsing}
                className="w-full mt-4"
                size="lg"
              >
                {isParsing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" /> Extracting Questions...
                  </>
                ) : (
                  <>
                    Parse Document & Review <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 2: REVIEW & VALIDATION */}
      {stage === "review" && (
        <div className="space-y-6">
          {/* Summary */}
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-4">
            <div className="bg-white px-5 py-5">
              <span className="block text-[13px] text-muted-foreground">Total questions</span>
              <p className="mt-2 font-display text-[1.9rem] font-semibold leading-none text-brand-950 tabular-nums">{questions.length}</p>
            </div>
            <div className="bg-white px-5 py-5">
              <span className="block text-[13px] text-muted-foreground">Answer key matched</span>
              <p className="mt-2 font-display text-[1.9rem] font-semibold leading-none text-brand-950 tabular-nums">{answeredCount}</p>
            </div>
            <div className="bg-white px-5 py-5">
              <span className="block text-[13px] text-muted-foreground">Explanations found</span>
              <p className="mt-2 font-display text-[1.9rem] font-semibold leading-none text-brand-950 tabular-nums">
                {questions.filter((q) => q.explanation.trim().length > 0).length}
              </p>
            </div>
            <div className="bg-white px-5 py-5">
              <span className="block text-[13px] text-muted-foreground">Needs review</span>
              <p className={`mt-2 font-display text-[1.9rem] font-semibold leading-none tabular-nums ${reviewCount > 0 ? "text-warning-700" : "text-success-700"}`}>
                {reviewCount}
              </p>
            </div>
          </div>

          {/* Toolbar */}
          <div className="sticky top-14 z-20 flex flex-col gap-3 rounded-xl border border-border bg-white p-3 shadow-card sm:flex-row sm:items-center sm:justify-between lg:top-0">
            <div className="flex items-center gap-1 rounded-lg bg-muted p-1">
              {([
                ["all", `All questions (${questions.length})`],
                ["review", `Needs review (${reviewCount})`],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => showFilter(key)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    filter === key ? "bg-white text-brand-950 shadow-card" : "text-muted-foreground hover:text-brand-950"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setStage("upload")}>
                Re-upload document
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleSaveToDatabase(false)} disabled={isSaving || questions.length === 0}>
                Save as draft
              </Button>
              <Button
                size="sm"
                onClick={() => handleSaveToDatabase(true)}
                disabled={isSaving || reviewCount > 0 || questions.length === 0}
                title={reviewCount > 0 ? "Fix the questions marked for review first" : undefined}
              >
                {isSaving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Check className="mr-1 h-4 w-4" />}
                Validate & publish test
              </Button>
            </div>
          </div>

          {reviewCount > 0 && (
            <div className="flex flex-col gap-2 rounded-xl border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-800 sm:flex-row sm:items-center sm:justify-between">
              <span className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning-600" />
                {reviewCount === 1 ? "1 question needs" : `${reviewCount} questions need`} fixing before this test can be published. Edit the
                question below, or save it as a draft and finish later.
              </span>
              {filter === "all" && (
                <button onClick={() => showFilter("review")} className="shrink-0 text-xs font-semibold underline underline-offset-2">
                  Show only these
                </button>
              )}
            </div>
          )}

          {/* Question list */}
          <div className="space-y-4">
            {filteredQuestions.length === 0 && (
              <div className="rounded-xl border border-border bg-white px-6 py-12 text-center text-sm text-muted-foreground">
                {filter === "review" ? "Nothing left to review. Every question is ready." : "No questions."}
              </div>
            )}
            {filteredQuestions.map((q) => {
              const originalIndex = questions.findIndex((orig) => orig.sourceQuestionNumber === q.sourceQuestionNumber);
              const fixed = filter === "review" && !q.reviewRequired;

              return (
                <div
                  key={q.sourceQuestionNumber}
                  className={`space-y-4 rounded-xl border bg-white p-5 transition sm:p-6 ${
                    q.reviewRequired ? "border-warning-300 ring-1 ring-warning-200" : "border-border"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-muted px-2.5 py-1 text-sm font-semibold text-brand-950">
                        Q{originalIndex + 1}
                      </span>
                      <input
                        value={q.subject === "General" ? "" : q.subject}
                        onChange={(e) => handleUpdateSubject(originalIndex, e.target.value)}
                        placeholder="Subject"
                        aria-label={`Subject for question ${originalIndex + 1}`}
                        className="h-7 w-44 rounded-md border border-stone-300 bg-white px-2 text-xs text-brand-950 focus:outline-none focus:border-brand-950 focus:shadow-[0_0_0_1px_var(--color-brand-950)] hover:border-stone-400"
                      />
                      {q.warnings.map((w) => (
                        <span key={w} className="inline-flex items-center gap-1 rounded-full bg-warning-100 px-2.5 py-0.5 text-[11px] font-semibold text-warning-800">
                          <AlertTriangle className="h-3 w-3" /> {w}
                        </span>
                      ))}
                      {fixed && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-success-100 px-2.5 py-0.5 text-[11px] font-semibold text-success-700">
                          <Check className="h-3 w-3" /> Ready
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(originalIndex)}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition hover:bg-danger-50 hover:text-danger-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove question
                    </button>
                  </div>

                  {/* Question text */}
                  <div>
                    <label htmlFor={`q-${q.sourceQuestionNumber}`} className="text-xs font-semibold text-brand-950">Question</label>
                    <textarea
                      id={`q-${q.sourceQuestionNumber}`}
                      value={q.questionText}
                      onChange={(e) => handleUpdateQuestionText(originalIndex, e.target.value)}
                      rows={Math.min(8, Math.max(2, Math.ceil(q.questionText.length / 110)))}
                      className="mt-1.5 w-full resize-y rounded-md border border-stone-300 px-3 py-2.5 text-sm text-brand-950 focus:outline-none focus:border-brand-950 focus:shadow-[0_0_0_1px_var(--color-brand-950)] hover:border-stone-400"
                    />
                  </div>

                  {/* Options */}
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-brand-950">Options</span>
                      <span className="text-xs text-muted-foreground">Click a letter to mark the correct answer</span>
                    </div>
                    <div className="mt-1.5 space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const correct = q.correctOptionKey === opt.key;
                        return (
                          <div
                            key={optIdx}
                            className={`flex items-start gap-2.5 rounded-lg border p-2 transition ${
                              correct ? "border-success-300 bg-success-50/60" : "border-border bg-white"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => handleSetCorrectOption(originalIndex, opt.key)}
                              aria-label={`Mark option ${opt.key} as the correct answer`}
                              aria-pressed={correct}
                              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                                correct
                                  ? "bg-success-600 text-white"
                                  : "border border-border-strong bg-white text-muted-foreground hover:border-success-500 hover:text-success-700"
                              }`}
                            >
                              {correct ? <Check className="h-3.5 w-3.5" /> : opt.key}
                            </button>
                            <textarea
                              value={opt.text}
                              onChange={(e) => handleUpdateOptionText(originalIndex, optIdx, e.target.value)}
                              rows={Math.min(5, Math.max(1, Math.ceil(opt.text.length / 90)))}
                              placeholder={`Option ${opt.key}`}
                              aria-label={`Option ${opt.key}`}
                              className="min-h-8 flex-1 resize-y rounded-md border border-transparent bg-transparent px-2 py-1 text-sm text-brand-950 hover:border-stone-300 focus:bg-white focus:outline-none focus:border-brand-950 focus:shadow-[0_0_0_1px_var(--color-brand-950)]"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveOption(originalIndex, optIdx)}
                              aria-label={`Remove option ${opt.key}`}
                              title="Remove option"
                              className="mt-0.5 rounded-md p-1.5 text-muted-foreground transition hover:bg-danger-50 hover:text-danger-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    {q.options.length < OPTION_KEYS.length && (
                      <button
                        type="button"
                        onClick={() => handleAddOption(originalIndex)}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold text-brand-800 transition hover:bg-muted"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add option {OPTION_KEYS[q.options.length]}
                      </button>
                    )}
                  </div>

                  {/* Explanation */}
                  <div>
                    <label htmlFor={`e-${q.sourceQuestionNumber}`} className="text-xs font-semibold text-brand-950">
                      Explanation <span className="font-normal text-muted-foreground">(shown after the test)</span>
                    </label>
                    <textarea
                      id={`e-${q.sourceQuestionNumber}`}
                      value={q.explanation}
                      onChange={(e) => handleUpdateExplanation(originalIndex, e.target.value)}
                      rows={Math.min(6, Math.max(2, Math.ceil(q.explanation.length / 110)))}
                      placeholder="Explain why the correct answer is right"
                      className="mt-1.5 w-full resize-y rounded-md border border-stone-300 bg-white px-3 py-2.5 text-sm text-brand-950 focus:outline-none focus:border-brand-950 focus:shadow-[0_0_0_1px_var(--color-brand-950)] hover:border-stone-400"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* STAGE 3: COMPLETED */}
      {stage === "completed" && createdTest && (
        <div className="mx-auto max-w-lg space-y-4 rounded-xl border border-border bg-white p-10 text-center shadow-card">
          <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-success-50 text-success-600">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-semibold text-brand-950">Mock Test Successfully Imported!</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            The mock test <strong>{createdTest.title}</strong> has been saved with all {questions.length} questions, answer keys, and scoring rules into PostgreSQL.
          </p>

          <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href={`/test/${createdTest.id}`}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent-400 px-5 py-2.5 text-sm font-semibold text-brand-950 transition hover:bg-accent-300"
            >
              <PlayCircle className="w-4 h-4" /> Launch CBT Test Engine
            </Link>
            <Link
              href="/admin/tests"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-white px-5 py-2.5 text-sm font-semibold text-brand-950 transition hover:bg-muted"
            >
              Manage in Admin Portal
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
