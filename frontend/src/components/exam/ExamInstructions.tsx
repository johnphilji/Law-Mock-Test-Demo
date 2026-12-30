"use client";

import { BrandMark, Wordmark } from "@/components/ui/brand";
import { useState } from "react";
import Link from "next/link";
import { UserCircle2, ChevronLeft, ChevronRight, Loader2, Clock, FileText, AlertTriangle } from "lucide-react";

export interface ExamInstructionsTest {
  title: string;
  examName: string;
  durationMinutes: number;
  totalQuestions: number;
  totalMarks: number;
  marksPerQuestion: number | null;
  negativeMarks: number | null;
  sections: { name: string; questions: number }[];
  instructions: string | null;
}

interface Props {
  test: ExamInstructionsTest;
  candidateName: string;
  resuming: boolean;
  starting: boolean;
  error: string | null;
  onStart: () => void;
}

/** The same shapes the question palette uses, so the legend matches the exam screen. */
function Legend({ kind, label }: { kind: "nv" | "na" | "a" | "m" | "am"; label: string }) {
  const shape = {
    nv: "bg-slate-200 text-slate-700 rounded-md",
    na: "bg-[#d9472f] text-white [clip-path:polygon(0%_0%,100%_0%,100%_75%,50%_100%,0%_75%)]",
    a: "bg-[#27ae60] text-white [clip-path:polygon(50%_0%,100%_25%,100%_100%,0%_100%,0%_25%)]",
    m: "bg-[#8e44ad] text-white rounded-full",
    am: "bg-[#8e44ad] text-white rounded-full relative after:content-[''] after:absolute after:-bottom-0.5 after:-right-0.5 after:w-3 after:h-3 after:bg-[#27ae60] after:rounded-full after:border-2 after:border-white",
  }[kind];
  return (
    <li className="flex items-center gap-3">
      <span className={`inline-flex w-9 h-9 shrink-0 items-center justify-center text-xs font-bold ${shape}`}>
        {kind === "nv" ? 1 : kind === "na" ? 3 : kind === "a" ? 5 : kind === "m" ? 7 : 9}
      </span>
      <span>{label}</span>
    </li>
  );
}

export default function ExamInstructions({ test, candidateName, resuming, starting, error, onStart }: Props) {
  const [page, setPage] = useState<1 | 2>(1);
  const [agreed, setAgreed] = useState(false);

  const fmtMarks = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));
  const durationText =
    test.durationMinutes >= 60
      ? `${Math.floor(test.durationMinutes / 60)} hour${test.durationMinutes >= 120 ? "s" : ""}${test.durationMinutes % 60 ? ` ${test.durationMinutes % 60} min` : ""}`
      : `${test.durationMinutes} minute${test.durationMinutes === 1 ? "" : "s"}`;

  return (
    <div className="flex flex-col h-screen bg-white text-slate-800 text-[15px]">
      {/* Header */}
      <header className="flex items-center justify-between px-4 md:px-6 py-3 bg-brand-950 text-white">
        <div className="flex min-w-0 items-center gap-2">
          <BrandMark size={22} tone="white" />
          <Wordmark dark className="text-base md:text-lg" />
          <span className="ml-2 hidden truncate text-sm font-medium text-slate-300 sm:inline">| {test.title}</span>
        </div>
        <div className="text-xs text-slate-300 hidden sm:block">Computer Based Test · Candidate Instructions</div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Instructions body */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto px-5 md:px-10 py-6">
            <h1 className="text-center text-lg md:text-xl font-bold mb-1">
              {page === 1 ? "General Instructions" : "Other Important Instructions"}
            </h1>
            <p className="text-center text-sm text-slate-500 mb-6">Please read the instructions carefully</p>

            {page === 1 ? (
              <ol className="list-decimal pl-6 space-y-4 leading-relaxed">
                <li>
                  Total duration of <strong>{test.title}</strong> is <strong>{durationText}</strong>. The paper
                  contains <strong>{test.totalQuestions} questions</strong> for a total of{" "}
                  <strong>{fmtMarks(test.totalMarks)} marks</strong>.
                </li>
                <li>
                  The clock is set at the server. The countdown timer in the top right corner of the screen shows
                  the time remaining. When the timer reaches zero, the examination will end by itself and your
                  answers will be submitted automatically. You do not need to press Submit.
                </li>
                <li>
                  The Question Palette on the right side of the screen shows the status of each question using
                  one of the following symbols:
                  <ul className="mt-3 space-y-2.5 text-sm">
                    <Legend kind="nv" label="You have not visited the question yet." />
                    <Legend kind="na" label="You have not answered the question." />
                    <Legend kind="a" label="You have answered the question." />
                    <Legend kind="m" label="You have NOT answered the question, but have marked it for review." />
                    <Legend
                      kind="am"
                      label="You have answered the question and marked it for review. This answer WILL be evaluated."
                    />
                  </ul>
                </li>
                <li>
                  <em>Marked for Review</em> only means you would like to look at the question again. If a
                  question is answered <em>and</em> marked for review, the answer is counted.
                </li>
                <li className="font-semibold">Navigating to a question</li>
                <ul className="list-disc pl-6 space-y-2 -mt-2">
                  <li>Click a question number in the palette to go to that question directly. This does NOT save your answer to the current question.</li>
                  <li>Click <strong>Save &amp; Next</strong> to save your answer and go to the next question.</li>
                  <li>Click <strong>Mark for Review &amp; Next</strong> to save your answer, mark it for review and go to the next question.</li>
                </ul>
                <li className="font-semibold">Answering a question</li>
                <ul className="list-disc pl-6 space-y-2 -mt-2">
                  <li>To select an answer, click the button of one of the options. Only one option can be selected.</li>
                  <li>To change your answer, click the button of another option.</li>
                  <li>To deselect your chosen answer, click <strong>Clear Response</strong>.</li>
                </ul>
                <li>
                  Sections in this paper are displayed on the right side of the screen. You can move between
                  sections and questions at any time during the examination.
                </li>
              </ol>
            ) : (
              <div className="space-y-6 leading-relaxed">
                <section>
                  <h2 className="font-semibold mb-3 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-slate-500" /> Paper pattern
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border border-slate-300">
                      <thead className="bg-slate-100">
                        <tr>
                          <th className="border border-slate-300 px-3 py-2 text-left">Section</th>
                          <th className="border border-slate-300 px-3 py-2 text-right">Questions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {test.sections.map((s) => (
                          <tr key={s.name}>
                            <td className="border border-slate-300 px-3 py-2">{s.name}</td>
                            <td className="border border-slate-300 px-3 py-2 text-right">{s.questions}</td>
                          </tr>
                        ))}
                        <tr className="font-semibold bg-slate-50">
                          <td className="border border-slate-300 px-3 py-2">Total</td>
                          <td className="border border-slate-300 px-3 py-2 text-right">{test.totalQuestions}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </section>

                <section>
                  <h2 className="font-semibold mb-2">Marking scheme</h2>
                  <ul className="list-disc pl-6 space-y-1.5">
                    <li>
                      Each correct answer carries{" "}
                      <strong>
                        {test.marksPerQuestion !== null ? `+${fmtMarks(test.marksPerQuestion)}` : "the marks shown on the question"}
                      </strong>
                      .
                    </li>
                    <li>
                      {test.negativeMarks ? (
                        <>
                          Each wrong answer carries a penalty of <strong>−{fmtMarks(test.negativeMarks)}</strong>.
                        </>
                      ) : (
                        <>There is <strong>no negative marking</strong> for wrong answers.</>
                      )}
                    </li>
                    <li>Unanswered questions carry no marks.</li>
                  </ul>
                </section>

                {test.instructions && (
                  <section>
                    <h2 className="font-semibold mb-2">Instructions for this paper</h2>
                    <div className="whitespace-pre-line text-slate-700">{test.instructions}</div>
                  </section>
                )}

                <section className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 flex gap-3">
                  <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" />
                  <div>
                    Do not refresh or close this window during the examination. If you are disconnected, open the
                    test again from your dashboard — your saved answers and remaining time are kept on the server,
                    and the timer keeps running while you are away.
                  </div>
                </section>

                <label className="flex items-start gap-3 rounded-md border border-slate-300 p-4 cursor-pointer select-none hover:bg-slate-50">
                  <input
                    type="checkbox"
                    className="mt-1 w-4 h-4 accent-blue-600"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                  />
                  <span className="text-sm leading-relaxed">
                    I have read and understood the instructions. I agree that I will not use any unfair means,
                    notes, devices or outside help during this examination, and I understand that my answers will
                    be submitted automatically when the time is over.
                  </span>
                </label>

                {error && (
                  <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {error}
                  </div>
                )}
              </div>
            )}
          </div>
        </main>

        {/* Candidate panel */}
        <aside className="hidden md:flex w-64 shrink-0 flex-col items-center border-l border-slate-200 bg-slate-50 p-6 gap-3">
          <div className="w-28 h-32 rounded-md bg-white border border-slate-300 flex items-center justify-center">
            <UserCircle2 className="w-16 h-16 text-slate-300" />
          </div>
          <div className="text-center">
            <div className="font-bold text-slate-900">{candidateName}</div>
            <div className="text-xs uppercase tracking-wider text-slate-500 mt-1">{test.examName} Candidate</div>
          </div>
          <div className="mt-4 w-full rounded-md border border-slate-200 bg-white p-3 text-sm space-y-2">
            <div className="flex items-center gap-2 text-slate-600">
              <Clock className="w-4 h-4" /> {durationText}
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <FileText className="w-4 h-4" /> {test.totalQuestions} questions · {fmtMarks(test.totalMarks)} marks
            </div>
          </div>
        </aside>
      </div>

      {/* Footer navigation */}
      <footer className="flex items-center justify-between gap-3 px-4 md:px-6 py-3 border-t border-slate-200 bg-slate-50">
        {page === 1 ? (
          <Link
            href="/tests"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-slate-300 bg-white text-sm font-medium hover:bg-slate-100"
          >
            <ChevronLeft className="w-4 h-4" /> Go to Tests
          </Link>
        ) : (
          <button
            onClick={() => setPage(1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-slate-300 bg-white text-sm font-medium hover:bg-slate-100"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>
        )}

        {page === 1 ? (
          <button
            onClick={() => setPage(2)}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-md bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={onStart}
            disabled={!agreed || starting}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-md bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {starting && <Loader2 className="w-4 h-4 animate-spin" />}
            {resuming ? "I am ready — Resume" : "I am ready to begin"}
          </button>
        )}
      </footer>
    </div>
  );
}
