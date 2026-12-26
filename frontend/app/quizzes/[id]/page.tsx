"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiFetch } from "@/services/api";

type Question = { id: string; prompt: string; options: string[]; marks: number; mode?: "SINGLE" | "MULTIPLE"; selectedIndexes?: number[]; correctOptions?: number[]; explanation?: string | null };
type Quiz = { id: string; title: string; description?: string | null; durationMin?: number; completed?: boolean; questions: Question[]; completedAttempt?: { score: number; maxScore: number; percentage: number } };
type Score = { score: number; maxScore: number; percentage: number };

export default function QuizAttemptPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<Record<string, number[]>>({});
  const [result, setResult] = useState<Score | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [started, setStarted] = useState(false);
  const [warning, setWarning] = useState("");
  const [error, setError] = useState("");
  const warnings = useRef(0);
  const submitted = useRef(false);
  const startTime = useRef<number | null>(null);

  const load = useCallback(async () => {
    try {
      const loaded = await apiFetch<Quiz>(`/api/quizzes/${id}`);
      setQuiz(loaded);
      if (loaded.completed) setResult(loaded.completedAttempt || null);
    } catch (value) {
      setError(value instanceof Error ? value.message : "Unable to load quiz");
    }
  }, [id]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const submit = useCallback(async (event?: FormEvent) => {
    event?.preventDefault();
    if (submitted.current || !quiz || quiz.completed) return;
    submitted.current = true;
    try {
      const score = await apiFetch<Score>(`/api/quizzes/${id}/submit`, {
        method: "POST",
        body: JSON.stringify({ answers: Object.entries(answers).map(([questionId, optionIndexes]) => ({ questionId, optionIndexes })) }),
      });
      window.localStorage.removeItem(`quiz-start-${id}`);
      setResult(score);
      setStarted(false);
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => undefined);
      setQuiz(await apiFetch<Quiz>(`/api/quizzes/${id}`));
    } catch (value) {
      submitted.current = false;
      setError(value instanceof Error ? value.message : "Unable to submit quiz");
    }
  }, [answers, id, quiz]);

  const endForLeaving = useCallback(() => {
    if (!started || result || submitted.current) return;
    warnings.current += 1;
    if (warnings.current === 1) {
      setWarning("Warning 1 of 2: stay in fullscreen and keep this quiz active. A second exit will end your attempt.");
      void document.documentElement.requestFullscreen().catch(() => undefined);
      return;
    }
    setWarning("The quiz was ended because you left the exam screen twice.");
    void submit();
  }, [result, started, submit]);

  useEffect(() => {
    if (!started || result) return;
    const visibility = () => { if (document.hidden) endForLeaving(); };
    const fullscreen = () => { if (!document.fullscreenElement) endForLeaving(); };
    document.addEventListener("visibilitychange", visibility);
    document.addEventListener("fullscreenchange", fullscreen);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("fullscreenchange", fullscreen);
    };
  }, [endForLeaving, result, started]);

  useEffect(() => {
    if (!started || remaining === null || result) return;
    const timer = window.setInterval(() => setRemaining(value => {
      if (value === null || value <= 1) {
        window.clearInterval(timer);
        void submit();
        return 0;
      }
      return value - 1;
    }), 1000);
    return () => window.clearInterval(timer);
  }, [remaining, result, started, submit]);

  async function begin() {
    if (!quiz || quiz.completed) return;
    startTime.current = Date.now();
    window.localStorage.setItem(`quiz-start-${id}`, String(startTime.current));
    setStarted(true);
    setRemaining(quiz.durationMin ? quiz.durationMin * 60 : null);
    await document.documentElement.requestFullscreen().catch(() => undefined);
  }

  if (!quiz) return <main className="exam-page"><div className="exam-panel">{error || "Loading quiz..."}</div></main>;
  const review = Boolean(result || quiz.completed);
  const formatTime = (seconds: number | null) => seconds === null ? "No limit" : `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;

  if (!started && !review) {
    return <main className="exam-page"><section className="exam-panel exam-intro"><p className="exam-kicker">Secure assessment</p><h1>{quiz.title}</h1><p>{quiz.description || "Complete the assessment before the timer expires."}</p><div className="exam-meta"><span>{quiz.questions.length} questions</span><span>{quiz.durationMin ? `${quiz.durationMin} minutes` : "No time limit"}</span><span>Fullscreen required</span></div><button onClick={() => void begin()} className="exam-primary">Start quiz in fullscreen</button>{error && <p className="exam-error">{error}</p>}</section></main>;
  }

  return <main className="exam-page"><div className="exam-shell"><header className="exam-header"><div><p className="exam-kicker">Student Life Enhancer assessment</p><h1>{quiz.title}</h1></div>{!review && <div className={`exam-timer ${remaining !== null && remaining <= 60 ? "exam-timer-danger" : ""}`}><span>Time remaining</span><strong>{formatTime(remaining)}</strong></div>}</header>{warning && <div className="exam-warning">{warning}</div>}{review && result && <section className="exam-result"><p>Quiz completed</p><strong>{result.percentage}%</strong><span>{result.score} / {result.maxScore}</span></section>}<form onSubmit={submit} className="exam-questions">{quiz.questions.map((question, index) => { const selected = review ? question.selectedIndexes || [] : answers[question.id] || []; const correctOptions = question.correctOptions || []; return <fieldset key={question.id} className="exam-question"><legend><span>{String(index + 1).padStart(2, "0")}</span>{question.prompt}</legend><p className="exam-help">{question.mode === "MULTIPLE" ? "Select all correct answers" : "Select one answer"} · {question.marks} mark{question.marks === 1 ? "" : "s"}</p><div className="exam-options">{question.options.map((option, optionIndex) => { const chosen = selected.includes(optionIndex); const correct = review && correctOptions.includes(optionIndex); return <label key={`${question.id}-${optionIndex}`} className={`exam-option ${correct ? "exam-correct" : chosen && review ? "exam-wrong" : ""}`}><input type={question.mode === "MULTIPLE" ? "checkbox" : "radio"} disabled={review} name={question.id} checked={chosen} onChange={() => { const next = question.mode === "MULTIPLE" ? chosen ? selected.filter(value => value !== optionIndex) : [...selected, optionIndex] : [optionIndex]; setAnswers({ ...answers, [question.id]: next }); }} /><span>{option}</span>{correct && <b>Correct</b>}</label>; })}</div>{review && <p className="exam-explanation">{question.explanation || "Compare your response with the highlighted solution."}</p>}</fieldset>; })}<div className="exam-actions">{!review && <button className="exam-primary" type="submit">Submit quiz</button>}{review && <button className="exam-secondary" type="button" onClick={() => router.push("/quizzes")}>Back to quizzes</button>}</div>{error && <p className="exam-error">{error}</p>}</form></div></main>;
}
