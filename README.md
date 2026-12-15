# KavachKosh

**Voice-first, offline-capable AI Progressive Web App (PWA) preventing informal labor wage theft and welfare leakage in India — built on a ₹0-budget stack.**

---

## Overview

Hundreds of millions of migrant and daily-wage workers lose rightful earnings and government welfare benefits due to unrecorded verbal contracts, literacy barriers, and complex grievance paperwork. **KavachKosh** gives workers a simple Hindi/English voice-first workflow that works both online (with Gemini Flash + Supabase sync) and **100% offline** (IndexedDB + Web Crypto SHA-256 + Offline Demo Mode):

1. **Language-First Onboarding & PIN Security**: Hindi/English voice-first onboarding (`hi-IN` / `en-IN`) with 10-digit mobile + 4-digit PIN hashed using salted **Web Crypto SHA-256** (`hashPin` / `verifyPin` — zero plaintext PIN storage).
2. **Verbal Contract Vault**: Records worker-employer verbal agreements, extracts structured wage terms via Gemini Flash (with automatic backup-key failover & Offline Demo fallback), and generates a tamper-evident **Web Crypto SHA-256** proof hash.
3. **Offline-First Wage Ledger**: Logs daily attendance, expected vs. paid wages, and payment mode in **IndexedDB** (`idb`), verifying entries against the worker's PIN hash and triggering instant **Wage Theft Alerts**.
4. **Document Scanner & Legal Claim Router**: Scans wage slips/muster rolls, drafts bilingual English & Hindi complaint letters, and exports a formal **PDF claim dossier** (`jspdf`) stamped with the contract's SHA-256 proof hash.
5. **Welfare Scheme Matcher & Data Control**: Evaluates worker eligibility against 10 verified Indian welfare schemes with spoken Hindi & English audio guides, plus a **"Delete My Data / मेरा डेटा हटाएँ"** control in Settings to wipe IndexedDB and local session state on demand.

---

## ₹0 Tech Stack

- **Frontend & PWA**: React 19, Vite 8, Tailwind CSS v4, `vite-plugin-pwa` (Workbox offline precaching), `lucide-react`
- **AI Engine**: `@google/genai` (Gemini Flash free tier, automatic primary → backup key failover, deterministic Offline Demo Mode)
- **Offline Storage & Proofs**: `idb` (IndexedDB), Browser Web Crypto API (`SHA-256`), `jspdf`
- **Backend & Storage (Free Tier)**: Supabase PostgreSQL + `contract-audio` storage bucket (`@supabase/supabase-js`)
- **Testing**: Vitest + `fake-indexeddb`

---

## Folder Tree

```text
KavachKosh/
├── .env.example                 # Template for Gemini & Supabase env variables
├── .gitignore                   # Strictly ignores .env, *.env, *.zip, screenshots/, node_modules/, dist/
├── index.html                   # PWA entry HTML
├── package.json                 # Dependencies & scripts (dev, build, preview, test)
├── package-lock.json
├── README.md
├── vite.config.js               # Vite + React + Tailwind v4 + VitePWA config
├── docs/
│   ├── DEMO_SCRIPTS.md          # 3 live Hindi verbal contract exhibition scripts
│   ├── EXHIBITION_PITCH.md      # 2-minute live pitch + top 8 tough judge Q&As
│   ├── FAH.txt                  # Problem statement & core solution notes
│   ├── QA_CHECKLIST.md          # Phone, laptop & Airplane Mode verification checklist
│   └── plans/                   # Team & member master plan PDFs
├── public/
│   ├── assets/                  # UI illustrations (hero-shield, onboarding-workers, voice-proof)
│   └── icon.svg                 # App & PWA manifest icon
├── supabase/
│   └── schema.sql               # Tables, contract-audio bucket, Demo RLS + Production auth.uid() RLS
├── tests/                       # Vitest unit & offline-engine suites
└── src/
    ├── App.jsx
    ├── index.css
    ├── main.jsx
    ├── ai/
    │   └── geminiService.js     # Verbal contract, claim drafting, scheme matching + failover
    ├── components/              # Shared UI components, i18n, and media helpers
    ├── data/
    │   └── schemes.json         # 10 verified Indian welfare schemes
    ├── db/
    │   └── localStore.js        # IndexedDB offline wrapper (contracts, wage_logs, claims)
    ├── hooks/                   # Voice & app hooks
    ├── pages/                   # Feature screens (Auth, ContractRecorder, Ledger, Claims, Subsidies)
    └── services/
        ├── cryptoProof.js       # Web Crypto SHA-256 contract proof hashing
        ├── pdfClaim.js          # jsPDF claim dossier generator
        └── supabaseClient.js    # Audio upload, record upserts, and offline sync
```

---

## School PC Quick Start (3 Commands)

> **Works immediately without `.env` keys!** If `.env` is absent or offline, KavachKosh automatically runs in **Offline Demo Mode** using local IndexedDB, Web Crypto SHA-256, `jspdf`, and deterministic bilingual AI fallbacks.

```bash
git clone https://github.com/comradenaitik/kavachkosh.git && cd kavachkosh
npm install
npm run dev
```

*(Optional)* To enable live Gemini AI & Supabase cloud sync, copy `.env.example` to `.env` and fill in `VITE_GEMINI_API_KEY`, `VITE_GEMINI_API_KEY_BACKUP`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY`.

---

## Scripts

- `npm run dev` — Start local Vite dev server
- `npm test` — Run Vitest unit & offline integration tests
- `npm run build` — Build production bundle + PWA Service Worker into `dist/`
- `npm run preview` — Preview production PWA build locally
