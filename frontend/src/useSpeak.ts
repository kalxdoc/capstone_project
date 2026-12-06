import { useCallback, useEffect, useRef, useState } from "react";

export interface SpeakOptions {
  lang?: "bn-BD" | "en-US";
  id?: string;
  audioUrl?: string;
}

export function buildSpeechText(parts: Array<string | null | undefined>): string {
  return parts
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(". ");
}

export function useSpeak() {
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sessionRef = useRef(0);

  const ttsSupported =
    typeof window !== "undefined" && "speechSynthesis" in window;
  const supported = ttsSupported || typeof Audio !== "undefined";

  const stop = useCallback(() => {
    sessionRef.current += 1;

    if (ttsSupported) {
      window.speechSynthesis.cancel();
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setSpeakingId(null);
  }, [ttsSupported]);

  const speak = useCallback(
    (text: string, options: SpeakOptions = {}) => {
      const { lang = "bn-BD", id = "default", audioUrl } = options;

      if (speakingId === id) {
        stop();
        return;
      }

      stop();
      const currentSession = ++sessionRef.current;

      if (audioUrl) {
        const audio = new Audio(audioUrl);
        audioRef.current = audio;
        setSpeakingId(id);

        const cleanup = () => {
          if (sessionRef.current === currentSession) {
            audioRef.current = null;
            setSpeakingId(null);
          }
        };

        audio.onended = cleanup;
        audio.onerror = cleanup;
        audio.play().catch(cleanup);
        return;
      }

      if (!ttsSupported || !text.trim()) return;

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = 0.95;

      const voices = window.speechSynthesis.getVoices();
      const match =
        voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
      if (match) utterance.voice = match;

      utterance.onend = () => {
        if (sessionRef.current === currentSession) setSpeakingId(null);
      };
      utterance.onerror = () => {
        if (sessionRef.current === currentSession) setSpeakingId(null);
      };

      setSpeakingId(id);
      window.speechSynthesis.speak(utterance);
    },
    [speakingId, stop, ttsSupported],
  );

  useEffect(() => stop, [stop]);

  return {
    speak,
    stop,
    speakingId,
    isSpeaking: speakingId !== null,
    supported,
  };
}