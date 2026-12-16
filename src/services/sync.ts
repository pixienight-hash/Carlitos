import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { applyLocalState, collectLocalState, type CarlitoLocalState } from '@/services/backup';

/**
 * Optional cloud sync for Carlito.
 *
 * Local-first: the app keeps working offline from localStorage.
 * When VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are configured and
 * Maria is signed in, the whole `carlito_*` local state is mirrored to
 * one private row (`public.carlito_state`, RLS: owner only), so the
 * same data is visible on her phone and to Muse acting in her
 * signed-in browser session.
 *
 * Conflict rule: last write wins for the whole state, guarded by the
 * server `updated_at`. Date-keyed history is never deleted by a pull
 * that is older than the last local sync.
 */

const LAST_SYNC_KEY = 'carlito_sync_last_at';
const LAST_HASH_KEY = 'carlito_sync_last_hash';

export interface SyncStatus {
  configured: boolean;
  user: User | null;
  lastSyncAt: string | null;
}

let client: SupabaseClient | null = null;

// Maria's own Supabase project. The anon key is public by design;
// Row Level Security restricts every row to its signed-in owner.
// Hosting env vars override these defaults when present.
const DEFAULT_SUPABASE_URL = 'https://thywafeddkcooxcbinhz.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRoeXdhZmVkZGtjb294Y2Jpbmh6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0MzAwMTQsImV4cCI6MjExMzAwNjAxNH0.Xf86nM5HrYEDhFeFBY-vleHBqPnWni_UZeLhTf-5qSo';

function supabaseUrl(): string {
  return (import.meta.env.VITE_SUPABASE_URL as string | undefined) || DEFAULT_SUPABASE_URL;
}

function supabaseAnonKey(): string {
  return (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || DEFAULT_SUPABASE_ANON_KEY;
}

export function isSyncConfigured(): boolean {
  return Boolean(supabaseUrl() && supabaseAnonKey());
}

export function getSupabase(): SupabaseClient | null {
  if (!isSyncConfigured()) return null;
  if (!client) {
    client = createClient(supabaseUrl(), supabaseAnonKey());
  }
  return client;
}

function stateHash(state: CarlitoLocalState): string {
  const text = JSON.stringify(state, Object.keys(state).sort());
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) | 0;
  }
  return String(hash);
}

export async function getSyncStatus(): Promise<SyncStatus> {
  const supabase = getSupabase();
  const lastSyncAt = window.localStorage.getItem(LAST_SYNC_KEY);
  if (!supabase) return { configured: false, user: null, lastSyncAt };
  const { data } = await supabase.auth.getUser();
  if (data.user) return { configured: true, user: data.user, lastSyncAt };
  const { data: sessionData } = await supabase.auth.getSession();
  return { configured: true, user: sessionData.session?.user ?? null, lastSyncAt };
}

export async function signInWithEmail(email: string): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Ο συγχρονισμός δεν έχει ρυθμιστεί ακόμη.');
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin + window.location.pathname },
  });
  if (error) throw error;
}

/**
 * Verify the 6-digit code from the sign-in email. Needed inside the
 * installed home-screen app, where email links open in the browser
 * instead of the app, so a magic link alone cannot sign it in.
 */
export async function verifyEmailCode(email: string, token: string): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Ο συγχρονισμός δεν έχει ρυθμιστεί ακόμη.');
  const { error } = await supabase.auth.verifyOtp({
    email,
    token: token.trim(),
    type: 'email',
  });
  if (error) throw error;
}

/**
 * Email + password sign-in. Works inside the installed home-screen
 * app, unlike magic links, and needs no custom SMTP email template.
 */
export async function signInWithPassword(email: string, password: string): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Ο συγχρονισμός δεν έχει ρυθμιστεί ακόμη.');
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

/** Create the sync account directly with email + password. */
export async function signUpWithPassword(email: string, password: string): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Ο συγχρονισμός δεν έχει ρυθμιστεί ακόμη.');
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  return Boolean(data.session);
}

/** Set a password on the currently signed-in account. */
export async function setSyncPassword(password: string): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Ο συγχρονισμός δεν έχει ρυθμιστεί ακόμη.');
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

export async function signOutSync(): Promise<void> {
  const supabase = getSupabase();
  if (supabase) await supabase.auth.signOut();
}

interface RemoteRow {
  state: CarlitoLocalState;
  updated_at: string;
}

async function fetchRemote(supabase: SupabaseClient, userId: string): Promise<RemoteRow | null> {
  const { data, error } = await supabase
    .from('carlito_state')
    .select('state, updated_at')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return (data as RemoteRow | null) ?? null;
}

async function pushLocal(supabase: SupabaseClient, userId: string): Promise<string> {
  const state = collectLocalState();
  const { data, error } = await supabase
    .from('carlito_state')
    .upsert({ user_id: userId, state }, { onConflict: 'user_id' })
    .select('updated_at')
    .single();
  if (error) throw error;
  const updatedAt = (data as { updated_at: string }).updated_at;
  window.localStorage.setItem(LAST_SYNC_KEY, updatedAt);
  window.localStorage.setItem(LAST_HASH_KEY, stateHash(state));
  return updatedAt;
}

/** Rough amount of real history in a state: dated entries + workouts. */
function historyScore(state: CarlitoLocalState): number {
  let score = 0;
  for (const key of ['carlito_entries', 'carlito_workout_logs', 'carlito_meal_log']) {
    try {
      const parsed = JSON.parse(state[key] ?? '{}') as Record<string, unknown>;
      score += Object.keys(parsed).length;
    } catch {
      // Ignore malformed values.
    }
  }
  return score;
}

export type SyncResult =
  | { action: 'not-configured' | 'signed-out' | 'unchanged' }
  | { action: 'pushed' | 'pulled'; at: string };

/**
 * One sync round. Pulls when the server copy is newer than the last
 * sync this device saw; otherwise pushes local changes.
 * Returns 'pulled' when local data changed and the UI should reload.
 */
export async function syncNow(): Promise<SyncResult> {
  const supabase = getSupabase();
  if (!supabase) return { action: 'not-configured' };
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return { action: 'signed-out' };

  const remote = await fetchRemote(supabase, user.id);
  const lastSyncAt = window.localStorage.getItem(LAST_SYNC_KEY);
  const localState = collectLocalState();
  const localHash = stateHash(localState);
  const lastHash = window.localStorage.getItem(LAST_HASH_KEY);
  const localChanged = localHash !== lastHash;

  // First sign-in in a fresh browser/app context: never let a nearly
  // empty local state overwrite a fuller server copy. Pull instead.
  const remoteRicher =
    remote !== null && historyScore(remote.state) > historyScore(localState) && !lastSyncAt;

  if (remote && (remoteRicher || ((!lastSyncAt || remote.updated_at > lastSyncAt) && !localChanged))) {
    applyLocalState(remote.state);
    window.localStorage.setItem(LAST_SYNC_KEY, remote.updated_at);
    window.localStorage.setItem(LAST_HASH_KEY, stateHash(collectLocalState()));
    return { action: 'pulled', at: remote.updated_at };
  }

  if (!remote || localChanged || !lastSyncAt) {
    const at = await pushLocal(supabase, user.id);
    return { action: 'pushed', at };
  }

  return { action: 'unchanged' };
}

let autoSyncTimer: number | null = null;

/** Start background sync: one round now, then a light check every 30s. */
export function startAutoSync(onPulled: () => void): () => void {
  if (!isSyncConfigured()) return () => undefined;
  let stopped = false;

  const run = async () => {
    try {
      const result = await syncNow();
      if (!stopped && result.action === 'pulled') onPulled();
    } catch {
      // Offline or transient error: local-first, retry on next tick.
    }
  };

  void run();
  autoSyncTimer = window.setInterval(() => void run(), 30_000);
  const onVisible = () => {
    if (document.visibilityState === 'visible') void run();
  };
  document.addEventListener('visibilitychange', onVisible);

  return () => {
    stopped = true;
    if (autoSyncTimer !== null) window.clearInterval(autoSyncTimer);
    document.removeEventListener('visibilitychange', onVisible);
  };
}
