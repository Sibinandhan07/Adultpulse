import { supabase } from './supabase';
import { AppRole } from './auth';

export type LearnerProfileData = {
  learner: {
    id: string;
    learner_id: string;
    full_name: string;
    email: string;
    phone: string;
    learning_centre_id: number | null;
    registration_date: string;
  } | null;
  centreName: string;
  trainers: string[];
  attendancePercent: number;
  assessments: {
    assessment_date: string;
    reading_score: number;
    writing_score: number;
    mathematics_score: number;
    vocabulary_score: number;
    comprehension_score: number;
  }[];
  progressPercent: number | null;
  completedActivities: number;
  achievements: { name: string; description: string | null; earned_at: string }[];
};

const empty: LearnerProfileData = {
  learner: null,
  centreName: 'Not assigned',
  trainers: [],
  attendancePercent: 0,
  assessments: [],
  progressPercent: null,
  completedActivities: 0,
  achievements: [],
};

export async function getLearnerProfile(
  selectedLearnerId?: string,
): Promise<{ data: LearnerProfileData; error?: string }> {
  if (!supabase) return { data: empty, error: 'Supabase is not configured.' };

  let learnerId = selectedLearnerId;
  if (!learnerId) {
    const { data: sessionData } = await supabase.auth.getSession();
    const email = sessionData.session?.user.email;
    if (!email) return { data: empty, error: 'No authenticated learner account.' };
    const learnerResult = await supabase
      .from('learners')
      .select('id')
      .ilike('email', email)
      .maybeSingle();
    if (learnerResult.error) return { data: empty, error: learnerResult.error.message };
    learnerId = learnerResult.data?.id as string | undefined;
  }
  if (!learnerId) return { data: empty, error: 'No linked learner profile was found.' };

  const [learnerResult, attendanceResult, assessmentResult, activityResult, badgeResult] =
    await Promise.all([
      supabase
        .from('learners')
        .select('id, learner_id, full_name, email, phone, learning_centre_id, registration_date')
        .eq('id', learnerId)
        .maybeSingle(),
      supabase
        .from('attendance')
        .select('status')
        .eq('learner_id', learnerId),
      supabase
        .from('literacy_assessments')
        .select('assessment_date, reading_score, writing_score, mathematics_score, vocabulary_score, comprehension_score')
        .eq('learner_id', learnerId)
        .order('assessment_date', { ascending: false }),
      supabase
        .from('activity_assignments')
        .select('status')
        .eq('learner_id', learnerId)
        .eq('status', 'completed'),
      supabase
        .from('achievement_badges')
        .select('name, description, earned_at')
        .eq('learner_id', learnerId)
        .order('earned_at', { ascending: false }),
    ]);

  const error =
    learnerResult.error?.message ??
    attendanceResult.error?.message ??
    assessmentResult.error?.message ??
    activityResult.error?.message ??
    badgeResult.error?.message;
  if (error) return { data: empty, error };

  const learner = learnerResult.data as LearnerProfileData['learner'];
  let centreName = 'Not assigned';
  let trainers: string[] = [];
  if (learner?.learning_centre_id) {
    const [centreResult, trainerResult] = await Promise.all([
      supabase
        .from('learning_centres')
        .select('name')
        .eq('id', learner.learning_centre_id)
        .maybeSingle(),
      supabase
        .from('trainers')
        .select('full_name')
        .eq('learning_centre_id', learner.learning_centre_id),
    ]);
    centreName = (centreResult.data?.name as string) ?? 'Not assigned';
    trainers = (trainerResult.data ?? []).map((trainer) => trainer.full_name as string);
  }

  const attendance = attendanceResult.data ?? [];
  const attended = attendance.filter((record) =>
    record.status === 'present' || record.status === 'late',
  ).length;
  const attendancePercent = attendance.length
    ? Math.round((attended / attendance.length) * 100)
    : 0;

  const assessments = (assessmentResult.data ?? []).map((assessment) => ({
    assessment_date: assessment.assessment_date as string,
    reading_score: Number(assessment.reading_score),
    writing_score: Number(assessment.writing_score),
    mathematics_score: Number(assessment.mathematics_score),
    vocabulary_score: Number(assessment.vocabulary_score),
    comprehension_score: Number(assessment.comprehension_score),
  }));
  const progressPercent = assessments.length
    ? Math.round(
        assessments.reduce((sum, assessment) =>
          sum +
          (
            assessment.reading_score +
            assessment.writing_score +
            assessment.mathematics_score +
            assessment.vocabulary_score +
            assessment.comprehension_score
          ) / 5,
        0) / assessments.length,
      )
    : null;

  return {
    data: {
      learner,
      centreName,
      trainers,
      attendancePercent,
      assessments,
      progressPercent,
      completedActivities: (activityResult.data ?? []).length,
      achievements: (badgeResult.data ?? []) as LearnerProfileData['achievements'],
    },
  };
}

export function canEditLearnerProfile(role: AppRole) {
  return role === 'Administrator' || role === 'Trainer' || role === 'Adult Learner';
}
