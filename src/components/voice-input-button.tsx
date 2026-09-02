"use client";

import { useRef, useState } from "react";
import { MicIcon } from "@/components/icons";

interface SpeechRecognitionResult {
  0: { transcript: string };
}

interface SpeechRecognitionEvent extends Event {
  results: { 0: SpeechRecognitionResult };
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

// Progressive enhancement: usa la API nativa de reconocimiento de voz del
// navegador (gratis, sin servidor propio). Anda bien en Chrome/Android;
// en Safari/iOS el soporte es flojo o inexistente, así que el botón
// simplemente no aparece ahí en vez de mostrar algo roto.
export function VoiceInputButton({
  onResult,
  className,
}: {
  onResult: (text: string) => void;
  className?: string;
}) {
  const [listening, setListening] = useState(false);
  const [supported] = useState(() => getSpeechRecognitionCtor() !== null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  if (!supported) return null;

  function handleClick() {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    const recognition = new Ctor();
    recognition.lang = "es-AR";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      onResult(transcript);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={listening ? "Detener dictado" : "Dictar por voz"}
      className={`flex items-center justify-center rounded-full transition ${
        listening ? "animate-pulse bg-danger text-danger-foreground" : "text-ink-muted hover:text-ink"
      } ${className ?? ""}`}
    >
      <MicIcon className="h-4 w-4" />
    </button>
  );
}
