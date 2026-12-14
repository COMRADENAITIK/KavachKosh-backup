# KavachKosh — Multi-Device & Offline QA Checklist

**Tester:** Bhargav  
**Branch:** `feat/data-pitch`  
**Live App URL:** _(Paste Vercel URL here once deployed)_  

---

## 1. Devices Tested
Mark each device once all core tests pass on it:

- [ ] **Phone 1 (Android — Chrome):** Device Model: _______________ | Status: Pass / Fail
- [ ] **Phone 2 (Android / iOS — Chrome or Safari):** Device Model: _______________ | Status: Pass / Fail
- [ ] **Laptop 1 (Windows / Mac — Chrome or Edge):** Device Model: _______________ | Status: Pass / Fail

---

## 2. Core Feature Test Cases

### A. Onboarding & Hindi Voice Playback (`hi-IN` / `en-IN`)
- [ ] Tapping the giant **हिन्दी** button speaks the Hindi welcome instructions aloud clearly.
- [ ] Tapping **English** speaks the English welcome instructions aloud clearly.
- [ ] Entering a 10-digit mobile number + 4-digit PIN + demo OTP `1234` unlocks the app cleanly.
- [ ] Header language toggle (`EN` / `हिन्दी`) switches UI labels and voice language immediately.

### B. Mic Recording & Verbal Contract Extraction
- [ ] Tapping the giant Record button requests microphone permission and shows a live recording timer.
- [ ] Playing one of the 3 Hindi demo audio clips into the mic extracts worker name, contractor, work scope, and wage rate.
- [ ] Tapping **Use Sample Demo Audio** works as an instant offline/noisy-hall backup.
- [ ] Contract Card displays a valid 64-character **SHA-256 Proof Badge** and reads `summary_spoken` aloud.

### C. Wage Theft Alert Math (`WageLedger`)
- [ ] Logging hours/days worked at the agreed rate calculates total expected pay accurately.
- [ ] Entering an actual amount paid that is **less** than expected triggers a visible **Wage Theft Alert** with the exact unpaid difference (`Expected - Paid = Shortfall`).
- [ ] Entering full payment clears the alert and marks the entry as settled.

### D. Legal Notice / Claim PDF Download (`ClaimRouter`)
- [ ] Selecting an unpaid wage contract generates a downloadable PDF claim/notice without errors.
- [ ] Downloaded PDF opens cleanly on both phone and laptop and includes the worker details, wage shortfall, and SHA-256 hash.

### E. Airplane Mode & Offline Saving (PWA Resilience)
- [ ] Turn **Airplane Mode ON** (disconnect Wi-Fi and mobile data).
- [ ] Header status pill switches automatically from **Live AI** to **Offline**.
- [ ] Recording a contract or logging a wage entry while offline saves locally without crashing.
- [ ] Reloading the page while still in Airplane Mode keeps saved contracts and ledger entries intact.
- [ ] Turning **Airplane Mode OFF** restores online status cleanly.

### F. Welfare Scheme Matcher (`SubsidyMatcher`)
- [ ] All 10 Indian welfare schemes from `src/data/schemes.json` load properly.
- [ ] Filtering by worker type (`construction`, `domestic`, `gig`) and income displays matching schemes with Hindi and English summaries.

---

## 3. Bug Report Log
Log any issues found during testing here so the team can fix them before the exhibition:

| # | Device / Browser | Screen / Feature | What Happened (Bug Description) | Severity (High / Med / Low) | Fixed? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | | | | | [ ] |
| 2 | | | | | [ ] |
| 3 | | | | | [ ] |
