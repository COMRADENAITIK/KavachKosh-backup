import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Fingerprint,
  Lock,
  ShieldCheck,
  Smartphone,
  Volume2,
} from 'lucide-react';
import PinPad from '../../components/PinPad';
import { Button, Card, Pill } from '../../components/ui';
import { useVoice } from '../../hooks/useVoice';
import { L } from '../../components/lib/i18n';
import { hasPublicAsset } from '../../components/lib/mediaAssets';
import { generatePinSalt, hashPin } from '../../services/cryptoProof';
import { sanitizePhone } from '../../services/sanitize';

const DEMO_OTP = '1234';
const DEMO_PHONE = '9876543210';

/**
 * Onboarding: language first (because a worker must hear the app before
 * trusting it), then phone + 4-digit PIN + demo OTP 1234, with an optional
 * fingerprint shortcut that always falls back to the PIN.
 */
export default function OnboardingAuth({ lang, setLang, onAuthed }) {
  const { speak } = useVoice();
  const [screen, setScreen] = useState('lang');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [otp, setOtp] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [heroVideoErr, setHeroVideoErr] = useState(() => !hasPublicAsset('hero-loop.mp4'));
  const [shieldErr, setShieldErr] = useState(() => !hasPublicAsset('hero-shield.png'));
  const [workersErr, setWorkersErr] = useState(() => !hasPublicAsset('onboarding-workers.png'));
  const spokenOnce = useRef('');

  const say = useCallback(
    (key, text) => {
      if (!text || spokenOnce.current === key) return;
      spokenOnce.current = key;
      speak(text, lang);
    },
    [lang, speak]
  );

  useEffect(() => {
    if (screen === 'lang') {
      say('welcome', L(lang, 'कवचकोष में आपका स्वागत है। अपनी भाषा चुनें।', 'Welcome to KavachKosh. Choose your language.'));
    }
    if (screen === 'phone') {
      say('phone', L(lang, 'अपना दस अंकों का मोबाइल नंबर डालें।', 'Enter your ten digit mobile number.'));
    }
    if (screen === 'pin') {
      say('pin', L(lang, 'चार अंकों का गुप्त पिन डालें।', 'Enter your four digit secret PIN.'));
    }
    if (screen === 'otp') {
      say('otp', L(lang, 'डेमो ओटीपी एक दो तीन चार है।', 'The demo OTP is one two three four.'));
    }
  }, [screen, lang, say]);

  const chooseLanguage = (next) => {
    setLang(next);
    spokenOnce.current = '';
    speak(
      next === 'hi-IN'
        ? 'हिन्दी चुनी गई। आगे बढ़ने के लिए नीचे वाले बटन को दबाएं।'
        : 'English selected. Tap the button below to continue.',
      next
    );
    setScreen('phone');
  };

  const submitPhone = () => {
    const cleanPhone = sanitizePhone(phone);
    if (cleanPhone.length !== 10) {
      setNotice(L(lang, '10 अंकों का नंबर डालें।', 'Enter a 10 digit number.'));
      return;
    }
    setPhone(cleanPhone);
    setNotice('');
    setScreen('pin');
  };

  const submitPin = () => {
    if (pin.length !== 4) {
      setNotice(L(lang, '4 अंकों का पिन डालें।', 'Enter a 4 digit PIN.'));
      return;
    }
    setNotice('');
    setScreen('otp');
  };

  const submitOtp = async () => {
    if (otp !== DEMO_OTP) {
      setNotice(L(lang, 'गलत ओटीपी। डेमो ओटीपी 1234 है।', 'Wrong OTP. The demo OTP is 1234.'));
      return;
    }
    setBusy(true);
    setNotice('');
    try {
      const salt = generatePinSalt();
      const pinHash = await hashPin(pin, salt);
      speak(L(lang, 'खाता खुल गया।', 'Account unlocked.'), lang);
      onAuthed?.({
        phone,
        preferred_language: lang,
        name: '',
        pin_hash: pinHash,
        pin_salt: salt,
      });
    } catch {
      setNotice(
        L(
          lang,
          'पिन सुरक्षित करने में समस्या आई। फिर से कोशिश करें।',
          'Could not secure your PIN. Please try again.'
        )
      );
    } finally {
      setBusy(false);
    }
  };

  const tryFingerprint = async () => {
    setBusy(true);
    setNotice('');
    try {
      const available =
        typeof window !== 'undefined' &&
        window.PublicKeyCredential &&
        (await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable?.());
      if (!available) throw new Error('no_platform_authenticator');

      const challenge = crypto.getRandomValues(new Uint8Array(32));
      await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: { name: 'KavachKosh', id: window.location.hostname },
          user: {
            id: crypto.getRandomValues(new Uint8Array(16)),
            name: phone || 'worker',
            displayName: L(lang, 'श्रमिक', 'Worker'),
          },
          pubKeyCredParams: [
            { type: 'public-key', alg: -7 },
            { type: 'public-key', alg: -257 },
          ],
          authenticatorSelection: {
            authenticatorAttachment: 'platform',
            userVerification: 'required',
          },
          timeout: 60000,
        },
      });
      speak(L(lang, 'फिंगरप्रिंट सत्यापित।', 'Fingerprint verified.'), lang);
      onAuthed?.({ phone, preferred_language: lang, name: '' });
    } catch {
      setNotice(
        L(
          lang,
          'फिंगरप्रिंट नहीं मिला — 4 अंकों का पिन डालें।',
          'Fingerprint unavailable — enter your 4 digit PIN.'
        )
      );
      setScreen('pin');
    } finally {
      setBusy(false);
    }
  };

  if (screen === 'lang') {
    return (
      <div className="flex min-h-screen flex-col bg-canvas px-4 pb-5 pt-6">
        <div className="flex flex-col items-center text-center">
          <span className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-white text-saffron shadow-card ring-1 ring-line/70">
            {!heroVideoErr ? (
              <video
                src="/assets/hero-loop.mp4"
                poster={!shieldErr ? '/assets/hero-shield.png' : undefined}
                autoPlay
                loop
                muted
                playsInline
                aria-label={L(lang, 'कवचकोष सुरक्षा ढाल', 'KavachKosh shield')}
                onError={() => setHeroVideoErr(true)}
                className="h-full w-full object-cover"
              />
            ) : !shieldErr ? (
              <img
                src="/assets/hero-shield.png"
                alt={L(lang, 'कवचकोष सुरक्षा ढाल', 'KavachKosh shield')}
                onError={() => setShieldErr(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center bg-ink text-saffron">
                <ShieldCheck size={30} strokeWidth={2.4} />
              </span>
            )}
          </span>
          <h1 className="mt-3 text-[28px] font-black leading-none tracking-tight text-ink">
            कवचकोष
          </h1>
          <p className="mt-1 text-xs font-bold uppercase tracking-[0.22em] text-saffron-deep">
            KavachKosh
          </p>
          <p className="mt-2 max-w-[19rem] text-[14px] font-semibold leading-snug text-ink-soft">
            {L(lang, 'अपनी भाषा चुनें', 'Choose your language')}
          </p>
        </div>

        {!workersErr ? (
          <div className="mt-3.5 overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-line/70">
            <img
              src="/assets/onboarding-workers.png"
              alt={L(lang, 'सुरक्षित भारतीय श्रमिक', 'Protected Indian workers')}
              onError={() => setWorkersErr(true)}
              className="kk-img-outline aspect-[16/9] max-h-36 w-full object-cover"
            />
          </div>
        ) : null}

        <div className="mt-4 flex flex-1 flex-col gap-2.5">
          {[
            { code: 'hi-IN', big: 'हिन्दी', small: 'Hindi', greeting: 'नमस्ते! मैं कवचकोष हूँ। मैं आपकी मजदूरी का हिसाब रखूँगा।' },
            { code: 'en-IN', big: 'English', small: 'अंग्रेज़ी', greeting: 'Hello! I am KavachKosh. I will keep a record of your daily wages.' },
          ].map((option) => {
            const active = lang === option.code;
            return (
              <button
                key={option.code}
                type="button"
                onClick={() => chooseLanguage(option.code)}
                className={`kk-tap relative flex min-h-[96px] w-full items-center gap-4 rounded-card border-2 bg-white p-3.5 text-left shadow-card ${
                  active ? 'border-saffron ring-2 ring-saffron/25' : 'border-transparent'
                }`}
              >
                <span
                  className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${
                    active ? 'bg-saffron text-white' : 'bg-saffron-tint text-saffron-deep'
                  }`}
                >
                  <Volume2 size={26} strokeWidth={2.4} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-2xl font-black leading-tight text-ink">
                    {option.big}
                  </span>
                  <span className="mt-0.5 block text-xs font-semibold uppercase tracking-wider text-ink-soft">
                    {option.small}
                  </span>
                </span>
                {active ? (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-proof text-white">
                    <Check size={17} strokeWidth={3} />
                  </span>
                ) : (
                  <ArrowRight size={20} className="text-ink-soft" />
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-4 rounded-2xl bg-ink/5 p-3 text-center text-[12px] font-semibold leading-snug text-ink-soft">
          {L(
            lang,
            'बोलने के लिए कार्ड दबाएं · 100% मुफ़्त · बिना इंटरनेट भी चलेगा',
            'Tap a card to hear it · 100% free · works without internet'
          )}
        </div>
      </div>
    );
  }

  const stepIndex = screen === 'phone' ? 1 : screen === 'pin' ? 2 : 3;

  return (
    <div key={screen} className="kk-tab-enter flex min-h-screen flex-col bg-canvas px-4 pb-6 pt-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            setNotice('');
            if (screen === 'phone') setScreen('lang');
            if (screen === 'pin') setScreen('phone');
            if (screen === 'otp') setScreen('pin');
          }}
          className="kk-tap flex h-11 w-11 items-center justify-center rounded-full bg-white text-ink ring-1 ring-line"
          aria-label={L(lang, 'पीछे', 'Back')}
        >
          <ArrowLeft size={20} strokeWidth={2.5} />
        </button>
        <div className="flex items-center gap-1.5">
          {[1, 2, 3].map((step) => (
            <span
              key={step}
              className={`h-1.5 rounded-full transition-[width,background-color] duration-200 ${
                step === stepIndex ? 'w-7 bg-saffron' : step < stepIndex ? 'w-4 bg-proof' : 'w-4 bg-ink/15'
              }`}
            />
          ))}
        </div>
        <Pill tone="emerald">
          <ShieldCheck size={11} strokeWidth={3} />
          {L(lang, 'सुरक्षित', 'Secure')}
        </Pill>
      </div>

      <h1 className="mt-6 text-[26px] font-black leading-tight tracking-tight text-ink">
        {screen === 'phone'
          ? L(lang, 'मोबाइल नंबर', 'Mobile number')
          : screen === 'pin'
            ? L(lang, '4 अंकों का पिन', '4 digit PIN')
            : L(lang, 'ओटीपी जाँच', 'OTP check')}
      </h1>
      <p className="mt-1 text-sm font-semibold text-ink-soft">
        {screen === 'phone'
          ? L(lang, 'इसी नंबर पर आपका हिसाब सुरक्षित रहेगा।', 'Your wage record stays linked to this number.')
          : screen === 'pin'
            ? L(lang, 'हर भुगतान पिन से पक्का होगा।', 'Every payment is confirmed with this PIN.')
            : L(lang, 'डेमो ओटीपी 1234 है।', 'The demo OTP is 1234.')}
      </p>

      <div className="mt-5">
        {screen === 'phone' ? (
          <Card>
            <label htmlFor="kk-phone" className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">
              {L(lang, 'मोबाइल नंबर', 'Mobile number')}
            </label>
            <div className="mt-2 flex items-center gap-2 rounded-2xl bg-canvas px-3 ring-1 ring-line focus-within:ring-2 focus-within:ring-saffron">
              <span className="text-base font-extrabold text-ink-soft">+91</span>
              <input
                id="kk-phone"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="98765 43210"
                value={phone}
                maxLength={10}
                onChange={(event) => {
                  setPhone(sanitizePhone(event.target.value));
                  setNotice('');
                }}
                className="h-16 w-full bg-transparent text-2xl font-black tracking-[0.06em] text-ink outline-none placeholder:font-bold placeholder:text-ink/25"
              />
              <Smartphone size={20} className="text-ink-soft" />
            </div>
            <button
              type="button"
              onClick={() => setPhone(DEMO_PHONE)}
              className="kk-tap mt-1 inline-flex min-h-11 items-center px-1 text-[12px] font-bold text-saffron-deep underline decoration-dotted"
            >
              {L(lang, 'डेमो नंबर भरें (9876543210)', 'Fill demo number (9876543210)')}
            </button>
          </Card>
        ) : null}

        {screen === 'pin' ? (
          <Card>
            <div className="mb-3 flex items-center gap-2 text-ink-soft">
              <Lock size={16} strokeWidth={2.6} />
              <span className="text-xs font-bold uppercase tracking-wide">
                {L(lang, 'पिन डालें', 'Enter PIN')}
              </span>
            </div>
            <PinPad value={pin} onChange={(next) => { setPin(next); setNotice(''); }} lang={lang} />
          </Card>
        ) : null}

        {screen === 'otp' ? (
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-ink-soft">
                {L(lang, '2-चरण जाँच', '2-step check')}
              </span>
              <Pill tone="saffron">OTP 1234</Pill>
            </div>
            <PinPad value={otp} onChange={(next) => { setOtp(next); setNotice(''); }} lang={lang} />
          </Card>
        ) : null}
      </div>

      {notice ? (
        <p className="mt-3 rounded-xl bg-alert-tint px-3 py-2 text-[13px] font-bold text-alert">
          {notice}
        </p>
      ) : null}

      <div className="mt-auto pt-5">
        <Button
          tone="saffron"
          size="lg"
          iconRight={ArrowRight}
          onClick={
            screen === 'phone' ? submitPhone : screen === 'pin' ? submitPin : submitOtp
          }
          disabled={busy || (screen === 'phone' && phone.length !== 10) || (screen === 'pin' && pin.length !== 4) || (screen === 'otp' && otp.length !== 4)}
        >
          {screen === 'otp'
            ? L(lang, 'खाता खोलें', 'Unlock account')
            : L(lang, 'आगे बढ़ें', 'Continue')}
        </Button>

        <button
          type="button"
          onClick={tryFingerprint}
          disabled={busy}
          className="kk-tap mt-2.5 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white text-[15px] font-bold text-ink ring-1 ring-line disabled:opacity-50"
        >
          <Fingerprint size={22} strokeWidth={2.4} className="text-ink-soft" />
          {L(lang, 'फिंगरप्रिंट से खोलें', 'Unlock with fingerprint')}
        </button>

        <p className="mt-3 text-center text-[11px] font-semibold leading-snug text-ink-soft">
          {L(
            lang,
            'फिंगरप्रिंट न चले तो पिन हमेशा काम करेगा।',
            'If the fingerprint does not work, the PIN always will.'
          )}
        </p>
      </div>
    </div>
  );
}
