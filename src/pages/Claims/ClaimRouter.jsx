import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Camera,
  Check,
  Download,
  FileText,
  Image as ImageIcon,
  Landmark,
  Mic,
  MicOff,
  RotateCcw,
  ScanLine,
  Sparkles,
} from 'lucide-react';
import SpeakerButton from '../../components/SpeakerButton';
import { Button, Card, Pill, SectionHeading, Segmented, SkeletonCard } from '../../components/ui';
import { useVoice } from '../../hooks/useVoice';
import { inr, L } from '../../components/lib/i18n';
import { compressImage } from '../../components/lib/media';
import { hasPublicAsset } from '../../components/lib/mediaAssets';
import { scanDocumentAndDraftClaim } from '../../ai/geminiService';
import { downloadClaimPdf } from '../../services/pdfClaim';
import { saveClaimLocal } from '../../db/localStore';
import { sanitizeText, sanitizeWageAmount, validateImageUpload } from '../../services/sanitize';

/**
 * Claim router: photo of a wage slip + spoken grievance in, a routed, bilingual
 * claim letter out — addressed to the authority that can actually act on it.
 */
export default function ClaimRouter({ lang, contract, worker, pendingClaim, onAiMode, onClaim }) {
  const { speak, startListening, stopListening, isListening, sttSupported } = useVoice();
  const cameraRef = useRef(null);
  const uploadRef = useRef(null);
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [grievance, setGrievance] = useState('');
  const [processing, setProcessing] = useState(false);
  const [claim, setClaim] = useState(null);
  const [langTab, setLangTab] = useState(lang === 'hi-IN' ? 'hi' : 'en');
  const [error, setError] = useState('');
  const [pdfState, setPdfState] = useState('idle');
  const [sealErr, setSealErr] = useState(() => !hasPublicAsset('claim-seal.gif'));

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  useEffect(() => {
    setLangTab(lang === 'hi-IN' ? 'hi' : 'en');
  }, [lang]);

  useEffect(() => {
    if (!pendingClaim?.amount) return;
    const dayTextEn = pendingClaim.days === 1 ? '1 day' : `${pendingClaim.days || ''} days`;
    setGrievance(
      L(
        lang,
        `मेरी ${pendingClaim.days || ''} दिन की मजदूरी ${inr(pendingClaim.amount)} रुपये अभी तक नहीं मिली। ठेकेदार भुगतान नहीं कर रहा।`,
        `My wages of ${inr(pendingClaim.amount)} for ${dayTextEn} have not been paid. The contractor is refusing to pay.`
      )
    );
  }, [pendingClaim, lang]);

  const attachImage = async (file) => {
    if (!file) return;
    const check = validateImageUpload(file);
    if (!check.ok) {
      setError(
        check.reason === 'too_large'
          ? L(lang, 'फ़ोटो 10 MB से छोटी चुनें।', 'Please choose an image smaller than 10 MB.')
          : L(lang, 'केवल JPG, PNG या WebP फ़ोटो अपलोड करें।', 'Please upload a valid JPG, PNG, or WebP image.')
      );
      return;
    }
    setError('');
    const optimized = await compressImage(file);
    setImageFile(optimized);
    setPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(optimized);
    });
    setClaim(null);
    setPdfState('idle');
  };

  const toggleVoice = () => {
    if (isListening) {
      stopListening();
      return;
    }
    const started = startListening(lang, (text, isFinal) => {
      setGrievance((prev) => (isFinal ? `${prev ? `${prev} ` : ''}${text}` : text));
      if (isFinal) stopListening();
    });
    if (!started) {
      setError(
        L(
          lang,
          'इस ब्राउज़र में आवाज़ पहचान नहीं है। नीचे लिख दें।',
          'Voice typing is unavailable in this browser. Please type instead.'
        )
      );
    }
  };

  const draftClaim = useCallback(async () => {
    const cleanGrievance = sanitizeText(grievance, { maxLength: 1200 });
    if (!cleanGrievance && !imageFile) {
      setError(
        L(lang, 'फोटो खींचें या अपनी समस्या बोलें।', 'Take a photo or speak your problem.')
      );
      return;
    }
    setProcessing(true);
    setError('');
    try {
      let result;
      try {
        result = await scanDocumentAndDraftClaim(imageFile, cleanGrievance, lang);
      } catch {
        result = {
          extracted_fields: {
            employer_name: contract?.employer_name || 'Ramesh Verma (Contractor)',
            work_type: contract?.work_type || 'Construction Masonry',
            daily_wage_inr: contract?.daily_wage_inr || 700,
            days_unpaid: pendingClaim?.days || 6,
            amount_disputed_inr: pendingClaim?.amount || 4200,
            document_detected: 'Site attendance register (demo)',
          },
          claim_letter_en:
            'To, The Assistant Labour Commissioner. Subject: Non-payment of earned wages. I request recovery of my unpaid wages under the Payment of Wages Act.',
          claim_letter_hi:
            'सेवा में, सहायक श्रम आयुक्त। विषय: बकाया मजदूरी का भुगतान। मेरी मेहनत की मजदूरी दिलाने की कृपा करें।',
          target_authority: 'Assistant Labour Commissioner (ALC)',
          _meta: { mode: 'demo' },
        };
      }

      const record = {
        ...result,
        claim_type: 'wage_theft',
        worker_name: sanitizeText(worker?.name, { maxLength: 100, allowNewlines: false }),
        worker_phone: worker?.phone || '',
        employer_name: sanitizeText(contract?.employer_name || result?.extracted_fields?.employer_name, { maxLength: 120, allowNewlines: false }),
        work_type: sanitizeText(contract?.work_type, { maxLength: 100, allowNewlines: false }),
        location: sanitizeText(contract?.location, { maxLength: 120, allowNewlines: false }),
        grievance_text: cleanGrievance,
        amount_disputed_inr: sanitizeWageAmount(
          pendingClaim?.amount ?? result?.extracted_fields?.amount_disputed_inr ?? 0
        ),
        contract_client_id: contract?.client_id || null,
        contract_proof_hash: contract?.proof_hash || '',
        language: lang,
      };

      try {
        await saveClaimLocal(record);
      } catch {
        /* claim still renders from memory */
      }

      setClaim(record);
      onClaim?.(record);
      onAiMode?.(result?._meta?.mode === 'live' ? 'live' : 'demo');

      const spoken =
        lang === 'hi-IN'
          ? `दावा तैयार है। यह ${record.target_authority} को भेजा जाएगा। कुल ${record.amount_disputed_inr} रुपये का दावा।`
          : `Claim ready. It will be sent to ${record.target_authority}. Total claim of ${record.amount_disputed_inr} rupees.`;
      speak(spoken, lang);
    } catch {
      setError(L(lang, 'दावा नहीं बन पाया। दोबारा कोशिश करें।', 'Could not draft the claim. Please retry.'));
    } finally {
      setProcessing(false);
    }
  }, [grievance, imageFile, lang, contract, worker, pendingClaim, onAiMode, onClaim, speak]);

  const savePdf = () => {
    if (!claim) return;
    try {
      downloadClaimPdf(
        {
          client_id: claim.client_id,
          worker_name: claim.worker_name,
          worker_phone: claim.worker_phone,
          employer_name: claim.employer_name,
          work_type: claim.work_type,
          location: claim.location,
          amount_disputed_inr: claim.amount_disputed_inr,
          target_authority: claim.target_authority,
          grievance_text: claim.grievance_text,
          claim_letter_en: claim.claim_letter_en,
          claim_letter_hi: claim.claim_letter_hi,
          extracted_fields: claim.extracted_fields,
        },
        claim.contract_proof_hash || ''
      );
      setPdfState('done');
      speak(L(lang, 'पीडीएफ डाउनलोड हो गई।', 'PDF downloaded.'), lang);
    } catch {
      setPdfState('error');
      setError(
        L(lang, 'पीडीएफ नहीं बनी। फिर कोशिश करें।', 'PDF could not be generated. Please retry.')
      );
    }
  };

  const authority = claim?.target_authority || L(lang, 'श्रम आयुक्त कार्यालय', 'Labour Commissioner');
  const letterHi = claim?.claim_letter_hi || '';
  const letterEn = claim?.claim_letter_en || '';
  const activeLetter = langTab === 'hi' ? letterHi : letterEn;

  return (
    <div className="space-y-3.5 px-4 pb-4 pt-4">
      <Card className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-[22px] font-black leading-tight tracking-tight text-ink">
            {L(lang, 'दावा बनाएं', 'Build a claim')}
          </h1>
          <p className="mt-1 text-[13px] font-semibold leading-snug text-ink-soft">
            {L(
              lang,
              'कागज़ की फोटो खींचें या बोलकर अपनी बात कहें।',
              'Snap the paper, or just speak what happened.'
            )}
          </p>
        </div>
        <SpeakerButton
          lang={lang}
          text={L(
            lang,
            'कागज़ की फोटो खींचें या माइक दबाकर बोलें। फिर दावा तैयार करें।',
            'Photograph the paper or hold the mic and speak. Then build the claim.'
          )}
        />
      </Card>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => cameraRef.current?.click()}
          className="kk-tap flex min-h-[92px] flex-col items-center justify-center gap-1.5 rounded-card bg-white p-3 text-ink shadow-card ring-1 ring-line"
        >
          <Camera size={26} strokeWidth={2.3} className="text-saffron-deep" />
          <span className="text-[12px] font-extrabold leading-tight">
            {L(lang, 'फोटो खींचें', 'Take photo')}
          </span>
        </button>
        <button
          type="button"
          onClick={() => uploadRef.current?.click()}
          className="kk-tap flex min-h-[92px] flex-col items-center justify-center gap-1.5 rounded-card bg-white p-3 text-ink shadow-card ring-1 ring-line"
        >
          <ImageIcon size={26} strokeWidth={2.3} className="text-ink-soft" />
          <span className="text-[12px] font-extrabold leading-tight">
            {L(lang, 'गैलरी से चुनें', 'Choose file')}
          </span>
        </button>
      </div>

      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(event) => attachImage(event.target.files?.[0])}
      />
      <input
        ref={uploadRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => attachImage(event.target.files?.[0])}
      />

      {preview ? (
        <div className="relative overflow-hidden rounded-card ring-1 ring-line">
          <img src={preview} alt={L(lang, 'दस्तावेज़', 'Document')} className="h-40 w-full object-cover" />
          <button
            type="button"
            onClick={() => {
              setPreview('');
              setImageFile(null);
            }}
            className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-ink-deep/80 text-white backdrop-blur"
            aria-label={L(lang, 'फोटो हटाएं', 'Remove photo')}
          >
            <RotateCcw size={16} strokeWidth={2.6} />
          </button>
          <span className="absolute bottom-2 left-2 rounded-full bg-proof px-2 py-1 text-[10px] font-black uppercase tracking-wide text-white">
            {L(lang, 'तैयार', 'Attached')}
          </span>
        </div>
      ) : null}

      <Card>
        <SectionHeading
          lang={lang}
          hi="अपनी बात बोलें"
          en="Speak your grievance"
          icon={Mic}
          action={
            <Pill tone={isListening ? 'crimson' : 'neutral'}>
              {isListening ? L(lang, 'सुन रहे हैं', 'Listening') : L(lang, 'माइक', 'Mic')}
            </Pill>
          }
        />
        <div className="mt-2 rounded-2xl bg-canvas p-2 ring-1 ring-line focus-within:ring-2 focus-within:ring-saffron">
          <textarea
            value={grievance}
            onChange={(event) => setGrievance(event.target.value)}
            rows={3}
            placeholder={L(
              lang,
              'जैसे: ठेकेदार ने 6 दिन की मजदूरी नहीं दी…',
              'e.g. The contractor has not paid 6 days of wages…'
            )}
            className="w-full resize-none bg-transparent px-1.5 py-1 text-[14px] font-semibold leading-snug text-ink outline-none placeholder:text-ink/35"
          />
        </div>
        <button
          type="button"
          onClick={toggleVoice}
          disabled={!sttSupported && isListening}
          className={`kk-tap mt-2 flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl text-[14px] font-extrabold ${
            isListening ? 'bg-alert text-white' : 'bg-ink text-white'
          }`}
        >
          {isListening ? <MicOff size={19} strokeWidth={2.6} /> : <Mic size={19} strokeWidth={2.6} />}
          {isListening
            ? L(lang, 'सुनना बंद करें', 'Stop listening')
            : L(lang, 'बोलकर बताएं', 'Speak instead of typing')}
        </button>
      </Card>

      {processing ? (
        <SkeletonCard
          lang={lang}
          hi="AI दस्तावेज़ पढ़कर दावा लिख रहा है…"
          en="AI is reading the document and drafting your claim…"
          rows={3}
        />
      ) : null}

      {error ? (
        <div className="flex items-start gap-2 rounded-2xl bg-alert-tint px-3.5 py-3 text-[13px] font-bold leading-snug text-alert">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {!claim ? (
        <Button tone="saffron" icon={Sparkles} onClick={draftClaim} loading={processing} disabled={processing}>
          {L(lang, 'दावा तैयार करें', 'Draft the claim')}
        </Button>
      ) : null}

      {claim ? (
        <div className="kk-fade space-y-3">
          <div className="kk-seal-in rounded-card bg-ink p-4 text-white shadow-phone">
            <div className="flex items-start gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white/12">
                {!sealErr ? (
                  <img
                    src="/assets/claim-seal.gif"
                    alt=""
                    onError={() => setSealErr(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Building2 size={22} strokeWidth={2.4} className="text-saffron" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-black uppercase tracking-[0.16em] text-white/60">
                  {L(lang, 'दावा यहाँ जाएगा', 'Routed to')}
                </div>
                <div className="mt-0.5 text-[15px] font-extrabold leading-snug">{authority}</div>
              </div>
              <SpeakerButton
                lang={lang}
                tone="light"
                size="sm"
                text={L(lang, `यह दावा ${authority} को भेजा जाएगा।`, `This claim goes to ${authority}.`)}
              />
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2">
              <Landmark size={15} className="text-white/70" strokeWidth={2.6} />
              <span className="text-[11px] font-bold text-white/75">
                {L(lang, 'मजदूरी विवाद → श्रम आयुक्त', 'Wage dispute → Labour Commissioner')}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="min-w-0 rounded-card bg-alert-tint p-3 ring-1 ring-alert/25">
              <div className="text-[10px] font-black uppercase tracking-wide text-alert">
                {L(lang, 'दावा राशि', 'Claim amount')}
              </div>
              <div className="mt-0.5 truncate text-2xl font-black tabular-nums text-red-800">
                {inr(claim.amount_disputed_inr)}
              </div>
            </div>
            <div className="min-w-0 rounded-card bg-canvas p-3 ring-1 ring-line">
              <div className="text-[10px] font-black uppercase tracking-wide text-ink-soft">
                {L(lang, 'ठेकेदार', 'Employer')}
              </div>
              <div className="mt-0.5 truncate text-[13px] font-extrabold text-ink">
                {claim.employer_name || '—'}
              </div>
            </div>
          </div>

          <Card>
            <SectionHeading
              lang={lang}
              hi="दावे का नमूना"
              en="Claim preview"
              icon={FileText}
              action={<SpeakerButton lang={lang} text={activeLetter} size="sm" />}
            />
            <div className="mt-2">
              <Segmented
                lang={lang}
                value={langTab}
                onChange={setLangTab}
                options={[
                  { value: 'hi', icon: Landmark, hi: 'हिन्दी', en: 'Hindi' },
                  { value: 'en', icon: FileText, hi: 'अंग्रेज़ी', en: 'English' },
                ]}
              />
            </div>
            <pre className="kk-mono mt-2 max-h-56 overflow-y-auto whitespace-pre-wrap break-words rounded-2xl bg-canvas p-3 text-[11.5px] font-medium leading-relaxed text-ink ring-1 ring-line">
{activeLetter || L(lang, 'पत्र तैयार नहीं हुआ।', 'No letter was generated.')}
            </pre>
            {claim.extracted_fields ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {Object.entries(claim.extracted_fields)
                  .slice(0, 6)
                  .map(([key, value]) => {
                    const text = String(value ?? '');
                    const display = text.length > 36 ? `${text.slice(0, 34)}…` : text;
                    return (
                      <span
                        key={key}
                        className="rounded-lg bg-ink/6 px-2 py-1 text-[10px] font-bold text-ink-soft"
                      >
                        {key.replace(/_/g, ' ')}: {display}
                      </span>
                    );
                  })}
              </div>
            ) : null}
          </Card>

          <Button
            tone="emerald"
            icon={pdfState === 'done' ? Check : Download}
            onClick={savePdf}
          >
            {pdfState === 'done'
              ? L(lang, 'पीडीएफ डाउनलोड हुई', 'PDF downloaded')
              : L(lang, 'पीडीएफ दावा डाउनलोड करें', 'Download PDF claim')}
          </Button>

          <button
            type="button"
            onClick={() => {
              setClaim(null);
              setPdfState('idle');
            }}
            className="kk-tap flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white text-[13px] font-bold text-ink-soft ring-1 ring-line"
          >
            <ScanLine size={16} strokeWidth={2.6} />
            {L(lang, 'नया दावा बनाएं', 'Draft another claim')}
          </button>
        </div>
      ) : null}
    </div>
  );
}
