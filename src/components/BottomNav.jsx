import { FileText, Gift, Mic, Wallet } from 'lucide-react';
import { L } from './lib/i18n';

export const TABS = [
  { id: 'record', icon: Mic, hi: 'रिकॉर्ड', en: 'Record' },
  { id: 'ledger', icon: Wallet, hi: 'हिसाब', en: 'Ledger' },
  { id: 'claims', icon: FileText, hi: 'दावा', en: 'Claims' },
  { id: 'subsidies', icon: Gift, hi: 'योजना', en: 'Schemes' },
];

/**
 * Four tabs, four thumbs. Each target is 64px tall so it survives a cracked
 * screen, a plastic exhibition kiosk cover, and sunlight.
 */
export default function BottomNav({ tab, onChange, lang = 'hi-IN', alertCount = 0 }) {
  return (
    <nav
      aria-label={L(lang, 'मुख्य मेन्यू', 'Main navigation')}
      className="kk-safe-bottom sticky bottom-0 z-30 border-t border-line bg-white/95 px-2 pt-1.5 backdrop-blur"
    >
      <ul className="flex items-stretch justify-between gap-1">
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <li key={item.id} className="flex-1">
              <button
                type="button"
                onClick={() => onChange(item.id)}
                aria-current={active ? 'page' : undefined}
                className="kk-tap flex w-full min-h-[62px] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5"
              >
                <span
                  className={`relative flex h-9 w-14 items-center justify-center rounded-xl transition-colors ${
                    active ? 'bg-saffron-tint text-saffron-deep' : 'text-ink-soft'
                  }`}
                >
                  <Icon size={22} strokeWidth={active ? 2.6 : 2.1} />
                  {item.id === 'claims' && alertCount > 0 ? (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-alert px-1 text-[10px] font-black text-white">
                      {alertCount > 9 ? '9+' : alertCount}
                    </span>
                  ) : null}
                </span>
                <span
                  className={`text-[11px] font-bold leading-none ${
                    active ? 'text-saffron-deep' : 'text-ink-soft'
                  }`}
                >
                  {L(lang, item.hi, item.en)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
