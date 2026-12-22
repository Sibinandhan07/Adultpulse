import { supabase } from './supabase';

export type LearningGoal = {
  id: number;
  learner_id: string;
  title: string;
  description: string | null;
  target_value: number;
  current_value: number;
  unit: string;
  due_date: string | null;
  status: 'active' | 'achieved' | 'paused';
  achieved_at: string | null;
};

export type AchievementBadge = {
  id: number;
  learner_id: string;
  name: string;
  description: string | null;
  earned_at: string;
};

export type GoalMilestone = {
  id: number;
  goal_id: number;
  title: string;
  completed: boolean;
  completed_at: string | null;
};

export async function listGoals(learnerId?: string) {
  if (!supabase) return { data: [] as LearningGoal[], error: 'Supabase is not configured.' };
  let query = supabase
    .from('learning_goals')
    .select('id, learner_id, title, description, target_value, current_value, unit, due_date, status, achieved_at')
    .order('created_at', { ascending: false });
  if (learnerId) query = query.eq('learner_id', learnerId);
  const { data, error } = await query;
  return { data: (data ?? []).map((row) => ({
    ...row,
    target_value: Number(row.target_value),
    current_value: Number(row.current_value),
  })) as LearningGoal[], error: error?.message };
}

export async function saveGoal(input: {
  learnerId: string;
  title: string;
  description: string;
  targetValue: number;
  currentValue: number;
  unit: string;
  dueDate?: string;
}) {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { error } = await supabase.from('learning_goals').insert({
    learner_id: input.learnerId,
    title: input.title,
    description: input.description,
    target_value: input.targetValue,
    current_value: input.currentValue,
    unit: input.unit,
    due_date: input.dueDate || null,
  });
  return { error: error?.message };
}

export async function updateGoalProgress(goalId: number, currentValue: number) {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { error } = await supabase
    .from('learning_goals')
    .update({ current_value: currentValue })
    .eq('id', goalId);
  return { error: error?.message };
}

export async function listBadges(learnerId?: string) {
  if (!supabase) return { data: [] as AchievementBadge[], error: 'Supabase is not configured.' };
  let query = supabase
    .from('achievement_badges')
    .select('id, learner_id, name, description, earned_at')
    .order('earned_at', { ascending: false });
  if (learnerId) query = query.eq('learner_id', learnerId);
  const { data, error } = await query;
  return { data: (data ?? []) as AchievementBadge[], error: error?.message };
}

export async function listMilestones(goalId: number) {
  if (!supabase) return { data: [] as GoalMilestone[], error: 'Supabase is not configured.' };
  const { data, error } = await supabase
    .from('goal_milestones')
    .select('id, goal_id, title, completed, completed_at')
    .eq('goal_id', goalId)
    .order('created_at');
  return { data: (data ?? []) as GoalMilestone[], error: error?.message };
}
