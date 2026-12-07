import { createClient, SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;

function readEnvString(key: string): string {
  try {
    const value = (import.meta.env as Record<string, unknown>)[key];
    return typeof value === 'string' ? value.trim() : '';
  } catch {
    return '';
  }
}

export function getSupabaseBrowserConfig(): { url: string; publishableKey: string } {
  return {
    url: readEnvString('VITE_SUPABASE_URL'),
    publishableKey: readEnvString('VITE_SUPABASE_PUBLISHABLE_KEY'),
  };
}

/**
 * Returns true only when browser-safe Supabase client credentials are explicitly configured.
 * Never falls back to hardcoded keys or simulated sessions.
 */
export function isSupabaseAuthConfigured(): boolean {
  const { url, publishableKey } = getSupabaseBrowserConfig();
  return Boolean(url && publishableKey);
}

/**
 * Lazily creates the browser Supabase client when VITE_SUPABASE_URL and
 * VITE_SUPABASE_PUBLISHABLE_KEY are configured. Returns null otherwise.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseAuthConfigured()) {
    return null;
  }

  if (!cachedClient) {
    const { url, publishableKey } = getSupabaseBrowserConfig();
    cachedClient = createClient(url, publishableKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    });
  }

  return cachedClient;
}
