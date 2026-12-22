import { supabase } from './supabase';

export type AssessmentSkill = {
  reading: number;
  writing: number;
  mathematics: number;
  vocabulary: number;
  comprehension: number;
};

export type Assessment = AssessmentSkill & {
  id: number;
  learner_id: string;
  assessment_date: string;
  notes: string | null;
  learnerName?: string;
  learnerCode?: string;
};

export type AssessmentInput = AssessmentSkill & {
  learnerId: string;
  assessmentDate: string;
  notes: string;
};

export async function saveAssessment(input: AssessmentInput) {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { error } = await supabase.from('literacy_assessments').insert({
    learner_id: input.learnerId,
    assessment_date: input.assessmentDate,
    reading_score: input.reading,
    writing_score: input.writing,
    mathematics_score: input.mathematics,
    vocabulary_score: input.vocabulary,
    comprehension_score: input.comprehension,
    notes: input.notes,
  });
  return { error: error?.message };
}

export async function listAssessments(learnerId?: string) {
  if (!supabase) return { data: [] as Assessment[], error: 'Supabase is not configured.' };
  let query = supabase
    .from('literacy_assessments')
    .select(`
      id,
      learner_id,
      assessment_date,
      reading_score,
      writing_score,
      mathematics_score,
      vocabulary_score,
      comprehension_score,
      notes,
      learners!inner(full_name, learner_id)
    `)
    .order('assessment_date', { ascending: false });
  if (learnerId) query = query.eq('learner_id', learnerId);
  const { data, error } = await query;
  const assessments = (data ?? []).map((row) => {
    const learner = row.learners as unknown as { full_name: string; learner_id: string };
    return {
      id: row.id as number,
      learner_id: row.learner_id as string,
      assessment_date: row.assessment_date as string,
      reading: Number(row.reading_score),
      writing: Number(row.writing_score),
      mathematics: Number(row.mathematics_score),
      vocabulary: Number(row.vocabulary_score),
      comprehension: Number(row.comprehension_score),
      notes: (row.notes as string | null) ?? null,
      learnerName: learner.full_name,
      learnerCode: learner.learner_id,
    };
  });
  return { data: assessments as Assessment[], error: error?.message };
}
