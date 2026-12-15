import { useEffect } from 'react';
import { ChevronRight, Loader2, X } from 'lucide-react';
import { L } from './lib/i18n';

/** White surface, soft civic-tech shadow, generous internal padding. */
export function Card({ className = '', children, as: Tag = 'section', ...rest }) {
  const hasCustomBg = /\bbg-/.test(className);
  return (
    <Tag
      className={`rounded-card ${hasCustomBg ? '' : 'bg-white'} p-4 shadow-card ring-1 ring-line/70 ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}

const BUTTON_TONES = {
  primary: 'bg-ink text-white shadow-card hover:bg-ink-deep',
  saffron: 'bg-saffron text-white shadow-lift hover:bg-saffron-deep',
  emerald: 'bg-proof text-white shadow-card hover:bg-emerald-700',
  danger: 'bg-alert text-white shadow-card hover:bg-red-700',
  quiet: 'bg-white text-ink ring-1 ring-line hover:bg-canvas',
  ghost: 'bg-transparent text-ink-soft hover:bg-white/70',
};

const BUTTON_SIZES = {
  sm: 'min-h-11 px-3 text-sm',
  md: 'min-h-14 px-4 text-base',
  lg: 'min-h-16 px-5 text-lg',
};

export function Button({
  tone = 'primary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  loading = false,
  className = '',
  children,
  ...rest
}) {
  return (
    <button
      type="button"
      className={`kk-tap inline-flex w-full items-center justify-center gap-2 rounded-2xl font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON_TONES[tone]} ${BUTTON_SIZES[size]} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 size={20} className="kk-spin" /> : Icon ? <Icon size={20} strokeWidth={2.4} /> : null}
      <span>{children}</span>
      {IconRight ? <IconRight size={20} strokeWidth={2.4} /> : null}
    </button>
  );
}

const PILL_TONES = {
  indigo: 'bg-ink/8 text-ink',
  saffron: 'bg-saffron-tint text-saffron-deep',
  emerald: 'bg-proof-tint text-emerald-700',
  crimson: 'bg-alert-tint text-alert',
  neutral: 'bg-slate-100 text-slate-600',
};

export function Pill({ tone = 'neutral', className = '', children }) {
  return (
    <span
      className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${PILL_TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/** Section header: bilingual title + optional trailing action. */
export function SectionHeading({ lang, hi, en, icon: Icon, action, className = '' }) {
  return (
    <div className={`flex items-center justify-between gap-3 ${className}`}>
      <div className="flex items-center gap-2">
        {Icon ? (
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-ink/8 text-ink">
            <Icon size={17} strokeWidth={2.4} />
          </span>
        ) : null}
        <h2 className="text-[15px] font-extrabold leading-tight text-ink">
          {L(lang, hi, en)}
        </h2>
      </div>
      {action}
    </div>
  );
}

/** Big-number tile: the ₹ figure is the hero, the label is support. */
export function StatTile({ label, value, sub, tone = 'indigo', icon: Icon, className = '' }) {
  const tones = {
    indigo: 'bg-white ring-line text-ink',
    emerald: 'bg-proof-tint ring-proof/20 text-emerald-800',
    saffron: 'bg-saffron-tint ring-saffron/25 text-amber-900',
    crimson: 'bg-alert-tint ring-alert/25 text-red-800',
  };
  return (
    <div className={`min-w-0 rounded-card p-2.5 sm:p-3.5 ring-1 ${tones[tone]} ${className}`}>
      <div className="flex items-center gap-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-wide opacity-80">
        {Icon ? <Icon size={13} strokeWidth={2.6} className="shrink-0" /> : null}
        <span className="truncate">{label}</span>
      </div>
      <div className="mt-1 truncate text-lg sm:text-2xl font-black leading-none tracking-tight tabular-nums">
        {value}
      </div>
      {sub ? <div className="mt-1 truncate text-[10.5px] sm:text-[11px] font-medium opacity-75">{sub}</div> : null}
    </div>
  );
}

/** Two-to-four option segmented switch with exhibition-sized targets. */
export function Segmented({ options, value, onChange, lang, className = '' }) {
  return (
    <div
      role="tablist"
      aria-label={L(lang, 'विकल्प चुनें', 'Choose an option')}
      className={`flex gap-1.5 rounded-2xl bg-ink/6 p-1.5 ${className}`}
    >
      {options.map((option) => {
        const active = option.value === value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={`kk-tap flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-xl px-2 text-[13px] font-bold leading-tight ${
              active
                ? 'bg-white text-ink shadow-card ring-1 ring-line'
                : 'text-ink-soft hover:bg-white/50'
            }`}
          >
            {Icon ? <Icon size={16} strokeWidth={2.5} /> : null}
            <span>{L(lang, option.hi, option.en)}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Bottom sheet — used for PIN entry and confirmations. */
export function Sheet({ open, onClose, title, children, lang }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button
        type="button"
        aria-label={L(lang, 'बंद करें', 'Close')}
        onClick={onClose}
        className="absolute inset-0 bg-ink-deep/45 backdrop-blur-[2px]"
      />
      <div className="kk-sheet relative w-full max-w-md rounded-t-3xl bg-canvas p-4 pb-5 shadow-phone">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-extrabold text-ink">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={L(lang, 'बंद करें', 'Close')}
            className="kk-tap flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink-soft ring-1 ring-line"
          >
            <X size={18} strokeWidth={2.5} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Inline "the AI is working" row with a bilingual label. */
export function WorkingRow({ lang, hi, en }) {
  return (
    <div className="flex items-center gap-2.5 rounded-2xl bg-ink/5 px-3.5 py-3 text-sm font-semibold text-ink">
      <Loader2 size={18} className="kk-spin shrink-0" />
      <span>{L(lang, hi, en)}</span>
    </div>
  );
}

/** Card-shaped skeleton loader shown while AI extracts terms, drafts claims, or scores schemes. */
export function SkeletonCard({ lang, hi, en, rows = 3 }) {
  return (
    <Card className="space-y-3" aria-busy="true" aria-live="polite">
      <div className="flex items-center gap-2.5 text-sm font-bold text-ink">
        <Loader2 size={18} className="kk-spin shrink-0 text-saffron-deep" />
        <span>{L(lang, hi, en)}</span>
      </div>
      <div className="kk-skeleton h-12 w-full rounded-xl" />
      <div className="grid grid-cols-2 gap-2">
        {Array.from({ length: Math.max(2, rows) }).map((_, idx) => (
          <div
            key={idx}
            className={`kk-skeleton h-9 rounded-xl ${idx === 2 ? 'col-span-2' : ''}`}
          />
        ))}
      </div>
    </Card>
  );
}

/** One-line link row with a chevron, used for authorities and portals. */
export function LinkRow({ icon: Icon, title, subtitle, href, onClick, className = '' }) {
  const inner = (
    <>
      {Icon ? (
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ink/8 text-ink">
          <Icon size={20} strokeWidth={2.4} />
        </span>
      ) : null}
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate text-sm font-bold text-ink">{title}</span>
        {subtitle ? (
          <span className="block truncate text-xs font-medium text-ink-soft">{subtitle}</span>
        ) : null}
      </span>
      <ChevronRight size={18} className="shrink-0 text-ink-soft" />
    </>
  );

  const classes = `kk-tap flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left ring-1 ring-line ${className}`;

  if (href) {
    return (
      <a className={classes} href={href} target="_blank" rel="noreferrer">
        {inner}
      </a>
    );
  }
  return (
    <button type="button" className={classes} onClick={onClick}>
      {inner}
    </button>
  );
}
