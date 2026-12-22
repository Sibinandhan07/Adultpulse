import { supabase } from './supabase';

export type Learner = {
  id: string;
  learner_id: string;
  full_name: string;
  email: string;
  phone: string;
  learning_centre_id: number | null;
  registration_date: string;
  status: 'active' | 'inactive';
};

export type LearningCentre = {
  id: number;
  name: string;
};

export type LearnerInput = {
  full_name: string;
  email: string;
  phone: string;
  learning_centre_id: number | null;
  status: 'active' | 'inactive';
};

export async function listLearners() {
  if (!supabase) return { data: [] as Learner[], error: 'Supabase is not configured.' };
  const { data, error } = await supabase
    .from('learners')
    .select('id, learner_id, full_name, email, phone, learning_centre_id, registration_date, status')
    .order('created_at', { ascending: false });
  return { data: (data ?? []) as Learner[], error: error?.message };
}

export async function listLearningCentres() {
  if (!supabase) return { data: [] as LearningCentre[], error: 'Supabase is not configured.' };
  const { data, error } = await supabase
    .from('learning_centres')
    .select('id, name')
    .order('name');
  return { data: (data ?? []) as LearningCentre[], error: error?.message };
}

export async function createLearner(input: LearnerInput) {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { error } = await supabase
    .from('learners')
    .insert({ ...input, learner_id: '' });
  return { error: error?.message };
}

export async function updateLearner(id: string, input: LearnerInput) {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { error } = await supabase
    .from('learners')
    .update(input)
    .eq('id', id);
  return { error: error?.message };
}

export async function deleteLearner(id: string) {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { error } = await supabase
    .from('learners')
    .delete()
    .eq('id', id);
  return { error: error?.message };
}
