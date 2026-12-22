import { supabase, isSupabaseConfigured } from './supabase';

export type AppRole = 'Administrator' | 'Trainer' | 'Adult Learner';

export type AuthResult =
  | { status: 'success'; role: AppRole; profileError?: string }
  | { status: 'error'; message: string };

const roleLabels: Record<string, AppRole> = {
  administrator: 'Administrator',
  trainer: 'Trainer',
  adult_learner: 'Adult Learner',
};

export async function getRole(userId: string): Promise<AppRole> {
  if (!supabase) return 'Adult Learner';
  const { data, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Unable to load account role: ${error.message}`);
  }
  const profileRole = data?.role as string | undefined;
  if (profileRole && roleLabels[profileRole]) return roleLabels[profileRole];
  return 'Adult Learner';
}

export async function getRoleSafely(userId: string): Promise<{
  role: AppRole;
  error?: string;
}> {
  if (!supabase) {
    return { role: 'Adult Learner', error: 'Supabase is not configured.' };
  }
  const { data, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    return { role: 'Adult Learner', error: `Unable to load account role: ${error.message}` };
  }
  if (!data) {
    return { role: 'Adult Learner', error: 'No profile was found for this account.' };
  }
  const profileRole = data.role as string | undefined;
  if (profileRole && roleLabels[profileRole]) {
    return { role: roleLabels[profileRole] };
  }
  return { role: 'Adult Learner', error: 'The account profile role is invalid.' };
}

export async function loginUser(email: string, password: string): Promise<AuthResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { status: 'error', message: 'Supabase is not configured.' };
  }
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) return { status: 'error', message: error.message };
    if (!data.user) return { status: 'error', message: 'Unable to start a session.' };
    const roleResult = await getRoleSafely(data.user.id);
    return {
      status: 'success',
      role: roleResult.role,
      ...(roleResult.error ? { profileError: roleResult.error } : {}),
    };
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof Error ? error.message : 'Unable to connect to Supabase.',
    };
  }
}

export async function requestPasswordReset(email: string) {
  if (!isSupabaseConfigured || !supabase) {
    return { status: 'error' as const, message: 'Supabase is not configured.' };
  }
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
    if (error) return { status: 'error' as const, message: error.message };
    return { status: 'success' as const };
  } catch (error) {
    return {
      status: 'error' as const,
      message: error instanceof Error ? error.message : 'Unable to connect to Supabase.',
    };
  }
}

export async function logoutUser() {
  if (!supabase) return;
  try {
    await supabase.auth.signOut();
  } catch {
    // The caller routes to the signed-out state; session storage is handled by Supabase.
  }
}
