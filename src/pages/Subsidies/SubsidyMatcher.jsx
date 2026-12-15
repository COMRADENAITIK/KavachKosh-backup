import { useCallback, useMemo, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  ExternalLink,
  Gift,
  HandCoins,
  MapPin,
  Sparkles,
  TrendingUp,
  UserRound,
  Volume2,
} from 'lucide-react';
import SpeakerButton from '../../components/SpeakerButton';
import { Button, Card, Pill, SectionHeading, SkeletonCard, StatTile } from '../../components/ui';
import { useVoice } from '../../hooks/useVoice';
import { inr, isHindi, L } from '../../components/lib/i18n';
import schemes from '../../data/schemes.json';
import { matchWelfareSchemes } from '../../ai/geminiService';
import { sanitizeWageAmount } from '../../services/sanitize';

const OCCUPATIONS = [
  { value: 'construction', hi: 'मज़दूर', en: 'Construction' },
  { value: 'domestic', hi: 'घरेलू काम', en: 'Domestic' },
  { value: 'gig', hi: 'गिग/डिलीवरी', en: 'Gig' },
  { value: 'vendor', hi: 'ठेला', en: 'Vendor' },
  { value: 'agriculture', hi: 'खेती', en: 'Farm' },
  { value: 'driver', hi: 'ड्राइवर', en: 'Driver' },
];

function offlineMatch(profile) {
  const age = Number(profile.age) || 30;
  const income = Number(profile.monthly_income_inr) || 12000;
  return schemes
    .map((scheme) => {
      const eligibility = scheme.eligibility || {};
      let score = 52;
      if (age >= (eligibility.age_min ?? 0) && age <= (eligibility.age_max ?? 120)) score += 20;
      else score -= 35;
      if (eligibility.max_monthly_income_inr && income <= eligibility.max_monthly_income_inr) score += 14;
      if ((eligibility.occupations || []).includes(profile.occupation)) score += 16;
      if (scheme.id === 'onorc' && profile.migrant) score += 12;
      if (scheme.id === 'mgnrega' && !profile.rural) score -= 20;
      return {
        scheme_id: scheme.id,
        name_en: scheme.name_en,
        name_hi: scheme.name_hi,
        category: scheme.category,
        eligibility_score: Math.max(10, Math.min(98, score)),
        matched_reasons: [eligibility.summary_en || 'Unorganised worker'],
        spoken_explanation_hi: `${scheme.name_hi}: ${scheme.benefit_summary_hi} ज़रूरी कागज़: ${(scheme.documents_needed || []).join(', ')}।`,
        spoken_explanation_en: `${scheme.name_en}: ${scheme.benefit_summary_en} Documents: ${(scheme.documents_needed || []).join(', ')}.`,
        documents_needed: scheme.documents_needed || [],
        official_portal: scheme.official_portal,
        benefit_summary_en: scheme.benefit_summary_en,
        benefit_summary_hi: scheme.benefit_summary_hi,
      };
    })
    .sort((a, b) => b.eligibility_score - a.eligibility_score);
}

/**
 * Welfare matcher: a five-tap profile in, a ranked list of Indian schemes out,
 * each one playable out loud so reading is never the entry ticket.
 */
export default function SubsidyMatcher({ lang, contract, worker, onAiMode }) {
  const { speak } = useVoice();
  const defaultIncome = useMemo(() => {
    const wage = Number(contract?.daily_wage_inr || 0);
    return wage > 0 ? Math.min(25000, wage * 24) : 12000;
  }, [contract]);

  const [profile, setProfile] = useState({
    occupation: 'construction',
    age: 32,
    monthly_income_inr: defaultIncome,
    rural: false,
    migrant: true,
    state: 'Uttar Pradesh',
  });
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const setField = (key, value) => setProfile((prev) => ({ ...prev, [key]: value }));

  const findSchemes = useCallback(async () => {
    setLoading(true);
    setError('');
    const normalizedProfile = {
      ...profile,
      age: Math.max(14, Math.min(110, Number(profile.age) || 30)),
      monthly_income_inr: sanitizeWageAmount(profile.monthly_income_inr || 12000, { min: 0, max: 500000 }),
    };
    try {
      let payload;
      try {
        payload = await matchWelfareSchemes(normalizedProfile, schemes, lang);
      } catch {
        payload = { ranked_schemes: offlineMatch(normalizedProfile), _meta: { mode: 'demo' } };
      }
      const list = payload?.ranked_schemes?.length ? payload.ranked_schemes : offlineMatch(normalizedProfile);
      const enriched = list.map((item) => {
        const source = schemes.find((scheme) => scheme.id === item.scheme_id) || {};
        return {
          ...source,
          ...item,
          benefit_summary_en: item.benefit_summary_en || source.benefit_summary_en,
          benefit_summary_hi: item.benefit_summary_hi || source.benefit_summary_hi,
        };
      });
      setResults({
        list: enriched,
        summaryHi: payload?.summary_spoken_hi,
        summaryEn: payload?.summary_spoken_en,
        mode: payload?._meta?.mode || 'demo',
      });
      onAiMode?.(payload?._meta?.mode === 'live' ? 'live' : 'demo');
    } catch {
      setError(L(lang, 'योजनाएं नहीं मिल पाईं। दोबारा कोशिश करें।', 'Could not load schemes. Please retry.'));
    } finally {
      setLoading(false);
    }
  }, [profile, lang, onAiMode]);

  const summaryText = results
    ? isHindi(lang)
      ? results.summaryHi || `आपके लिए ${results.list.length} योजनाएं मिली हैं।`
      : results.summaryEn || `Found ${results.list.length} schemes for you.`
    : '';

  return (
    <div className="space-y-3.5 px-4 pb-4 pt-4">
      <Card className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-[22px] font-black leading-tight tracking-tight text-ink">
            {L(lang, 'सरकारी योजनाएं', 'Welfare schemes')}
          </h1>
          <p className="mt-1 text-[13px] font-semibold leading-snug text-ink-soft">
            {L(
              lang,
              'जिस पर आपका हक़ है, वो पैसा और बीमा यहाँ मिलेगा।',
              'The money and insurance you are entitled to, matched to you.'
            )}
          </p>
        </div>
        <SpeakerButton
          lang={lang}
          text={L(
            lang,
            'अपना काम चुनें और योजनाएं खोजें दबाएं। हर योजना को सुन भी सकते हैं।',
            'Pick your work and tap find schemes. Every scheme can be played out loud.'
          )}
        />
      </Card>

      <Card>
        <SectionHeading lang={lang} hi="आप क्या काम करते हैं?" en="What work do you do?" icon={Briefcase} />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {OCCUPATIONS.map((option) => {
            const active = profile.occupation === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setField('occupation', option.value)}
                className={`kk-tap min-h-12 rounded-xl px-3 text-[12.5px] font-extrabold ${
                  active
                    ? 'bg-ink text-white shadow-card'
                    : 'bg-ink/6 text-ink-soft ring-1 ring-line'
                }`}
              >
                {L(lang, option.hi, option.en)}
              </button>
            );
          })}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="rounded-2xl bg-canvas p-3 ring-1 ring-line">
            <span className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wide text-ink-soft">
              <UserRound size={11} strokeWidth={3} />
              {L(lang, 'उम्र', 'Age')}
            </span>
            <input
              inputMode="numeric"
              value={profile.age}
              onChange={(event) =>
                setField('age', event.target.value.replace(/\D/g, '').slice(0, 3) || '')
              }
              className="mt-0.5 w-full bg-transparent text-2xl font-black tabular-nums text-ink outline-none"
            />
          </label>
          <label className="rounded-2xl bg-canvas p-3 ring-1 ring-line">
            <span className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wide text-ink-soft">
              <HandCoins size={11} strokeWidth={3} />
              {L(lang, 'महीने की आय', 'Monthly income')}
            </span>
            <input
              inputMode="numeric"
              value={profile.monthly_income_inr}
              onChange={(event) =>
                setField('monthly_income_inr', event.target.value.replace(/\D/g, '').slice(0, 6) || '')
              }
              className="mt-0.5 w-full bg-transparent text-2xl font-black tabular-nums text-ink outline-none"
            />
          </label>
        </div>

        <div className="mt-2 flex gap-2">
          {[
            { key: 'migrant', hi: 'प्रवासी', en: 'Migrant', icon: MapPin },
            { key: 'rural', hi: 'गाँव', en: 'Rural', icon: MapPin },
          ].map((flag) => {
            const active = Boolean(profile[flag.key]);
            return (
              <button
                key={flag.key}
                type="button"
                onClick={() => setField(flag.key, !active)}
                aria-pressed={active}
                className={`kk-tap flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-2xl text-[12.5px] font-extrabold ${
                  active
                    ? 'bg-proof text-white'
                    : 'bg-white text-ink-soft ring-1 ring-line'
                }`}
              >
                {active ? <BadgeCheck size={15} strokeWidth={2.8} /> : <flag.icon size={15} strokeWidth={2.4} />}
                {L(lang, flag.hi, flag.en)}
              </button>
            );
          })}
        </div>

        <div className="mt-3">
          <Button tone="saffron" icon={Sparkles} onClick={findSchemes} loading={loading} disabled={loading}>
            {L(lang, 'मेरी योजनाएं खोजें', 'Find my schemes')}
          </Button>
        </div>
      </Card>

      {loading ? (
        <SkeletonCard
          lang={lang}
          hi="आपके लिए योजनाएं खोज रहे हैं…"
          en="Matching schemes to your profile…"
          rows={3}
        />
      ) : null}

      {error ? (
        <p className="rounded-2xl bg-alert-tint px-3.5 py-3 text-[13px] font-bold text-alert">{error}</p>
      ) : null}

      {results ? (
        <>
          <Card className="kk-fade bg-ink text-white">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/12">
                <Gift size={22} strokeWidth={2.4} className="text-saffron" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-black uppercase tracking-[0.16em] text-white/60">
                  {L(lang, 'आपके लिए', 'Matched for you')}
                </div>
                <div className="mt-0.5 text-[26px] font-black leading-none tabular-nums">
                  {results.list.length}{' '}
                  <span className="text-[13px] font-bold text-white/70">
                    {L(lang, 'योजनाएं', 'schemes')}
                  </span>
                </div>
              </div>
              <SpeakerButton lang={lang} text={summaryText} tone="light" />
            </div>
            <div className="mt-3 flex gap-2">
              <div className="min-w-0 flex-1 rounded-xl bg-white/10 px-3 py-2">
                <div className="text-[10px] font-bold uppercase text-white/70">
                  {L(lang, 'सबसे ज़रूरी', 'Top pick')}
                </div>
                <div className="mt-0.5 truncate text-[12px] font-extrabold">
                  {L(lang, results.list[0]?.name_hi, results.list[0]?.name_en)}
                </div>
              </div>
              <div className="min-w-0 flex-1 rounded-xl bg-white/10 px-3 py-2">
                <div className="text-[10px] font-bold uppercase text-white/70">
                  {L(lang, 'मिलने की संभावना', 'Best match')}
                </div>
                <div className="mt-0.5 text-[12px] font-extrabold text-saffron">
                  {results.list[0]?.eligibility_score ?? 0}%
                </div>
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-2 gap-2">
            <StatTile
              label={L(lang, 'बीमा कवर तक', 'Insurance up to')}
              value={inr(500000)}
              sub="Ayushman / PMSBY"
              tone="emerald"
              icon={TrendingUp}
            />
            <StatTile
              label={L(lang, 'पेंशन', 'Pension')}
              value={inr(3000)}
              sub={L(lang, 'प्रति माह', 'per month')}
              tone="saffron"
              icon={HandCoins}
            />
          </div>

          <div className="space-y-2.5">
            {results.list.map((item) => {
              const title = isHindi(lang) ? item.name_hi : item.name_en;
              const benefit = isHindi(lang)
                ? item.benefit_summary_hi || item.spoken_explanation_hi
                : item.benefit_summary_en || item.spoken_explanation_en;
              const audio = isHindi(lang)
                ? item.spoken_explanation_hi || item.benefit_summary_hi
                : item.spoken_explanation_en || item.benefit_summary_en;
              const score = Math.max(0, Math.min(100, Number(item.eligibility_score) || 0));

              return (
                <Card key={item.scheme_id || item.id} className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-[14px] font-extrabold leading-tight text-ink">{title}</h3>
                      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-soft">
                        {(item.category || '').replace(/_/g, ' ')}
                      </p>
                    </div>
                    <Pill tone={score >= 70 ? 'emerald' : score >= 50 ? 'saffron' : 'neutral'}>
                      {score}%
                    </Pill>
                  </div>

                  <div className="h-1.5 overflow-hidden rounded-full bg-ink/10">
                    <div
                      className={`h-full rounded-full ${score >= 70 ? 'bg-proof' : score >= 50 ? 'bg-saffron' : 'bg-ink/30'}`}
                      style={{ width: `${score}%` }}
                    />
                  </div>

                  <p className="text-[12.5px] font-semibold leading-snug text-ink-soft">{benefit}</p>

                  {(item.documents_needed || []).length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {(item.documents_needed || []).slice(0, 4).map((doc) => (
                        <span
                          key={doc}
                          className="rounded-lg bg-canvas px-2 py-1 text-[10px] font-bold text-ink-soft ring-1 ring-line"
                        >
                          {doc}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => speak(audio, lang)}
                      className="kk-tap inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-saffron px-3 text-[13px] font-extrabold text-white shadow-lift"
                    >
                      <Volume2 size={17} strokeWidth={2.6} />
                      {L(lang, 'ऑडियो गाइड सुनें', 'Play audio guide')}
                    </button>
                    <a
                      href={item.official_portal || '#'}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={L(lang, 'सरकारी पोर्टल खोलें', 'Open official portal')}
                      className="kk-tap inline-flex min-h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-ink-soft ring-1 ring-line"
                    >
                      <ExternalLink size={17} strokeWidth={2.5} />
                    </a>
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      ) : null}

      {!results && !loading ? (
        <div className="rounded-2xl bg-ink/5 px-4 py-3 text-[12px] font-semibold leading-relaxed text-ink-soft">
          {L(
            lang,
            `${schemes.length} सरकारी योजनाएं तैयार हैं — ई-श्रम, आयुष्मान, मनरेगा, बीओसीडब्ल्यू, पीएम-एसवाईएम और बाकी।`,
            `${schemes.length} government schemes are loaded — e-Shram, Ayushman, MGNREGA, BOCW, PM-SYM and more.`
          )}
        </div>
      ) : null}

      <div className="flex items-center justify-center gap-1.5 pb-1 text-[11px] font-bold text-ink-soft">
        <ArrowRight size={12} strokeWidth={3} />
        {L(lang, 'हर योजना को सुनने के लिए स्पीकर दबाएं', 'Tap the speaker to hear any scheme')}
      </div>
    </div>
  );
}
