import { supabase } from './supabase';

export type NotificationType =
  | 'attendance'
  | 'session'
  | 'assessment'
  | 'progress'
  | 'goal';

export type AppNotification = {
  id: number;
  type: NotificationType;
  title: string;
  body: string;
  read: boolean;
  created_at: string;
};

export type NotificationPreferences = Record<NotificationType, boolean> & {
  push_enabled: boolean;
};

export async function listNotifications() {
  if (!supabase) return { data: [] as AppNotification[], error: 'Supabase is not configured.' };
  const { data, error } = await supabase
    .from('notifications')
    .select('id, type, title, body, read, created_at')
    .order('created_at', { ascending: false });
  return { data: (data ?? []) as AppNotification[], error: error?.message };
}

export async function markNotificationRead(id: number) {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('id', id);
  return { error: error?.message };
}

export async function markAllNotificationsRead() {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) return { error: 'No authenticated user.' };
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('user_id', userId)
    .eq('read', false);
  return { error: error?.message };
}

export async function listPreferences(): Promise<{
  data: NotificationPreferences;
  error?: string;
}> {
  const defaults: NotificationPreferences = {
    attendance: true,
    session: true,
    assessment: true,
    progress: true,
    goal: true,
    push_enabled: true,
  };
  if (!supabase) return { data: defaults, error: 'Supabase is not configured.' };
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) return { data: defaults, error: 'No authenticated user.' };

  const { data, error } = await supabase
    .from('notification_preferences')
    .select('attendance, session, assessment, progress, goal, push_enabled')
    .eq('user_id', userId)
    .maybeSingle();

  return {
    data: data ? (data as NotificationPreferences) : defaults,
    error: error?.message,
  };
}

export async function savePreferences(preferences: NotificationPreferences) {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) return { error: 'No authenticated user.' };
  const { error } = await supabase
    .from('notification_preferences')
    .upsert({ user_id: userId, ...preferences }, { onConflict: 'user_id' });
  return { error: error?.message };
}
