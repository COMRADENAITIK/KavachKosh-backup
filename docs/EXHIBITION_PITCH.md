# KavachKosh — 2-Minute Exhibition Pitch & Judge Q&A

---

## 2-Minute Live Demo Script

### 0:00 – 0:20 | The Hook & Language-First Onboarding
> "Every year, millions of India's informal workers lose earned wages and welfare entitlements because agreements are purely verbal, receipts are paper scraps, and legal forms are in English. Meet **KavachKosh** — a voice-first, offline-capable PWA built on a ₹0 stack.
> Notice the very first screen: **Hindi or English voice first** — no reading required. I log in with my mobile number, a **SHA-256 hashed 4-digit PIN**, and 2-step check."

### 0:20 – 0:50 | Verbal Contract Vault + SHA-256 Proof
> "At the construction site, the worker taps one giant button and records the contractor's verbal promise — *'₹700 a day, 15 days of masonry at Sector 62.'*
> Gemini Flash extracts structured terms immediately — and if the site has zero signal, our **Offline Demo** mode activates honestly (shown right in the header pill). Instantly, the browser's **Web Crypto API** seals the audio bytes, JSON terms, and timestamp into a **tamper-evident SHA-256 proof hash** saved in IndexedDB."

### 0:50 – 1:20 | Daily Wage Ledger & Theft Detection
> "Each evening, the worker logs what they actually received and confirms with their PIN. Suppose the contractor promised ₹700, but only pays ₹500. KavachKosh flags an instant **₹200 Wage Theft Alert** with a spoken warning and a **1-tap 'File Claim'** button."

### 1:20 – 1:45 | Bilingual Claim Router & Welfare Matcher
> "One tap routes the dispute to the **Assistant Labour Commissioner / Samadhan Portal**, drafts formal **Hindi + English** complaint letters, and downloads a ready-to-submit **PDF Claim Dossier** stamped with the original SHA-256 contract hash.
> On the **Schemes** tab, five taps match the worker to **10 verified government schemes** — e-Shram, Ayushman Bharat, BOCW, ONORC, PM-SYM — each with a spoken audio guide."

### 1:45 – 2:00 | Worker Privacy Control & Close
> "And workers own their data: inside Settings, **'Delete My Data / मेरा डेटा हटाएँ'** permanently wipes IndexedDB and local session state with one confirmation. Zero server cost, works on ₹6,000 phones, and works in Airplane Mode. Thank you!"

---

## Top 8 Tough Judge Questions & Crisp Answers

### 1. "Construction sites and rural areas often have zero internet. Does this break offline?"
**Answer:** No. KavachKosh is built **offline-first** as an installable PWA (Workbox precaching + IndexedDB via `idb`). Verbal audio capture, Web Crypto SHA-256 proof hashing, PIN verification, daily wage logging, welfare scheme matching (`schemes.json`), and `jspdf` claim PDF export all run **100% locally in Airplane Mode**, queuing cloud sync to Supabase for when connectivity returns.

### 2. "What if the contractor refuses to speak into the worker's phone?"
**Answer:** Two practical field workflows (documented in `docs/FAH.txt`):
1. **Group Briefing Mode:** The worker switches to **"समूह ब्रीफिंग / Group Briefing"** and records during morning site roll-call when the contractor addresses multiple workers at once — zero confrontation.
2. **Evidence Fallback:** Even without contractor audio, the worker can log daily attendance, upload photos of site muster rolls/handwritten slips on the **Claims** tab, and build a timestamped wage-log trail.

### 3. "Is a browser-generated SHA-256 hash legally valid in an Indian labour court?"
**Answer:** Under **Section 63 of the Bharatiya Sakshya Adhiniyam (BSA), 2023** (replacing Section 65B of the Indian Evidence Act), electronic records and their cryptographic hash values are recognized as corroborative proof of integrity (showing audio + terms existed at timestamp *T* and were not altered afterward). KavachKosh pairs the hash with the **original audio recording, structured terms, and a formal bilingual complaint letter** addressed to the **Assistant Labour Commissioner (ALC)** under the Payment of Wages Act / Code on Wages.

### 4. "How do you protect worker privacy, PINs, and database access?"
**Answer:**
- **Zero plaintext PINs:** Worker 4-digit PINs are salted and hashed with **Web Crypto SHA-256** (`hashPin` / `verifyPin`) before ever touching `localStorage`, and verified via constant-time comparison before logging wages.
- **Right to Erasure:** Workers have an explicit **"Delete My Data / मेरा डेटा हटाएँ"** control in Settings that wipes IndexedDB and session state.
- **Database RLS:** `supabase/schema.sql` ships with strict **Row Level Security** (`auth.uid() = worker_id` across `workers`, `contracts`, `wage_logs`, `claims`, and user-scoped `contract-audio` storage paths) alongside clearly separated exhibition-demo policies.

### 5. "How can this stay at ₹0 cost if thousands of workers adopt it?"
**Answer:** Heavy compute runs **on the worker's own device** (IndexedDB storage, Web Crypto SHA-256, Web Speech TTS/STT, and `jspdf` PDF generation cost **₹0** per user). Only optional cloud sync and AI extraction hit free-tier services (Vercel static hosting, Supabase free tier, and Gemini Flash free tier with automatic key failover and deterministic offline fallback).

### 6. "Many informal workers have limited literacy and ₹6,000 Android phones. Can they actually use this?"
**Answer:** Yes. Every card carries a **Speaker button** that reads instructions and outcomes aloud in Hindi or English, the UI uses **44–64px high-contrast tap targets**, numbers (`₹700`) are the visual hero, and the app is strictly **360px mobile-first** with zero complex forms.

### 7. "What stops a worker from recording a fake audio clip to frame a contractor?"
**Answer:** A SHA-256 hash proves **integrity from the moment of recording** (neither side can silently alter the terms later), not automatic guilt. Labour Commissioners verify claims using corroborating context — attendance logs, muster roll photos, group-briefing witnesses, UPI receipts, and site metadata — all organized cleanly inside our PDF dossier.

### 8. "What happens if Gemini AI hallucinates, mishears a regional Hindi dialect, or hits rate limits?"
**Answer:**
1. **Transparency & Editability:** Extracted terms are always shown visually and read aloud to the worker right after recording, with a **1-tap Redo** option.
2. **Resilient Failover:** `geminiService.js` tries `gemini-2.5-flash` → `gemini-2.0-flash`, fails over automatically from `VITE_GEMINI_API_KEY` to `VITE_GEMINI_API_KEY_BACKUP`, and degrades gracefully to **Offline Demo Mode** — which the header badge honestly labels instead of faking live AI.
