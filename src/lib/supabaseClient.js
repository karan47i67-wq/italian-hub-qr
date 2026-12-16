import { createClient } from '@supabase/supabase-js';

const DEFAULT_URL = 'https://cfiyprmkooojfnwirzjr.supabase.co';
const DEFAULT_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNmaXlwcm1rb29vamZud2lyempyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTczNDg3MDIsImV4cCI6MjExMjkyNDcwMn0.FcELgNMrKL9AdDXl4gyQKYffsmbhTsWwol0MmBAxeKM';

const envUrl = String(import.meta.env.VITE_SUPABASE_URL || '').trim();
const envKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

const url = /^https?:\/\//i.test(envUrl) && !envUrl.includes('pdisnzzsihiubvjitqyv') ? envUrl : DEFAULT_URL;
const anonKey = envKey && !envKey.includes('2JDSRygXXnOPQaKCCfaB') ? envKey : DEFAULT_KEY;

export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true },
      realtime: { params: { eventsPerSecond: 20 } },
    })
  : null;
