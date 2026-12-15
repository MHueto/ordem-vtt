import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** null quando o projeto roda sem Supabase: fichas e rolagens ficam só no navegador. */
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null;
