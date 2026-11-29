"use client";

import { LoadingLabel, Spinner } from "@/components/ui/spinner";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { recordSpellRightRunAction } from "./actions";

type Word = {
  id: string;
  word: string;
  explanation: string | null;
};

type Answer = {
  word: Word;
  transcript: string | null;
  isCorrect: boolean;
  ipa: string | null;
};

type RecordPhase = "idle" | "recording" | "evaluated";
type GamePhase = "loading" | "playing" | "done";

type SR = {
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  lang: string;
  onresult: ((event: { results: { 0: { 0: { transcript: string } } } }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

async function fetchIPA(word: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
    );
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{
      phonetic?: string;
      phonetics?: Array<{ text?: string }>;
    }>;
    const phonetics = data[0]?.phonetics ?? [];
    return (
      phonetics.find((p) => p.text)?.text ??
      data[0]?.phonetic ??
      null
    );
  } catch {
    return null;
  }
}

export function PronunciationClient({
  setId,
  subjectId,
  setTitle,
  words,
}: {
  setId: string;
  subjectId: string;
  setTitle: string;
  words: Word[];
}) {
  const [index, setIndex] = useState(0);
  const [gamePhase, setGamePhase] = useState<GamePhase>("loading");
  const [recordPhase, setRecordPhase] = useState<RecordPhase>("idle");
  const [ipa, setIpa] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [scoredThisWord, setScoredThisWord] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const recognitionRef = useRef<SR | null>(null);
  const hasResultRef = useRef(false);
  const networkRetryCountRef = useRef(0);
  const isRetryScheduledRef = useRef(false);

  // Bumped by "Play again" so the first word reloads even when the index doesn't change (1-word sets).
  const [round, setRound] = useState(0);

  const current = words[index];
  const word = current?.word;

  // Per-word state is reset where the word changes (resetWord); the effect only fetches.
  useEffect(() => {
    if (!word) return;
    let live = true;
    fetchIPA(word).then((result) => {
      if (!live) return;
      setIpa(result);
      setGamePhase("playing");
    });
    return () => {
      live = false;
    };
  }, [index, round, word]);

  function resetWord() {
    setGamePhase("loading");
    setRecordPhase("idle");
    setTranscript(null);
    setIsCorrect(null);
    setScoredThisWord(false);
    setError(null);
    setIsConnecting(false);
  }

  useEffect(() => {
    return () => { recognitionRef.current?.abort(); };
  }, []);

  async function startRecording() {
    // Disable the button immediately to prevent double-clicks
    setRecordPhase("recording");
    setError(null);
    setTranscript(null);
    setIsCorrect(null);

    // Preflight: explicitly request mic permission before starting SpeechRecognition.
    // Edge silently fails if permission hasn't been granted via getUserMedia first.
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch {
      setError("Microphone access denied. Please allow microphone access in your browser settings.");
      setRecordPhase("idle");
      return;
    }

    type SRCtor = new () => SR;
    const SRCtorMaybe: SRCtor | undefined =
      (window as unknown as { SpeechRecognition?: SRCtor }).SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: SRCtor }).webkitSpeechRecognition;

    if (!SRCtorMaybe) {
      setError("Speech recognition is not supported in this browser. Try Chrome or Edge.");
      setRecordPhase("idle");
      return;
    }
    const Ctor: SRCtor = SRCtorMaybe;

    hasResultRef.current = false;
    networkRetryCountRef.current = 0;
    isRetryScheduledRef.current = false;

    // Creates a fresh SpeechRecognition instance and starts it.
    // Edge requires a new instance on each retry — reusing the same object after
    // onend fires causes InvalidStateError or a broken Azure WebSocket connection.
    function attemptRecognition() {
      const recognition = new Ctor();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.lang = "en-US";
      recognitionRef.current = recognition;

      recognition.onresult = (event) => {
        hasResultRef.current = true;
        const raw = event.results[0][0].transcript;
        // Edge's speech service often appends a period or other punctuation to
        // single-word utterances. Strip non-letter chars (keep apostrophes/hyphens
        // for words like "can't" or "well-known") before comparing.
        const normalize = (s: string) =>
          s.toLowerCase().replace(/[^\p{L}\p{N}'-]/gu, " ").replace(/\s+/g, " ").trim();
        const text = normalize(raw);
        setTranscript(text);
        const correct = text === normalize(current.word);
        setIsCorrect(correct);
        if (correct && !scoredThisWord) {
          setScore((s) => s + 1);
          setScoredThisWord(true);
        }
        setRecordPhase("evaluated");
      };

      recognition.onerror = (event) => {
        // Edge's speech service returns "network" as a transient init error.
        // Retry with a brand-new instance — the old one's connection is dead.
        if (event.error === "network" && networkRetryCountRef.current < 3) {
          const attempt = networkRetryCountRef.current;
          networkRetryCountRef.current++;
          isRetryScheduledRef.current = true;
          setIsConnecting(true);
          // Progressive delay: 600ms, 1200ms, 2000ms
          const delay = [600, 1200, 2000][attempt] ?? 2000;
          setTimeout(() => {
            isRetryScheduledRef.current = false;
            hasResultRef.current = false;
            setIsConnecting(false);
            attemptRecognition();
          }, delay);
          return;
        }
        setIsConnecting(false);
        const messages: Record<string, string> = {
          "not-allowed": "Microphone access denied. Please allow microphone access in your browser settings.",
          "no-speech": "No speech detected. Please try again.",
          "audio-capture": "No microphone found. Please connect one and try again.",
          "network": "Could not reach the speech recognition service. Please try again.",
        };
        setError(messages[event.error] ?? "Could not capture audio. Please try again.");
        setRecordPhase("idle");
      };

      // Edge sometimes fires onend before onresult — use a ref flag instead of
      // checking state (which may not have updated yet at the time onend fires).
      // Also skip reset when a network retry is about to start.
      recognition.onend = () => {
        if (hasResultRef.current) return;
        if (isRetryScheduledRef.current) return;
        setRecordPhase("idle");
      };

      try {
        recognition.start();
      } catch {
        setError("Could not start recording. Please try again.");
        setRecordPhase("idle");
      }
    }

    attemptRecognition();
  }

  function stopRecording() {
    recognitionRef.current?.stop();
  }

  function handleNext() {
    // Capture the final attempt for this word before advancing
    const nextAnswers = [
      ...answers,
      {
        ipa,
        isCorrect: isCorrect ?? false,
        transcript,
        word: current,
      },
    ];
    setAnswers(nextAnswers);

    if (index + 1 >= words.length) {
      setGamePhase("done");
      // Fire-and-forget: the server re-grades from the transcript.
      void recordSpellRightRunAction(
        setId,
        nextAnswers.map((a) => ({ wordId: a.word.id, answer: a.transcript ?? "" })),
      );
    } else {
      resetWord();
      setIndex((i) => i + 1);
    }
  }

  function handleTryAgain() {
    setRecordPhase("idle");
    setTranscript(null);
    setIsCorrect(null);
    setError(null);
  }

  function handlePlayAgain() {
    resetWord();
    setIndex(0);
    setScore(0);
    setAnswers([]);
    setRound((r) => r + 1);
  }

  // ── Review screen ────────────────────────────────────────────────────────────
  if (gamePhase === "done") {
    return (
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-6 py-12">
        {/* Score */}
        <div className="flex flex-col gap-1">
          <p className="text-xs font-bold uppercase tracking-[0.32em] text-accent-text">
            Sounds · Speaking
          </p>
          <h1 className="font-display text-4xl text-fg">Results</h1>
          <p className="animate-pop mt-1 text-lg text-muted">
            {score} / {words.length} correct
          </p>
        </div>

        {/* Word review */}
        <div className="stagger flex flex-col gap-3">
          {answers.map((a, i) => (
            <div
              key={i}
              className={`flex flex-col gap-2 rounded-[20px] border px-5 py-4 ${
                a.isCorrect
                  ? "border-accent/35 bg-accent/6"
                  : "border-danger/35 bg-danger/6"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-bold text-fg">{a.word.word}</p>
                  {a.ipa && (
                    <p className="mt-0.5 text-sm text-muted">{a.ipa}</p>
                  )}
                </div>
                <span className={`shrink-0 text-xl ${a.isCorrect ? "text-success" : "text-danger"}`}>
                  {a.isCorrect ? "✓" : "✗"}
                </span>
              </div>

              {a.transcript && (
                <p className="text-xs text-muted">
                  You said:{" "}
                  <span className={`font-semibold ${a.isCorrect ? "text-success" : "text-danger"}`}>
                    &ldquo;{a.transcript}&rdquo;
                  </span>
                </p>
              )}

              {!a.isCorrect && a.word.explanation && (
                <p className="text-xs text-muted leading-relaxed border-t border-line-strong pt-2">
                  {a.word.explanation}
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={handlePlayAgain}
            className="btn btn-primary"
          >
            Play again
          </button>
          <Link
            href={`/subjects/${subjectId}`}
            className="rounded-full border border-line-strong px-6 py-3 text-sm font-semibold text-muted hover:border-fg hover:text-fg transition-colors"
          >
            All sets
          </Link>
        </div>
      </main>
    );
  }

  // ── Game screen ──────────────────────────────────────────────────────────────
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 px-6 py-12">
      {/* Header */}
      <div className="w-full max-w-md flex items-center justify-between text-xs text-muted">
        <Link
          href={`/subjects/${subjectId}`}
          className="flex items-center gap-1.5 font-semibold hover:text-fg transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          {setTitle}
        </Link>
        <span className="tabular-nums">{index + 1} / {words.length}</span>
      </div>

      {/* Word card */}
      <div className="w-full max-w-md card p-10 flex flex-col items-center gap-4">
        <p className="eyebrow">
          Pronounce this word
        </p>

        {gamePhase === "loading" ? (
          <div className="h-20 flex items-center"><LoadingLabel /></div>
        ) : (
          <>
            <p key={index} className="animate-enter text-5xl font-extrabold text-fg">{current.word}</p>
            {ipa ? (
              <p className="text-lg text-muted">{ipa}</p>
            ) : null}
          </>
        )}
      </div>

      {/* Microphone controls */}
      {gamePhase === "playing" && recordPhase !== "evaluated" && (
        <div className="flex flex-col items-center gap-3">
          {recordPhase === "idle" ? (
            <button
              type="button"
              onClick={startRecording}
              className="press flex h-20 w-20 items-center justify-center rounded-full border-2 border-accent-text bg-accent/12 text-accent-text hover:bg-accent/22 hover:scale-105"
              aria-label="Start recording"
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="9" y="1" width="6" height="12" rx="3" fill="currentColor" stroke="none" />
                <path d="M19 10v2a7 7 0 01-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="23" />
                <line x1="8" y1="23" x2="16" y2="23" />
              </svg>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-danger bg-danger/15 text-danger animate-pulse"
              aria-label="Stop recording"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                <rect x="4" y="4" width="16" height="16" rx="2" />
              </svg>
            </button>
          )}
          <p className="text-xs text-muted">
            {isConnecting ? <span className="inline-flex items-center gap-1.5"><Spinner size={12} />Connecting…</span> : recordPhase === "recording" ? "Recording… tap to stop" : "Tap the mic to start"}
          </p>
          {error && <p className="text-xs text-danger text-center max-w-xs">{error}</p>}
        </div>
      )}

      {/* Result panel */}
      {recordPhase === "evaluated" && (
        <div className={`w-full max-w-md card p-6 flex flex-col gap-4 ${isCorrect ? "animate-enter" : "animate-shake"}`}>
          <div className="flex items-center gap-3">
            <span className={`animate-pop text-3xl ${isCorrect ? "text-success" : "text-danger"}`}>
              {isCorrect ? "✓" : "✗"}
            </span>
            <div>
              <p className={`font-bold text-lg ${isCorrect ? "text-success" : "text-danger"}`}>
                {isCorrect ? "Correct!" : "Not quite"}
              </p>
              {transcript && (
                <p className="text-xs text-muted">
                  You said:{" "}
                  <span className="text-fg">&ldquo;{transcript}&rdquo;</span>
                </p>
              )}
            </div>
          </div>

          {current.explanation && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted mb-1">Tip</p>
              <p className="text-sm text-fg leading-relaxed">{current.explanation}</p>
            </div>
          )}

          <div className="flex gap-3 mt-1">
            {!isCorrect && (
              <button
                type="button"
                onClick={handleTryAgain}
                className="press flex-1 rounded-full border border-line-strong py-3 text-sm font-semibold text-muted hover:border-fg hover:text-fg transition-colors"
              >
                Try again
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="btn btn-primary flex-1"
            >
              {index + 1 < words.length ? "Next word" : "See results"}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
