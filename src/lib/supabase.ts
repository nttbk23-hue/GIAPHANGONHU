import { createClient, SupabaseClient } from '@supabase/supabase-js';

declare const __FALLBACK_SUPABASE_URL__: string;
declare const __FALLBACK_SUPABASE_ANON_KEY__: string;

const supabaseUrl = (
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) ||
  (import.meta.env.NEXT_PUBLIC_SUPABASE_URL as string | undefined) ||
  (typeof __FALLBACK_SUPABASE_URL__ !== 'undefined' ? __FALLBACK_SUPABASE_URL__ : '')
).trim();
const supabaseAnonKey = (
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  (import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string | undefined) ||
  (typeof __FALLBACK_SUPABASE_ANON_KEY__ !== 'undefined' ? __FALLBACK_SUPABASE_ANON_KEY__ : '')
).trim();

export const isSupabaseConfigured =
  Boolean(supabaseUrl) &&
  Boolean(supabaseAnonKey) &&
  supabaseUrl.startsWith('http') &&
  !supabaseUrl.includes('your-project-id') &&
  !supabaseAnonKey.includes('your-anon-public-key');

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      realtime: {
        params: {
          eventsPerSecond: 20,
        },
      },
    })
  : null;
