import { supabase } from './supabase';

export type DashboardActivity = {
  title: string;
  createdAt: string;
};

export type DashboardSession = {
  title: string;
  startsAt: string;
};

export type DashboardSummary = {
  role: string;
  totalLearners: number;
  totalTrainers: number;
  todayAttendance: number;
  overallAttendancePercent: number;
  learnerProgressPercent: number;
  recentActivities: DashboardActivity[];
  upcomingSessions: DashboardSession[];
};

const emptySummary: DashboardSummary = {
  role: 'Adult Learner',
  totalLearners: 0,
  totalTrainers: 0,
  todayAttendance: 0,
  overallAttendancePercent: 0,
  learnerProgressPercent: 0,
  recentActivities: [],
  upcomingSessions: [],
};

export async function getDashboardSummary(): Promise<{
  summary: DashboardSummary;
  error?: string;
}> {
  if (!supabase) {
    return {
      summary: emptySummary,
      error: 'Supabase is not configured. Database metrics will appear when configured.',
    };
  }

  const { data, error } = await supabase.rpc('dashboard_summary');
  if (error) {
    return { summary: emptySummary, error: error.message };
  }

  return {
    summary: {
      ...emptySummary,
      ...(data as Partial<DashboardSummary>),
      recentActivities: Array.isArray(data?.recentActivities)
        ? (data.recentActivities as DashboardActivity[])
        : [],
      upcomingSessions: Array.isArray(data?.upcomingSessions)
        ? (data.upcomingSessions as DashboardSession[])
        : [],
    },
  };
}
