"use client";

import { BrandMark, Wordmark } from "@/components/ui/brand";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import type { CbtQuestion, CbtQuestionStatus } from "@/types";

type QuestionStatus = CbtQuestionStatus;
import { 
  UserCircle2, 
  ChevronRight, 
  X, 
  AlertCircle, 
  CheckCircle2, 
  Bookmark, 
  BookmarkCheck, 
  ZoomIn, 
  ZoomOut, 
  Type, 
  LayoutGrid,
  Loader2,
  Check,
  Award,
  ArrowRight
} from "lucide-react";

// Objection record for candidate feedback
interface ObjectionRecord {
  attemptId: string;
  questionId: string;
  questionOrder: number;
  text: string;
  submittedAt: string;
}

const MAX_WORDS = 100;
const FONT_SIZES = ["text-[14px]", "text-[16px]", "text-[18px]", "text-[20px]"];

function countWords(text: string): number {
  return text.trim() === "" ? 0 : text.trim().split(/\s+/).length;
}

export interface ExamEngineProps {
  attemptId?: string;
  testTitle?: string;
  examName?: string;
  initialTimeSeconds?: number;
  questions: CbtQuestion[];
  initialAnswers?: Record<string, string>;
  candidateName?: string;
  /** Question ids the candidate had marked for review (restored on resume). */
  initialMarked?: string[];
  /** Question ids the candidate had already opened (restored on resume). */
  initialVisited?: string[];
}

export default function ExamEngine(props: ExamEngineProps) {
  // Guarding here (not inside the engine) keeps every hook in the engine unconditional.
  if (props.questions.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600">
        This paper has no questions yet.
      </div>
    );
  }
  return <ExamEngineInner {...props} />;
}

function ExamEngineInner({
  attemptId = "demo-attempt",
  testTitle = "AIBE MOCK TEST 2026",
  examName = "AIBE",
  initialTimeSeconds = 177 * 60 + 58,
  questions,
  initialAnswers = {},
  candidateName = "Candidate",
  initialMarked = [],
  initialVisited = [],
}: ExamEngineProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [activeSubject, setActiveSubject] = useState(questions[0]?.subject || "General");
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers);
  const [statuses, setStatuses] = useState<Record<string, CbtQuestionStatus>>(() => {
    const init: Record<string, CbtQuestionStatus> = {};
    const marked = new Set(initialMarked);
    const visited = new Set(initialVisited);
    for (const q of questions) {
      const answered = Boolean(initialAnswers[q.id]);
      if (marked.has(q.id)) {
        init[q.id] = answered ? "answered_marked" : "marked";
      } else if (answered) {
        init[q.id] = "answered";
      } else if (visited.has(q.id)) {
        init[q.id] = "not_answered";
      }
    }
    if (questions[0] && !init[questions[0].id]) {
      init[questions[0].id] = "not_answered";
    }
    return init;
  });
  const [bookmarks, setBookmarks] = useState<Set<string>>(new Set());
  const [timeLeft, setTimeLeft] = useState(initialTimeSeconds);
  const [timeExpired, setTimeExpired] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedScore, setSubmittedScore] = useState<number | null>(null);

  // Accessibility
  const [fontSizeIdx, setFontSizeIdx] = useState(1); // default: text-[16px]
  const [magnifierOn, setMagnifierOn] = useState(false);
  // Submit modal
  const [submitOpen, setSubmitOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  // Mobile Palette Toggle
  const [paletteOpen, setPaletteOpen] = useState(false);

  // --- Objection modal state ---
  const [objectionOpen, setObjectionOpen] = useState(false);
  const [objectionText, setObjectionText] = useState("");
  const [objectionSubmitted, setObjectionSubmitted] = useState(false);
  const [objectionError, setObjectionError] = useState("");
  // Local mock store: key = `${attemptId}::${questionId}`
  const [objections, setObjections] = useState<Record<string, ObjectionRecord>>({});

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [objectionSending, setObjectionSending] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submitExamRef = useRef<() => void>(() => {});

  // Function to persist answers to PostgreSQL
  // `undefined` fields are left unchanged on the server.
  const persistAnswer = async (
    questionId: string,
    change: { selectedOptionKey?: string | null; isMarkedForReview?: boolean }
  ) => {
    if (!attemptId || attemptId === "demo-attempt") return;
    setSaveState("saving");
    try {
      const res = await fetch(`/api/attempts/${attemptId}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId, ...change }),
      });
      if (res.ok) {
        setSaveState("saved");
      } else {
        setSaveState("error");
      }
    } catch {
      setSaveState("error");
    }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setTimeExpired(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // When the clock hits zero the exam is submitted automatically, as in the real CBT.
  // (The server also refuses answers after expiresAt.)
  useEffect(() => {
    if (timeExpired && !submitted) {
      submitExamRef.current();
    }
  }, [timeExpired, submitted]);

  // Warn before accidentally closing/reloading the tab mid-exam.
  useEffect(() => {
    if (submitted) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [submitted]);

  // Focus textarea when modal opens
  useEffect(() => {
    if (objectionOpen && !objectionSubmitted && textareaRef.current) {
      setTimeout(() => textareaRef.current?.focus(), 50);
    }
  }, [objectionOpen, objectionSubmitted]);

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h > 0 ? h + ':' : ''}${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const currentQuestion = questions[currentQuestionIndex] ?? questions[0]!;

  const handleNavigate = (index: number, currentOverride?: QuestionStatus) => {
    setStatuses((prev) => {
      const next = { ...prev };
      if (currentOverride) {
        next[currentQuestion.id] = currentOverride;
      } else if (!answers[currentQuestion.id] && prev[currentQuestion.id] !== "marked" && prev[currentQuestion.id] !== "answered_marked") {
        next[currentQuestion.id] = "not_answered";
      }
      
      const targetQuestion = questions[index];
      if (targetQuestion) {
        if (!next[targetQuestion.id]) {
          next[targetQuestion.id] = "not_answered";
        }
      }
      return next;
    });

    setCurrentQuestionIndex(index);
    setActiveSubject(questions[index]?.subject || "General");
  };

  const handleOptionSelect = (key: string) => {
    if (timeExpired || submitted) return;
    setAnswers(prev => ({ ...prev, [currentQuestion.id]: key }));
    persistAnswer(currentQuestion.id, { selectedOptionKey: key });
    // Auto-update status to answered when option picked
    setStatuses(prev => {
      const cur = prev[currentQuestion.id];
      if (cur === "marked") return { ...prev, [currentQuestion.id]: "answered_marked" };
      return { ...prev, [currentQuestion.id]: "answered" };
    });
  };

  const toggleBookmark = () => {
    setBookmarks(prev => {
      const next = new Set(prev);
      if (next.has(currentQuestion.id)) {
        next.delete(currentQuestion.id);
      } else {
        next.add(currentQuestion.id);
      }
      return next;
    });
  };

  const handleSubmitExam = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    // Save current question status
    const status: QuestionStatus = answers[currentQuestion.id] ? "answered" : "not_answered";
    setStatuses(prev => ({ ...prev, [currentQuestion.id]: status }));

    setSubmitError(null);
    try {
      if (attemptId && attemptId !== "demo-attempt") {
        const res = await fetch(`/api/attempts/${attemptId}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        });
        const data = await res.json().catch(() => ({}));
        // 409 = already submitted (e.g. server auto-submitted on expiry) — treat as done.
        if (!res.ok && res.status !== 409) {
          throw new Error(data.error || "Submission failed");
        }
        if (data.score !== undefined) {
          setSubmittedScore(data.score);
        }
      }
      setSubmitted(true);
      setSubmitOpen(false);
    } catch (err) {
      console.error("Submission failed:", err);
      // Do NOT pretend the exam was submitted — let the candidate retry.
      setSubmitError("Could not submit your exam. Check your connection and press Submit again. Your answers are saved.");
      setSubmitOpen(true);
    } finally {
      setIsSubmitting(false);
    }
  };
  useEffect(() => {
    submitExamRef.current = handleSubmitExam;
  });

  const handleSaveAndNext = () => {
    const status: QuestionStatus = answers[currentQuestion.id] ? "answered" : "not_answered";
    const prevStatus = statuses[currentQuestion.id];
    if (prevStatus === "marked" || prevStatus === "answered_marked") {
      persistAnswer(currentQuestion.id, { isMarkedForReview: false });
    }
    if (currentQuestionIndex < questions.length - 1) {
      handleNavigate(currentQuestionIndex + 1, status);
    } else {
      setStatuses((prev) => ({ ...prev, [currentQuestion.id]: status }));
    }
  };

  const handleMarkAndNext = () => {
    const status: QuestionStatus = answers[currentQuestion.id] ? "answered_marked" : "marked";
    persistAnswer(currentQuestion.id, { isMarkedForReview: true });
    if (currentQuestionIndex < questions.length - 1) {
      handleNavigate(currentQuestionIndex + 1, status);
    } else {
      setStatuses((prev) => ({ ...prev, [currentQuestion.id]: status }));
    }
  };

  const handleClearResponse = () => {
    const newAnswers = { ...answers };
    delete newAnswers[currentQuestion.id];
    setAnswers(newAnswers);
    persistAnswer(currentQuestion.id, { selectedOptionKey: null, isMarkedForReview: false });
    setStatuses((prev) => ({ ...prev, [currentQuestion.id]: "not_answered" }));
  };

  // --- Objection handlers ---
  const openObjectionModal = () => {
    const key = `${attemptId}::${currentQuestion.id}`;
    const existing = objections[key];
    if (existing) {
      setObjectionText(existing.text);
    } else {
      setObjectionText("");
    }
    setObjectionError("");
    setObjectionSubmitted(false);
    setObjectionOpen(true);
  };

  const closeObjectionModal = () => {
    setObjectionOpen(false);
    setObjectionError("");
    setObjectionSubmitted(false);
  };

  const wordCount = countWords(objectionText);
  const isOverLimit = wordCount > MAX_WORDS;

  const handleObjectionTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setObjectionText(val);
    const wc = countWords(val);
    if (wc > MAX_WORDS) {
      setObjectionError(`Word limit exceeded. Please reduce to ${MAX_WORDS} words.`);
    } else {
      setObjectionError("");
    }
  };

  const handleSubmitObjection = async () => {
    if (objectionText.trim() === "") {
      setObjectionError("Please describe your concern before submitting.");
      return;
    }
    if (isOverLimit) {
      setObjectionError(`Word limit exceeded. Please reduce to ${MAX_WORDS} words.`);
      return;
    }
    const key = `${attemptId}::${currentQuestion.id}`;
    const record: ObjectionRecord = {
      attemptId: attemptId,
      questionId: currentQuestion.id,
      questionOrder: currentQuestion.order,
      text: objectionText.trim(),
      submittedAt: new Date().toISOString(),
    };
    if (attemptId && attemptId !== "demo-attempt") {
      setObjectionSending(true);
      try {
        const res = await fetch(`/api/attempts/${attemptId}/objection`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ questionId: currentQuestion.id, text: record.text }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setObjectionError(data.error || "Could not submit your objection. Please try again.");
          return;
        }
      } catch {
        setObjectionError("Could not submit your objection. Check your connection and try again.");
        return;
      } finally {
        setObjectionSending(false);
      }
    }
    setObjections(prev => ({ ...prev, [key]: record }));
    setObjectionSubmitted(true);
    setObjectionError("");
  };

  // Check if there's an existing objection for current question
  const hasExistingObjection = !!objections[`${attemptId}::${currentQuestion.id}`];
  const isBookmarked = bookmarks.has(currentQuestion.id);

  // Computed summary for submit screen
  const finalCounts = {
    answered: Object.values(statuses).filter(s => s === "answered" || s === "answered_marked").length,
    notAnswered: Object.values(statuses).filter(s => s === "not_answered").length,
    notVisited: questions.length - Object.keys(statuses).length,
    markedForReview: Object.values(statuses).filter(s => s === "marked").length,
  };

  const counts = {
    not_visited: questions.length - Object.keys(statuses).length,
    not_answered: Object.values(statuses).filter(s => s === "not_answered").length,
    answered: Object.values(statuses).filter(s => s === "answered").length,
    marked: Object.values(statuses).filter(s => s === "marked").length,
    answered_marked: Object.values(statuses).filter(s => s === "answered_marked").length,
  };

  // Derive unique subjects from questions (works for any number of subjects)
  const uniqueSubjects = Array.from(new Set(questions.map(q => q.subject)));

  const getShapeClasses = (status?: QuestionStatus) => {
    const base = "shadow-md transition-all duration-300 hover:scale-[1.15] hover:shadow-lg active:scale-95";
    switch (status) {
      case "not_answered": 
        return `${base} bg-gradient-to-b from-[#e74c3c] to-[#c0392b] text-white [clip-path:polygon(0%_0%,100%_0%,100%_75%,50%_100%,0%_75%)]`;
      case "answered": 
        return `${base} bg-gradient-to-b from-[#2ecc71] to-[#27ae60] text-white [clip-path:polygon(50%_0%,100%_25%,100%_100%,0%_100%,0%_25%)]`;
      case "marked": 
        return `${base} bg-gradient-to-br from-[#9b59b6] to-[#8e44ad] text-white rounded-full`;
      case "answered_marked": 
        return `${base} bg-gradient-to-br from-[#9b59b6] to-[#8e44ad] text-white rounded-full relative after:content-[''] after:absolute after:bottom-0 after:right-0 after:w-3.5 after:h-3.5 after:bg-[#2ecc71] after:rounded-full after:border-2 after:border-white after:shadow-sm`;
      default: 
        return `${base} bg-slate-200/80 text-slate-700 rounded-xl hover:bg-slate-300`;
    }
  };

  // If exam is fully submitted, show results screen
  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white font-sans p-8">
        <div className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center mb-6 border-2 border-emerald-400/40 shadow-lg shadow-emerald-500/10">
          <CheckCircle2 size={44} className="text-emerald-400" strokeWidth={1.5} />
        </div>
        <h1 className="text-3xl font-extrabold mb-2 tracking-tight">Examination Submitted!</h1>
        <p className="text-slate-400 mb-6 text-sm text-center max-w-md">
          Your responses have been securely finalized and evaluated server-side.
        </p>

        {submittedScore !== null && (
          <div className="mb-8 p-4 rounded-xl bg-white/10 border border-white/10 text-center min-w-[200px]">
            <p className="text-xs uppercase tracking-wider text-slate-300 font-semibold">Your Final Score</p>
            <p className="text-4xl font-black text-amber-400 mt-1">{submittedScore.toFixed(2)}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 w-full max-w-md mb-8">
          <div className="bg-white/10 rounded-2xl p-4 text-center border border-white/10">
            <div className="text-2xl font-extrabold text-emerald-400">{finalCounts.answered}</div>
            <div className="text-[11px] text-slate-400 mt-1 font-semibold uppercase tracking-wider">Answered</div>
          </div>
          <div className="bg-white/10 rounded-2xl p-4 text-center border border-white/10">
            <div className="text-2xl font-extrabold text-red-400">{finalCounts.notAnswered}</div>
            <div className="text-[11px] text-slate-400 mt-1 font-semibold uppercase tracking-wider">Not Answered</div>
          </div>
          <div className="bg-white/10 rounded-2xl p-4 text-center border border-white/10">
            <div className="text-2xl font-extrabold text-slate-400">{finalCounts.notVisited}</div>
            <div className="text-[11px] text-slate-400 mt-1 font-semibold uppercase tracking-wider">Not Visited</div>
          </div>
          <div className="bg-white/10 rounded-2xl p-4 text-center border border-white/10">
            <div className="text-2xl font-extrabold text-purple-400">{finalCounts.markedForReview}</div>
            <div className="text-[11px] text-slate-400 mt-1 font-semibold uppercase tracking-wider">Marked for Review</div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          {attemptId && attemptId !== "demo-attempt" ? (
            <Link
              href={`/results?attemptId=${attemptId}`}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-md transition"
            >
              <Award className="w-4 h-4" /> View Detailed Scorecard & Solutions
            </Link>
          ) : null}
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border border-white/20 transition"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-col h-screen bg-slate-50 font-sans text-sm overflow-hidden ${magnifierOn ? "[zoom:1.08]" : ""}`}>
      {/* Cinematic Dark Header */}
      <header className="flex justify-between items-center px-4 md:px-6 py-3 bg-brand-950 border-b border-white/10 shadow-[0_4px_20px_rgba(0,0,0,0.2)] z-30 relative">
        <h1 className="flex min-w-0 items-center gap-2 pr-2">
          <BrandMark size={22} tone="white" />
          <Wordmark dark className="text-base md:text-lg" />
          <span className="ml-1 hidden truncate text-xs font-medium text-slate-300 sm:inline md:ml-2 md:text-sm">| {testTitle}</span>
        </h1>
        <div className="flex gap-2 items-center">
          {/* Font size accessibility controls */}
          <button
            onClick={() => setFontSizeIdx(i => Math.max(0, i - 1))}
            disabled={fontSizeIdx === 0}
            title="Decrease font size"
            className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-800/80 text-slate-300 border border-slate-700/50 hover:bg-slate-700 transition-colors disabled:opacity-30"
          >
            <ZoomOut size={14} />
          </button>
          <button
            onClick={() => setFontSizeIdx(i => Math.min(FONT_SIZES.length - 1, i + 1))}
            disabled={fontSizeIdx === FONT_SIZES.length - 1}
            title="Increase font size"
            className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-800/80 text-slate-300 border border-slate-700/50 hover:bg-slate-700 transition-colors disabled:opacity-30"
          >
            <ZoomIn size={14} />
          </button>
          <button
            onClick={() => setMagnifierOn(m => !m)}
            title={magnifierOn ? "Disable magnifier" : "Enable magnifier (zoom)"}
            className={`hidden sm:flex items-center gap-2 text-xs px-4 py-1.5 rounded-full font-semibold border transition-colors ${
              magnifierOn
                ? "bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30"
                : "bg-slate-800/80 text-slate-300 border-slate-700/50 hover:bg-slate-700"
            }`}
          >
            <Type size={13} /> {magnifierOn ? "Magnifier ON" : "Magnifier"}
          </button>
          
          {/* Mobile Palette Toggle */}
          <button 
            className="lg:hidden flex items-center justify-center w-8 h-8 rounded-full bg-blue-600/20 text-blue-400 border border-blue-500/30 hover:bg-blue-600/30 ml-2"
            onClick={() => setPaletteOpen(o => !o)}
          >
            {paletteOpen ? <X size={16} /> : <LayoutGrid size={16} />}
          </button>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex flex-1 overflow-hidden relative">
        
        {/* Left Side: Question Panel */}
        <div className="flex-1 flex flex-col bg-white border-r border-slate-200/60 shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-10 relative overflow-hidden">
          
          {/* Clean Info + Timer Bar (replaces subject tabs) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 sm:px-6 py-2.5 border-b border-slate-100 bg-slate-50/60 gap-3 sm:gap-0">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs sm:text-sm text-slate-500">
              <span className="font-bold text-slate-800 text-sm sm:text-base hidden sm:inline">{examName}</span>
              <span className="hidden sm:inline w-px h-4 bg-slate-300" />
              <span className="font-medium">
                Question <span className="font-bold text-slate-800">{currentQuestion.order}</span>
                <span className="text-slate-400"> / {questions.length}</span>
              </span>
              <span className="w-px h-4 bg-slate-300" />
              <span className="text-[10px] sm:text-xs bg-slate-100 text-slate-600 font-semibold px-2 sm:px-3 py-1 rounded-full border border-slate-200 truncate max-w-[150px] sm:max-w-none">
                {currentQuestion.subject}
              </span>
            </div>
            <div className="self-start sm:self-auto font-bold text-slate-700 whitespace-nowrap px-4 sm:px-5 py-1.5 bg-white rounded-full border border-slate-200 shadow-sm flex items-center gap-2 text-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Time : <span className="font-mono text-blue-700">{formatTime(timeLeft)}</span>
            </div>
          </div>

          {/* Question Meta Bar */}
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center px-4 sm:px-8 py-2 sm:py-3 border-b border-slate-100 bg-white text-xs sm:text-sm gap-2 sm:gap-0">
            <div className="text-slate-500 font-medium flex items-center">
              Type: <span className="font-bold text-slate-800 bg-slate-100 px-2 sm:px-3 py-0.5 sm:py-1 rounded-md ml-2">MCQ</span>
            </div>
            <div className="text-slate-500 font-medium flex items-center gap-2 sm:gap-3">
              Marks: <span className="text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded">+{currentQuestion.marks ?? 1}</span>
              <span className="w-px h-4 bg-slate-300"></span>
              Negative: <span className="text-red-500 font-bold bg-red-50 px-2 py-0.5 rounded">{currentQuestion.negativeMarks ? `-${currentQuestion.negativeMarks}` : "0"}</span>
            </div>
          </div>

          <div className="flex justify-between items-start sm:items-center px-4 sm:px-8 py-3 sm:py-4 border-b border-slate-100 bg-slate-50/50 flex-col sm:flex-row gap-3 sm:gap-0">
            <div className="flex items-center gap-3 sm:gap-4 w-full sm:w-auto justify-between sm:justify-start">
              <h2 className="font-extrabold text-slate-800 text-xl sm:text-2xl tracking-tight">Question {currentQuestion.order}</h2>
              {saveState === "saving" && (
                <span className="inline-flex items-center gap-1.5 text-xs text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full animate-pulse border border-blue-200">
                  <Loader2 className="w-3 h-3 animate-spin" /> Saving...
                </span>
              )}
              {saveState === "saved" && (
                <span className="inline-flex items-center gap-1 text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                  <Check className="w-3 h-3" /> Saved
                </span>
              )}
              {saveState === "error" && (
                <span className="inline-flex items-center gap-1 text-xs text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                  <AlertCircle className="w-3 h-3" /> Retrying...
                </span>
              )}
              <button
                onClick={toggleBookmark}
                title={isBookmarked ? "Remove bookmark" : "Bookmark this question"}
                className={`flex items-center gap-1.5 border px-3 sm:px-4 py-1 sm:py-1.5 rounded-full text-xs font-semibold transition-all shadow-sm ${
                  isBookmarked
                    ? "bg-amber-50 border-amber-300 text-amber-700 hover:bg-amber-100"
                    : "bg-white border-slate-200 text-slate-500 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200"
                }`}
              >
                {isBookmarked ? <BookmarkCheck size={13} /> : <Bookmark size={13} />}
                {isBookmarked ? "Bookmarked" : "Bookmark"}
              </button>
            </div>
          </div>

          {/* Question Body */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-10 bg-white">
            {timeExpired && (
              <div className="mb-6 flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 rounded-xl px-5 py-3 font-semibold text-sm">
                <AlertCircle size={16} /> Time is up! You can no longer change your answers.
              </div>
            )}
            <div className={`text-slate-800 font-medium leading-[1.8] max-w-4xl mb-10 ${FONT_SIZES[fontSizeIdx]}`}>
              {currentQuestion.text}
            </div>
            
            <div className="space-y-4 max-w-3xl">
              {currentQuestion.options.map((option) => {
                const isSelected = answers[currentQuestion.id] === option.key;
                const disabled = timeExpired || submitted;
                return (
                  <label
                    key={option.key}
                    htmlFor={`opt-${currentQuestion.id}-${option.key}`}
                    className={`flex items-start gap-4 sm:gap-5 p-4 sm:p-5 rounded-xl sm:rounded-2xl border-2 transition-all duration-200 ease-in-out group ${
                      disabled ? "cursor-not-allowed opacity-75" : "cursor-pointer"
                    } ${
                      isSelected
                        ? "border-blue-500 bg-blue-50/50 shadow-[0_4px_16px_rgba(37,99,235,0.08)]"
                        : disabled
                          ? "border-slate-100 bg-white"
                          : "border-slate-100 bg-white hover:border-blue-200 hover:bg-slate-50 hover:shadow-sm"
                    }`}
                  >
                    <input
                      type="radio"
                      id={`opt-${currentQuestion.id}-${option.key}`}
                      name={`question-${currentQuestion.id}`}
                      value={option.key}
                      checked={isSelected}
                      disabled={disabled}
                      onChange={() => handleOptionSelect(option.key)}
                      className="sr-only"
                    />
                    {/* Custom radio visual */}
                    <div className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                      isSelected ? "border-blue-600" : "border-slate-300 group-hover:border-blue-400"
                    }`}>
                      {isSelected && <div className="w-2.5 h-2.5 bg-blue-600 rounded-full" />}
                    </div>
                    <span className={`flex-1 leading-relaxed pt-px transition-colors ${FONT_SIZES[fontSizeIdx]} ${
                      isSelected ? "text-blue-900 font-semibold" : "text-slate-700 font-medium"
                    }`}>
                      <span className="font-bold text-slate-400 mr-2">{option.key}.</span>{option.text}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>


          {/* Premium Action Footer */}
          <div className="p-3 sm:p-5 bg-white/95 backdrop-blur-xl border-t border-slate-200 flex flex-col md:flex-row gap-3 justify-between items-stretch md:items-center shadow-[0_-8px_30px_rgba(0,0,0,0.03)] z-20">
            <div className="flex gap-2 sm:gap-3 flex-wrap justify-center md:justify-start">
              <button 
                onClick={handleMarkAndNext} 
                className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-semibold py-2 px-3 sm:py-3 sm:px-6 rounded-lg sm:rounded-xl text-xs sm:text-sm shadow-sm transition-all hover:border-purple-300 hover:text-purple-700 active:scale-95 flex-1 md:flex-none text-center"
              >
                Mark for Review &amp; Next
              </button>
              <button 
                onClick={handleClearResponse} 
                className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-semibold py-2 px-3 sm:py-3 sm:px-6 rounded-lg sm:rounded-xl text-xs sm:text-sm shadow-sm transition-all hover:border-red-300 hover:text-red-600 active:scale-95 flex-1 md:flex-none text-center"
              >
                Clear Response
              </button>
              {/* Raise an Objection */}
              <button
                id="btn-raise-objection"
                onClick={openObjectionModal}
                className={`relative font-semibold py-2 px-3 sm:py-3 sm:px-6 rounded-lg sm:rounded-xl text-xs sm:text-sm shadow-sm transition-all active:scale-95 border flex-1 md:flex-none text-center ${
                  hasExistingObjection
                    ? "bg-orange-50 border-orange-300 text-orange-700 hover:bg-orange-100"
                    : "bg-white border-slate-200 text-slate-700 hover:border-orange-300 hover:text-orange-600 hover:bg-orange-50"
                }`}
                title={hasExistingObjection ? "You have already raised an objection for this question" : "Raise an objection for this question"}
              >
                {hasExistingObjection && (
                  <span className="absolute -top-1.5 -right-1.5 w-3 h-3 rounded-full bg-orange-500 border-2 border-white" />
                )}
                Raise an Objection
              </button>
            </div>
            
            <div className="flex gap-2 sm:gap-3 mt-1 md:mt-0">
              <button 
                onClick={handleSaveAndNext} 
                className="flex-1 md:flex-none justify-center bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold py-2 sm:py-3 px-4 sm:px-8 rounded-lg sm:rounded-xl shadow-[0_4px_14px_rgba(37,99,235,0.3)] transition-all active:scale-95 flex items-center gap-1 sm:gap-2 text-sm"
              >
                Save &amp; Next <ChevronRight size={18} strokeWidth={3} />
              </button>
              <button
                onClick={() => setSubmitOpen(true)}
                className="bg-slate-800 hover:bg-slate-900 text-white font-bold py-2 sm:py-3 px-6 sm:px-8 rounded-lg sm:rounded-xl shadow-md transition-all active:scale-95 text-sm"
              >
                Submit
              </button>
            </div>
          </div>
        </div>

        {/* Right Panel: Palette & Status (Responsive Drawer / Sidebar) */}
        {/* Dark overlay for mobile when palette is open */}
        {paletteOpen && (
          <div 
            className="fixed inset-0 bg-black/40 z-30 lg:hidden backdrop-blur-sm"
            onClick={() => setPaletteOpen(false)}
          />
        )}
        
        <div className={`fixed lg:relative right-0 top-0 lg:top-auto h-full lg:h-auto w-[300px] sm:w-[340px] flex flex-col bg-slate-50/95 lg:bg-slate-50/80 backdrop-blur-3xl lg:border-l border-slate-200/50 z-40 lg:z-0 transition-transform duration-300 transform shadow-2xl lg:shadow-none ${
          paletteOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"
        }`}>
          
          {/* Candidate Profile Area */}
          <div className="bg-white/60 p-6 flex gap-5 items-center border-b border-slate-200 shadow-sm">
            <div className="w-14 h-14 bg-gradient-to-br from-slate-200 to-slate-300 rounded-full flex items-center justify-center shadow-inner border-2 border-white">
              <UserCircle2 size={32} className="text-slate-500" />
            </div>
            <div>
              <div className="font-extrabold text-slate-800 text-lg">{candidateName}</div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1">{examName} Candidate</div>
            </div>
          </div>

          {/* Legend Area - Clean & Structured */}
          <div className="p-6 grid grid-cols-2 gap-y-5 bg-white/40 border-b border-slate-200 text-xs text-slate-700 font-semibold">
            <div className="flex items-center gap-3 group cursor-default">
              <div className="w-8 h-8 flex items-center justify-center font-bold text-xs shadow-md bg-gradient-to-b from-[#2ecc71] to-[#27ae60] text-white [clip-path:polygon(50%_0%,100%_25%,100%_100%,0%_100%,0%_25%)] group-hover:scale-110 transition-transform">
                {counts.answered}
              </div>
              <span>Answered</span>
            </div>
            <div className="flex items-center gap-3 group cursor-default">
              <div className="w-8 h-8 flex items-center justify-center font-bold text-xs shadow-md bg-gradient-to-b from-[#e74c3c] to-[#c0392b] text-white [clip-path:polygon(0%_0%,100%_0%,100%_75%,50%_100%,0%_75%)] group-hover:scale-110 transition-transform">
                {counts.not_answered}
              </div>
              <span>Not Answered</span>
            </div>
            <div className="flex items-center gap-3 group cursor-default">
              <div className="w-8 h-8 flex items-center justify-center font-bold text-xs shadow-sm bg-slate-200 text-slate-600 rounded-lg group-hover:scale-110 transition-transform">
                {counts.not_visited}
              </div>
              <span>Not Visited</span>
            </div>
            <div className="flex items-center gap-3 group cursor-default">
              <div className="w-8 h-8 flex items-center justify-center font-bold text-xs shadow-md bg-gradient-to-br from-[#9b59b6] to-[#8e44ad] text-white rounded-full group-hover:scale-110 transition-transform">
                {counts.marked}
              </div>
              <span>Marked</span>
            </div>
            <div className="col-span-2 flex items-center gap-3 mt-2 group cursor-default">
              <div className="w-8 h-8 flex shrink-0 items-center justify-center font-bold text-xs shadow-md bg-gradient-to-br from-[#9b59b6] to-[#8e44ad] text-white rounded-full relative after:content-[''] after:absolute after:bottom-0 after:right-0 after:w-3 after:h-3 after:bg-[#2ecc71] after:rounded-full after:border-2 after:border-white group-hover:scale-110 transition-transform">
                {counts.answered_marked}
              </div>
              <span className="leading-snug text-[11px] text-slate-500">Answered & Marked for Review <br/><span className="text-emerald-600 font-bold">(Will be evaluated)</span></span>
            </div>
          </div>

          {/* Subject Dropdown */}
          <div className="bg-slate-800 px-4 py-2.5 shadow-sm flex items-center gap-3">
            <label htmlFor="subject-select" className="text-slate-400 text-xs font-semibold uppercase tracking-widest shrink-0">
              Subject
            </label>
            <div className="relative flex-1">
              <select
                id="subject-select"
                value={activeSubject}
                onChange={e => setActiveSubject(e.target.value)}
                className="w-full appearance-none bg-slate-700 text-white text-sm font-semibold px-3 py-1.5 pr-8 rounded-lg border border-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 cursor-pointer truncate"
              >
                {uniqueSubjects.map(subject => (
                  <option key={subject} value={subject}>{subject}</option>
                ))}
              </select>
              {/* Custom chevron */}
              <div className="pointer-events-none absolute inset-y-0 right-2 flex items-center">
                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
            <span className="text-xs bg-slate-700 px-2 py-1 rounded text-slate-300 shrink-0 font-semibold">
              {questions.filter(q => q.subject === activeSubject).length} Qs
            </span>
          </div>

          {/* Grid Area */}
          <div className="flex-1 overflow-y-auto p-6 bg-slate-100/50">
            <div className="font-bold text-slate-500 text-xs uppercase tracking-wider mb-5 flex items-center gap-2">
              <span className="w-4 h-px bg-slate-300"></span> Choose a Question
            </div>
            <div className="grid grid-cols-5 gap-3 justify-items-center">
              {questions.filter(q => q.subject === activeSubject).map((q) => {
                const status = statuses[q.id];
                const shapeClass = getShapeClasses(status);

                return (
                  <button
                    key={q.id}
                    onClick={() => handleNavigate(q.order - 1, answers[currentQuestion.id] ? "answered" : "not_answered")}
                    className={`w-[42px] h-[42px] flex items-center justify-center font-bold text-sm ${shapeClass} ${
                      currentQuestionIndex === q.order - 1 ? 'ring-4 ring-blue-500/30 ring-offset-1' : ''
                    }`}
                  >
                    {q.order}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ===== Submit Confirmation Modal ===== */}
      {submitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setSubmitOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md border border-slate-200 overflow-hidden">
            <div className="px-7 py-5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-800">Submit Exam?</h2>
              <button onClick={() => setSubmitOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-200 transition-colors">
                <X size={18} />
              </button>
            </div>
            <div className="px-7 py-6">
              <p className="text-slate-600 text-sm mb-6">Once submitted, you cannot change your answers. Please review your progress:</p>
              <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center">
                  <div className="text-2xl font-extrabold text-emerald-600">{finalCounts.answered}</div>
                  <div className="text-xs text-emerald-700 mt-1 font-semibold">Answered</div>
                </div>
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
                  <div className="text-2xl font-extrabold text-red-600">{finalCounts.notAnswered}</div>
                  <div className="text-xs text-red-700 mt-1 font-semibold">Not Answered</div>
                </div>
                <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 text-center">
                  <div className="text-2xl font-extrabold text-slate-600">{finalCounts.notVisited}</div>
                  <div className="text-xs text-slate-500 mt-1 font-semibold">Not Visited</div>
                </div>
                <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 text-center">
                  <div className="text-2xl font-extrabold text-purple-600">{finalCounts.markedForReview}</div>
                  <div className="text-xs text-purple-700 mt-1 font-semibold">Marked for Review</div>
                </div>
              </div>
              {submitError && (
                <div role="alert" className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                  {submitError}
                </div>
              )}
              <div className="flex gap-3 justify-end">
                <button onClick={() => setSubmitOpen(false)} className="px-6 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 transition-colors active:scale-95">
                  Go Back
                </button>
                <button onClick={handleSubmitExam} disabled={isSubmitting} className="disabled:opacity-60 px-7 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-slate-700 to-slate-900 hover:from-slate-800 hover:to-black shadow-md transition-all active:scale-95">
                  Yes, Submit
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== Raise an Objection Modal ===== */}
      {objectionOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="objection-modal-title"
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={closeObjectionModal}
          />

          {/* Modal Card */}
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between px-7 py-5 border-b border-slate-100 bg-slate-50">
              <div>
                <h2 id="objection-modal-title" className="text-lg font-extrabold text-slate-800 tracking-tight">
                  Raise an Objection
                </h2>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Question No. {currentQuestion.order}
                  <span className="mx-2 text-slate-300">·</span>
                  <span className="text-slate-400">{currentQuestion.subject}</span>
                </p>
              </div>
              <button
                onClick={closeObjectionModal}
                id="btn-close-objection-modal"
                className="w-8 h-8 flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="px-7 py-6">
              {!objectionSubmitted ? (
                <>
                  <label htmlFor="objection-textarea" className="block text-sm font-semibold text-slate-700 mb-2">
                    Please describe your concern regarding this question.
                  </label>

                  <textarea
                    id="objection-textarea"
                    ref={textareaRef}
                    value={objectionText}
                    onChange={handleObjectionTextChange}
                    rows={5}
                    placeholder="Describe the issue clearly — e.g., incorrect answer key, ambiguous question, typo, factual error…"
                    className={`w-full rounded-xl border-2 px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 resize-none outline-none transition-colors focus:ring-2 focus:ring-offset-1 ${
                      isOverLimit
                        ? "border-red-400 focus:border-red-500 focus:ring-red-200 bg-red-50"
                        : "border-slate-200 focus:border-blue-400 focus:ring-blue-100 bg-white"
                    }`}
                  />

                  {/* Word Counter */}
                  <div className="flex items-center justify-between mt-2">
                    <div>
                      {objectionError && (
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-red-600">
                          <AlertCircle size={13} /> {objectionError}
                        </p>
                      )}
                    </div>
                    <span className={`text-xs font-bold tabular-nums ${
                      isOverLimit ? "text-red-600" : wordCount >= MAX_WORDS * 0.85 ? "text-amber-600" : "text-slate-400"
                    }`}>
                      {wordCount} / {MAX_WORDS} words
                    </span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex justify-end gap-3 mt-6">
                    <button
                      id="btn-cancel-objection"
                      onClick={closeObjectionModal}
                      className="px-6 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 transition-colors active:scale-95"
                    >
                      Cancel
                    </button>
                    <button
                      id="btn-submit-objection"
                      onClick={handleSubmitObjection}
                      disabled={objectionSending || isOverLimit || objectionText.trim() === ""}
                      className="px-7 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 shadow-[0_4px_12px_rgba(234,88,12,0.3)] transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
                    >
                      {objectionSending ? "Submitting…" : "Submit Objection"}
                    </button>
                  </div>
                </>
              ) : (
                /* Success State */
                <div className="flex flex-col items-center py-6 text-center">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mb-4 shadow-inner">
                    <CheckCircle2 size={36} className="text-emerald-500" strokeWidth={2} />
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-800 mb-1">Objection submitted successfully.</h3>
                  <p className="text-sm text-slate-500 max-w-xs leading-relaxed">
                    Your concern for <strong>Question {currentQuestion.order}</strong> has been recorded. You can continue answering the remaining questions.
                  </p>
                  <button
                    id="btn-close-objection-success"
                    onClick={closeObjectionModal}
                    className="mt-7 px-8 py-3 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-slate-700 to-slate-800 hover:from-slate-800 hover:to-slate-900 shadow-md transition-all active:scale-95"
                  >
                    Continue Exam
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
