import { isSupabaseConfigured, supabase } from './supabase';

export type UserRole = 'Administrator' | 'Trainer' | 'Adult Learner';

export type RegistrationInput = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
};

export type RegistrationResult =
  | { status: 'success'; needsEmailConfirmation: boolean }
  | { status: 'duplicate' }
  | { status: 'error'; message: string };

const roleValues: Record<UserRole, string> = {
  Administrator: 'administrator',
  Trainer: 'trainer',
  'Adult Learner': 'adult_learner',
};

export async function registerUser(input: RegistrationInput): Promise<RegistrationResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      status: 'error',
      message: 'Supabase is not configured. Add the public project URL and key, then restart Expo.',
    };
  }

  const email = input.email.trim().toLowerCase();
  const { data: availableData, error: availabilityError } = await supabase.rpc(
    'is_email_available',
    { requested_email: email },
  );

  if (availabilityError) {
    return { status: 'error', message: availabilityError.message };
  }
  if (availableData === false) {
    return { status: 'duplicate' };
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password: input.password,
    options: {
      data: {
        full_name: input.fullName.trim(),
        phone: input.phone.trim(),
        role: roleValues[input.role],
      },
    },
  });

  if (error) {
    if (/already|registered|exists/i.test(error.message)) {
      return { status: 'duplicate' };
    }
    return { status: 'error', message: error.message };
  }

  if (data.user?.identities && data.user.identities.length === 0) {
    return { status: 'duplicate' };
  }

  return {
    status: 'success',
    needsEmailConfirmation: !data.session,
  };
}
