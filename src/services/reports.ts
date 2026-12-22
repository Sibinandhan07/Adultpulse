import { supabase } from './supabase';

export type ReportFilters = {
  date?: string;
  month?: string;
  learnerId?: string;
};

export type ReportData = {
  totalLearners: number;
  dailyAttendance: number;
  monthlyAttendance: number;
  attendancePercent: number;
  progressPercent: number;
  readingImprovement: number | null;
  writingImprovement: number | null;
  mathematicsImprovement: number | null;
  centrePerformance: { name: string; attendancePercent: number; learnerCount: number }[];
};

const emptyReport: ReportData = {
  totalLearners: 0,
  dailyAttendance: 0,
  monthlyAttendance: 0,
  attendancePercent: 0,
  progressPercent: 0,
  readingImprovement: null,
  writingImprovement: null,
  mathematicsImprovement: null,
  centrePerformance: [],
};

export async function getReports(filters: ReportFilters): Promise<{
  data: ReportData;
  error?: string;
}> {
  if (!supabase) {
    return { data: emptyReport, error: 'Supabase is not configured.' };
  }

  let learnerQuery = supabase.from('learners').select('id, learning_centre_id', { count: 'exact' });
  if (filters.learnerId) learnerQuery = learnerQuery.eq('id', filters.learnerId);
  const learnerResult = await learnerQuery;

  let attendanceQuery = supabase
    .from('attendance')
    .select('attendance_date, status, learning_centre_id');
  if (filters.learnerId) attendanceQuery = attendanceQuery.eq('learner_id', filters.learnerId);
  if (filters.date) attendanceQuery = attendanceQuery.eq('attendance_date', filters.date);
  if (filters.month) {
    const [year, month] = filters.month.split('-').map(Number);
    const end = new Date(year, month, 0).getDate();
    attendanceQuery = attendanceQuery
      .gte('attendance_date', `${year}-${String(month).padStart(2, '0')}-01`)
      .lte('attendance_date', `${year}-${String(month).padStart(2, '0')}-${end}`);
  }
  const attendanceResult = await attendanceQuery;

  let assessmentQuery = supabase
    .from('literacy_assessments')
    .select('learner_id, assessment_date, reading_score, writing_score, mathematics_score, vocabulary_score, comprehension_score')
    .order('assessment_date', { ascending: true });
  if (filters.learnerId) assessmentQuery = assessmentQuery.eq('learner_id', filters.learnerId);
  const assessmentResult = await assessmentQuery;

  const centreResult = await supabase
    .from('learning_centres')
    .select('id, name');

  const error =
    learnerResult.error?.message ??
    attendanceResult.error?.message ??
    assessmentResult.error?.message ??
    centreResult.error?.message;

  const attendance = attendanceResult.data ?? [];
  const presentCount = attendance.filter((record) =>
    record.status === 'present' || record.status === 'late',
  ).length;
  const attendancePercent = attendance.length
    ? Math.round((presentCount / attendance.length) * 100)
    : 0;

  const assessments = assessmentResult.data ?? [];
  const latest = assessments[assessments.length - 1];
  const previous = assessments[assessments.length - 2];
  const improvement = (field: 'reading_score' | 'writing_score' | 'mathematics_score') =>
    latest && previous ? Number(latest[field]) - Number(previous[field]) : null;

  const progressValues = assessments.map((assessment) =>
    (
      Number(assessment.reading_score) +
      Number(assessment.writing_score) +
      Number(assessment.mathematics_score) +
      Number(assessment.vocabulary_score) +
      Number(assessment.comprehension_score)
    ) / 5,
  );
  const progressPercent = progressValues.length
    ? Math.round(progressValues.reduce((sum, value) => sum + value, 0) / progressValues.length)
    : 0;

  const centrePerformance = (centreResult.data ?? []).map((centre) => {
    const centreAttendance = attendance.filter(
      (record) => record.learning_centre_id === centre.id,
    );
    const centrePresent = centreAttendance.filter((record) =>
      record.status === 'present' || record.status === 'late',
    ).length;
    const centreLearners = (learnerResult.data ?? []).filter(
      (learner) => learner.learning_centre_id === centre.id,
    ).length;
    return {
      name: centre.name as string,
      attendancePercent: centreAttendance.length
        ? Math.round((centrePresent / centreAttendance.length) * 100)
        : 0,
      learnerCount: centreLearners,
    };
  });

  const dailyDate = filters.date ?? new Date().toISOString().slice(0, 10);
  const dailyAttendance = attendance.filter(
    (record) => record.attendance_date === dailyDate,
  ).length;
  const monthlyAttendance = attendance.length;

  return {
    data: {
      totalLearners: learnerResult.count ?? (learnerResult.data ?? []).length,
      dailyAttendance,
      monthlyAttendance,
      attendancePercent,
      progressPercent,
      readingImprovement: improvement('reading_score'),
      writingImprovement: improvement('writing_score'),
      mathematicsImprovement: improvement('mathematics_score'),
      centrePerformance,
    },
    error,
  };
}
