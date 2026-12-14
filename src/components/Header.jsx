import React, { useState, useEffect } from 'react';
import { ShieldCheck, Wifi, WifiOff, Languages, Volume2, VolumeX } from 'lucide-react';
import { useVoice } from '../hooks/useVoice';

export default function Header({
  lang = 'hi-IN',
  onLangChange,
  isOnlineOverride,
}) {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const { speak, autoSpeak, toggleAutoSpeak } = useVoice();
  const isHindi = lang === 'hi-IN';

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const effectiveOnline =
    typeof isOnlineOverride === 'boolean' ? isOnlineOverride : isOnline;

  const handleToggleLanguage = () => {
    const nextLang = isHindi ? 'en-IN' : 'hi-IN';

    try {
      const existing = JSON.parse(localStorage.getItem('kavachkosh_user') || '{}');
      localStorage.setItem(
        'kavachkosh_user',
        JSON.stringify({ ...existing, lang: nextLang })
      );
    } catch {
      // Ignore storage errors
    }

    if (typeof onLangChange === 'function') {
      onLangChange(nextLang);
    }

    speak(
      nextLang === 'hi-IN' ? 'हिन्दी भाषा चुनी गई' : 'Switched to English',
      nextLang,
      { force: true }
    );
  };

  return (
    <header className="sticky top-0 z-40 bg-slate-950/95 backdrop-blur border-b border-slate-800 px-4 py-3">
      <div className="max-w-md mx-auto flex items-center justify-between gap-2">
        {/* Brand Title */}
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-base font-extrabold text-white leading-tight">
              {isHindi ? 'कवचकोष' : 'KavachKosh'}
            </span>
            {/* Live AI / Offline Status Pill */}
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2 py-0.5 rounded-full mt-0.5 ${
                effectiveOnline
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
              }`}
            >
              {effectiveOnline ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <Wifi className="w-3 h-3" />
                  <span>{isHindi ? 'Live AI सक्रिय' : 'Live AI'}</span>
                </>
              ) : (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                  <WifiOff className="w-3 h-3" />
                  <span>{isHindi ? 'Offline मोड' : 'Offline'}</span>
                </>
              )}
            </span>
          </div>
        </div>

        {/* Right Controls: Auto-Speaker Toggle + Language Switch */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleAutoSpeak}
            aria-label={autoSpeak ? 'Mute voice guidance' : 'Enable voice guidance'}
            className={`p-2.5 rounded-xl border transition ${
              autoSpeak
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
          >
            {autoSpeak ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleLanguage}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white text-xs font-extrabold transition active:scale-95"
          >
            <Languages className="w-4 h-4 text-amber-400" />
            <span>{isHindi ? 'EN' : 'हिन्दी'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
