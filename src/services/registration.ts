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

export async function registerUser(input: RegistrationInput): Promise<RegistrationResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      status: 'error',
      message: 'Supabase is not configured. Add the public project URL and key, then restart Expo.',
    };
  }

  const email = input.email.trim().toLowerCase();
  try {
    const { data: availableData, error: availabilityError } = await supabase.rpc(
      'is_email_available',
      { requested_email: email },
    );

    if (availabilityError) {
      const rpcMissing =
        availabilityError.code === 'PGRST202' ||
        /could not find|not found|does not exist/i.test(availabilityError.message);
      if (!rpcMissing) return { status: 'error', message: availabilityError.message };
    } else if (availableData === false) {
      return { status: 'duplicate' };
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password: input.password,
      options: {
        data: {
          full_name: input.fullName.trim(),
          phone: input.phone.trim(),
          role: 'adult_learner',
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
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof Error ? error.message : 'Unable to connect to Supabase.',
    };
  }
}
