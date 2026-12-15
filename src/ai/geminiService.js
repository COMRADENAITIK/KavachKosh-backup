import { GoogleGenAI } from '@google/genai';
import defaultSchemes from '../data/schemes.json';
import { sanitizeText, sanitizeWageAmount } from '../services/sanitize.js';

const DEFAULT_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash'];
const DEFAULT_TIMEOUT_MS = 18000;
const rejectedAuthKeys = new Set();

function withTimeout(promise, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const ms = Number(timeoutMs);
  if (!Number.isFinite(ms) || ms <= 0) return promise;
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error('Gemini request timed out.');
      err.status = 408;
      reject(err);
    }, ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

function getConfiguredKeys(explicitKeys) {
  if (Array.isArray(explicitKeys)) {
    return explicitKeys
      .map((k, idx) => ({
        key: typeof k === 'string' ? k.trim() : '',
        label: idx === 0 ? 'primary' : 'backup',
      }))
      .filter((entry) => entry.key.length > 0);
  }

  const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
  const candidates = [
    { key: env.VITE_GEMINI_API_KEY, label: 'primary' },
    { key: env.VITE_GEMINI_API_KEY_BACKUP, label: 'backup' },
  ];
  return candidates
    .map((c) => ({ ...c, key: typeof c.key === 'string' ? c.key.trim() : '' }))
    .filter((c) => c.key.length > 0);
}

async function blobToBase64(blob) {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function parseJsonResponse(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Empty AI response text.');
  }
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

async function runWithKeyFailover({
  keys,
  models = DEFAULT_MODELS,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  clientFactory,
  runRequest,
}) {
  const useDefaultClient = typeof clientFactory !== 'function';
  const keyEntries = getConfiguredKeys(keys).filter(
    (entry) => !useDefaultClient || !rejectedAuthKeys.has(entry.key)
  );
  if (keyEntries.length === 0) {
    return { ok: false, reason: 'no_api_keys' };
  }

  const makeClient =
    !useDefaultClient
      ? clientFactory
      : (apiKey) => new GoogleGenAI({ apiKey });

  let lastError = null;
  for (const { key, label } of keyEntries) {
    const client = makeClient(key);
    for (const model of models) {
      try {
        const data = await withTimeout(runRequest(client, model), timeoutMs);
        return { ok: true, data, keyUsed: label, model };
      } catch (err) {
        lastError = err;
        const msg = String(err?.message || '').toLowerCase();
        const isAuthError = err?.status === 401 || err?.status === 403 || msg.includes('unauthorized') || msg.includes('api key');
        if (isAuthError && useDefaultClient) {
          rejectedAuthKeys.add(key);
        }
        const isModelNotFound = err?.status === 404 || msg.includes('not found') || msg.includes('model');
        if (isModelNotFound) {
          continue; // Try fallback model on same key first
        }
        break; // Rate limit, auth, quota, or network failure -> fail over to backup key
      }
    }
  }

  return { ok: false, reason: lastError?.message || 'all_keys_failed' };
}

function buildOfflineContractDemo(language = 'hi-IN', reason = 'offline_demo') {
  const today = new Date().toISOString().slice(0, 10);
  const isHindi = String(language).toLowerCase().startsWith('hi');
  return {
    employer_name: 'Ramesh Verma (Contractor)',
    work_type: 'Construction Masonry & Plastering',
    daily_wage_inr: 700,
    duration_days: 15,
    start_date: today,
    location: 'Noida Sector 62 Work Site',
    transcript_original: isHindi
      ? 'हाँ भाई, कल से सेक्टर 62 साइट पर 15 दिन चिनाई का काम करना है, रोज के 700 रुपये मिलेंगे और हर शनिवार हिसाब होगा।'
      : 'Yes, starting tomorrow at Sector 62 site for 15 days of masonry work at Rs 700 per day, settled every Saturday.',
    summary_spoken: isHindi
      ? 'रमेश वर्मा ठेकेदार के साथ सेक्टर 62 में 15 दिन के लिए 700 रुपये प्रतिदिन पर चिनाई का पक्का करार दर्ज किया गया है।'
      : 'Recorded verbal contract with contractor Ramesh Verma for 15 days of masonry at Rs 700/day at Sector 62.',
    _meta: {
      mode: 'offline_demo',
      keyUsed: null,
      reason,
      language,
    },
  };
}

function buildOfflineClaimDemo(grievanceText = '', language = 'hi-IN', reason = 'offline_demo') {
  const cleanGrievance = (
    String(grievanceText || '').trim() ||
    'Unpaid daily wages for 6 days of construction work despite completed attendance'
  ).replace(/[.।]+$/, '');
  const amountMatch = cleanGrievance.match(/₹\s*([\d,]+)/) || cleanGrievance.match(/([\d,]+)\s*(?:रुपये|rs\.?|inr)/i);
  const daysMatch = cleanGrievance.match(/(\d+)\s*(?:days?|दिन)/i);
  const parsedAmount = amountMatch ? Number(amountMatch[1].replace(/,/g, '')) : 4200;
  const parsedDays = daysMatch ? Number(daysMatch[1]) : 6;
  const formattedAmount = parsedAmount.toLocaleString('en-IN');

  return {
    extracted_fields: {
      employer_name: 'Ramesh Verma (Contractor)',
      work_type: 'Construction Masonry',
      daily_wage_inr: 700,
      days_unpaid: parsedDays,
      amount_disputed_inr: parsedAmount,
      document_detected: 'Site Attendance & Wage Slip (Demo)',
      grievance_summary: cleanGrievance,
    },
    claim_letter_en: [
      'To,',
      'The Assistant Labour Commissioner / Labour Enforcement Officer,',
      '',
      'Subject: Complaint for Non-Payment of Earned Wages under Minimum Wages Act / Payment of Wages Act',
      '',
      'Respected Sir/Madam,',
      `I am an informal worker submitting a formal wage claim regarding: ${cleanGrievance}.`,
      `As recorded in my timestamped verbal contract and attendance proof, Rs. ${formattedAmount} (${parsedDays} ${parsedDays === 1 ? 'day' : 'days'}) remains unpaid.`,
      'I kindly request prompt verification and recovery of my rightful earned wages.',
      '',
      'Yours faithfully,',
      'Aggrieved Worker (via KavachKosh Digital Proof)',
    ].join('\n'),
    claim_letter_hi: [
      'सेवा में,',
      'सहायक श्रम आयुक्त / श्रम प्रवर्तन अधिकारी,',
      '',
      'विषय: बकाया मजदूरी भुगतान न होने के संबंध में शिकायत आवेदन।',
      '',
      'महोदय,',
      `मैं एक असंगठित श्रमिक हूँ। मेरी समस्या: ${cleanGrievance}।`,
      `मेरे दर्ज मौखिक करार और हाजिरी प्रमाण के अनुसार कुल ${formattedAmount} रुपये (${parsedDays} दिन) की मजदूरी बकाया है।`,
      'कृपया मेरी मेहनत की बकाया मजदूरी दिलाने की कृपा करें।',
    ].join('\n'),
    target_authority: 'Assistant Labour Commissioner (ALC) / Samadhan Portal (labour.gov.in)',
    _meta: {
      mode: 'offline_demo',
      keyUsed: null,
      reason,
      language,
    },
  };
}

function scoreSchemeOffline(workerProfile = {}, scheme) {
  const age = Number(workerProfile.age ?? 30);
  const income = workerProfile.monthly_income_inr != null ? Number(workerProfile.monthly_income_inr) : 12000;
  const occupation = String(workerProfile.occupation || 'daily_wage').toLowerCase();
  const isRural = Boolean(workerProfile.rural);
  const isMigrant = Boolean(workerProfile.migrant);

  const elig = scheme.eligibility || {};
  let score = 55;
  const reasons = [];

  if (elig.age_min != null && elig.age_max != null) {
    if (age >= elig.age_min && age <= elig.age_max) {
      score += 18;
      reasons.push(`Age ${age} fits ${elig.age_min}-${elig.age_max} range`);
    } else {
      score -= 40;
    }
  }

  if (elig.max_monthly_income_inr != null) {
    if (income <= elig.max_monthly_income_inr) {
      score += 15;
      reasons.push(`Monthly income Rs ${income} within Rs ${elig.max_monthly_income_inr} cap`);
    } else {
      score -= 30;
    }
  }

  const occList = Array.isArray(elig.occupations) ? elig.occupations : [];
  if (occList.includes(occupation)) {
    score += 20;
    reasons.push(`Direct occupation match (${occupation})`);
  } else if (occList.includes('any_unorganised')) {
    score += 10;
    reasons.push('Covers all unorganised sector workers');
  }

  if (elig.rural_household_required) {
    score += isRural ? 15 : -25;
  }
  if (scheme.id === 'onorc' && isMigrant) {
    score += 20;
    reasons.push('High priority for migrant worker ration portability');
  }

  return {
    score: Math.max(0, Math.min(100, score)),
    reasons,
  };
}

function buildOfflineSchemesDemo(workerProfile = {}, schemesList = defaultSchemes, language = 'hi-IN', reason = 'offline_demo') {
  const list = Array.isArray(schemesList) && schemesList.length > 0 ? schemesList : defaultSchemes;
  const ranked = list
    .map((scheme) => {
      const { score, reasons } = scoreSchemeOffline(workerProfile, scheme);
      return {
        scheme_id: scheme.id,
        name_en: scheme.name_en,
        name_hi: scheme.name_hi,
        category: scheme.category,
        eligibility_score: score,
        matched_reasons: reasons.length > 0 ? reasons : [scheme.eligibility?.summary_en || 'Eligible unorganised worker'],
        spoken_explanation_hi: `${scheme.name_hi}: ${scheme.benefit_summary_hi} जरूरी दस्तावेज: ${(scheme.documents_needed || []).join(', ')}।`,
        spoken_explanation_en: `${scheme.name_en}: ${scheme.benefit_summary_en} Required documents: ${(scheme.documents_needed || []).join(', ')}.`,
        documents_needed: scheme.documents_needed || [],
        official_portal: scheme.official_portal,
      };
    })
    .filter((item) => item.eligibility_score >= 45)
    .sort((a, b) => b.eligibility_score - a.eligibility_score);

  const top = ranked[0];
  return {
    ranked_schemes: ranked,
    summary_spoken_hi: top
      ? `आपके लिए सबसे बेहतर ${ranked.length} योजनाएं मिली हैं। सबसे पहले ${top.name_hi} के लिए आवेदन करें।`
      : 'कोई उपयुक्त योजना नहीं मिली।',
    summary_spoken_en: top
      ? `Found ${ranked.length} eligible welfare schemes for your profile. Top priority: ${top.name_en}.`
      : 'No matching schemes found.',
    _meta: {
      mode: 'offline_demo',
      keyUsed: null,
      reason,
      language,
    },
  };
}

/**
 * Extracts structured verbal contract terms from recorded worker-employer audio
 * using Gemini Flash multimodal understanding, with automatic backup-key failover
 * and Offline Demo Mode fallback.
 *
 * @param {Blob} audioBlob
 * @param {string} [language="hi-IN"]
 * @param {object} [options]
 */
export async function extractVerbalContract(audioBlob, language = 'hi-IN', options = {}) {
  const prompt = [
    `You are KavachKosh AI, protecting informal Indian workers from wage theft.`,
    `Listen to this verbal work agreement (primary language hint: ${language}).`,
    `Return ONLY valid JSON (no markdown) with these exact keys:`,
    `employer_name (string), work_type (string), daily_wage_inr (number), duration_days (number),`,
    `start_date (YYYY-MM-DD string), location (string), transcript_original (string),`,
    `summary_spoken (concise 1-2 sentence spoken confirmation in ${language}).`,
  ].join(' ');

  const result = await runWithKeyFailover({
    keys: options.keys,
    models: options.models,
    timeoutMs: options.timeoutMs,
    clientFactory: options.clientFactory,
    runRequest: async (client, model) => {
      const parts = [{ text: prompt }];
      if (audioBlob && typeof audioBlob.arrayBuffer === 'function' && audioBlob.size > 0) {
        const base64Audio = await blobToBase64(audioBlob);
        parts.unshift({
          inlineData: {
            mimeType: audioBlob.type || 'audio/webm',
            data: base64Audio,
          },
        });
      }
      const response = await client.models.generateContent({
        model,
        contents: [{ role: 'user', parts }],
        config: { responseMimeType: 'application/json' },
      });
      const parsed = parseJsonResponse(response.text);
      return {
        employer_name: sanitizeText(parsed.employer_name, { maxLength: 120, allowNewlines: false }) || 'Unknown Employer',
        work_type: sanitizeText(parsed.work_type, { maxLength: 120, allowNewlines: false }) || 'General Labour',
        daily_wage_inr: sanitizeWageAmount(parsed.daily_wage_inr, { min: 0, max: 100000 }),
        duration_days: Math.max(1, Math.min(3650, Math.round(Number(parsed.duration_days || 1)) || 1)),
        start_date: sanitizeText(parsed.start_date, { maxLength: 32, allowNewlines: false }) || new Date().toISOString().slice(0, 10),
        location: sanitizeText(parsed.location, { maxLength: 140, allowNewlines: false }) || 'Work Site',
        transcript_original: sanitizeText(parsed.transcript_original, { maxLength: 1500 }),
        summary_spoken: sanitizeText(parsed.summary_spoken, { maxLength: 500, allowNewlines: false }),
      };
    },
  });

  if (!result.ok) {
    return buildOfflineContractDemo(language, result.reason);
  }

  return {
    ...result.data,
    _meta: {
      mode: 'live',
      keyUsed: result.keyUsed,
      model: result.model,
      language,
    },
  };
}

/**
 * Scans an uploaded muster roll / wage slip / contractor note image alongside
 * worker grievance text and drafts bilingual English + Hindi formal claim letters.
 *
 * @param {File|Blob|null} imageFile
 * @param {string} grievanceText
 * @param {string} [language="hi-IN"]
 * @param {object} [options]
 */
export async function scanDocumentAndDraftClaim(
  imageFile,
  grievanceText = '',
  language = 'hi-IN',
  options = {}
) {
  const safeGrievance = sanitizeText(grievanceText, { maxLength: 1200 });
  const prompt = [
    `You are KavachKosh Legal Aid AI for Indian informal workers.`,
    `Analyze the attached wage slip / attendance register / document (if present) and this grievance (${language}): ${JSON.stringify(safeGrievance)}.`,
    `Return ONLY valid JSON with exact keys:`,
    `extracted_fields (object with employer_name, work_type, daily_wage_inr, days_unpaid, amount_disputed_inr, document_detected),`,
    `claim_letter_en (formal English complaint letter to the labour authority),`,
    `claim_letter_hi (formal Hindi complaint letter in Devanagari),`,
    `target_authority (specific Indian authority/portal e.g. Assistant Labour Commissioner / Samadhan Portal / BOCW Board).`,
  ].join(' ');

  const result = await runWithKeyFailover({
    keys: options.keys,
    models: options.models,
    timeoutMs: options.timeoutMs,
    clientFactory: options.clientFactory,
    runRequest: async (client, model) => {
      const parts = [{ text: prompt }];
      if (imageFile && typeof imageFile.arrayBuffer === 'function' && imageFile.size > 0) {
        const base64Image = await blobToBase64(imageFile);
        parts.unshift({
          inlineData: {
            mimeType: imageFile.type || 'image/jpeg',
            data: base64Image,
          },
        });
      }
      const response = await client.models.generateContent({
        model,
        contents: [{ role: 'user', parts }],
        config: { responseMimeType: 'application/json' },
      });
      const parsed = parseJsonResponse(response.text);
      return {
        extracted_fields: parsed.extracted_fields && typeof parsed.extracted_fields === 'object' ? parsed.extracted_fields : {},
        claim_letter_en: sanitizeText(parsed.claim_letter_en, { maxLength: 4000 }),
        claim_letter_hi: sanitizeText(parsed.claim_letter_hi, { maxLength: 4000 }),
        target_authority: sanitizeText(parsed.target_authority, { maxLength: 180, allowNewlines: false }) || 'Assistant Labour Commissioner',
      };
    },
  });

  if (!result.ok) {
    return buildOfflineClaimDemo(safeGrievance, language, result.reason);
  }

  return {
    ...result.data,
    _meta: {
      mode: 'live',
      keyUsed: result.keyUsed,
      model: result.model,
      language,
    },
  };
}

/**
 * Matches and ranks eligible Indian government welfare schemes for a worker profile
 * with Hindi and English spoken explanations.
 *
 * @param {object} workerProfile
 * @param {Array} [schemesList]
 * @param {string} [language="hi-IN"]
 * @param {object} [options]
 */
export async function matchWelfareSchemes(
  workerProfile = {},
  schemesList = defaultSchemes,
  language = 'hi-IN',
  options = {}
) {
  const list = Array.isArray(schemesList) && schemesList.length > 0 ? schemesList : defaultSchemes;
  const safeProfile = {
    occupation: sanitizeText(workerProfile?.occupation, { maxLength: 48, allowNewlines: false }) || 'daily_wage',
    age: Math.max(14, Math.min(110, Number(workerProfile?.age ?? 30) || 30)),
    monthly_income_inr: sanitizeWageAmount(workerProfile?.monthly_income_inr ?? 12000, { min: 0, max: 500000 }),
    rural: Boolean(workerProfile?.rural),
    migrant: Boolean(workerProfile?.migrant),
    state: sanitizeText(workerProfile?.state, { maxLength: 64, allowNewlines: false }) || 'India',
  };
  const prompt = [
    `You are KavachKosh Welfare Navigator AI.`,
    `Evaluate this Indian informal worker profile: ${JSON.stringify(safeProfile)}`,
    `Against these schemes: ${JSON.stringify(list.map((s) => ({ id: s.id, name_en: s.name_en, name_hi: s.name_hi, eligibility: s.eligibility, benefit_summary_en: s.benefit_summary_en, benefit_summary_hi: s.benefit_summary_hi, documents_needed: s.documents_needed, official_portal: s.official_portal })))}.`,
    `Return ONLY valid JSON with exact keys:`,
    `ranked_schemes (array sorted by eligibility_score desc; each item has scheme_id, name_en, name_hi, eligibility_score (0-100), matched_reasons (string[]), spoken_explanation_hi (simple spoken Hindi), spoken_explanation_en (simple spoken English), documents_needed (string[]), official_portal),`,
    `summary_spoken_hi (string), summary_spoken_en (string).`,
  ].join(' ');

  const result = await runWithKeyFailover({
    keys: options.keys,
    models: options.models,
    timeoutMs: options.timeoutMs,
    clientFactory: options.clientFactory,
    runRequest: async (client, model) => {
      const response = await client.models.generateContent({
        model,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: { responseMimeType: 'application/json' },
      });
      const parsed = parseJsonResponse(response.text);
      return {
        ranked_schemes: Array.isArray(parsed.ranked_schemes) ? parsed.ranked_schemes : [],
        summary_spoken_hi: String(parsed.summary_spoken_hi || ''),
        summary_spoken_en: String(parsed.summary_spoken_en || ''),
      };
    },
  });

  if (!result.ok) {
    return buildOfflineSchemesDemo(workerProfile, list, language, result.reason);
  }

  return {
    ...result.data,
    _meta: {
      mode: 'live',
      keyUsed: result.keyUsed,
      model: result.model,
      language,
    },
  };
}
