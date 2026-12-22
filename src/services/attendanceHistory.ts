import { supabase } from './supabase';
import { AttendanceStatus } from './attendance';

export type AttendanceHistoryRecord = {
  id: number;
  learner_id: string;
  attendance_date: string;
  status: AttendanceStatus;
  learnerName: string;
  learnerCode: string;
};

export async function listAttendanceHistory(filters?: {
  date?: string;
  month?: string;
  status?: AttendanceStatus | 'all';
}) {
  if (!supabase) {
    return { data: [] as AttendanceHistoryRecord[], error: 'Supabase is not configured.' };
  }

  let query = supabase
    .from('attendance')
    .select(`
      id,
      learner_id,
      attendance_date,
      status,
      learners!inner(full_name, learner_id)
    `)
    .order('attendance_date', { ascending: false });

  if (filters?.date) query = query.eq('attendance_date', filters.date);
  if (filters?.month) {
    const [year, month] = filters.month.split('-').map(Number);
    const start = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = new Date(year, month, 0).getDate();
    const end = `${year}-${String(month).padStart(2, '0')}-${endDate}`;
    query = query.gte('attendance_date', start).lte('attendance_date', end);
  }
  if (filters?.status && filters.status !== 'all') query = query.eq('status', filters.status);

  const { data, error } = await query;
  const records = (data ?? []).map((row) => {
    const learner = row.learners as unknown as { full_name: string; learner_id: string };
    return {
      id: row.id as number,
      learner_id: row.learner_id as string,
      attendance_date: row.attendance_date as string,
      status: row.status as AttendanceStatus,
      learnerName: learner.full_name,
      learnerCode: learner.learner_id,
    };
  });
  return { data: records, error: error?.message };
}
