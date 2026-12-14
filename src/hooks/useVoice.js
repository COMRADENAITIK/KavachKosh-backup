import { useEffect, useMemo, useState } from 'react';

/**
 * KavachKosh voice engine.
 *
 * A tiny module-level singleton around the browser Web Speech API so that the
 * "Speaker" button on any card and the top bar always agree about who is
 * talking. Everything is defensive: an exhibition phone may have no Hindi
 * voice installed, may be offline, or may be running an in-app browser that
 * exposes only `webkitSpeechRecognition`.
 */

const synth = typeof window !== 'undefined' ? window.speechSynthesis || null : null;
const RecognitionCtor =
  typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition || null
    : null;

const listeners = new Set();

let speaking = false;
let listening = false;
let utterance = null;
let recognizer = null;
let voices = [];
let voicesLoaded = false;

function notify() {
  const snapshot = { speaking, listening };
  listeners.forEach((listener) => {
    try {
      listener(snapshot);
    } catch {
      /* a broken subscriber must never break audio playback */
    }
  });
}

function setSpeaking(next) {
  if (speaking === next) return;
  speaking = next;
  notify();
}

function setListening(next) {
  if (listening === next) return;
  listening = next;
  notify();
}

function loadVoices() {
  if (!synth || voicesLoaded) return voices;
  try {
    voices = synth.getVoices() || [];
    voicesLoaded = voices.length > 0;
  } catch {
    voices = [];
  }
  return voices;
}

if (synth && typeof synth.addEventListener === 'function') {
  synth.addEventListener('voiceschanged', () => {
    voicesLoaded = false;
    loadVoices();
  });
}

function pickVoice(lang) {
  const all = loadVoices();
  if (!all.length) return null;
  const target = String(lang || '').toLowerCase();
  const base = target.split('-')[0];
  return (
    all.find((v) => String(v.lang || '').toLowerCase() === target) ||
    all.find((v) => String(v.lang || '').toLowerCase().startsWith(base)) ||
    null
  );
}

/**
 * Speak a string aloud in the given BCP-47 language.
 * @param {string} text
 * @param {'hi-IN'|'en-IN'|string} lang
 * @returns {boolean} false when the browser has no speech synthesis
 */
export function speak(text, lang = 'hi-IN') {
  const clean = String(text || '').trim();
  if (!synth || !clean) return false;

  try {
    synth.cancel();
  } catch {
    /* ignore */
  }

  utterance = new window.SpeechSynthesisUtterance(clean);
  utterance.lang = lang || 'hi-IN';
  utterance.rate = 0.92;
  utterance.pitch = 1;
  utterance.volume = 1;

  const voice = pickVoice(utterance.lang);
  if (voice) utterance.voice = voice;

  utterance.onstart = () => setSpeaking(true);
  utterance.onend = () => setSpeaking(false);
  utterance.onerror = () => setSpeaking(false);

  setSpeaking(true);
  try {
    synth.speak(utterance);
  } catch {
    setSpeaking(false);
    return false;
  }
  return true;
}

/** Stop any speech in progress. */
export function cancelSpeech() {
  if (!synth) return;
  try {
    synth.cancel();
  } catch {
    /* ignore */
  }
  setSpeaking(false);
}

/**
 * Start one-shot speech recognition.
 * @param {'hi-IN'|'en-IN'|string} lang
 * @param {(text: string, isFinal: boolean) => void} onResult
 * @returns {boolean} false when speech recognition is unavailable
 */
export function startListening(lang = 'hi-IN', onResult) {
  if (!RecognitionCtor) return false;

  stopListening();

  try {
    recognizer = new RecognitionCtor();
  } catch {
    return false;
  }

  recognizer.lang = lang || 'hi-IN';
  recognizer.continuous = false;
  recognizer.interimResults = true;
  recognizer.maxAlternatives = 1;

  recognizer.onresult = (event) => {
    let text = '';
    let isFinal = false;
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const result = event.results[i];
      text += result[0]?.transcript || '';
      if (result.isFinal) isFinal = true;
    }
    const trimmed = text.trim();
    if (trimmed && typeof onResult === 'function') onResult(trimmed, isFinal);
  };

  recognizer.onerror = () => {
    setListening(false);
  };

  recognizer.onend = () => {
    setListening(false);
    recognizer = null;
  };

  try {
    recognizer.start();
    setListening(true);
    return true;
  } catch {
    recognizer = null;
    setListening(false);
    return false;
  }
}

/** Stop the active recogniser (no-op when idle). */
export function stopListening() {
  if (recognizer) {
    try {
      recognizer.stop();
    } catch {
      /* ignore */
    }
  }
  setListening(false);
}

/** Shared, reactive view over the voice engine. */
export function useVoice() {
  const [state, setState] = useState({ speaking, listening });

  useEffect(() => {
    const listener = (snapshot) => setState(snapshot);
    listeners.add(listener);
    setState({ speaking, listening });
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return useMemo(
    () => ({
      speak,
      startListening,
      stopListening,
      cancelSpeech,
      isSpeaking: state.speaking,
      isListening: state.listening,
      ttsSupported: Boolean(synth),
      sttSupported: Boolean(RecognitionCtor),
    }),
    [state.speaking, state.listening]
  );
}

export default useVoice;
