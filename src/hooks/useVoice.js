import { useState, useRef, useCallback, useEffect } from 'react';

const STORAGE_KEY = 'kavachkosh_auto_speak';

/**
 * Standalone helper to speak text aloud using the browser Web Speech API.
 * Supports Indian Hindi ('hi-IN') and Indian English ('en-IN').
 */
export function speakText(text, lang = 'hi-IN') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.95; // Slightly slower for clear comprehension
    utterance.pitch = 1;

    const voices = window.speechSynthesis.getVoices();
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(lang.split('-')[0].toLowerCase()));

    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();

    window.speechSynthesis.speak(utterance);
  });
}

/**
 * Voice-first React hook for KavachKosh (TTS + STT + Auto-Speaker toggle).
 * @param {Object} options
 * @param {(transcript: string) => void} [options.onResult] - Callback fired when speech recognition captures text
 */
export function useVoice({ onResult } = {}) {
  const [autoSpeak, setAutoSpeak] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState(null);

  const recognitionRef = useRef(null);
  const onResultRef = useRef(onResult);

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  // Persist auto-speaker preference
  const toggleAutoSpeak = useCallback(() => {
    setAutoSpeak((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors in private browsing
      }
      if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
      }
      return next;
    });
  }, []);

  /**
   * Speak text aloud in 'hi-IN' or 'en-IN'.
   * Pass { force: true } on explicit tap actions (e.g., language selector buttons).
   */
  const speak = useCallback(
    async (text, lang = 'hi-IN', { force = false } = {}) => {
      if (!text) return;
      if (!autoSpeak && !force) return;

      setIsSpeaking(true);
      try {
        await speakText(text, lang);
      } finally {
        setIsSpeaking(false);
      }
    },
    [autoSpeak]
  );

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  /**
   * Start listening via browser SpeechRecognition ('hi-IN' or 'en-IN').
   */
  const startListening = useCallback((lang = 'hi-IN', callback) => {
    if (typeof window === 'undefined') return;

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError('Speech recognition is not supported in this browser.');
      return;
    }

    // Stop any existing session before starting a new one
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore if already stopped
      }
    }

    // Cancel TTS so the mic doesn't pick up the app's own voice
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }

    setError(null);
    const recognition = new SpeechRecognition();
    recognition.lang = lang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      const spokenText = event.results?.[0]?.[0]?.transcript || '';
      setTranscript(spokenText);
      if (typeof callback === 'function') {
        callback(spokenText);
      }
      if (typeof onResultRef.current === 'function') {
        onResultRef.current(spokenText);
      }
    };

    recognition.onerror = (event) => {
      setError(event.error || 'Voice recognition error');
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore if already stopped
      }
    }
    setIsListening(false);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore
        }
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const isSupported =
    typeof window !== 'undefined' &&
    ('speechSynthesis' in window ||
      'SpeechRecognition' in window ||
      'webkitSpeechRecognition' in window);

  return {
    speak,
    stopSpeaking,
    startListening,
    stopListening,
    onResult: onResultRef.current,
    autoSpeak,
    setAutoSpeak,
    toggleAutoSpeak,
    isSpeaking,
    isListening,
    transcript,
    error,
    isSupported,
  };
}

export default useVoice;
