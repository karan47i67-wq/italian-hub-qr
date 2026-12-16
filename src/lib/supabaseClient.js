import { createClient } from '@supabase/supabase-js';

const DEFAULT_URL = 'https://cfiyprmkooojfnwirzjr.supabase.co';
const DEFAULT_KEY = 'sb_publishable_bX1RRryw6x7I_ryRpVUZbA_sHBHRZ9f';

export const isSupabaseConfigured = true;

export const supabase = createClient(DEFAULT_URL, DEFAULT_KEY, {
  auth: { persistSession: true, autoRefreshToken: true },
  realtime: { params: { eventsPerSecond: 20 } },
});
