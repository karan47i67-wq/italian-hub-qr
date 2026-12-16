import { createClient } from '@supabase/supabase-js';

export const isSupabaseConfigured = true;

export const supabase = createClient('https://cfiyprmkooojfnwirzjr.supabase.co', 'sb_publishable_bX1RRryw6x7I_ryRpVUZbA_sHBHRZ9f', {
  auth: { persistSession: false, autoRefreshToken: false },
  realtime: { params: { eventsPerSecond: 20 } },
});
