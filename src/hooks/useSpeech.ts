import { useState, useEffect, useCallback } from "react";

const isSupported =
  typeof window !== "undefined" && "speechSynthesis" in window;

export function useSpeech() {
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    if (!isSupported) return;
    // Warm up the voice list so it's ready when user clicks
    window.speechSynthesis.getVoices();
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const stop = useCallback(() => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, []);

  const speak = useCallback((text: string) => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.resume();

    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-US";
    utter.rate = 0.9;

    const voices = window.speechSynthesis.getVoices();
    const match = voices?.find((v) => v.lang.startsWith("en"));
    if (match) utter.voice = match;

    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  }, []);

  return { speak, stop, isSpeaking, isSupported };
}
