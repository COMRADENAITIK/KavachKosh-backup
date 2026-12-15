import { useState } from 'react';
import { AlertTriangle, Languages, Lock, Settings, ShieldCheck, Trash2, Wifi, WifiOff } from 'lucide-react';
import { L, maskPhone } from './lib/i18n';
import { Button, Sheet } from './ui';

/**
 * Top bar: identity, the two-language switch, the honesty pill that tells
 * visitors whether they are watching real Gemini output or the offline demo,
 * and a Settings & Privacy sheet with full local data deletion.
 */
export default function Header({ lang = 'hi-IN', onToggleLang, aiMode = 'demo', worker, onDeleteAllData }) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [shieldErr, setShieldErr] = useState(false);

  const live = aiMode === 'live';
  const statusLabel = live
    ? L(lang, 'लाइव AI', 'Live AI')
    : aiMode === 'checking'
      ? L(lang, 'जाँच…', 'Checking')
      : L(lang, 'ऑफ़लाइन डेमो', 'Offline Demo');

  const closeSettings = () => {
    if (deleting) return;
    setSettingsOpen(false);
    setConfirmDelete(false);
  };

  const handleConfirmDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await onDeleteAllData?.();
      setConfirmDelete(false);
      setSettingsOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-ink text-white">
        <div className="flex items-center justify-between gap-2 px-4 pb-2.5 pt-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/12 ring-1 ring-white/20">
              {!shieldErr ? (
                <img
                  src="/assets/hero-shield.png"
                  alt=""
                  onError={() => setShieldErr(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <ShieldCheck size={20} strokeWidth={2.5} className="text-saffron" />
              )}
            </span>
            <div className="min-w-0 leading-none">
              <div className="truncate text-[15px] font-extrabold tracking-tight">
                {L(lang, 'कवचकोष', 'KavachKosh')}
              </div>
              <div className="mt-1 truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-white/75">
                {L(lang, 'मजदूरी का हिसाब', 'Wage proof')}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleLang}
              aria-label={L(lang, 'भाषा बदलें', 'Switch language')}
              className="kk-tap flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-white/12 p-1 ring-1 ring-white/20"
            >
              <Languages size={14} className="ml-1 text-white/75" strokeWidth={2.6} />
              <span
                className={`rounded-full px-2.5 py-1.5 text-[12px] font-extrabold ${
                  lang === 'hi-IN' ? 'bg-saffron text-white' : 'text-white/75'
                }`}
              >
                हिं
              </span>
              <span
                className={`rounded-full px-2.5 py-1.5 text-[12px] font-extrabold ${
                  lang !== 'hi-IN' ? 'bg-saffron text-white' : 'text-white/75'
                }`}
              >
                EN
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setConfirmDelete(false);
                setSettingsOpen(true);
              }}
              aria-label={L(lang, 'सेटिंग्स और डेटा हटाएँ', 'Settings and privacy')}
              title={L(lang, 'सेटिंग्स', 'Settings')}
              className="kk-tap flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/12 text-white ring-1 ring-white/20"
            >
              <Settings size={18} strokeWidth={2.4} />
            </button>
          </div>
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

          <span className="truncate text-[11px] font-semibold text-white/75">
            {worker?.phone
              ? `+91 ${maskPhone(worker.phone)}`
              : L(lang, 'मेहनत का सबूत', 'Proof of work')}
          </span>
        </div>
      </header>

      <Sheet
        open={settingsOpen}
        onClose={closeSettings}
        lang={lang}
        title={L(lang, 'सेटिंग्स और गोपनीयता', 'Settings & Privacy')}
      >
        <div className="space-y-3">
          <div className="rounded-2xl bg-white p-3.5 ring-1 ring-line">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-ink-soft">
              <Lock size={14} strokeWidth={2.5} className="text-proof" />
              {L(lang, 'डेटा सुरक्षा', 'Device privacy')}
            </div>
            <p className="mt-1.5 text-[13px] font-semibold leading-snug text-ink">
              {L(
                lang,
                'आपका पिन SHA-256 से सुरक्षित है और आपके समझौते व हिसाब इसी फ़ोन में सेव रहते हैं।',
                'Your PIN is protected with SHA-256 hashing, and your contracts and wage logs stay on this device.'
              )}
            </p>
            {worker?.phone ? (
              <p className="mt-2 text-[12px] font-bold text-ink-soft">
                {L(lang, 'खाता', 'Account')}: +91 {maskPhone(worker.phone)}
              </p>
            ) : null}
          </div>

          {!confirmDelete ? (
            <Button
              tone="danger"
              icon={Trash2}
              onClick={() => setConfirmDelete(true)}
            >
              {L(lang, 'मेरा डेटा हटाएँ / Delete My Data', 'Delete My Data / मेरा डेटा हटाएँ')}
            </Button>
          ) : (
            <div className="rounded-2xl bg-alert-tint p-3.5 ring-1 ring-alert/30">
              <div className="flex items-start gap-2 text-alert">
                <AlertTriangle size={18} strokeWidth={2.6} className="mt-0.5 shrink-0" />
                <div>
                  <p className="text-[13px] font-extrabold leading-snug">
                    {L(
                      lang,
                      'क्या आप वाकई सारा स्थानीय डेटा हटाना चाहते हैं?',
                      'Permanently delete all local data?'
                    )}
                  </p>
                  <p className="mt-1 text-[12px] font-semibold leading-snug text-red-800/90">
                    {L(
                      lang,
                      'सभी रिकॉर्ड किए गए समझौते, मजदूरी का हिसाब, दावे और लॉगिन सत्र हमेशा के लिए मिट जाएंगे।',
                      'All recorded contracts, wage logs, drafted claims, and your login session will be erased.'
                    )}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex gap-2">
                <Button
                  tone="quiet"
                  size="sm"
                  onClick={() => setConfirmDelete(false)}
                  disabled={deleting}
                >
                  {L(lang, 'रद्द करें', 'Cancel')}
                </Button>
                <Button
                  tone="danger"
                  size="sm"
                  icon={Trash2}
                  loading={deleting}
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                >
                  {L(lang, 'हाँ, सब हटाएँ', 'Yes, erase all')}
                </Button>
              </div>
            </div>
          )}
        </div>
      </Sheet>
    </>
  );
}
