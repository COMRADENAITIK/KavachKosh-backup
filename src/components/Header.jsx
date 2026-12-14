import { Languages, ShieldCheck, Wifi, WifiOff } from 'lucide-react';
import { L, maskPhone } from './lib/i18n';

/**
 * Top bar: identity, the two-language switch, and the honesty pill that tells
 * visitors whether they are watching real Gemini output or the offline demo.
 */
export default function Header({ lang = 'hi-IN', onToggleLang, aiMode = 'demo', worker }) {
  const live = aiMode === 'live';
  const statusLabel = live
    ? L(lang, 'लाइव AI', 'Live AI')
    : aiMode === 'checking'
      ? L(lang, 'जाँच…', 'Checking')
      : L(lang, 'ऑफ़लाइन डेमो', 'Offline Demo');

  return (
    <header className="sticky top-0 z-30 bg-ink text-white">
      <div className="flex items-center justify-between gap-2 px-4 pb-2.5 pt-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/12 ring-1 ring-white/20">
            <ShieldCheck size={20} strokeWidth={2.5} className="text-saffron" />
          </span>
          <div className="min-w-0 leading-none">
            <div className="truncate text-[15px] font-extrabold tracking-tight">
              {L(lang, 'कवचकोष', 'KavachKosh')}
            </div>
            <div className="mt-1 truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-white/55">
              {L(lang, 'मजदूरी का हिसाब', 'Wage proof')}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleLang}
          aria-label={L(lang, 'भाषा बदलें', 'Switch language')}
          className="kk-tap flex shrink-0 items-center gap-1 rounded-full bg-white/12 p-1 ring-1 ring-white/20"
        >
          <Languages size={14} className="ml-1 text-white/70" strokeWidth={2.6} />
          <span
            className={`rounded-full px-2.5 py-1 text-[12px] font-extrabold ${
              lang === 'hi-IN' ? 'bg-saffron text-white' : 'text-white/70'
            }`}
          >
            हिं
          </span>
          <span
            className={`rounded-full px-2.5 py-1 text-[12px] font-extrabold ${
              lang !== 'hi-IN' ? 'bg-saffron text-white' : 'text-white/70'
            }`}
          >
            EN
          </span>
        </button>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-white/10 px-4 py-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
            live
              ? 'bg-emerald-400/15 text-emerald-200 ring-1 ring-emerald-300/30'
              : 'bg-saffron/20 text-amber-100 ring-1 ring-amber-200/30'
          }`}
          title={L(lang, 'AI कनेक्शन की स्थिति', 'AI connection status')}
        >
          {live ? (
            <Wifi size={12} strokeWidth={3} />
          ) : (
            <WifiOff size={12} strokeWidth={3} />
          )}
          <span className="relative flex h-1.5 w-1.5">
            <span
              className={`absolute inline-flex h-full w-full rounded-full ${
                live ? 'animate-ping bg-emerald-300' : 'bg-amber-200'
              }`}
            />
            <span
              className={`relative inline-flex h-1.5 w-1.5 rounded-full ${
                live ? 'bg-emerald-300' : 'bg-amber-200'
              }`}
            />
          </span>
          {statusLabel}
        </span>

        <span className="truncate text-[11px] font-semibold text-white/60">
          {worker?.phone
            ? `+91 ${maskPhone(worker.phone)}`
            : L(lang, 'मेहनत का सबूत', 'Proof of work')}
        </span>
      </div>
    </header>
  );
}
