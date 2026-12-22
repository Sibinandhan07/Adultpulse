import { supabase, isSupabaseConfigured } from './supabase';

export type AppRole = 'Administrator' | 'Trainer' | 'Adult Learner';

export type AuthResult =
  | { status: 'success'; role: AppRole }
  | { status: 'error'; message: string };

const roleLabels: Record<string, AppRole> = {
  administrator: 'Administrator',
  trainer: 'Trainer',
  adult_learner: 'Adult Learner',
};

export async function getRole(userId: string): Promise<AppRole> {
  if (!supabase) return 'Adult Learner';
  const { data } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle();

  const profileRole = data?.role as string | undefined;
  if (profileRole && roleLabels[profileRole]) return roleLabels[profileRole];
  return 'Adult Learner';
}

export async function loginUser(email: string, password: string): Promise<AuthResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { status: 'error', message: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) return { status: 'error', message: error.message };
  if (!data.user) return { status: 'error', message: 'Unable to start a session.' };

  return { status: 'success', role: await getRole(data.user.id) };
}

export async function requestPasswordReset(email: string) {
  if (!isSupabaseConfigured || !supabase) {
    return { status: 'error' as const, message: 'Supabase is not configured.' };
  }
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
  if (error) return { status: 'error' as const, message: error.message };
  return { status: 'success' as const };
}

export async function logoutUser() {
  if (!supabase) return;
  await supabase.auth.signOut();
}
