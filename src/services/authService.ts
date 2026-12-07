import { Session } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseAuthConfigured } from './supabaseClient';
import { Patient } from '../types/stethonova';

export type AppAuthStatus = 'signed_out' | 'guest' | 'authenticated';

export interface AuthUser {
  id: string;
  email: string | null;
  fullName?: string;
}

export interface AuthOutcome {
  ok: boolean;
  status?: 'authenticated' | 'confirmation_required';
  user?: AuthUser;
  errorMessage?: string;
}

export const GUEST_MODE_STORAGE_KEY = 'stethonova_guest_mode';

export function isGuestModePersisted(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      window.localStorage?.getItem(GUEST_MODE_STORAGE_KEY) === 'true'
    );
  } catch {
    return false;
  }
}

export function setGuestModePersisted(enabled: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (enabled) {
      window.localStorage.setItem(GUEST_MODE_STORAGE_KEY, 'true');
    } else {
      window.localStorage.removeItem(GUEST_MODE_STORAGE_KEY);
    }
  } catch {
    // Ignore restricted storage errors
  }
}

export function validateEmailAddress(rawEmail: string): string | null {
  const email = rawEmail.trim();
  if (!email) return 'Please enter your email address.';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) return 'Please enter a valid email address.';
  return null;
}

export function validateSignInPassword(password: string): string | null {
  if (!password) return 'Please enter your password.';
  return null;
}

export function validateSignUpPassword(password: string, confirmPassword: string): string | null {
  if (!password) return 'Please enter a password.';
  if (password.length < 8) return 'Password must be at least 8 characters long.';
  if (password !== confirmPassword) return 'Passwords do not match.';
  return null;
}

function mapSessionUser(session: Session | null): AuthUser | null {
  if (!session?.user) return null;
  const metadata = session.user.user_metadata as Record<string, unknown> | undefined;
  return {
    id: session.user.id,
    email: session.user.email ?? null,
    fullName: typeof metadata?.full_name === 'string' ? metadata.full_name : undefined,
  };
}

/**
 * Resolves initial auth state without fabricating tokens or exposing secrets.
 */
export async function resolveInitialAuthState(): Promise<{
  status: AppAuthStatus;
  user: AuthUser | null;
}> {
  const client = getSupabaseClient();
  if (client) {
    try {
      const { data, error } = await client.auth.getSession();
      if (!error && data.session) {
        setGuestModePersisted(false);
        return {
          status: 'authenticated',
          user: mapSessionUser(data.session),
        };
      }
    } catch {
      // Fall back to non-authenticated state cleanly
    }
  }

  if (isGuestModePersisted()) {
    return { status: 'guest', user: null };
  }

  return { status: 'signed_out', user: null };
}

export function subscribeToAuthState(
  onChange: (status: AppAuthStatus, user: AuthUser | null) => void
): () => void {
  const client = getSupabaseClient();
  if (!client) return () => {};

  const {
    data: { subscription },
  } = client.auth.onAuthStateChange((_event, session) => {
    const user = mapSessionUser(session);
    if (user) {
      setGuestModePersisted(false);
      onChange('authenticated', user);
    } else if (isGuestModePersisted()) {
      onChange('guest', null);
    } else {
      onChange('signed_out', null);
    }
  });

  return () => subscription.unsubscribe();
}

export async function signInWithEmail(email: string, password: string): Promise<AuthOutcome> {
  if (!isSupabaseAuthConfigured()) {
    return {
      ok: false,
      errorMessage:
        'Account sign-in is not configured in this build yet (missing VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY). You can continue as Guest to explore sample data.',
    };
  }

  const client = getSupabaseClient();
  if (!client) {
    return { ok: false, errorMessage: 'Authentication service is unavailable right now.' };
  }

  try {
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.session) {
      // Generic message avoids leaking whether an account exists for the email
      return {
        ok: false,
        errorMessage: 'Unable to sign in. Please verify your email and password and try again.',
      };
    }

    setGuestModePersisted(false);
    return {
      ok: true,
      status: 'authenticated',
      user: mapSessionUser(data.session) ?? undefined,
    };
  } catch {
    return {
      ok: false,
      errorMessage: 'Could not reach the authentication service. Please check your connection and try again.',
    };
  }
}

export async function signUpWithEmail(
  email: string,
  password: string,
  fullName?: string
): Promise<AuthOutcome> {
  if (!isSupabaseAuthConfigured()) {
    return {
      ok: false,
      errorMessage:
        'Account registration is not configured in this build yet (missing VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY). You can continue as Guest to explore sample data.',
    };
  }

  const client = getSupabaseClient();
  if (!client) {
    return { ok: false, errorMessage: 'Authentication service is unavailable right now.' };
  }

  try {
    const { data, error } = await client.auth.signUp({
      email: email.trim(),
      password,
      options: fullName?.trim()
        ? { data: { full_name: fullName.trim() } }
        : undefined,
    });

    if (error) {
      return {
        ok: false,
        errorMessage: 'Unable to create an account with those details. Please check your entries or try signing in.',
      };
    }

    if (data.session) {
      setGuestModePersisted(false);
      return {
        ok: true,
        status: 'authenticated',
        user: mapSessionUser(data.session) ?? undefined,
      };
    }

    return {
      ok: true,
      status: 'confirmation_required',
    };
  } catch {
    return {
      ok: false,
      errorMessage: 'Could not complete registration right now. Please try again shortly.',
    };
  }
}

export async function sendPasswordRecovery(
  email: string
): Promise<{ ok: boolean; message: string }> {
  if (!isSupabaseAuthConfigured()) {
    return {
      ok: false,
      message:
        'Password recovery is not configured in this build yet (missing VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY). Continue as Guest to explore sample data.',
    };
  }

  const client = getSupabaseClient();
  if (!client) {
    return {
      ok: false,
      message: 'Authentication service is unavailable right now.',
    };
  }

  try {
    const redirectTo =
      typeof window !== 'undefined' ? window.location.origin : undefined;
    await client.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    return {
      ok: true,
      message:
        'If an account exists for that email address, password recovery instructions have been sent.',
    };
  } catch {
    return {
      ok: false,
      message: 'Unable to process your request right now. Please try again.',
    };
  }
}

export async function signOutAccount(): Promise<void> {
  setGuestModePersisted(false);
  const client = getSupabaseClient();
  if (client) {
    try {
      await client.auth.signOut();
    } catch {
      // Ignore sign-out transport errors locally
    }
  }
}

/**
 * Enforces guest private-data isolation on patient records.
 * Guests may only view explicitly marked fictional sample records (`isFictionalDemo`)
 * and demo recordings (`source === 'demo'`). Real patient data is filtered out.
 */
export function filterPatientsForAuth(
  patients: Patient[],
  authStatus: AppAuthStatus
): Patient[] {
  if (authStatus === 'authenticated') {
    return patients;
  }

  if (authStatus === 'guest') {
    return patients
      .filter((p) => p.isFictionalDemo === true)
      .map((p) => ({
        ...p,
        encounters: p.encounters.map((enc) => ({
          ...enc,
          recordings: enc.recordings.filter((rec) => rec.source === 'demo'),
        })),
      }));
  }

  return [];
}
