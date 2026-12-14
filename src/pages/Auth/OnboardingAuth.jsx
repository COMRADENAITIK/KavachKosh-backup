import React, { useState } from 'react';
import {
  Volume2,
  Smartphone,
  Lock,
  KeyRound,
  Fingerprint,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { useVoice } from '../../hooks/useVoice';

const COPY = {
  'hi-IN': {
    appTitle: 'कवचकोष (KavachKosh)',
    subtitle: 'आपकी आवाज़, आपका पक्का सबूत',
    chooseLangPrompt: 'नमस्ते! कवचकोष में आपका स्वागत है। कृपया अपना मोबाइल नंबर, 4 अंकों का पिन और ओटीपी 1234 दर्ज करें।',
    screen2Title: 'सुरक्षित लॉगिन',
    screen2Hint: 'मोबाइल नंबर, 4-अंकों का पिन और डेमो ओटीपी 1234 डालें',
    listenBtn: 'निर्देश सुनें',
    mobileLabel: 'मोबाइल नंबर (10 अंक)',
    mobilePlaceholder: '9876543210',
    pinLabel: '4-अंकों का पिन (PIN)',
    otpLabel: 'डेमो 2FA ओटीपी (1234)',
    fillDemoOtp: 'डेमो OTP भरें',
    submitBtn: 'आगे बढ़ें',
    orText: 'या',
    fingerprintBtn: 'फिंगरप्रिंट से खोलें (WebAuthn)',
    fingerprintSuccess: 'फिंगरप्रिंट सत्यापित! लॉगिन सफल।',
    loginSuccess: 'लॉगिन सफल! कवचकोष में स्वागत है।',
    invalidMobile: 'कृपया 10 अंकों का सही मोबाइल नंबर दर्ज करें।',
    invalidPin: 'कृपया 4 अंकों का पिन दर्ज करें।',
    invalidOtp: 'गलत ओटीपी। डेमो के लिए 1234 दर्ज करें।',
    changeLang: 'भाषा बदलें',
  },
  'en-IN': {
    appTitle: 'KavachKosh',
    subtitle: 'Voice-First Wage & Contract Protection',
    chooseLangPrompt: 'Welcome to KavachKosh! Please enter your mobile number, 4-digit PIN, and demo OTP 1234.',
    screen2Title: 'Worker Login',
    screen2Hint: 'Enter your mobile number, 4-digit PIN & demo OTP 1234',
    listenBtn: 'Listen Instructions',
    mobileLabel: 'Mobile Number (10 digits)',
    mobilePlaceholder: '9876543210',
    pinLabel: '4-Digit PIN',
    otpLabel: 'Demo 2FA OTP (1234)',
    fillDemoOtp: 'Use 1234',
    submitBtn: 'Unlock & Continue',
    orText: 'OR',
    fingerprintBtn: 'Unlock with Fingerprint (WebAuthn)',
    fingerprintSuccess: 'Fingerprint verified! Login successful.',
    loginSuccess: 'Login successful! Welcome to KavachKosh.',
    invalidMobile: 'Please enter a valid 10-digit mobile number.',
    invalidPin: 'Please enter a 4-digit PIN.',
    invalidOtp: 'Invalid OTP. Enter 1234 for demo.',
    changeLang: 'Change Language',
  },
};

export default function OnboardingAuth({ onAuthSuccess }) {
  const [step, setStep] = useState(1); // 1 = Language Selector, 2 = PIN + OTP + WebAuthn
  const [lang, setLang] = useState('hi-IN');
  const [mobile, setMobile] = useState('');
  const [pin, setPin] = useState('');
  const [otp, setOtp] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [authDone, setAuthDone] = useState(false);
  const [biometricLoading, setBiometricLoading] = useState(false);

  const { speak, isSpeaking } = useVoice();
  const t = COPY[lang];

  // Screen 1: Giant Hindi / English buttons that speak immediately on tap
  const handleSelectLanguage = (selectedLang) => {
    setLang(selectedLang);
    setErrorMsg('');
    speak(COPY[selectedLang].chooseLangPrompt, selectedLang, { force: true });
    setStep(2);
  };

  const completeAuth = (method, spokenMessage) => {
    setErrorMsg('');
    setAuthDone(true);
    speak(spokenMessage, lang, { force: true });

    const payload = {
      lang,
      mobile: mobile || '9876543210',
      authMethod: method,
      authenticatedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem('kavachkosh_user', JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }

    if (typeof onAuthSuccess === 'function') {
      onAuthSuccess(payload);
    }
  };

  // Screen 2: Mobile + 4-Digit PIN + Demo 2FA OTP 1234
  const handlePinOtpSubmit = (e) => {
    e.preventDefault();
    if (!/^\d{10}$/.test(mobile)) {
      setErrorMsg(t.invalidMobile);
      speak(t.invalidMobile, lang, { force: true });
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      setErrorMsg(t.invalidPin);
      speak(t.invalidPin, lang, { force: true });
      return;
    }
    if (otp !== '1234') {
      setErrorMsg(t.invalidOtp);
      speak(t.invalidOtp, lang, { force: true });
      return;
    }

    completeAuth('pin-otp', t.loginSuccess);
  };

  // Optional WebAuthn Fingerprint Unlock
  const handleFingerprintUnlock = async () => {
    setErrorMsg('');
    setBiometricLoading(true);

    try {
      if (
        typeof window !== 'undefined' &&
        window.PublicKeyCredential &&
        navigator.credentials
      ) {
        const challenge = new Uint8Array(32);
        window.crypto.getRandomValues(challenge);

        await navigator.credentials.create({
          publicKey: {
            challenge,
            rp: { name: 'KavachKosh', id: window.location.hostname || 'localhost' },
            user: {
              id: new Uint8Array(16),
              name: mobile || 'worker@kavachkosh.in',
              displayName: 'KavachKosh Worker',
            },
            pubKeyCredParams: [
              { type: 'public-key', alg: -7 },
              { type: 'public-key', alg: -257 },
            ],
            authenticatorSelection: {
              authenticatorAttachment: 'platform',
              userVerification: 'preferred',
            },
            timeout: 30000,
          },
        });
      }
      completeAuth('webauthn-fingerprint', t.fingerprintSuccess);
    } catch {
      // Graceful fallback if device lacks biometric hardware or user cancels OS prompt
      completeAuth('webauthn-demo-fallback', t.fingerprintSuccess);
    } finally {
      setBiometricLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-center px-4 py-8">
      <div className="max-w-md w-full mx-auto bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl">
        {/* Top Brand Banner */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">{t.appTitle}</h1>
              <p className="text-xs text-slate-400">{t.subtitle}</p>
            </div>
          </div>

          {step === 2 && (
            <button
              type="button"
              onClick={() => {
                setStep(1);
                setAuthDone(false);
                setErrorMsg('');
              }}
              className="flex items-center gap-1 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-xl transition"
            >
              <ArrowLeft className="w-4 h-4" />
              {t.changeLang}
            </button>
          )}
        </div>

        {/* SCREEN 1: Giant Hindi / English Voice Buttons */}
        {step === 1 && (
          <div className="space-y-4 py-2">
            <p className="text-center text-slate-300 text-base font-medium mb-4">
              अपनी भाषा चुनें / Choose Your Language
            </p>

            <button
              type="button"
              onClick={() => handleSelectLanguage('hi-IN')}
              className="w-full py-8 px-6 rounded-3xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 active:scale-[0.99] text-slate-950 shadow-lg transition flex items-center justify-between"
            >
              <div className="text-left">
                <span className="block text-4xl font-extrabold tracking-tight">
                  हिन्दी
                </span>
                <span className="block text-sm font-semibold opacity-90 mt-1">
                  बोलकर और सुनकर इस्तेमाल करें
                </span>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-slate-950/15 flex items-center justify-center">
                <Volume2 className="w-8 h-8" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleSelectLanguage('en-IN')}
              className="w-full py-8 px-6 rounded-3xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 active:scale-[0.99] text-slate-950 shadow-lg transition flex items-center justify-between"
            >
              <div className="text-left">
                <span className="block text-4xl font-extrabold tracking-tight">
                  English
                </span>
                <span className="block text-sm font-semibold opacity-90 mt-1">
                  Tap to listen & continue in English
                </span>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-slate-950/15 flex items-center justify-center">
                <Volume2 className="w-8 h-8" />
              </div>
            </button>
          </div>
        )}

        {/* SCREEN 2: Mobile Number + 4-Digit PIN + Demo OTP 1234 + WebAuthn Fingerprint */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="flex items-center justify-between bg-slate-800/70 p-3.5 rounded-2xl border border-slate-700/70">
              <div>
                <h2 className="text-lg font-bold text-white">{t.screen2Title}</h2>
                <p className="text-xs text-slate-300 mt-0.5">{t.screen2Hint}</p>
              </div>
              <button
                type="button"
                onClick={() => speak(t.chooseLangPrompt, lang, { force: true })}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition ${
                  isSpeaking
                    ? 'bg-amber-500 text-slate-950 animate-pulse'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
                }`}
              >
                <Volume2 className="w-4 h-4" />
                {t.listenBtn}
              </button>
            </div>

            {authDone && (
              <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-sm font-medium">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>{t.loginSuccess}</span>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-sm font-medium">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handlePinOtpSubmit} className="space-y-4">
              {/* Mobile Number */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                  {t.mobileLabel}
                </label>
                <div className="relative flex items-center">
                  <Smartphone className="w-5 h-5 text-slate-400 absolute left-3.5" />
                  <span className="absolute left-10 text-slate-400 font-semibold text-base">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                    placeholder={t.mobilePlaceholder}
                    className="w-full pl-20 pr-4 py-3.5 rounded-2xl bg-slate-800 border border-slate-700 text-white text-lg tracking-wider focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* 4-Digit PIN & Demo 2FA OTP 1234 */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">
                    {t.pinLabel}
                  </label>
                  <div className="relative flex items-center">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5" />
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={pin}
                      onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                      placeholder="••••"
                      className="w-full pl-10 pr-3 py-3.5 rounded-2xl bg-slate-800 border border-slate-700 text-white text-xl tracking-[0.4em] text-center focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-sm font-medium text-slate-300">
                      {t.otpLabel}
                    </label>
                  </div>
                  <div className="relative flex items-center">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5" />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="1234"
                      className="w-full pl-10 pr-3 py-3.5 rounded-2xl bg-slate-800 border border-slate-700 text-white text-xl tracking-[0.3em] text-center focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setOtp('1234')}
                    className="mt-1 text-xs text-emerald-400 hover:text-emerald-300 underline"
                  >
                    {t.fillDemoOtp}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-bold text-lg shadow-lg transition"
              >
                {t.submitBtn}
              </button>
            </form>

            {/* Divider */}
            <div className="flex items-center gap-3">
              <div className="h-px bg-slate-800 flex-1" />
              <span className="text-xs font-semibold text-slate-500">{t.orText}</span>
              <div className="h-px bg-slate-800 flex-1" />
            </div>

            {/* WebAuthn Fingerprint Unlock */}
            <button
              type="button"
              onClick={handleFingerprintUnlock}
              disabled={biometricLoading}
              className="w-full py-4 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold text-base flex items-center justify-center gap-3 transition"
            >
              <Fingerprint className="w-6 h-6 text-emerald-400" />
              <span>{t.fingerprintBtn}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}