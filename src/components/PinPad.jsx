import { Delete, ShieldCheck } from 'lucide-react';
import { L } from './lib/i18n';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back'];

/**
 * Big-key numeric pad. Typing on a 5" screen with cracked glass in bright
 * sunlight is the real input device, so digits are 56px tall and never hidden.
 */
export default function PinPad({ value = '', onChange, length = 4, lang = 'hi-IN', disabled = false }) {
  const push = (key) => {
    if (disabled) return;
    if (key === 'back') {
      onChange(value.slice(0, -1));
      return;
    }
    if (key === 'clear') {
      onChange('');
      return;
    }
    if (value.length >= length) return;
    onChange(value + key);
  };

  return (
    <div>
      <div className="mb-3 flex items-center justify-center gap-3" aria-live="polite">
        {Array.from({ length }).map((_, index) => (
          <span
            key={index}
            className={`h-4 w-4 rounded-full transition-[transform,background-color] duration-150 ${
              index < value.length ? 'scale-110 bg-ink' : 'bg-ink/15'
            }`}
          />
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2">
        {KEYS.map((key) => {
          const isBack = key === 'back';
          const isClear = key === 'clear';
          return (
            <button
              key={key}
              type="button"
              disabled={disabled}
              onClick={() => push(key)}
              aria-label={
                isBack
                  ? L(lang, 'मिटाएं', 'Delete')
                  : isClear
                    ? L(lang, 'साफ करें', 'Clear')
                    : key
              }
              className={`kk-tap flex min-h-14 items-center justify-center rounded-2xl text-2xl font-extrabold tabular-nums disabled:opacity-40 ${
                isBack || isClear
                  ? 'bg-ink/8 text-ink-soft'
                  : 'bg-white text-ink shadow-card ring-1 ring-line'
              }`}
            >
              {isBack ? (
                <Delete size={22} strokeWidth={2.4} />
              ) : isClear ? (
                <ShieldCheck size={20} strokeWidth={2.4} />
              ) : (
                key
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
