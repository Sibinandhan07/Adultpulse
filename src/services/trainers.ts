import { supabase } from './supabase';

export type Trainer = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  speciality: string | null;
  learning_centre_id: number | null;
  availability: 'available' | 'busy' | 'unavailable';
};

export type LearnerGroup = {
  id: number;
  name: string;
  learning_centre_id: number | null;
};

export type TrainerInput = {
  full_name: string;
  email: string;
  phone: string;
  speciality: string;
  learning_centre_id: number;
  availability: Trainer['availability'];
};

export async function listTrainers() {
  if (!supabase) return { data: [] as Trainer[], error: 'Supabase is not configured.' };
  const { data, error } = await supabase
    .from('trainers')
    .select('id, full_name, email, phone, speciality, learning_centre_id, availability')
    .order('full_name');
  return { data: (data ?? []) as Trainer[], error: error?.message };
}

export async function listGroups() {
  if (!supabase) return { data: [] as LearnerGroup[], error: 'Supabase is not configured.' };
  const { data, error } = await supabase
    .from('learner_groups')
    .select('id, name, learning_centre_id')
    .order('name');
  return { data: (data ?? []) as LearnerGroup[], error: error?.message };
}

export async function saveTrainer(input: TrainerInput, id?: string) {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const query = id
    ? supabase.from('trainers').update(input).eq('id', id)
    : supabase.from('trainers').insert(input);
  const { error } = await query;
  return { error: error?.message };
}

export async function listTrainerGroups(trainerId: string) {
  if (!supabase) return { data: [] as number[], error: 'Supabase is not configured.' };
  const { data, error } = await supabase
    .from('trainer_group_assignments')
    .select('group_id')
    .eq('trainer_id', trainerId);
  return { data: (data ?? []).map((row) => row.group_id as number), error: error?.message };
}

export async function assignTrainerGroups(trainerId: string, groupIds: number[]) {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const remove = await supabase
    .from('trainer_group_assignments')
    .delete()
    .eq('trainer_id', trainerId);
  if (remove.error) return { error: remove.error.message };
  if (!groupIds.length) return { error: undefined };
  const { error } = await supabase
    .from('trainer_group_assignments')
    .insert(groupIds.map((groupId) => ({ trainer_id: trainerId, group_id: groupId })));
  return { error: error?.message };
}

export async function listAssignedLearners(groupIds: number[]) {
  if (!supabase || !groupIds.length) return { data: [] as { full_name: string; learner_id: string }[], error: undefined };
  const { data, error } = await supabase
    .from('learner_group_memberships')
    .select('group_id, learners(full_name, learner_id)')
    .in('group_id', groupIds);
  const learners = (data ?? [])
    .map((row) => {
      const learner = row.learners as unknown as { full_name: string; learner_id: string } | null;
      return learner;
    })
    .filter((learner): learner is { full_name: string; learner_id: string } => Boolean(learner));
  return { data: learners, error: error?.message };
}
