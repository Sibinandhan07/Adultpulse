import { supabase } from './supabase';

export type ReportKind =
  | 'Learner attendance'
  | 'Monthly attendance'
  | 'Learner progress'
  | 'Assessment'
  | 'Learning centre';

export type ReportRow = Record<string, string | number>;

export type ExportReport = {
  title: string;
  generatedAt: string;
  learnerName?: string;
  dateLabel: string;
  summary: ReportRow;
  columns: string[];
  rows: ReportRow[];
};

const escapeHtml = (value: string | number) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

export async function fetchExportReport(input: {
  kind: ReportKind;
  learnerId?: string;
  date?: string;
  month?: string;
}) {
  if (!supabase) {
    return { data: null as ExportReport | null, error: 'Supabase is not configured.' };
  }

  const [learnerResult, attendanceResult, assessmentResult, centreResult] = await Promise.all([
    supabase.from('learners').select('id, learner_id, full_name, learning_centre_id'),
    supabase.from('attendance').select('learner_id, attendance_date, status, learning_centre_id'),
    supabase.from('literacy_assessments').select(
      'learner_id, assessment_date, reading_score, writing_score, mathematics_score, vocabulary_score, comprehension_score',
    ),
    supabase.from('learning_centres').select('id, name'),
  ]);

  const error =
    learnerResult.error?.message ??
    attendanceResult.error?.message ??
    assessmentResult.error?.message ??
    centreResult.error?.message;
  if (error) return { data: null as ExportReport | null, error };

  const learners = learnerResult.data ?? [];
  const attendance = attendanceResult.data ?? [];
  const assessments = assessmentResult.data ?? [];
  const centres = centreResult.data ?? [];
  const learnerMap = new Map(learners.map((learner) => [learner.id as string, learner]));
  const learnerName = input.learnerId
    ? (learnerMap.get(input.learnerId)?.full_name as string | undefined)
    : undefined;

  let columns: string[] = [];
  let rows: ReportRow[] = [];
  let summary: ReportRow = {};

  if (input.kind === 'Learner attendance' || input.kind === 'Monthly attendance') {
    let records = attendance as { learner_id: string; attendance_date: string; status: string }[];
    if (input.learnerId) records = records.filter((record) => record.learner_id === input.learnerId);
    if (input.date) records = records.filter((record) => record.attendance_date === input.date);
    if (input.month) {
      const month = input.month;
      records = records.filter((record) => record.attendance_date.startsWith(month));
    }
    columns = ['Learner', 'Learner ID', 'Date', 'Status'];
    rows = records.map((record) => {
      const learner = learnerMap.get(record.learner_id);
      return {
        Learner: (learner?.full_name as string) ?? 'Unknown',
        'Learner ID': (learner?.learner_id as string) ?? '',
        Date: record.attendance_date,
        Status: record.status,
      };
    });
    const attended = records.filter((record) => record.status === 'present' || record.status === 'late').length;
    summary = {
      'Records': records.length,
      'Present / Late': attended,
      'Attendance percentage': records.length ? `${Math.round((attended / records.length) * 100)}%` : '0%',
    };
  } else if (input.kind === 'Learner progress') {
    let records = assessments as { learner_id: string; assessment_date: string; reading_score: number; writing_score: number; mathematics_score: number; vocabulary_score: number; comprehension_score: number }[];
    if (input.learnerId) records = records.filter((record) => record.learner_id === input.learnerId);
    if (input.date) records = records.filter((record) => record.assessment_date === input.date);
    if (input.month) {
      const month = input.month;
      records = records.filter((record) => record.assessment_date.startsWith(month));
    }
    columns = ['Learner', 'Date', 'Reading', 'Writing', 'Mathematics', 'Vocabulary', 'Comprehension', 'Average'];
    rows = records.map((record) => {
      const learner = learnerMap.get(record.learner_id);
      const average = (
        Number(record.reading_score) +
        Number(record.writing_score) +
        Number(record.mathematics_score) +
        Number(record.vocabulary_score) +
        Number(record.comprehension_score)
      ) / 5;
      return {
        Learner: (learner?.full_name as string) ?? 'Unknown',
        Date: record.assessment_date,
        Reading: record.reading_score,
        Writing: record.writing_score,
        Mathematics: record.mathematics_score,
        Vocabulary: record.vocabulary_score,
        Comprehension: record.comprehension_score,
        Average: `${average.toFixed(1)}%`,
      };
    });
    const averages = rows.map((row) => Number(String(row.Average).replace('%', '')));
    summary = {
      'Assessment records': records.length,
      'Average progress': averages.length
        ? `${(averages.reduce((sum, value) => sum + value, 0) / averages.length).toFixed(1)}%`
        : '0%',
    };
  } else if (input.kind === 'Assessment') {
    let records = assessments as { learner_id: string; assessment_date: string; reading_score: number; writing_score: number; mathematics_score: number; vocabulary_score: number; comprehension_score: number }[];
    if (input.learnerId) records = records.filter((record) => record.learner_id === input.learnerId);
    if (input.date) records = records.filter((record) => record.assessment_date === input.date);
    if (input.month) {
      const month = input.month;
      records = records.filter((record) => record.assessment_date.startsWith(month));
    }
    columns = ['Learner', 'Learner ID', 'Date', 'Reading', 'Writing', 'Mathematics', 'Vocabulary', 'Comprehension'];
    rows = records.map((record) => {
      const learner = learnerMap.get(record.learner_id);
      return {
        Learner: (learner?.full_name as string) ?? 'Unknown',
        'Learner ID': (learner?.learner_id as string) ?? '',
        Date: record.assessment_date,
        Reading: record.reading_score,
        Writing: record.writing_score,
        Mathematics: record.mathematics_score,
        Vocabulary: record.vocabulary_score,
        Comprehension: record.comprehension_score,
      };
    });
    summary = { 'Assessment records': records.length };
  } else {
    columns = ['Learning centre', 'Learners', 'Attendance records', 'Attendance percentage'];
    rows = (centres as { id: number; name: string }[]).map((centre) => {
      const centreLearners = learners.filter((learner) => learner.learning_centre_id === centre.id);
      const centreAttendance = (attendance as { learning_centre_id?: number; status: string }[]).filter(
        (record) => record.learning_centre_id === centre.id,
      );
      const attended = centreAttendance.filter(
        (record) => record.status === 'present' || record.status === 'late',
      ).length;
      return {
        'Learning centre': centre.name,
        Learners: centreLearners.length,
        'Attendance records': centreAttendance.length,
        'Attendance percentage': centreAttendance.length
          ? `${Math.round((attended / centreAttendance.length) * 100)}%`
          : '0%',
      };
    });
    summary = { 'Learning centres': rows.length };
  }

  const dateLabel = input.date
    ? `Date: ${input.date}`
    : input.month
      ? `Month: ${input.month}`
      : 'All recorded dates';

  return {
    data: {
      title: `${input.kind} Report`,
      generatedAt: new Date().toLocaleString(),
      learnerName,
      dateLabel,
      summary,
      columns,
      rows,
    },
    error: undefined,
  };
}

export function reportToHtml(report: ExportReport) {
  const summaryHtml = Object.entries(report.summary)
    .map(([key, value]) => `<div class="metric"><span>${escapeHtml(key)}</span><strong>${escapeHtml(value)}</strong></div>`)
    .join('');
  const headerHtml = report.columns.map((column) => `<th>${escapeHtml(column)}</th>`).join('');
  const rowsHtml = report.rows.map((row) =>
    `<tr>${report.columns.map((column) => `<td>${escapeHtml(row[column] ?? '')}</td>`).join('')}</tr>`,
  ).join('');

  return `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          @page { margin: 18mm; }
          body { font-family: Arial, sans-serif; color: #071B33; margin: 0; }
          header { border-bottom: 4px solid #18C3D8; padding-bottom: 16px; margin-bottom: 18px; }
          h1 { margin: 0 0 6px; font-size: 26px; }
          .meta { color: #64748B; font-size: 12px; }
          .metrics { display: flex; gap: 12px; margin-bottom: 18px; }
          .metric { flex: 1; border: 1px solid #CBD5E1; border-radius: 8px; padding: 10px; }
          .metric span { display: block; color: #64748B; font-size: 11px; }
          .metric strong { display: block; font-size: 18px; margin-top: 4px; }
          table { width: 100%; border-collapse: collapse; font-size: 10px; }
          th { background: #0B2A4A; color: white; text-align: left; padding: 8px; }
          td { border-bottom: 1px solid #CBD5E1; padding: 7px 8px; }
          tr:nth-child(even) td { background: #F7F9FC; }
          footer { margin-top: 20px; color: #64748B; font-size: 10px; }
        </style>
      </head>
      <body>
        <header>
          <h1>AdultPulse · ${escapeHtml(report.title)}</h1>
          <div class="meta">${escapeHtml(report.dateLabel)} · Generated ${escapeHtml(report.generatedAt)}</div>
          ${report.learnerName ? `<div class="meta">Learner: ${escapeHtml(report.learnerName)}</div>` : ''}
        </header>
        <div class="metrics">${summaryHtml}</div>
        ${report.rows.length ? `
          <table>
            <thead><tr>${headerHtml}</tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        ` : '<p>No matching database records were found.</p>'}
        <footer>AdultPulse authorized report · Source: Supabase database records</footer>
      </body>
    </html>
  `;
}
