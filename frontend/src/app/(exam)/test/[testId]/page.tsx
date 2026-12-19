"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ExamEngine from "@/components/exam/ExamEngine";
import ExamInstructions, { type ExamInstructionsTest } from "@/components/exam/ExamInstructions";
import { ShieldCheck, AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import type { CbtQuestion } from "@/types";

interface AttemptInitData {
  attemptId: string;
  testTitle: string;
  examName: string;
  durationMinutes: number;
  remainingSeconds: number;
  questions: CbtQuestion[];
  savedAnswers: Record<string, string>;
  savedMarked?: string[];
  visited?: string[];
  candidateName?: string;
}

interface TestDetails {
  test: ExamInstructionsTest & { id: string };
  candidateName: string | null;
  inProgress: { expiresAt: string } | null;
}

type Blocker = { message: string; enrollHref?: string };

/**
 * Flow: load test details → candidate instructions + declaration → start/resume
 * the attempt (the server starts the clock only at this point) → exam.
 */
export default function TestPage({ params }: { params: Promise<{ testId: string }> }) {
  const { testId } = use(params);
  const router = useRouter();

  const [details, setDetails] = useState<TestDetails | null>(null);
  const [attempt, setAttempt] = useState<AttemptInitData | null>(null);
  const [blocker, setBlocker] = useState<Blocker | null>(null);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/tests/${testId}`);
        const json = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok) {
          setBlocker({ message: json.error || "This mock test could not be found." });
          return;
        }
        setDetails(json);
      } catch {
        if (!cancelled) setBlocker({ message: "Unable to reach the server. Check your connection and try again." });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [testId]);

  const startAttempt = async () => {
    setStarting(true);
    setStartError(null);
    try {
      const res = await fetch(`/api/tests/${testId}/attempt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (res.status === 401) {
        router.push(`/login?callbackUrl=/test/${testId}`);
        return;
      }
      const json = await res.json().catch(() => ({}));
      if (res.status === 403) {
        setBlocker({
          message: json.error || "You need an active plan to take this mock test.",
          enrollHref: `/checkout?testId=${testId}`,
        });
        return;
      }
      if (!res.ok) {
        setStartError(json.error || "Failed to start the mock test. Please try again.");
        return;
      }
      setAttempt(json);
    } catch {
      setStartError("Unable to reach the server. Check your connection and try again.");
    } finally {
      setStarting(false);
    }
  };

  if (blocker) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 text-white p-6">
        <div className="w-16 h-16 rounded-2xl bg-red-500/20 border border-red-500/30 flex items-center justify-center mb-6">
          <AlertCircle className="w-8 h-8 text-red-400" />
        </div>
        <h2 className="text-xl font-bold tracking-tight">Unable to start this mock test</h2>
        <p className="text-slate-400 text-sm mt-2 max-w-md text-center">{blocker.message}</p>
        <div className="mt-6 flex gap-3">
          <Link
            href="/tests"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-xs transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Mock Test Series
          </Link>
          {blocker.enrollHref && (
            <Link
              href={blocker.enrollHref}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition"
            >
              Get access
            </Link>
          )}
        </div>
      </div>
    );
  }

  if (attempt) {
    return (
      <ExamEngine
        attemptId={attempt.attemptId}
        testTitle={attempt.testTitle}
        examName={attempt.examName}
        initialTimeSeconds={attempt.remainingSeconds}
        questions={attempt.questions}
        initialAnswers={attempt.savedAnswers}
        initialMarked={attempt.savedMarked}
        initialVisited={attempt.visited}
        candidateName={attempt.candidateName}
      />
    );
  }

  if (details) {
    return (
      <ExamInstructions
        test={details.test}
        candidateName={details.candidateName ?? "Candidate"}
        resuming={Boolean(details.inProgress)}
        starting={starting}
        error={startError}
        onStart={startAttempt}
      />
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 text-white p-6">
      <div className="w-16 h-16 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center mb-6">
        <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
      </div>
      <h2 className="text-xl font-bold tracking-tight">Preparing your examination</h2>
      <p className="text-slate-400 text-xs mt-2 max-w-sm text-center">Loading the paper and synchronising with the server clock…</p>
      <div className="mt-6 flex items-center gap-2 text-[11px] text-slate-400 bg-slate-800/60 px-3.5 py-1.5 rounded-full border border-slate-700">
        <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
        <span>Secure computer-based test environment</span>
      </div>
    </div>
  );
}
