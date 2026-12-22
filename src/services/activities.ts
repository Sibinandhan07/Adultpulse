import { supabase } from './supabase';

export type ActivityType = 'reading' | 'writing' | 'vocabulary' | 'mathematics';

export type LearningActivity = {
  id: number;
  title: string;
  description: string | null;
  activity_type: ActivityType;
};

export type ActivityAssignment = {
  id: number;
  activity_id: number;
  learner_id: string;
  status: 'pending' | 'completed';
};

export async function listActivities() {
  if (!supabase) return { data: [] as LearningActivity[], error: 'Supabase is not configured.' };
  const { data, error } = await supabase
    .from('learning_activities')
    .select('id, title, description, activity_type')
    .eq('active', true)
    .order('created_at', { ascending: false });
  return { data: (data ?? []) as LearningActivity[], error: error?.message };
}

export async function createActivity(input: {
  title: string;
  description: string;
  activityType: ActivityType;
}) {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { error } = await supabase.from('learning_activities').insert({
    title: input.title,
    description: input.description,
    activity_type: input.activityType,
  });
  return { error: error?.message };
}

export async function listAssignments(learnerId?: string) {
  if (!supabase) return { data: [] as ActivityAssignment[], error: 'Supabase is not configured.' };
  let query = supabase
    .from('activity_assignments')
    .select('id, activity_id, learner_id, status');
  if (learnerId) query = query.eq('learner_id', learnerId);
  const { data, error } = await query;
  return { data: (data ?? []) as ActivityAssignment[], error: error?.message };
}

export async function assignActivity(activityId: number, learnerIds: string[]) {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { error } = await supabase
    .from('activity_assignments')
    .upsert(
      learnerIds.map((learnerId) => ({
        activity_id: activityId,
        learner_id: learnerId,
        status: 'pending',
      })),
      { onConflict: 'activity_id,learner_id', ignoreDuplicates: false },
    );
  return { error: error?.message };
}

export async function updateAssignmentStatus(
  assignmentId: number,
  status: 'pending' | 'completed',
) {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { error } = await supabase
    .from('activity_assignments')
    .update({
      status,
      completed_at: status === 'completed' ? new Date().toISOString() : null,
    })
    .eq('id', assignmentId);
  return { error: error?.message };
}
