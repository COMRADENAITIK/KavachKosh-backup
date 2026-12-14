-- KavachKosh Database Schema & Storage Setup (Supabase PostgreSQL)
-- Prevents informal labor wage theft & welfare leakage with offline-first sync.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Workers table
CREATE TABLE IF NOT EXISTS public.workers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id TEXT UNIQUE,
  phone TEXT UNIQUE,
  name TEXT NOT NULL DEFAULT 'Worker',
  preferred_language TEXT NOT NULL DEFAULT 'hi-IN',
  occupation TEXT,
  state TEXT,
  district TEXT,
  eshram_uan TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Verbal / Digital Contracts table
CREATE TABLE IF NOT EXISTS public.contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id TEXT UNIQUE NOT NULL,
  worker_id UUID REFERENCES public.workers(id) ON DELETE SET NULL,
  employer_name TEXT NOT NULL DEFAULT 'Unknown Employer',
  work_type TEXT NOT NULL,
  daily_wage_inr NUMERIC(10, 2) NOT NULL DEFAULT 0,
  duration_days INTEGER NOT NULL DEFAULT 1,
  start_date DATE,
  location TEXT,
  language TEXT NOT NULL DEFAULT 'hi-IN',
  transcript_original TEXT,
  summary_spoken TEXT,
  audio_path TEXT,
  audio_url TEXT,
  proof_hash TEXT NOT NULL,
  proof_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'disputed', 'settled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Daily Wage Logs table
CREATE TABLE IF NOT EXISTS public.wage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id TEXT UNIQUE NOT NULL,
  worker_id UUID REFERENCES public.workers(id) ON DELETE SET NULL,
  contract_id UUID REFERENCES public.contracts(id) ON DELETE SET NULL,
  contract_client_id TEXT,
  work_date DATE NOT NULL DEFAULT CURRENT_DATE,
  hours_worked NUMERIC(5, 2) NOT NULL DEFAULT 8.0,
  expected_wage_inr NUMERIC(10, 2) NOT NULL DEFAULT 0,
  paid_wage_inr NUMERIC(10, 2) NOT NULL DEFAULT 0,
  payment_mode TEXT NOT NULL DEFAULT 'cash' CHECK (payment_mode IN ('cash', 'upi', 'bank', 'unpaid')),
  notes TEXT,
  proof_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Grievance & Welfare Claims table
CREATE TABLE IF NOT EXISTS public.claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id TEXT UNIQUE NOT NULL,
  worker_id UUID REFERENCES public.workers(id) ON DELETE SET NULL,
  contract_id UUID REFERENCES public.contracts(id) ON DELETE SET NULL,
  contract_client_id TEXT,
  claim_type TEXT NOT NULL DEFAULT 'wage_theft' CHECK (claim_type IN ('wage_theft', 'welfare_scheme', 'workplace_injury', 'other')),
  target_authority TEXT NOT NULL,
  grievance_text TEXT,
  extracted_fields JSONB NOT NULL DEFAULT '{}'::jsonb,
  claim_letter_en TEXT,
  claim_letter_hi TEXT,
  contract_proof_hash TEXT,
  amount_disputed_inr NUMERIC(10, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'under_review', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Helpful indexes for offline sync & lookup
CREATE INDEX IF NOT EXISTS idx_contracts_worker_id ON public.contracts(worker_id);
CREATE INDEX IF NOT EXISTS idx_contracts_proof_hash ON public.contracts(proof_hash);
CREATE INDEX IF NOT EXISTS idx_wage_logs_contract_id ON public.wage_logs(contract_id);
CREATE INDEX IF NOT EXISTS idx_wage_logs_work_date ON public.wage_logs(work_date DESC);
CREATE INDEX IF NOT EXISTS idx_claims_contract_id ON public.claims(contract_id);
CREATE INDEX IF NOT EXISTS idx_claims_status ON public.claims(status);

-- Row Level Security (Exhibition / Demo-friendly anon access; tighten with auth.uid() for multi-tenant prod)
ALTER TABLE public.workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "kavachkosh_workers_all" ON public.workers;
CREATE POLICY "kavachkosh_workers_all" ON public.workers FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "kavachkosh_contracts_all" ON public.contracts;
CREATE POLICY "kavachkosh_contracts_all" ON public.contracts FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "kavachkosh_wage_logs_all" ON public.wage_logs;
CREATE POLICY "kavachkosh_wage_logs_all" ON public.wage_logs FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "kavachkosh_claims_all" ON public.claims;
CREATE POLICY "kavachkosh_claims_all" ON public.claims FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- 5. Storage Bucket: contract-audio
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'contract-audio',
  'contract-audio',
  FALSE,
  10485760,
  ARRAY['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/aac']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "kavachkosh_contract_audio_insert" ON storage.objects;
CREATE POLICY "kavachkosh_contract_audio_insert" ON storage.objects
  FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'contract-audio');

DROP POLICY IF EXISTS "kavachkosh_contract_audio_select" ON storage.objects;
CREATE POLICY "kavachkosh_contract_audio_select" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'contract-audio');

DROP POLICY IF EXISTS "kavachkosh_contract_audio_update" ON storage.objects;
CREATE POLICY "kavachkosh_contract_audio_update" ON storage.objects
  FOR UPDATE TO anon, authenticated
  USING (bucket_id = 'contract-audio')
  WITH CHECK (bucket_id = 'contract-audio');
