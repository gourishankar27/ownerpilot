"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/** The part of the browser's speech recognition that is used here. */
type Listener = {
  lang: string;
  interimResults: boolean;
  onresult: (event: {
    results: ArrayLike<ArrayLike<{ transcript: string }>>;
  }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

function findListener() {
  const found = window as unknown as Record<
    "SpeechRecognition" | "webkitSpeechRecognition",
    (new () => Listener) | undefined
  >;
  return found.SpeechRecognition ?? found.webkitSpeechRecognition;
}

const never = () => () => {};

const problems: Record<string, string> = {
  "not-allowed":
    "The microphone is blocked. Allow it for this app in your phone’s settings, or type below.",
  "service-not-allowed":
    "Listening is turned off on this phone. Use the microphone on your keyboard, or type below.",
  "audio-capture": "No microphone was found. You can type below.",
  network: "Listening needs a connection. You can type below.",
};

/**
 * Turns speech into words with the phone's own recognition (Chrome and Android have
 * it). Where it is missing, `available` is false and the keyboard's microphone works.
 */
export function useListening(onWords: (words: string) => void) {
  const available = useSyncExternalStore(
    never,
    () => findListener() !== undefined,
    () => false,
  );
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const current = useRef<Listener | null>(null);
  useEffect(() => () => current.current?.abort(), []);

  function start() {
    const Kind = findListener();
    if (!Kind) return;
    const listener = new Kind();
    listener.lang = "en-US";
    listener.interimResults = true;
    // It stops by itself at a pause. Each start hears one stretch of speech, so
    // the newest result always holds all of it.
    listener.onresult = ({ results }) =>
      onWords(results[results.length - 1][0].transcript.trim());
    listener.onerror = ({ error }) => {
      if (error === "aborted") return;
      setProblem(
        problems[error] ?? "I did not hear anything. Tap and try again.",
      );
    };
    listener.onend = () => setListening(false);
    setProblem(null);
    try {
      listener.start();
      current.current = listener;
      setListening(true);
    } catch {
      setProblem("Listening did not start. You can type below.");
    }
  }

  return {
    available,
    listening,
    problem,
    start,
    stop: () => current.current?.stop(),
  };
}
