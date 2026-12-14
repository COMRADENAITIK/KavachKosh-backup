import { useCallback, useEffect, useMemo, useState } from 'react';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import OnboardingAuth from './pages/Auth/OnboardingAuth';
import ContractRecorder from './pages/ContractRecorder';
import WageLedger from './pages/Ledger/WageLedger';
import ClaimRouter from './pages/Claims/ClaimRouter';
import SubsidyMatcher from './pages/Subsidies/SubsidyMatcher';
import { getContractsLocal, getWageLogsLocal } from './db/localStore';

const LANG_KEY = 'kavachkosh.lang';
const WORKER_KEY = 'kavachkosh.worker';

function readStored(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key, value) {
  try {
    if (value === null || value === undefined) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* private mode: the session still works, it just will not persist */
  }
}

/**
 * KavachKosh shell: a phone-width column that survives both a 6" exhibition
 * handset and a 15" laptop, holding the language + contract state every screen
 * shares.
 */
export default function App() {
  const [lang, setLang] = useState(() => readStored(LANG_KEY) || 'hi-IN');
  const [worker, setWorker] = useState(() => {
    const raw = readStored(WORKER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  });
  const [tab, setTab] = useState('record');
  const [contract, setContract] = useState(null);
  const [wageLogs, setWageLogs] = useState([]);
  const [aiMode, setAiMode] = useState('demo');
  const [pendingClaim, setPendingClaim] = useState(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [contracts, logs] = await Promise.all([getContractsLocal(), getWageLogsLocal()]);
        if (!alive) return;
        if (contracts?.length) setContract(contracts[0]);
        if (logs?.length) setWageLogs(logs);
      } catch {
        /* first run or blocked storage — start empty */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const changeLang = useCallback((next) => {
    setLang(next);
    writeStored(LANG_KEY, next);
  }, []);

  const toggleLang = useCallback(() => {
    changeLang(lang === 'hi-IN' ? 'en-IN' : 'hi-IN');
  }, [lang, changeLang]);

  const handleAuthed = useCallback(
    (profile) => {
      setWorker(profile);
      writeStored(WORKER_KEY, JSON.stringify(profile));
      if (profile?.preferred_language) changeLang(profile.preferred_language);
    },
    [changeLang]
  );

  const handleAddLog = useCallback((entry) => {
    const clientId =
      globalThis.crypto?.randomUUID != null
        ? `wage_${globalThis.crypto.randomUUID()}`
        : `wage_${Date.now()}`;
    setWageLogs((prev) => [{ ...entry, client_id: clientId, created_at: new Date().toISOString() }, ...prev]);
  }, []);

  const shortfall = useMemo(() => {
    const promised = wageLogs.reduce((sum, row) => sum + Number(row.expected_wage_inr || 0), 0);
    const paid = wageLogs.reduce((sum, row) => sum + Number(row.paid_wage_inr || 0), 0);
    return Math.max(0, promised - paid);
  }, [wageLogs]);

  const openClaim = useCallback((payload) => {
    setPendingClaim(payload || null);
    setTab('claims');
  }, []);

  const page = useMemo(() => {
    if (tab === 'ledger') {
      return (
        <WageLedger
          lang={lang}
          contract={contract}
          wageLogs={wageLogs}
          onAddLog={handleAddLog}
          onFileClaim={openClaim}
          onGoRecord={() => setTab('record')}
        />
      );
    }
    if (tab === 'claims') {
      return (
        <ClaimRouter
          lang={lang}
          contract={contract}
          worker={worker}
          pendingClaim={pendingClaim}
          onAiMode={setAiMode}
        />
      );
    }
    if (tab === 'subsidies') {
      return (
        <SubsidyMatcher
          lang={lang}
          contract={contract}
          worker={worker}
          onAiMode={setAiMode}
        />
      );
    }
    return (
      <ContractRecorder
        lang={lang}
        contract={contract}
        onContract={setContract}
        onAiMode={setAiMode}
        onGoLedger={() => setTab('ledger')}
      />
    );
  }, [tab, lang, contract, wageLogs, worker, pendingClaim, handleAddLog, openClaim]);

  if (!worker) {
    return (
      <div className="mx-auto min-h-screen w-full max-w-md bg-canvas kk-phone-frame">
        <OnboardingAuth lang={lang} setLang={changeLang} onAuthed={handleAuthed} />
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-canvas kk-phone-frame">
      <Header lang={lang} onToggleLang={toggleLang} aiMode={aiMode} worker={worker} />
      <main className="min-h-0 flex-1">{page}</main>
      <BottomNav tab={tab} onChange={setTab} lang={lang} alertCount={shortfall > 0 ? 1 : 0} />
    </div>
  );
}
