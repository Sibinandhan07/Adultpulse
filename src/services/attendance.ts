import { supabase } from './supabase';

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export type AttendanceSession = {
  id: number;
  title: string;
  session_date: string;
  learning_centre_id: number | null;
};

export type AttendanceRecord = {
  id: number;
  learner_id: string;
  session_id: number;
  status: AttendanceStatus;
};

export async function listSessions(date: string, centreId?: number) {
  if (!supabase) return { data: [] as AttendanceSession[], error: 'Supabase is not configured.' };
  let query = supabase
    .from('learning_sessions')
    .select('id, title, session_date, learning_centre_id')
    .eq('session_date', date)
    .order('starts_at');
  if (centreId) query = query.eq('learning_centre_id', centreId);
  const { data, error } = await query;
  return { data: (data ?? []) as AttendanceSession[], error: error?.message };
}

export async function createSession(input: {
  title: string;
  date: string;
  centreId: number;
}) {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' };
  const startsAt = new Date(`${input.date}T09:00:00`).toISOString();
  const { data, error } = await supabase
    .from('learning_sessions')
    .insert({
      title: input.title,
      starts_at: startsAt,
      session_date: input.date,
      learning_centre_id: input.centreId,
    })
    .select('id')
    .single();
  return { data, error: error?.message };
}

export async function listAttendance(sessionId: number) {
  if (!supabase) return { data: [] as AttendanceRecord[], error: 'Supabase is not configured.' };
  const { data, error } = await supabase
    .from('attendance')
    .select('id, learner_id, session_id, status')
    .eq('session_id', sessionId);
  return { data: (data ?? []) as AttendanceRecord[], error: error?.message };
}

export async function saveAttendance(input: {
  learnerId: string;
  sessionId: number;
  status: AttendanceStatus;
  centreId: number;
  date: string;
}) {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { data: existing, error: readError } = await supabase
    .from('attendance')
    .select('id')
    .eq('learner_id', input.learnerId)
    .eq('session_id', input.sessionId)
    .maybeSingle();
  if (readError) return { error: readError.message };

  const payload = {
    learner_id: input.learnerId,
    session_id: input.sessionId,
    attendance_date: input.date,
    learning_centre_id: input.centreId,
    status: input.status,
  };
  const result = existing
    ? await supabase.from('attendance').update(payload).eq('id', existing.id)
    : await supabase.from('attendance').insert(payload);
  return { error: result.error?.message };
}

export async function calculateAttendancePercentage(learnerId: string) {
  if (!supabase) return { data: 0, error: 'Supabase is not configured.' };
  const { data, error } = await supabase.rpc('attendance_percentage', {
    target_learner: learnerId,
  });
  return { data: typeof data === 'number' ? data : Number(data ?? 0), error: error?.message };
}
