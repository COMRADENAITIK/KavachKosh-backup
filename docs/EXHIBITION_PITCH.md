# KavachKosh (कवचकोष) — Exhibition Pitch, Poster Layout & Judge Q&A

**Tagline:** *Aapki Awaaz, Aapka Pakka Saboot* (Your Voice, Your Tamper-Proof Evidence)  
**Target:** ₹0-Budget Mobile-First AI PWA for India's 450M+ Informal Workers  

---

## 1. Two-Minute 4-Person Judge Pitch Script (120 Seconds Total)

### Speaker 1 — The Problem & Hook (0:00 – 0:30)
> "Good morning, judges. Over 90% of India's workforce—construction labourers, domestic helpers, and gig workers—work on verbal promises with zero written contracts. When a contractor refuses to pay or cuts wages at the end of the week, the worker has no proof. Existing legal apps fail them because they are built in English and require typing. We built **KavachKosh**—a ₹0-budget, voice-first Hindi and English Progressive Web App that turns a 10-second spoken agreement into cryptographic wage proof."

### Speaker 2 — Voice-First UI & Verbal Contract Demo (0:30 – 1:00)
> "Designed for low-literacy users, KavachKosh speaks every screen aloud in Hindi or English and unlocks with a simple 4-digit PIN or phone fingerprint. Watch how a worker uses it: they tap one giant button, speak the wage terms in Hindi—either for an individual or an entire group site briefing—and our AI extracts the worker name, contractor, scope, and daily wage, then speaks the summary back for confirmation."

### Speaker 3 — Tamper-Proof Hashing, Wage Theft Alerts & Legal Claims (1:00 – 1:30)
> "Immediately after recording, KavachKosh generates a **SHA-256 cryptographic hash** combining the audio, extracted contract JSON, and timestamp—proving the terms were never altered. In the Wage Ledger, if a contractor pays ₹500 instead of the agreed ₹750, our system flags a **Wage Theft Alert** and generates a ready-to-submit legal claim PDF, alongside matching the worker to 10 real government welfare schemes like e-Shram and PM-JAY."

### Speaker 4 — ₹0 Budget Architecture, Offline Mode & Impact (1:30 – 2:00)
> "Every component runs on a strict **₹0 budget**: browser-native Web Speech and Web Crypto APIs, free-tier Gemini AI, IndexedDB offline storage so it works in Airplane Mode on remote construction sites, and Vercel hosting. Judges, please scan the QR code on our standee to test KavachKosh live on your own phone right now."

---

## 2. Canva Exhibition Poster Layout (A2 / A1 Portrait)

Use a clean dark-navy (`#0F172A`) and emerald-green (`#10B981`) theme with large icons and minimal text so judges can read it from 6 feet away:

* **Top Header Banner:**
  * **Title:** KAVACHKOSH (कवचकोष)
  * **Subtitle:** Voice-First AI Wage & Welfare Shield for Informal Workers
* **Block 1 (Top Left): The Crisis**
  * 450M+ informal workers in India rely on verbal wage deals.
  * Wage theft & unpaid overtime go unreported due to zero written proof and literacy barriers.
* **Block 2 (Top Right): 5 Integrated Modules**
  1. **Voice Onboarding:** Giant Hindi/English tap-to-speak UI + PIN/Fingerprint.
  2. **1-Tap Verbal Contract Recorder:** Single & Group briefing modes + AI term extraction.
  3. **SHA-256 Crypto Proof:** Tamper-evident digital fingerprint of every agreement.
  4. **Wage Ledger & Claim PDF:** Automatic shortfall detection + instant labour notice PDF.
  5. **Welfare Matcher:** Eligibility matching across 10 real Indian government schemes.
* **Block 3 (Bottom Left): ₹0-Budget Tech Stack**
  * **Frontend & Offline:** React PWA + Tailwind CSS + IndexedDB (works in Airplane Mode).
  * **Voice & Crypto:** Free Browser Web Speech API (`hi-IN` / `en-IN`) + Web Crypto SHA-256.
  * **AI & Cloud:** Free-tier Gemini API + Supabase + Vercel.
* **Block 4 (Bottom Right): Social Impact & Live QR**
  * Empowers low-literacy workers without middlemen or fees.
  * **[Place Large QR Code Here]** — *"Scan to Test Live on Your Phone"*

---

## 3. Answers to 8 Tough Judge Questions

1. **Q: How does voice recognition work in a noisy construction site or exhibition hall?**  
   **A:** KavachKosh supports short, focused 10–15 second recordings close to the phone mic, reads back the extracted summary aloud so the worker can verify accuracy immediately, and includes a built-in Demo Audio fallback for noisy booth demonstrations.
2. **Q: Construction sites often have zero mobile internet. Does the app break offline?**  
   **A:** No. KavachKosh is an offline-first Progressive Web App. Contracts, audio blobs, SHA-256 hashes, and wage logs save locally in browser storage (`IndexedDB`/`localStorage`) even in Airplane Mode, and sync automatically when connectivity returns.
3. **Q: Is a verbal recording with a SHA-256 hash legally admissible in India?**  
   **A:** Under Indian evidence law (including the Bharatiya Sakshya Adhiniyam), electronic records and audio recordings are admissible when integrity is proven. Our SHA-256 hash proves the audio and extracted terms have not been tampered with since the timestamp of creation, giving labour officers and legal aid clinics verifiable corroborating evidence.
4. **Q: What if a worker cannot read English or Hindi text at all?**  
   **A:** Every critical action uses large color-coded icons and automatic Text-to-Speech (`hi-IN` / `en-IN`). Workers can select their language by tapping a button that speaks to them, record with one tap, and hear their contract terms read back aloud.
5. **Q: How is this genuinely ₹0 budget if it uses AI?**  
   **A:** Speech-to-text, text-to-speech, audio recording, biometric WebAuthn, and SHA-256 hashing all run 100% locally inside the user's browser at zero server cost. Structured term extraction uses Google Gemini's free tier with graceful local fallback rules if rate limits are hit.
6. **Q: What prevents a worker from faking a contract without the contractor's consent?**  
   **A:** In real deployment, both parties speak in the same 15-second recording (especially in **Group Site Briefing** mode where the supervisor states the terms to the crew), and the worker logs their registered mobile number and timestamped hash at the job site.
7. **Q: Why include 10 welfare schemes inside a wage contract app?**  
   **A:** Informal workers lose out on thousands of rupees in benefits like ₹5 lakh health cover (Ayushman Bharat) or ₹2 lakh accident insurance (e-Shram / PMSBY) because portals are complex. Using the worker type and income already captured in KavachKosh, we match them to eligible schemes in simple Hindi.
8. **Q: How would you scale this beyond Hindi and English?**  
   **A:** Our `useVoice` hook uses standard BCP-47 locale codes (`hi-IN`, `en-IN`). Adding Bengali (`bn-IN`), Marathi (`mr-IN`), Tamil (`ta-IN`), or Telugu (`te-IN`) only requires adding translation strings and passing the new locale code to the browser Web Speech API and Gemini prompt.