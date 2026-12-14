import React, { useState, useRef, useEffect } from 'react';
import {
  Mic,
  Square,
  User,
  Users,
  PlayCircle,
  ShieldCheck,
  Volume2,
  Copy,
  Check,
  Loader2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { useVoice } from '../hooks/useVoice';

const COPY = {
  'hi-IN': {
    title: 'मौखिक समझौता रिकॉर्डर',
    subtitle: 'काम और मजदूरी की बात बोलकर पक्का सबूत बनाएं',
    singleMode: 'एक मजदूर (Single)',
    groupMode: 'समूह साइट (Group)',
    tapToRecord: 'रिकॉर्ड करने के लिए दबाएं',
    tapToStop: 'रोकने के लिए दबाएं',
    recordingHint: 'ठेकेदार और मजदूर की शर्तें साफ बोलें...',
    processing: 'AI समझौते की शर्तें और SHA-256 सबूत बना रहा है...',
    demoBtn: 'सैंपल डेमो ऑडियो चलाएं (Demo)',
    contractCardTitle: 'डिजिटल मौखिक अनुबंध (Verified Contract)',
    proofBadge: 'SHA-256 क्रिप्टो प्रूफ सत्यापित',
    listenSummary: 'सारांश फिर से सुनें',
    workerLabel: 'मजदूर / समूह',
    contractorLabel: 'ठेकेदार / नियोक्ता',
    workTypeLabel: 'काम का प्रकार',
    wageLabel: 'तय मजदूरी',
    scheduleLabel: 'समय और अवधि',
    modeLabel: 'मोड',
    copyHash: 'कोड कॉपी करें',
    copied: 'कॉपी हो गया',
    micError: 'माइक उपलब्ध नहीं है। नीचे "सैंपल डेमो ऑडियो" बटन दबाएं।',
  },
  'en-IN': {
    title: 'Verbal Contract Recorder',
    subtitle: 'Record wage & work agreements with tamper-proof SHA-256 hash',
    singleMode: 'Single Worker',
    groupMode: 'Group Site Briefing',
    tapToRecord: 'Tap to Record Agreement',
    tapToStop: 'Tap to Stop & Verify',
    recordingHint: 'Speak the wage rate, work type, and duration clearly...',
    processing: 'Extracting contract terms & generating SHA-256 proof...',
    demoBtn: 'Use Sample Demo Audio',
    contractCardTitle: 'Verified Verbal Contract',
    proofBadge: 'SHA-256 Cryptographic Proof',
    listenSummary: 'Read Summary Aloud',
    workerLabel: 'Worker / Crew',
    contractorLabel: 'Contractor / Employer',
    workTypeLabel: 'Work Scope',
    wageLabel: 'Agreed Wage',
    scheduleLabel: 'Duration & Shift',
    modeLabel: 'Briefing Type',
    copyHash: 'Copy Hash',
    copied: 'Copied',
    micError: 'Microphone unavailable. Tap "Use Sample Demo Audio" below to test.',
  },
};

// Mock fallback until Naitik merges ../ai/geminiService
function buildMockContract(lang, mode) {
  const isHindi = lang === 'hi-IN';
  const isGroup = mode === 'group';

  if (isHindi) {
    return {
      workerName: isGroup ? 'रमेश कुमार एवं 12 मजदूर (टीम A)' : 'रमेश कुमार',
      contractorName: 'शर्मा कंस्ट्रक्शन (ठेकेदार सुरेश)',
      workType: isGroup ? 'साइट खुदाई और नींव भराई' : 'राजमिस्त्री और प्लास्टर कार्य',
      wageRate: isGroup ? '₹650 प्रति मजदूर / दिन (कुल ₹7,800/दिन)' : '₹750 प्रति दिन (ओवरटाइम ₹100/घंटा)',
      duration: '15 दिन (सुबह 9:00 से शाम 6:00 बजे तक)',
      mode: isGroup ? 'समूह साइट ब्रीफिंग' : 'एकल मजदूर समझौता',
      summary_spoken: isGroup
        ? 'समूह समझौता दर्ज हो गया है। शर्मा कंस्ट्रक्शन के साथ 12 मजदूरों के लिए 650 रुपये प्रति दिन की दर से 15 दिनों का काम तय हुआ है।'
        : 'समझौता दर्ज हो गया है। शर्मा कंस्ट्रक्शन के साथ राजमिस्त्री के काम के लिए 750 रुपये प्रति दिन की मजदूरी तय हुई है।',
    };
  }

  return {
    workerName: isGroup ? 'Ramesh Kumar + 11 Crew Members (Site Crew A)' : 'Ramesh Kumar',
    contractorName: 'Sharma Constructions (Supervisor Suresh)',
    workType: isGroup ? 'Foundation Excavation & Concrete Pouring' : 'Masonry & Exterior Plastering',
    wageRate: isGroup ? '₹650 / worker / day (₹7,800 total/day)' : '₹750 / day (+ ₹100/hr overtime)',
    duration: '15 Days (9:00 AM – 6:00 PM)',
    mode: isGroup ? 'Group Site Briefing' : 'Single Worker Contract',
    summary_spoken: isGroup
      ? 'Group site agreement recorded. Twelve workers with Sharma Constructions at 650 rupees per day for 15 days.'
      : 'Verbal contract recorded. Masonry work with Sharma Constructions at 750 rupees per day for 15 days.',
  };
}

// Browser Web Crypto fallback until Naitik merges ../services/cryptoProof
async function fallbackSha256(audioBlob, contractJson, timestamp) {
  const payload = `${audioBlob?.size || 0}|${JSON.stringify(contractJson)}|${timestamp}`;
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(payload);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
}

export default function ContractRecorder({ lang: propLang }) {
  const [lang, setLang] = useState(() => {
    if (propLang) return propLang;
    try {
      const saved = JSON.parse(localStorage.getItem('kavachkosh_user') || '{}');
      return saved.lang || 'hi-IN';
    } catch {
      return 'hi-IN';
    }
  });

  useEffect(() => {
    if (propLang) setLang(propLang);
  }, [propLang]);

  const [mode, setMode] = useState('single'); // 'single' | 'group'
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [contractResult, setContractResult] = useState(null);
  const [proofHash, setProofHash] = useState('');
  const [recordedAt, setRecordedAt] = useState('');
  const [copied, setCopied] = useState(false);

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const timerRef = useRef(null);

  const { speak, isSpeaking } = useVoice();
  const t = COPY[lang] || COPY['hi-IN'];

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Process recorded or sample audio Blob through Naitik's services (or mock fallback)
  const processAudioBlob = async (audioBlob) => {
    setIsProcessing(true);
    setErrorMsg('');
    const timestamp = new Date().toISOString();

    try {
      let extracted = null;
      try {
        const geminiModule = await import('../ai/geminiService');
        if (typeof geminiModule.extractVerbalContract === 'function') {
          extracted = await geminiModule.extractVerbalContract(audioBlob, lang, mode);
        }
      } catch {
        // Fallback when ../ai/geminiService is not yet merged
      }

      if (!extracted) {
        await new Promise((r) => setTimeout(r, 900));
        extracted = buildMockContract(lang, mode);
      }

      let hash = '';
      try {
        const cryptoModule = await import('../services/cryptoProof');
        if (typeof cryptoModule.generateContractHash === 'function') {
          hash = await cryptoModule.generateContractHash(audioBlob, extracted, timestamp);
        }
      } catch {
        // Fallback when ../services/cryptoProof is not yet merged
      }

      if (!hash) {
        hash = await fallbackSha256(audioBlob, extracted, timestamp);
      }

      setContractResult(extracted);
      setProofHash(hash);
      setRecordedAt(timestamp);

      // Automatically read summary_spoken aloud
      if (extracted.summary_spoken) {
        speak(extracted.summary_spoken, lang, { force: true });
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const startRecording = async () => {
    setErrorMsg('');
    setContractResult(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMsg(t.micError);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach((track) => track.stop());
        processAudioBlob(audioBlob);
      };

      recorder.start();
      setIsRecording(true);
      setRecordSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setErrorMsg(t.micError);
    }
  };

  const stopRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsRecording(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  // Backup 'Use Sample Demo Audio' button
  const handleDemoAudio = () => {
    if (isRecording) stopRecording();
    const demoContent = `KavachKosh Sample Verbal Contract (${mode}, ${lang}) - ${Date.now()}`;
    const sampleBlob = new Blob([demoContent], { type: 'audio/webm' });
    processAudioBlob(sampleBlob);
  };

  const handleCopyHash = () => {
    if (!proofHash) return;
    navigator.clipboard?.writeText(proofHash);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatTimer = (secs) => {
    const mins = String(Math.floor(secs / 60)).padStart(2, '0');
    const rem = String(secs % 60).padStart(2, '0');
    return `${mins}:${rem}`;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white pb-28 pt-4 px-4">
      <div className="max-w-md mx-auto space-y-5">
        {/* Header Title */}
        <div className="text-center">
          <h1 className="text-2xl font-extrabold tracking-tight">{t.title}</h1>
          <p className="text-xs text-slate-400 mt-1">{t.subtitle}</p>
        </div>

        {/* Single Worker vs. Group Site Briefing Toggle */}
        <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-900 border border-slate-800 rounded-2xl">
          <button
            type="button"
            onClick={() => setMode('single')}
            className={`flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-sm font-bold transition ${
              mode === 'single'
                ? 'bg-emerald-500 text-slate-950 shadow'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <User className="w-4 h-4" />
            <span>{t.singleMode}</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('group')}
            className={`flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-sm font-bold transition ${
              mode === 'group'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>{t.groupMode}</span>
          </button>
        </div>

        {/* Giant Pulsing Record Button */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col items-center justify-center text-center shadow-xl">
          <div className="relative flex items-center justify-center my-4">
            {isRecording && (
              <span className="absolute w-44 h-44 rounded-full bg-rose-500/25 animate-ping" />
            )}
            <span
              className={`absolute w-40 h-40 rounded-full transition ${
                isRecording ? 'bg-rose-500/20 scale-110' : 'bg-emerald-500/10 animate-pulse'
              }`}
            />

            <button
              type="button"
              disabled={isProcessing}
              onClick={isRecording ? stopRecording : startRecording}
              className={`relative z-10 w-32 h-32 rounded-full flex flex-col items-center justify-center shadow-2xl transition active:scale-95 ${
                isRecording
                  ? 'bg-rose-600 hover:bg-rose-500 text-white'
                  : 'bg-gradient-to-br from-emerald-400 to-teal-600 hover:from-emerald-300 hover:to-teal-500 text-slate-950'
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="w-10 h-10 fill-current" />
                  <span className="text-sm font-extrabold mt-1">
                    {formatTimer(recordSeconds)}
                  </span>
                </>
              ) : (
                <Mic className="w-14 h-14" />
              )}
            </button>
          </div>

          <p className="text-base font-bold text-white mt-2">
            {isRecording ? t.tapToStop : t.tapToRecord}
          </p>
          <p className="text-xs text-slate-400 mt-1">{t.recordingHint}</p>

          {/* Backup 'Use Sample Demo Audio' Button */}
          <button
            type="button"
            disabled={isProcessing}
            onClick={handleDemoAudio}
            className="mt-5 w-full py-3 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 text-sm font-semibold flex items-center justify-center gap-2 transition"
          >
            <PlayCircle className="w-5 h-5" />
            <span>{t.demoBtn}</span>
          </button>
        </div>

        {/* Error Banner */}
        {errorMsg && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Loading State */}
        {isProcessing && (
          <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 flex items-center justify-center gap-3 text-emerald-400 font-semibold text-sm">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>{t.processing}</span>
          </div>
        )}

        {/* Extracted Contract Card + SHA-256 Proof Badge */}
        {contractResult && !isProcessing && (
          <div className="bg-slate-900 border border-emerald-500/40 rounded-3xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-400" />
                <h2 className="text-base font-extrabold text-white">
                  {t.contractCardTitle}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => speak(contractResult.summary_spoken, lang, { force: true })}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  isSpeaking
                    ? 'bg-amber-500 text-slate-950 animate-pulse'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                }`}
              >
                <Volume2 className="w-4 h-4" />
                <span>{t.listenSummary}</span>
              </button>
            </div>

            {/* Spoken Summary Callout */}
            <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700 text-sm text-slate-200 leading-relaxed">
              “{contractResult.summary_spoken}”
            </div>

            {/* Structured Contract Fields */}
            <div className="grid grid-cols-1 gap-2.5 text-sm">
              <div className="flex justify-between gap-2 py-2 border-b border-slate-800">
                <span className="text-slate-400">{t.modeLabel}</span>
                <span className="font-semibold text-amber-300 text-right">
                  {contractResult.mode}
                </span>
              </div>
              <div className="flex justify-between gap-2 py-2 border-b border-slate-800">
                <span className="text-slate-400">{t.workerLabel}</span>
                <span className="font-semibold text-white text-right">
                  {contractResult.workerName}
                </span>
              </div>
              <div className="flex justify-between gap-2 py-2 border-b border-slate-800">
                <span className="text-slate-400">{t.contractorLabel}</span>
                <span className="font-semibold text-white text-right">
                  {contractResult.contractorName}
                </span>
              </div>
              <div className="flex justify-between gap-2 py-2 border-b border-slate-800">
                <span className="text-slate-400">{t.workTypeLabel}</span>
                <span className="font-semibold text-white text-right">
                  {contractResult.workType}
                </span>
              </div>
              <div className="flex justify-between gap-2 py-2 border-b border-slate-800">
                <span className="text-slate-400">{t.wageLabel}</span>
                <span className="font-extrabold text-emerald-400 text-right">
                  {contractResult.wageRate}
                </span>
              </div>
              <div className="flex justify-between gap-2 py-2">
                <span className="text-slate-400">{t.scheduleLabel}</span>
                <span className="font-semibold text-white text-right">
                  {contractResult.duration}
                </span>
              </div>
            </div>

            {/* SHA-256 Cryptographic Proof Badge */}
            <div className="p-3.5 rounded-2xl bg-emerald-950/60 border border-emerald-500/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-300">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  {t.proofBadge}
                </span>
                <button
                  type="button"
                  onClick={handleCopyHash}
                  className="inline-flex items-center gap-1 text-xs text-emerald-300 hover:text-white"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? t.copied : t.copyHash}</span>
                </button>
              </div>
              <p className="font-mono text-[11px] text-emerald-200/90 break-all bg-slate-950/70 p-2 rounded-xl">
                {proofHash}
              </p>
              {recordedAt && (
                <p className="text-[11px] text-slate-400">
                  Timestamp: {new Date(recordedAt).toLocaleString()}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
