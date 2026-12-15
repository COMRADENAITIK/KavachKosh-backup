import { useEffect, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { useVoice } from '../hooks/useVoice';
import { L } from './lib/i18n';

const SIZES = {
  sm: 'h-11 w-11',
  md: 'h-12 w-12',
  lg: 'h-14 w-14',
};

const ICON_SIZES = { sm: 18, md: 22, lg: 26 };

const TONES = {
  soft: 'bg-saffron-tint text-saffron-deep ring-1 ring-saffron/25',
  solid: 'bg-saffron text-white shadow-lift',
  light: 'bg-white/15 text-white ring-1 ring-white/30',
};

/**
 * The one control every KavachKosh card carries: read this card out loud.
 * Pressing it while it is already talking stops it.
 */
export default function SpeakerButton({
  text,
  lang = 'hi-IN',
  size = 'md',
  tone = 'soft',
  className = '',
  label,
}) {
  const { speak, cancelSpeech, isSpeaking } = useVoice();
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!isSpeaking) setPlaying(false);
  }, [isSpeaking]);

  const toggle = (event) => {
    event.stopPropagation();
    if (playing) {
      cancelSpeech();
      setPlaying(false);
      return;
    }
    setPlaying(speak(text, lang));
  };

  const aria = label || L(lang, 'सुनकर समझें', 'Listen');

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={aria}
      title={aria}
      className={`kk-tap inline-flex shrink-0 items-center justify-center rounded-full ${SIZES[size]} ${TONES[tone]} ${className}`}
    >
      {playing ? (
        <Square size={ICON_SIZES[size]} strokeWidth={2.4} fill="currentColor" />
      ) : (
        <Volume2 size={ICON_SIZES[size]} strokeWidth={2.3} />
      )}
    </button>
  );
}
