import React from 'react';
import { Mic, BookOpen, ShieldAlert, BadgeIndianRupee } from 'lucide-react';
import { useVoice } from '../hooks/useVoice';

const NAV_TABS = [
  {
    id: 'record',
    icon: Mic,
    labelHi: 'रिकॉर्ड',
    labelEn: 'Record',
    speakHi: 'रिकॉर्ड',
    speakEn: 'Record',
  },
  {
    id: 'ledger',
    icon: BookOpen,
    labelHi: 'खाता',
    labelEn: 'Ledger',
    speakHi: 'मजदूरी खाता',
    speakEn: 'Ledger',
  },
  {
    id: 'claims',
    icon: ShieldAlert,
    labelHi: 'दावे',
    labelEn: 'Claims',
    speakHi: 'दावे',
    speakEn: 'Claims',
  },
  {
    id: 'subsidies',
    icon: BadgeIndianRupee,
    labelHi: 'योजनाएं',
    labelEn: 'Subsidies',
    speakHi: 'सरकारी योजनाएं',
    speakEn: 'Subsidies',
  },
];

export default function BottomNav({
  activeTab = 'record',
  onTabChange,
  lang = 'hi-IN',
}) {
  const { speak } = useVoice();
  const isHindi = lang === 'hi-IN';

  const handleSelectTab = (tab) => {
    if (typeof onTabChange === 'function') {
      onTabChange(tab.id);
    }
    speak(isHindi ? tab.speakHi : tab.speakEn, lang);
  };

  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-0 inset-x-0 z-40 bg-slate-950/95 backdrop-blur border-t border-slate-800 px-2 py-2"
    >
      <div className="max-w-md mx-auto grid grid-cols-4 gap-1.5">
        {NAV_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelectTab(tab)}
              className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-2xl transition active:scale-95 ${
                isActive
                  ? 'bg-emerald-500 text-slate-950 shadow-lg'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-white'
              }`}
            >
              <Icon className="w-6 h-6 mb-1" strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-xs font-extrabold tracking-tight">
                {isHindi ? tab.labelHi : tab.labelEn}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
