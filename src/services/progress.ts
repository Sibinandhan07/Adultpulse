import { supabase } from './supabase';
import { Assessment, listAssessments } from './assessments';

export type Lesson = {
  id: number;
  title: string;
  skill: 'reading' | 'writing' | 'mathematics' | 'vocabulary' | 'comprehension';
};

export type LessonProgress = {
  lesson_id: number;
  status: 'pending' | 'completed';
};

export type ProgressData = {
  assessments: Assessment[];
  lessons: Lesson[];
  lessonProgress: LessonProgress[];
};

export async function getLearnerProgress(learnerId: string): Promise<{
  data: ProgressData;
  error?: string;
}> {
  if (!supabase) {
    return {
      data: { assessments: [], lessons: [], lessonProgress: [] },
      error: 'Supabase is not configured.',
    };
  }

  const [assessmentResult, lessonResult, progressResult] = await Promise.all([
    listAssessments(learnerId),
    supabase
      .from('learning_lessons')
      .select('id, title, skill')
      .eq('active', true),
    supabase
      .from('lesson_progress')
      .select('lesson_id, status')
      .eq('learner_id', learnerId),
  ]);

  const error =
    assessmentResult.error ??
    lessonResult.error?.message ??
    progressResult.error?.message;

  return {
    data: {
      assessments: assessmentResult.data,
      lessons: (lessonResult.data ?? []) as Lesson[],
      lessonProgress: (progressResult.data ?? []) as LessonProgress[],
    },
    error,
  };
}
