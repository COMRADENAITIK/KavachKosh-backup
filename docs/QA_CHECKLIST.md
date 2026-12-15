# KavachKosh — Pre-Exhibition QA Checklist

Run this quick verification pass across **Phone**, **Laptop**, and **Airplane Mode** before the exhibition begins.

---

## 1. Laptop / Desktop Browser Check (360×800 Mobile Frame)
- [ ] Run `npm test` — all unit & offline storage tests pass (`cryptoProof`, `localStore`, `geminiService`, `pdfClaim`, `schemes`, `supabaseClient`).
- [ ] Run `npm run build` — Vite + Workbox PWA builds cleanly into `dist/` with zero errors.
- [ ] Open Chrome DevTools → Toggle Device Toolbar (`360 × 800`):
  - [ ] **OnboardingAuth**: Language cards (`हिन्दी` / `English`), 10-digit phone + Demo fill, 4-digit PIN pad, OTP `1234` unlock.
  - [ ] **Zero horizontal overflow**: Scroll all 5 screens at 360px — no horizontal scrollbar, no clipped `₹` amounts in 3-column Ledger tiles.
  - [ ] **Header honesty badge**: Shows **लाइव AI / Live AI** when Gemini responds live, or **ऑफ़लाइन डेमो / Offline Demo** when offline/unkeyed.
  - [ ] **Settings & Privacy modal**: Gear icon opens Settings sheet; **"मेरा डेटा हटाएँ / Delete My Data"** shows confirmation prompt and wipes session + IndexedDB cleanly.

---

## 2. Mobile Phone Check (Real Handset, 360px–412px)
- [ ] Open deployed URL (`https://kavachkosh.vercel.app`) or local network URL on Android Chrome / iOS Safari.
- [ ] **Voice & TTS**: Tap Speaker buttons on Onboarding, Contract, Ledger, Claims, and Schemes — Hindi (`hi-IN`) and English (`en-IN`) audio plays clearly.
- [ ] **Language Toggle**: Switch `हिं ⇄ EN` in top header; every label, button, and currency display updates instantly.
- [ ] **End-to-End 90-Second Flow**:
  1. Unlock with phone + 4-digit PIN + OTP `1234`.
  2. Record verbal contract (or tap **Use sample demo audio**). Verify SHA-256 proof hash card + **Copy** button.
  3. Tap **Start daily wage log** → tap **`₹200 less`** → confirm with the **exact same 4-digit PIN** (also test entering a wrong PIN once to verify rejection).
  4. Verify red **Wage theft alert** appears → tap **File claim in 1 tap**.
  5. Draft claim → switch `Hindi` / `English` letter preview → tap **Download PDF claim** and confirm `.pdf` opens cleanly on phone with the SHA-256 proof box.
  6. Open **Schemes** tab → select occupation & toggle `Migrant` / `Rural` → tap **Find my schemes** → play a scheme audio guide.

---

## 3. Airplane Mode / Offline PWA Verification
- [ ] Load the app once online so Workbox Service Worker caches assets (`dist/`).
- [ ] Turn ON **Airplane Mode** (Wi-Fi OFF, Mobile Data OFF).
- [ ] Refresh the browser tab — app loads cleanly from Service Worker cache without a dinosaur/offline page.
- [ ] Verify previously recorded contract & wage logs persist across refresh (read from IndexedDB).
- [ ] Record a new sample contract while offline — verify:
  - [ ] Header pill honestly displays **ऑफ़लाइन डेमो / Offline Demo**.
  - [ ] Local **SHA-256** proof hash still computes via Web Crypto (`crypto.subtle`).
  - [ ] Wage log + PIN verification still works offline.
  - [ ] Claim drafting + **PDF download** (`jspdf`) still works 100% offline.
  - [ ] Welfare Scheme Matcher still ranks all 10 bundled schemes (`schemes.json`) offline.

---

## 4. Security & Repo Hygiene Check
- [ ] Inspect `Application → Local Storage` in DevTools: `kavachkosh.worker` contains `pin_hash` + `pin_salt` — **NO plaintext `pin`**.
- [ ] Run `git status` — `.env`, `*.env`, `screenshots/`, `node_modules/`, and `dist/` are never tracked.
